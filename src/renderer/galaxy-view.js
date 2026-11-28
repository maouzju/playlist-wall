// 歌单星图的画布：只负责把 GalaxyLayout 算好的结果画出来，处理缩放、拖动、悬停、点击。
// 不认识 app 的 state，数据和回调都由 app.js 喂进来。
//
// 一张图两个远近：
// - 拉远是星图：一颗星球 = 一张歌单，越像的挨得越近。
// - 推近进到星球上：一个地点 = 一首歌，按歌单顺序沿螺旋排开。
// 飞船 = 当前播放到哪了。切歌是飞船走到下一个地点，换歌单是飞去另一颗星球。
;(function (root) {
  'use strict'

  const MOVE_MS = 520
  const CAMERA_MS = 620
  const CAMERA_LONG_MS = 1000
  const SHIP_HOP_MS = 560
  const SHIP_FLIGHT_MS = 1100
  const SPRITE_SIZE = 128
  const DRAG_THRESHOLD = 5
  const DIM_ALPHA = 0.16
  const SURFACE_START = 56
  const SURFACE_FULL = 120
  const ROUTE_STOPS = 6

  const clamp01 = (value) => Math.min(1, Math.max(0, value))
  const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3)
  const smoothstep = (edge0, edge1, value) => {
    const t = clamp01((value - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
  }

  function create(options) {
    const layout = root.GalaxyLayout
    const canvas = options.canvas
    const tooltip = options.tooltip
    const context = canvas.getContext('2d')
    const nodes = new Map()
    const sprites = new Map()
    const surfaces = new Map()
    const labelCache = new Map()
    const camera = { x: 0, y: 0, k: 1 }
    const viewport = { width: 0, height: 0, dpr: 1 }
    let order = []
    let links = []
    let chips = []
    let moveAnimation = null
    let cameraAnimation = null
    let hoverId = null
    let hoverSpot = null
    let highlightIds = null
    let enteredId = null
    let cameraTouched = false
    let frameHandle = 0
    let destroyed = false
    let pointer = null
    let colors = readColors()
    let labelFont = ''
    let playback = { playlistId: null, trackId: null, upcoming: [], playing: false }
    const ship = { x: 0, y: 0, angle: -Math.PI / 4, visible: false, flight: null }

    function readColors() {
      const style = getComputedStyle(document.body)
      const read = (name, fallback) => style.getPropertyValue(name).trim() || fallback
      return {
        bg: read('--bg', '#ffffff'),
        text: read('--text', '#111111'),
        muted: read('--muted', '#666666'),
        soft: read('--surface-soft', '#f6f6f6'),
        fontFamily: style.fontFamily || 'sans-serif',
        scale: Number.parseFloat(style.getPropertyValue('--ui-scale')) || 1,
      }
    }

    function requestDraw() {
      if (destroyed || frameHandle) return
      frameHandle = window.requestAnimationFrame(drawFrame)
    }

    const screenX = (x) => (x - camera.x) * camera.k + viewport.width / 2
    const screenY = (y) => (y - camera.y) * camera.k + viewport.height / 2
    const surfaceAlphaOf = (node) => smoothstep(SURFACE_START, SURFACE_FULL, node.r * camera.k)

    // ---------- 镜头 ----------

    function resize() {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(rect.width))
      const height = Math.max(1, Math.round(rect.height))
      const changed = width !== viewport.width || height !== viewport.height || dpr !== viewport.dpr
      viewport.width = width
      viewport.height = height
      viewport.dpr = dpr
      if (changed) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        if (!cameraTouched) fit({ animate: false })
      }
      requestDraw()
    }

    function getFitCamera() {
      if (!nodes.size) return { x: 0, y: 0, k: 1 }
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const node of nodes.values()) {
        minX = Math.min(minX, node.tx - node.r)
        minY = Math.min(minY, node.ty - node.r)
        maxX = Math.max(maxX, node.tx + node.r)
        maxY = Math.max(maxY, node.ty + node.r)
      }
      const padX = 48 * colors.scale
      const padTop = 28 * colors.scale
      const padBottom = 56 * colors.scale
      const k = Math.max(0.05, Math.min(
        (viewport.width - padX * 2) / Math.max(1, maxX - minX),
        (viewport.height - padTop - padBottom) / Math.max(1, maxY - minY),
        1.8
      ))
      return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 + (padBottom - padTop) / 2 / k, k }
    }

    function getPlanetCamera(node) {
      const targetRadius = Math.max(140, Math.min(viewport.width * 0.42, (viewport.height - 110 * colors.scale) * 0.46))
      const k = targetRadius / node.r
      return { x: node.tx, y: node.ty - (8 * colors.scale) / k, k }
    }

    function getMaxZoom() {
      let smallest = 46
      for (const node of nodes.values()) smallest = Math.min(smallest, node.r)
      return (Math.max(viewport.width, viewport.height) * 0.6) / smallest
    }

    function flyCamera(target, { duration = CAMERA_MS, animate = true } = {}) {
      if (!animate) {
        cameraAnimation = null
        Object.assign(camera, target)
        requestDraw()
        return
      }

      // 两头离得远时先拉远、再平移、再推近，中途两颗星球都还在画面里，不会飞进一片空白。
      // 平移速度跟着缩放走：拉得越近挪得越慢，所以目标在屏幕上是稳稳滑到中心的。
      const from = { ...camera }
      const distance = Math.hypot(target.x - from.x, target.y - from.y)
      const lowK = Math.min(from.k, target.k)
      const spanK = distance > 0 ? (Math.min(viewport.width, viewport.height) * 0.5) / distance : Infinity
      const dip = spanK < lowK * 0.98
      const logFrom = Math.log(from.k)
      const logTo = Math.log(target.k)
      const logControl = dip ? 2 * Math.log(spanK) - 0.5 * (logFrom + logTo) : 0
      const logK = (e) => (dip
        ? (1 - e) * (1 - e) * logFrom + 2 * (1 - e) * e * logControl + e * e * logTo
        : logFrom + (logTo - logFrom) * e)
      const steps = 48
      const travel = new Float64Array(steps + 1)
      for (let index = 1; index <= steps; index += 1) {
        travel[index] = travel[index - 1] + Math.exp(-logK((index - 0.5) / steps))
      }
      cameraAnimation = {
        from,
        to: target,
        logK,
        travel,
        steps,
        progress: 0,
        start: performance.now(),
        duration: dip ? Math.max(duration, CAMERA_LONG_MS) : duration,
      }
      requestDraw()
    }

    function fit({ animate = true } = {}) {
      cameraTouched = false
      flyCamera(getFitCamera(), { animate })
    }

    function enterPlanet(id, { duration = CAMERA_MS } = {}) {
      const node = nodes.get(id)
      if (!node) return false
      cameraTouched = true
      setHover(null)
      flyCamera(getPlanetCamera(node), { duration })
      return true
    }

    function zoomAt(clientX, clientY, factor) {
      const rect = canvas.getBoundingClientRect()
      const px = clientX - rect.left - viewport.width / 2
      const py = clientY - rect.top - viewport.height / 2
      const minZoom = Math.min(getFitCamera().k * 0.6, 1)
      const nextK = Math.max(minZoom, Math.min(getMaxZoom(), camera.k * factor))
      if (nextK === camera.k) return
      const worldX = camera.x + px / camera.k
      const worldY = camera.y + py / camera.k
      camera.k = nextK
      camera.x = worldX - px / nextK
      camera.y = worldY - py / nextK
      cameraAnimation = null
      cameraTouched = true
      requestDraw()
    }

    // ---------- 数据 ----------

    function setData(galaxy, { animate = true } = {}) {
      const firstData = nodes.size === 0
      const seen = new Set()
      for (const item of galaxy.nodes || []) {
        seen.add(item.id)
        const existing = nodes.get(item.id)
        if (existing) {
          Object.assign(existing, item, {
            sx: existing.cx,
            sy: existing.cy,
            tx: item.x,
            ty: item.y,
            fromAppear: existing.appear,
          })
        } else {
          // 第一次打开时所有星球从中心散开；之后新加的歌单在原地长出来
          nodes.set(item.id, {
            ...item,
            sx: firstData && animate ? item.x * 0.12 : item.x,
            sy: firstData && animate ? item.y * 0.12 : item.y,
            cx: item.x,
            cy: item.y,
            tx: item.x,
            ty: item.y,
            appear: animate ? 0 : 1,
            fromAppear: animate ? 0 : 1,
          })
        }
      }
      for (const id of [...nodes.keys()]) {
        if (!seen.has(id)) nodes.delete(id)
      }
      surfaces.clear()
      order = [...nodes.values()].sort((left, right) => right.r - left.r)
      links = (galaxy.links || []).filter((link) => nodes.has(link.a) && nodes.has(link.b))
      if (hoverId !== null && !nodes.has(hoverId)) setHover(null)
      hoverSpot = null

      if (animate) {
        moveAnimation = { start: performance.now() }
      } else {
        moveAnimation = null
        for (const node of nodes.values()) {
          node.cx = node.tx
          node.cy = node.ty
          node.appear = 1
        }
      }
      if (!cameraTouched) fit({ animate: animate && !firstData })
      requestDraw()
    }

    function getSurface(node) {
      let surface = surfaces.get(node.id)
      if (!surface) {
        const tracks = (options.getTracks ? options.getTracks(node.id) : null) || []
        surface = { tracks, indexById: new Map(tracks.map((track, index) => [track.id, index])) }
        surfaces.set(node.id, surface)
      }
      return surface
    }

    function getSpotWorld(node, surface, index) {
      const point = layout.surfacePoint(index, surface.tracks.length)
      return { x: node.cx + point.x * node.r, y: node.cy + point.y * node.r }
    }

    function setHighlight(ids) {
      highlightIds = ids || null
      requestDraw()
    }

    function refreshTheme() {
      colors = readColors()
      labelCache.clear()
      requestDraw()
    }

    // ---------- 飞船 ----------

    // 飞船该停在哪：拉远时挂在星球右上角，推近后落到正在播的那首歌的地点上
    function getShipTarget() {
      const node = nodes.get(playback.playlistId)
      if (!node) return null
      const reach = node.r + 9 / camera.k
      const orbit = { x: node.cx + reach * 0.7071, y: node.cy - reach * 0.7071 }
      const surface = getSurface(node)
      const index = surface.indexById.get(playback.trackId)
      if (index === undefined) return orbit
      const spot = getSpotWorld(node, surface, index)
      const blend = surfaceAlphaOf(node)
      return { x: orbit.x + (spot.x - orbit.x) * blend, y: orbit.y + (spot.y - orbit.y) * blend }
    }

    function setPlayback(next) {
      const previous = playback
      playback = {
        playlistId: next?.playlistId ?? null,
        trackId: next?.trackId ?? null,
        upcoming: Array.isArray(next?.upcoming) ? next.upcoming : [],
        playing: Boolean(next?.playing),
      }
      const moved = previous.playlistId !== playback.playlistId || previous.trackId !== playback.trackId
      const target = getShipTarget()
      if (!target) {
        ship.visible = false
        ship.flight = null
      } else if (!ship.visible) {
        ship.visible = true
        ship.flight = null
        ship.x = target.x
        ship.y = target.y
      } else if (moved) {
        const changedPlanet = previous.playlistId !== playback.playlistId
        // 镜头正盯着飞船起飞的那颗星球时，跟着一起飞过去
        const follow = changedPlanet && enteredId !== null && enteredId === previous.playlistId
          && enterPlanet(playback.playlistId, { duration: SHIP_FLIGHT_MS })
        ship.flight = {
          fromX: ship.x,
          fromY: ship.y,
          start: performance.now(),
          duration: changedPlanet ? SHIP_FLIGHT_MS : SHIP_HOP_MS,
          camera: follow ? cameraAnimation : null,
          progress: 0,
        }
      }
      requestDraw()
    }

    function updateShip(now) {
      if (!ship.visible) return false
      const target = getShipTarget()
      if (!target) {
        ship.visible = false
        return false
      }
      if (ship.flight) {
        let progress = (now - ship.flight.start) / ship.flight.duration
        let eased = easeOut(progress)
        if (ship.flight.camera) {
          if (ship.flight.camera === cameraAnimation) {
            eased = cameraAnimation.progress
            progress = Math.min(progress, 0.99)
          } else {
            // 镜头已经到了（或者被用户拖走了）：飞船从当前进度接着飞完，不往回跳
            eased = Math.max(eased, ship.flight.progress)
          }
        }
        ship.flight.progress = eased
        const dx = target.x - ship.flight.fromX
        const dy = target.y - ship.flight.fromY
        ship.x = ship.flight.fromX + dx * eased
        ship.y = ship.flight.fromY + dy * eased
        if (Math.abs(dx) + Math.abs(dy) > 1e-6) ship.angle = Math.atan2(dy, dx)
        if (progress >= 1) ship.flight = null
        return Boolean(ship.flight)
      }
      ship.x = target.x
      ship.y = target.y
      return false
    }

    // 接下来几站的地点（只在正在播的那颗星球上）
    function getRouteStops() {
      const node = nodes.get(playback.playlistId)
      if (!node) return null
      const alpha = surfaceAlphaOf(node)
      if (alpha <= 0.02) return null
      const surface = getSurface(node)
      const stops = []
      for (const trackId of playback.upcoming.slice(0, ROUTE_STOPS)) {
        const index = surface.indexById.get(trackId)
        if (index === undefined) continue
        stops.push({ index, ...getSpotWorld(node, surface, index) })
      }
      return { node, surface, alpha, stops }
    }

    // ---------- 素材 ----------

    function getSprite(url) {
      if (!url) return null
      let sprite = sprites.get(url)
      if (!sprite) {
        sprite = { canvas: null }
        sprites.set(url, sprite)
        const image = new Image()
        image.decoding = 'async'
        image.onload = () => {
          const side = Math.min(image.naturalWidth, image.naturalHeight)
          if (!side) return
          const buffer = document.createElement('canvas')
          buffer.width = SPRITE_SIZE
          buffer.height = SPRITE_SIZE
          const bufferContext = buffer.getContext('2d')
          bufferContext.beginPath()
          bufferContext.arc(SPRITE_SIZE / 2, SPRITE_SIZE / 2, SPRITE_SIZE / 2, 0, Math.PI * 2)
          bufferContext.clip()
          bufferContext.drawImage(
            image,
            (image.naturalWidth - side) / 2,
            (image.naturalHeight - side) / 2,
            side,
            side,
            0,
            0,
            SPRITE_SIZE,
            SPRITE_SIZE
          )
          sprite.canvas = buffer
          requestDraw()
        }
        image.src = url
      }
      return sprite.canvas
    }

    function getLabel(name, maxWidth) {
      const key = `${labelFont}|${maxWidth}|${name}`
      let label = labelCache.get(key)
      if (label) return label
      if (labelCache.size > 6000) labelCache.clear()
      let text = name
      let width = context.measureText(text).width
      if (width > maxWidth) {
        const chars = [...name]
        let low = 1
        let high = chars.length
        while (low < high) {
          const middle = Math.ceil((low + high) / 2)
          if (context.measureText(`${chars.slice(0, middle).join('')}…`).width <= maxWidth) low = middle
          else high = middle - 1
        }
        text = `${chars.slice(0, low).join('')}…`
        width = context.measureText(text).width
      }
      label = { text, width }
      labelCache.set(key, label)
      return label
    }

    // ---------- 绘制 ----------

    function getFocusSet() {
      if (hoverId !== null && nodes.has(hoverId)) {
        const focus = new Set([hoverId])
        for (const neighbor of nodes.get(hoverId).neighbors || []) focus.add(neighbor.id)
        return focus
      }
      return highlightIds
    }

    function drawFrame(now) {
      frameHandle = 0
      if (destroyed) return
      let animating = false

      if (moveAnimation) {
        const progress = (now - moveAnimation.start) / MOVE_MS
        const eased = easeOut(progress)
        for (const node of nodes.values()) {
          node.cx = node.sx + (node.tx - node.sx) * eased
          node.cy = node.sy + (node.ty - node.sy) * eased
          node.appear = node.fromAppear + (1 - node.fromAppear) * eased
        }
        if (progress >= 1) moveAnimation = null
        else animating = true
      }

      if (cameraAnimation) {
        const { from, to, logK, travel, steps, start, duration } = cameraAnimation
        const progress = (now - start) / duration
        const eased = easeOut(progress)
        const position = eased * steps
        const index = Math.min(steps - 1, Math.floor(position))
        const moved = (travel[index] + (travel[index + 1] - travel[index]) * (position - index)) / travel[steps]
        camera.k = Math.exp(logK(eased))
        camera.x = from.x + (to.x - from.x) * moved
        camera.y = from.y + (to.y - from.y) * moved
        cameraAnimation.progress = moved
        if (progress >= 1) {
          Object.assign(camera, to)
          cameraAnimation = null
        } else {
          animating = true
        }
      }

      if (updateShip(now)) animating = true
      draw()
      syncEntered()
      if (hoverId !== null) positionTooltip()
      if (animating) requestDraw()
    }

    function syncEntered() {
      let best = null
      let bestDistance = Infinity
      for (const node of order) {
        if (node.r * camera.k < SURFACE_FULL * 0.85) continue
        const distance = Math.hypot(node.cx - camera.x, node.cy - camera.y)
        if (distance < node.r * 1.6 && distance < bestDistance) {
          best = node
          bestDistance = distance
        }
      }
      const nextId = best ? best.id : null
      if (nextId === enteredId) return
      enteredId = nextId
      if (options.onEnterChange) options.onEnterChange(best)
      requestDraw()
    }

    function draw() {
      const { width, height, dpr } = viewport
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.globalAlpha = 1
      context.setLineDash([])
      context.fillStyle = colors.bg
      context.fillRect(0, 0, width, height)
      chips = []
      if (!nodes.size) return

      const focus = getFocusSet()
      const hoverNode = hoverId !== null ? nodes.get(hoverId) : null
      const enteredNode = enteredId !== null ? nodes.get(enteredId) : null
      const scale = colors.scale
      const fontSize = Math.round(12 * scale)
      labelFont = `600 ${fontSize}px ${colors.fontFamily}`
      const labelHeight = fontSize + 3
      const placed = []
      const labels = []

      // 连线：越像越实
      context.lineCap = 'round'
      context.strokeStyle = colors.text
      context.lineWidth = 1
      for (const link of links) {
        const a = nodes.get(link.a)
        const b = nodes.get(link.b)
        const lit = !focus || (focus.has(link.a) && focus.has(link.b))
        context.globalAlpha = (0.1 + Math.min(1, link.score) * 0.45) * (lit ? 1 : 0.3) * Math.min(a.appear, b.appear)
        context.beginPath()
        context.moveTo(screenX(a.cx), screenY(a.cy))
        context.lineTo(screenX(b.cx), screenY(b.cy))
        context.stroke()
      }
      for (const center of [hoverNode, enteredNode]) {
        if (!center) continue
        context.lineWidth = center === hoverNode ? 1.5 : 1
        context.globalAlpha = center === hoverNode ? 0.9 : 0.5
        for (const neighbor of center.neighbors || []) {
          const other = nodes.get(neighbor.id)
          if (!other) continue
          context.beginPath()
          context.moveTo(screenX(center.cx), screenY(center.cy))
          context.lineTo(screenX(other.cx), screenY(other.cy))
          context.stroke()
        }
      }

      // 星球
      const route = getRouteStops()
      for (const node of order) {
        const x = screenX(node.cx)
        const y = screenY(node.cy)
        const radius = node.r * camera.k * (0.4 + 0.6 * node.appear)
        if (x + radius < -40 || x - radius > width + 40 || y + radius < -40 || y - radius > height + 40) continue
        const lit = !focus || focus.has(node.id)
        const dim = (lit ? 1 : DIM_ALPHA) * node.appear
        const surfaceAlpha = surfaceAlphaOf(node)

        if (surfaceAlpha > 0) {
          // 推近后先垫一层底色盖住连线，封面退成淡淡的底纹
          context.globalAlpha = dim
          context.fillStyle = colors.bg
          context.beginPath()
          context.arc(x, y, radius, 0, Math.PI * 2)
          context.fill()
        }

        const sprite = getSprite(node.coverUrl)
        context.globalAlpha = dim * (1 - 0.88 * surfaceAlpha)
        if (sprite) {
          context.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
        } else {
          context.fillStyle = colors.soft
          context.beginPath()
          context.arc(x, y, radius, 0, Math.PI * 2)
          context.fill()
          if (radius >= 9) {
            context.fillStyle = colors.muted
            context.font = `700 ${Math.round(radius * 0.9)}px ${colors.fontFamily}`
            context.textAlign = 'center'
            context.textBaseline = 'middle'
            context.fillText([...(node.name || '?')][0] || '?', x, y + 1)
          }
        }

        context.globalAlpha = dim
        context.strokeStyle = colors.text
        context.lineWidth = node.id === hoverId ? 2 : 1
        context.beginPath()
        context.arc(x, y, radius, 0, Math.PI * 2)
        context.stroke()

        if (surfaceAlpha > 0.02) {
          drawSurface(node, surfaceAlpha * dim, route && route.node === node ? route : null, labels)
        }
      }

      drawShip(route)

      // 歌单名：悬停的、搜到的优先，其余大星球优先；放不下就不画，不叠字
      context.font = labelFont
      context.textAlign = 'center'
      context.textBaseline = 'top'
      context.lineJoin = 'round'

      if (enteredNode) collectNeighborChips(enteredNode, labels)

      // 地点名和方向标的名字先占位
      for (const label of labels) {
        const measured = getLabel(label.text, label.maxWidth)
        const rect = {
          left: label.x - measured.width / 2 - 3,
          right: label.x + measured.width / 2 + 3,
          top: label.top,
          bottom: label.top + labelHeight,
        }
        if (!label.forced && placed.some((other) => rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top)) {
          continue
        }
        placed.push(rect)
        context.globalAlpha = label.alpha
        context.strokeStyle = colors.bg
        context.lineWidth = 3
        context.strokeText(measured.text, label.x, label.top)
        context.fillStyle = colors.text
        context.fillText(measured.text, label.x, label.top)
      }

      const maxLabelWidth = Math.round(118 * scale)
      const candidates = focus
        ? [...order.filter((node) => focus.has(node.id)), ...order.filter((node) => !focus.has(node.id))]
        : order.slice()
      if (hoverNode) {
        const index = candidates.indexOf(hoverNode)
        if (index > 0) {
          candidates.splice(index, 1)
          candidates.unshift(hoverNode)
        }
      }

      for (const node of candidates) {
        const radius = node.r * camera.k
        if (radius >= SURFACE_FULL * 0.85) continue
        const x = screenX(node.cx)
        const y = screenY(node.cy)
        if (x < -80 || x > width + 80 || y + radius < -20 || y - radius > height + 20) continue
        const forced = Boolean(focus && focus.has(node.id))
        if (!forced && radius < 5) continue
        const label = getLabel(node.name || '', maxLabelWidth)
        // 名字先放星球下面，被挡住就换到上面，两边都放不下才不写
        let rect = null
        let blocked = true
        for (const top of [y + radius + 4, y - radius - 3 - labelHeight]) {
          rect = { left: x - label.width / 2 - 3, right: x + label.width / 2 + 3, top, bottom: top + labelHeight }
          blocked = placed.some((other) => rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top)
          if (!blocked) {
            for (const other of order) {
              if (other === node) continue
              const otherRadius = other.r * camera.k * 0.86
              const otherX = screenX(other.cx)
              const otherY = screenY(other.cy)
              const nearestX = Math.max(rect.left, Math.min(otherX, rect.right))
              const nearestY = Math.max(rect.top, Math.min(otherY, rect.bottom))
              if ((nearestX - otherX) ** 2 + (nearestY - otherY) ** 2 < otherRadius * otherRadius) {
                blocked = true
                break
              }
            }
          }
          if (!blocked) break
        }
        if (blocked && forced) {
          rect = { left: x - label.width / 2 - 3, right: x + label.width / 2 + 3, top: y + radius + 4, bottom: y + radius + 4 + labelHeight }
          blocked = node !== hoverNode && placed.some((other) => rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top)
        }
        const top = rect.top
        if (blocked && node !== hoverNode) continue
        placed.push(rect)

        const lit = !focus || focus.has(node.id)
        context.globalAlpha = (lit ? 1 : 0.28) * node.appear
        context.strokeStyle = colors.bg
        context.lineWidth = 3
        context.strokeText(label.text, x, top)
        context.fillStyle = lit ? colors.text : colors.muted
        context.fillText(label.text, x, top)
      }

      drawNeighborChips()
      context.globalAlpha = 1
    }

    // 星球表面：地点（歌）、把它们按顺序串起来的小路、前方航线
    function drawSurface(node, alpha, route, labels) {
      const surface = getSurface(node)
      const total = surface.tracks.length
      if (!total) return
      const scale = colors.scale
      const { width, height } = viewport
      const centerX = screenX(node.cx)
      const centerY = screenY(node.cy)
      const radius = node.r * camera.k
      const spacing = radius * layout.surfaceSpacing(total)
      const dot = Math.max(1.3, Math.min(5.5 * scale, spacing * 0.2))
      const points = new Array(total)
      for (let index = 0; index < total; index += 1) {
        const point = layout.surfacePoint(index, total)
        points[index] = [centerX + point.x * radius, centerY + point.y * radius]
      }

      context.setLineDash([])
      context.strokeStyle = colors.text
      context.fillStyle = colors.text

      // 小路：歌单顺序
      context.globalAlpha = alpha * 0.1
      context.lineWidth = 1
      context.beginPath()
      for (let index = 0; index < total; index += 1) {
        if (index === 0) context.moveTo(points[index][0], points[index][1])
        else context.lineTo(points[index][0], points[index][1])
      }
      context.stroke()

      // 地点
      context.globalAlpha = alpha * 0.62
      context.beginPath()
      for (let index = 0; index < total; index += 1) {
        const [px, py] = points[index]
        if (px < -8 || px > width + 8 || py < -8 || py > height + 8) continue
        context.moveTo(px + dot, py)
        context.arc(px, py, dot, 0, Math.PI * 2)
      }
      context.fill()

      const currentIndex = node.id === playback.playlistId ? surface.indexById.get(playback.trackId) : undefined
      const hoverIndex = hoverSpot && hoverSpot.playlistId === node.id ? hoverSpot.index : undefined
      const routeIndexes = route ? route.stops.map((stop) => stop.index) : []

      // 前方航线：虚线从飞船连到接下来几站，越远越淡
      if (route && route.stops.length && ship.visible) {
        context.lineWidth = 1.5
        context.setLineDash([5 * scale, 5 * scale])
        let fromX = screenX(ship.x)
        let fromY = screenY(ship.y)
        route.stops.forEach((stop, order) => {
          const [toX, toY] = points[stop.index]
          context.globalAlpha = alpha * Math.max(0.2, 0.9 - order * 0.14)
          context.beginPath()
          context.moveTo(fromX, fromY)
          context.lineTo(toX, toY)
          context.stroke()
          fromX = toX
          fromY = toY
        })
        context.setLineDash([])
        route.stops.forEach((stop, order) => {
          const [px, py] = points[stop.index]
          context.globalAlpha = alpha * Math.max(0.3, 1 - order * 0.14)
          context.fillStyle = colors.bg
          context.beginPath()
          context.arc(px, py, Math.min(dot + 2.5, Math.max(dot + 0.6, spacing * 0.36)), 0, Math.PI * 2)
          context.fill()
          context.stroke()
          context.fillStyle = colors.text
        })
      }

      if (hoverIndex !== undefined) {
        const [px, py] = points[hoverIndex]
        context.globalAlpha = alpha
        context.lineWidth = 2
        context.fillStyle = colors.bg
        context.beginPath()
        context.arc(px, py, dot + 4, 0, Math.PI * 2)
        context.fill()
        context.stroke()
        context.fillStyle = colors.text
        context.beginPath()
        context.arc(px, py, dot, 0, Math.PI * 2)
        context.fill()
      }

      if (currentIndex !== undefined) {
        const [px, py] = points[currentIndex]
        context.globalAlpha = alpha
        context.lineWidth = 1.5
        context.beginPath()
        context.arc(px, py, dot + 7 * scale, 0, Math.PI * 2)
        context.stroke()
      }

      // 地点名：正在播的、鼠标指着的、接下来三站一定写；地方够大才全写
      const describe = (index, withArtist) => {
        const track = surface.tracks[index]
        return withArtist && track.artist ? `${track.name} · ${track.artist}` : track.name
      }
      const pushLabel = (index, { forced, withArtist, maxWidth, strength }) => {
        const [px, py] = points[index]
        if (px < -60 || px > width + 60 || py < -20 || py > height + 20) return
        const extra = index === currentIndex ? 7 * scale + 4 : index === hoverIndex ? 8 : 5
        labels.push({
          text: describe(index, withArtist),
          x: px,
          top: py + dot + extra,
          maxWidth,
          forced,
          alpha: alpha * strength,
        })
      }
      const wide = Math.round(230 * scale)
      const written = new Set()
      if (hoverIndex !== undefined) {
        pushLabel(hoverIndex, { forced: true, withArtist: true, maxWidth: wide, strength: 1 })
        written.add(hoverIndex)
      }
      if (currentIndex !== undefined && !written.has(currentIndex)) {
        pushLabel(currentIndex, { forced: false, withArtist: true, maxWidth: wide, strength: 1 })
        written.add(currentIndex)
      }
      for (const index of routeIndexes.slice(0, 3)) {
        if (written.has(index)) continue
        pushLabel(index, { forced: false, withArtist: false, maxWidth: Math.round(150 * scale), strength: 0.85 })
        written.add(index)
      }
      if (spacing >= 96 * scale) {
        const maxWidth = Math.max(40, Math.min(Math.round(140 * scale), spacing - 10))
        for (let index = 0; index < total; index += 1) {
          if (written.has(index)) continue
          pushLabel(index, { forced: false, withArtist: false, maxWidth, strength: 0.7 })
        }
      }
      context.globalAlpha = 1
    }

    function drawShip(route) {
      if (!ship.visible) return
      const scale = colors.scale
      const x = screenX(ship.x)
      const y = screenY(ship.y)

      if (ship.flight) {
        // 飞行时拖一条尾迹，落地前淡掉
        context.globalAlpha = 0.7 * (1 - clamp01(ship.flight.progress))
        context.strokeStyle = colors.text
        context.lineWidth = 1.5
        context.setLineDash([])
        context.beginPath()
        context.moveTo(screenX(ship.flight.fromX), screenY(ship.flight.fromY))
        context.lineTo(x, y)
        context.stroke()
      } else if (route && route.alpha > 0.5 && route.stops.length) {
        // 停着的时候船头对着下一站
        const next = route.stops[0]
        if (Math.hypot(next.x - ship.x, next.y - ship.y) > 1e-6) {
          ship.angle = Math.atan2(next.y - ship.y, next.x - ship.x)
        }
      }

      const size = 10.5 * scale
      context.save()
      context.translate(x, y)
      context.rotate(ship.angle)
      context.globalAlpha = 1
      context.setLineDash([])
      context.lineJoin = 'round'
      context.beginPath()
      context.moveTo(size * 1.15, 0)
      context.lineTo(-size * 0.8, size * 0.72)
      context.lineTo(-size * 0.35, 0)
      context.lineTo(-size * 0.8, -size * 0.72)
      context.closePath()
      // 外面先描一圈底色，压在封面和线上也看得清；播放是实心，暂停是空心
      context.strokeStyle = colors.bg
      context.lineWidth = 5
      context.stroke()
      context.fillStyle = playback.playing ? colors.text : colors.bg
      context.fill()
      context.strokeStyle = colors.text
      context.lineWidth = 1.6
      context.stroke()
      context.restore()
    }

    // 进到星球上以后，最像的几颗邻星如果在画面外，就在画面边上放个方向标，点了飞过去
    function collectNeighborChips(enteredNode, labels) {
      const scale = colors.scale
      const { width, height } = viewport
      const chipRadius = 15 * scale
      const inset = {
        left: 34 * scale,
        right: width - 34 * scale,
        top: 62 * scale,
        bottom: height - 62 * scale,
      }
      let originX = screenX(enteredNode.cx)
      let originY = screenY(enteredNode.cy)
      if (originX <= inset.left || originX >= inset.right || originY <= inset.top || originY >= inset.bottom) {
        originX = width / 2
        originY = height / 2
      }

      for (const neighbor of enteredNode.neighbors || []) {
        const other = nodes.get(neighbor.id)
        if (!other) continue
        const targetX = screenX(other.cx)
        const targetY = screenY(other.cy)
        if (targetX > inset.left && targetX < inset.right && targetY > inset.top && targetY < inset.bottom) continue
        const dx = targetX - originX
        const dy = targetY - originY
        let t = 1
        if (dx > 0) t = Math.min(t, (inset.right - originX) / dx)
        if (dx < 0) t = Math.min(t, (inset.left - originX) / dx)
        if (dy > 0) t = Math.min(t, (inset.bottom - originY) / dy)
        if (dy < 0) t = Math.min(t, (inset.top - originY) / dy)
        const chip = { id: other.id, node: other, x: originX + dx * t, y: originY + dy * t, r: chipRadius }
        if (chips.some((existing) => Math.hypot(existing.x - chip.x, existing.y - chip.y) < chipRadius * 2.4)) continue
        chips.push(chip)
        labels.unshift({
          text: other.name || '',
          x: Math.max(70 * scale, Math.min(width - 70 * scale, chip.x)),
          top: chip.y + chipRadius + 4,
          maxWidth: Math.round(126 * scale),
          forced: true,
          alpha: 1,
        })
      }
    }

    function drawNeighborChips() {
      for (const chip of chips) {
        context.globalAlpha = 1
        context.setLineDash([])
        context.fillStyle = colors.bg
        context.beginPath()
        context.arc(chip.x, chip.y, chip.r + 3, 0, Math.PI * 2)
        context.fill()
        const sprite = getSprite(chip.node.coverUrl)
        if (sprite) {
          context.drawImage(sprite, chip.x - chip.r, chip.y - chip.r, chip.r * 2, chip.r * 2)
        } else {
          context.fillStyle = colors.soft
          context.beginPath()
          context.arc(chip.x, chip.y, chip.r, 0, Math.PI * 2)
          context.fill()
        }
        context.strokeStyle = colors.text
        context.lineWidth = hoverId === chip.id ? 2 : 1
        context.beginPath()
        context.arc(chip.x, chip.y, chip.r, 0, Math.PI * 2)
        context.stroke()
      }
    }

    // ---------- 交互 ----------

    function toLocal(clientX, clientY) {
      const rect = canvas.getBoundingClientRect()
      return { x: clientX - rect.left, y: clientY - rect.top }
    }

    function pickChip(clientX, clientY) {
      const { x, y } = toLocal(clientX, clientY)
      return chips.find((chip) => Math.hypot(chip.x - x, chip.y - y) <= chip.r + 4) || null
    }

    function pickNode(clientX, clientY) {
      const { x, y } = toLocal(clientX, clientY)
      let best = null
      let bestDistance = Infinity
      for (const node of nodes.values()) {
        const distance = Math.hypot(screenX(node.cx) - x, screenY(node.cy) - y)
        const reach = Math.max(node.r * camera.k, 8) + 3
        if (distance <= reach && distance < bestDistance) {
          best = node
          bestDistance = distance
        }
      }
      return best
    }

    function pickSpot(clientX, clientY, node) {
      if (!node || surfaceAlphaOf(node) < 0.6) return null
      const surface = getSurface(node)
      const total = surface.tracks.length
      if (!total) return null
      const { x, y } = toLocal(clientX, clientY)
      const centerX = screenX(node.cx)
      const centerY = screenY(node.cy)
      const radius = node.r * camera.k
      const spacing = radius * layout.surfaceSpacing(total)
      const reach = Math.max(7, Math.min(spacing * 0.5, 16 * colors.scale))
      let bestIndex = -1
      let bestDistance = reach
      for (let index = 0; index < total; index += 1) {
        const point = layout.surfacePoint(index, total)
        const distance = Math.hypot(centerX + point.x * radius - x, centerY + point.y * radius - y)
        if (distance < bestDistance) {
          bestIndex = index
          bestDistance = distance
        }
      }
      return bestIndex === -1 ? null : { playlistId: node.id, index: bestIndex, trackId: surface.tracks[bestIndex].id }
    }

    function setHoverSpot(spot) {
      const same = (hoverSpot?.playlistId ?? null) === (spot?.playlistId ?? null) && (hoverSpot?.index ?? -1) === (spot?.index ?? -1)
      if (same) return
      hoverSpot = spot
      requestDraw()
    }

    function setHover(id) {
      if (hoverId === id) return
      hoverId = id
      if (tooltip) {
        const node = id === null ? null : nodes.get(id)
        if (node && options.renderTooltip) {
          tooltip.innerHTML = options.renderTooltip(node)
          tooltip.classList.remove('hidden')
          positionTooltip()
        } else {
          tooltip.classList.add('hidden')
        }
      }
      requestDraw()
    }

    // 提示框放在星球的右、左、下、上四侧里最不挡东西的那一侧：
    // 它要说明的就是旁边那几颗最像的星球，不能把它们盖住
    function positionTooltip() {
      const node = hoverId === null ? null : nodes.get(hoverId)
      if (!tooltip || !node) return
      const chip = chips.find((item) => item.id === hoverId)
      const radius = chip ? chip.r : node.r * camera.k
      const x = chip ? chip.x : screenX(node.cx)
      const y = chip ? chip.y : screenY(node.cy)
      const tipWidth = tooltip.offsetWidth
      const tipHeight = tooltip.offsetHeight
      const gap = 14
      const labelRoom = 20 * colors.scale
      // 左右两侧还要让开星球底下那行名字（名字可能比星球宽）
      const sideReach = chip ? radius : Math.max(radius, Math.min(62 * colors.scale, context.measureText(node.name || '').width / 2 + 3))
      const neighbors = (node.neighbors || []).map((neighbor) => nodes.get(neighbor.id)).filter(Boolean)
      const overlapsCircle = (box, cx, cy, reach) => {
        const nearestX = Math.max(box.left, Math.min(cx, box.left + tipWidth))
        const nearestY = Math.max(box.top, Math.min(cy, box.top + tipHeight))
        return (nearestX - cx) ** 2 + (nearestY - cy) ** 2 < reach * reach
      }

      let best = null
      let bestCost = Infinity
      const sides = [
        { left: x + sideReach + gap, top: y - tipHeight / 2 },
        { left: x - sideReach - gap - tipWidth, top: y - tipHeight / 2 },
        { left: x - tipWidth / 2, top: y + radius + gap + labelRoom },
        { left: x - tipWidth / 2, top: y - radius - gap - tipHeight },
      ]
      sides.forEach((side, index) => {
        const box = {
          left: Math.max(8, Math.min(side.left, viewport.width - tipWidth - 8)),
          top: Math.max(8, Math.min(side.top, viewport.height - tipHeight - 8)),
        }
        let cost = index * 0.01
        if (overlapsCircle(box, x, y, radius + 4)) cost += 10
        for (const other of neighbors) {
          if (overlapsCircle(box, screenX(other.cx), screenY(other.cy), other.r * camera.k + labelRoom)) cost += 1
        }
        if (cost < bestCost) {
          best = box
          bestCost = cost
        }
      })
      tooltip.style.transform = `translate(${Math.round(best.left)}px, ${Math.round(best.top)}px)`
    }

    function updateHover(clientX, clientY) {
      const chip = pickChip(clientX, clientY)
      if (chip) {
        setHoverSpot(null)
        setHover(chip.id)
        canvas.style.cursor = 'pointer'
        return
      }
      const node = pickNode(clientX, clientY)
      if (node && surfaceAlphaOf(node) >= 0.6) {
        // 已经站在这颗星球上了：指的是地点，不再弹“最像谁”
        const spot = pickSpot(clientX, clientY, node)
        setHover(null)
        setHoverSpot(spot)
        canvas.style.cursor = spot ? 'pointer' : ''
        return
      }
      setHoverSpot(null)
      setHover(node ? node.id : null)
      canvas.style.cursor = node ? 'pointer' : ''
    }

    function handleWheel(event) {
      event.preventDefault()
      const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY
      zoomAt(event.clientX, event.clientY, Math.exp(-delta * 0.0016))
      updateHover(event.clientX, event.clientY)
    }

    function handlePointerDown(event) {
      if (event.button !== 0) return
      pointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        cameraX: camera.x,
        cameraY: camera.y,
        dragging: false,
      }
      canvas.setPointerCapture(event.pointerId)
    }

    function handlePointerMove(event) {
      if (pointer && pointer.id === event.pointerId) {
        const dx = event.clientX - pointer.startX
        const dy = event.clientY - pointer.startY
        if (!pointer.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
          pointer.dragging = true
          setHover(null)
          setHoverSpot(null)
          canvas.style.cursor = 'grabbing'
        }
        if (pointer.dragging) {
          camera.x = pointer.cameraX - dx / camera.k
          camera.y = pointer.cameraY - dy / camera.k
          cameraAnimation = null
          cameraTouched = true
          requestDraw()
        }
        return
      }
      updateHover(event.clientX, event.clientY)
    }

    function handlePointerUp(event) {
      if (!pointer || pointer.id !== event.pointerId) return
      const finished = pointer
      pointer = null
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      canvas.style.cursor = ''
      if (finished.dragging || event.type === 'pointercancel') {
        updateHover(event.clientX, event.clientY)
        return
      }

      const chip = pickChip(event.clientX, event.clientY)
      if (chip) {
        enterPlanet(chip.id)
        return
      }
      const node = pickNode(event.clientX, event.clientY)
      if (!node) return
      const spot = pickSpot(event.clientX, event.clientY, node)
      if (spot) {
        if (options.onPlayTrack) options.onPlayTrack(spot.playlistId, spot.trackId)
        return
      }
      if (node.id !== enteredId) enterPlanet(node.id)
    }

    function handlePointerLeave() {
      if (pointer) return
      setHover(null)
      setHoverSpot(null)
    }

    function handleDoubleClick(event) {
      if (!pickNode(event.clientX, event.clientY) && !pickChip(event.clientX, event.clientY)) fit()
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false })
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointercancel', handlePointerUp)
    canvas.addEventListener('pointerleave', handlePointerLeave)
    canvas.addEventListener('dblclick', handleDoubleClick)

    const resizeObserver = new ResizeObserver(() => resize())
    resizeObserver.observe(canvas)
    resize()

    return {
      setData,
      setHighlight,
      setPlayback,
      refreshTheme,
      resize,
      fit,
      enterPlanet,
      getEnteredId: () => enteredId,
      getPositions: () => new Map([...nodes.values()].map((node) => [node.id, { x: node.tx, y: node.ty }])),
      // 下面两个给自动化测试用：某颗星球 / 某个地点在窗口里的坐标
      getScreenPoint(id) {
        const node = nodes.get(id)
        if (!node) return null
        const rect = canvas.getBoundingClientRect()
        return { x: rect.left + screenX(node.cx), y: rect.top + screenY(node.cy), radius: node.r * camera.k }
      },
      getSpotScreenPoint(id, trackId) {
        const node = nodes.get(id)
        if (!node) return null
        const surface = getSurface(node)
        const index = surface.indexById.get(trackId)
        if (index === undefined) return null
        const spot = getSpotWorld(node, surface, index)
        const rect = canvas.getBoundingClientRect()
        return { x: rect.left + screenX(spot.x), y: rect.top + screenY(spot.y) }
      },
      isAnimating: () => Boolean(moveAnimation || cameraAnimation || ship.flight),
      getShip: () => ({ visible: ship.visible, x: ship.x, y: ship.y, playlistId: playback.playlistId, trackId: playback.trackId }),
      destroy() {
        destroyed = true
        resizeObserver.disconnect()
        if (frameHandle) window.cancelAnimationFrame(frameHandle)
        canvas.removeEventListener('wheel', handleWheel)
        canvas.removeEventListener('pointerdown', handlePointerDown)
        canvas.removeEventListener('pointermove', handlePointerMove)
        canvas.removeEventListener('pointerup', handlePointerUp)
        canvas.removeEventListener('pointercancel', handlePointerUp)
        canvas.removeEventListener('pointerleave', handlePointerLeave)
        canvas.removeEventListener('dblclick', handleDoubleClick)
      },
    }
  }

  root.GalaxyView = { create }
})(window)
