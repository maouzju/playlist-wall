// 歌单星图的画面：three.js 画星空、星球、飞船，上面盖一层 2D 画布写字和画航线。
// 只负责把 GalaxyLayout 算好的结果画出来，处理旋转、缩放、悬停、点击；
// 不认识 app 的 state，数据和回调都由 app.js 喂进来。
//
// 一片星空两个远近：
// - 拉远是星图：一颗星球 = 一张歌单，越像的挨得越近，星球长什么样看歌单风格。
// - 推近到星球跟前：一个地点 = 一首歌，按歌单顺序沿一条螺旋绕满整颗星球。
// 飞船 = 当前播放到哪了。拉远时它绕着正在播的星球转，推近后停在正在播的那首歌上空；
// 切歌是飞船飞到下一个地点，换歌单是飞去另一颗星球。
;(function (root) {
  'use strict'

  const MOVE_MS = 620
  const CAMERA_MS = 760
  const CAMERA_LONG_MS = 1250
  const SHIP_HOP_MS = 680
  const SHIP_FLIGHT_MS = 1250
  const TRAIL_POINTS = 28
  const FOV = 38
  const TAN_V = Math.tan((FOV * Math.PI) / 360)
  const DEFAULT_YAW = 0
  const DEFAULT_PITCH = 0.16
  const MAX_PITCH = 1.45
  const DRAG_THRESHOLD = 5
  const DIM_LEVEL = 0.2
  const SURFACE_START = 56
  const SURFACE_FULL = 120
  const ROUTE_STOPS = 6
  const SHIP_PX = 19
  const SPACE_COLOR = 0x04050a
  const SPOT_CACHE_LIMIT = 8
  const CLEAR_SAMPLES = 96
  // 飞到星球跟前时，星球的半径占画面高度的多少：四周要留出一圈黑的太空
  const PLANET_VIEW_RATIO = 0.3
  const HALO_SCALE = 1.09
  const IDLE_FRAME_MS = 31
  // 地点（歌）的小点像地图一样分远近：相邻两个地点在屏幕上隔得比 SPOT_HIDE_SPACING 还近就不画，
  // 隔到 SPOT_SHOW_SPACING 以上才全亮。几千首歌的星球平时是干净的，鼠标照到哪、哪一小片才亮。
  const SPOT_HIDE_SPACING = 28
  const SPOT_SHOW_SPACING = 60
  const SPOT_CORE_RATIO = 0.42
  const POINTER_ACTIVE_MS = 320
  const BACKGROUND_FRAME_MS = 95
  // 未知星球（推荐来的、还没收藏的歌单）整体压暗，像还没被照亮
  const GUEST_DIM = 0.7
  // 卫星（相似但还没收进歌单的歌）：离远了也至少画这么大；星球在屏幕上小于这个半径时不让点
  const MOON_MIN_PX = 2.2
  const MOON_PICK_MIN_RADIUS = 10
  const MOON_ORBIT_INNER = 2.1
  const MOON_ORBIT_OUTER = 2.6
  // 一颗星球上最多几首歌长成地貌（和 PLANET_FRAGMENT 里 uStorms 的长度一致）
  const LANDMARK_LIMIT = 5

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
  const clamp01 = (value) => clamp(value, 0, 1)
  const easeInOut = (t) => {
    const x = clamp01(t)
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
  }
  const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3)
  const smoothstep = (edge0, edge1, value) => {
    const t = clamp01((value - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
  }
  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))

  function hashId(id) {
    let hash = 2166136261
    const text = String(id)
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index)
      hash = Math.imul(hash, 16777619)
    }
    return hash >>> 0
  }

  function hexToVector(THREE, hex) {
    const value = Number.parseInt(String(hex).replace('#', ''), 16) || 0
    return new THREE.Vector3(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255)
  }

  function create(options) {
    const THREE = root.THREE
    const layout = root.GalaxyLayout
    const shaders = root.GalaxyShaders
    const canvas = options.canvas
    const overlay = options.overlay
    const tooltip = options.tooltip
    const context = overlay.getContext('2d')

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    renderer.setClearColor(SPACE_COLOR, 1)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000)

    const nodes = new Map()
    const labelCache = new Map()
    const spotCache = new Map()
    const viewport = { width: 1, height: 1, dpr: 1 }
    const cam = { target: new THREE.Vector3(), distance: 1200, yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH }
    const overview = { yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH }
    const shared = { uTime: { value: 0 }, uLightDir: { value: new THREE.Vector3(0, 0, 1) } }

    let order = []
    let links = []
    let chips = []
    let moveAnimation = null
    let cameraAnimation = null
    let hoverId = null
    let hoverSpot = null
    let hoverMoon = null
    let moonData = new Map()
    let landmarkData = new Map()
    // 鼠标在哪颗星球的哪个位置：那一小片的地点会被照亮
    const spotlight = { nodeId: null, x: 0, y: 0 }
    let lastPointerPosition = null
    let lastPointerMoveTime = 0
    let highlightIds = null
    let enteredId = null
    let cameraTouched = false
    let frameHandle = 0
    let lastFrameTime = 0
    let active = false
    let destroyed = false
    let pointer = null
    let uiScale = readUiScale()
    let fontFamily = getComputedStyle(document.body).fontFamily || 'sans-serif'
    let labelFont = ''
    let fitDistance = 1200
    let linkHighlightKey = ''
    let spotTransition = false
    let playback = { playlistId: null, trackId: null, upcoming: [], playing: false }

    const v1 = new THREE.Vector3()
    const v2 = new THREE.Vector3()
    const v3 = new THREE.Vector3()
    const v4 = new THREE.Vector3()
    const q1 = new THREE.Quaternion()
    const m1 = new THREE.Matrix4()
    const camRight = new THREE.Vector3()
    const camUp = new THREE.Vector3()

    // ---------- 场景里固定的东西 ----------

    const sphereGeometry = new THREE.SphereGeometry(1, 64, 40)

    const stars = buildStars()
    scene.add(stars)

    const linkLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    linkLines.frustumCulled = false
    scene.add(linkLines)

    const focusLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    focusLines.frustumCulled = false
    scene.add(focusLines)

    scene.add(new THREE.AmbientLight(0xffffff, 1.3))
    const shipLight = new THREE.DirectionalLight(0xffffff, 2.6)
    scene.add(shipLight)
    scene.add(shipLight.target)

    const ship = {
      group: buildShip(),
      pos: new THREE.Vector3(),
      visible: false,
      snap: false,
      flight: null,
      orbitAngle: 0.6,
      glow: null,
    }
    ship.glow = ship.group.userData.glow
    ship.group.visible = false
    scene.add(ship.group)

    const trail = new THREE.Line(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 3), 3)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    trail.frustumCulled = false
    trail.visible = false
    const trailPoints = []
    scene.add(trail)

    // 远处的星星：绝大多数又小又暗，只有少数几颗亮的；一半沿一条斜着的银河带聚拢，天空才有疏有密
    function buildStars() {
      const count = 3600
      const positions = new Float32Array(count * 3)
      const tints = new Float32Array(count * 3)
      const sizes = new Float32Array(count)
      let seed = 1234567
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const bandCos = Math.cos(0.55)
      const bandSin = Math.sin(0.55)
      for (let index = 0; index < count; index += 1) {
        const inBand = random() < 0.5
        const y = inBand ? clamp((random() + random() + random() - 1.5) * 0.32, -1, 1) : random() * 2 - 1
        const angle = random() * Math.PI * 2
        const ring = Math.sqrt(1 - y * y)
        const x = Math.cos(angle) * ring
        positions[index * 3] = (x * bandCos - y * bandSin) * 2500
        positions[index * 3 + 1] = (x * bandSin + y * bandCos) * 2500
        positions[index * 3 + 2] = Math.sin(angle) * ring * 2500
        const bright = Math.pow(random(), 6)
        const level = 0.14 + bright * 0.86
        const tint = random()
        tints[index * 3] = level * (tint > 0.85 ? 1 : 0.88)
        tints[index * 3 + 1] = level * 0.9
        tints[index * 3 + 2] = level * (tint < 0.3 ? 1 : 0.86)
        sizes[index] = 1.1 + bright * 2.3
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('tint', new THREE.BufferAttribute(tints, 3))
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
      const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
        uniforms: { uScale: { value: 1 } },
        vertexShader: shaders.STAR_VERTEX,
        fragmentShader: shaders.STAR_FRAGMENT,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }))
      points.frustumCulled = false
      return points
    }

    function buildShip() {
      const group = new THREE.Group()
      const hull = new THREE.MeshStandardMaterial({ color: 0xf3f5fa, roughness: 0.5, metalness: 0.1, flatShading: true })
      const accent = new THREE.MeshStandardMaterial({ color: 0xff5a3c, roughness: 0.6, metalness: 0, flatShading: true, side: THREE.DoubleSide })
      const outline = new THREE.MeshBasicMaterial({ color: 0x05060a, side: THREE.BackSide })

      // 小火箭：鼓肚子的机身 + 一对后掠翼 + 尾翼 + 驾驶舱，船头朝 +Z
      const body = new THREE.LatheGeometry([
        new THREE.Vector2(0, -0.8),
        new THREE.Vector2(0.15, -0.78),
        new THREE.Vector2(0.23, -0.55),
        new THREE.Vector2(0.27, -0.1),
        new THREE.Vector2(0.21, 0.4),
        new THREE.Vector2(0.1, 0.72),
        new THREE.Vector2(0, 0.9),
      ], 14)
      body.rotateX(Math.PI / 2)
      const wings = new THREE.BufferGeometry()
      wings.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        // 右翼 / 左翼：贴着机身，向后掠
        0.18, 0, 0.2, 1.05, 0, -0.72, 0.2, 0, -0.5,
        -0.18, 0, 0.2, -0.2, 0, -0.5, -1.05, 0, -0.72,
        // 尾翼
        0, 0.2, -0.25, 0, 0.66, -0.82, 0, 0.18, -0.68,
      ]), 3))
      wings.computeVertexNormals()

      // 外面套一层放大的黑壳当描边，压在亮色星球上也看得清
      const bodyOutline = new THREE.Mesh(body, outline)
      bodyOutline.scale.setScalar(1.2)
      const wingOutline = new THREE.Mesh(wings, new THREE.MeshBasicMaterial({ color: 0x05060a, side: THREE.DoubleSide }))
      wingOutline.scale.setScalar(1.12)
      wingOutline.position.y = -0.02
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0x59c8ff, emissive: 0x1b78b8, roughness: 0.25, metalness: 0.2 })
      )
      canopy.scale.set(0.13, 0.12, 0.3)
      canopy.position.set(0, 0.2, 0.3)
      const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0x3a3f4c, roughness: 0.6, metalness: 0.3, flatShading: true })
      )
      nozzle.rotation.x = Math.PI / 2
      nozzle.position.z = -0.84
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.7, 8),
        new THREE.MeshBasicMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      )
      flame.rotation.x = -Math.PI / 2
      flame.position.z = -1.2
      group.add(bodyOutline, wingOutline, new THREE.Mesh(body, hull), new THREE.Mesh(wings, accent), canopy, nozzle, flame)
      group.userData.flame = flame

      const glowCanvas = document.createElement('canvas')
      glowCanvas.width = 64
      glowCanvas.height = 64
      const glowContext = glowCanvas.getContext('2d')
      const gradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.3, 'rgba(120,220,255,0.75)')
      gradient.addColorStop(1, 'rgba(60,140,255,0)')
      glowContext.fillStyle = gradient
      glowContext.fillRect(0, 0, 64, 64)
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(glowCanvas),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }))
      glow.position.set(0, 0, -1)
      glow.scale.setScalar(1.3)
      group.add(glow)
      group.userData.glow = glow
      return group
    }

    function readUiScale() {
      return Number.parseFloat(getComputedStyle(document.body).getPropertyValue('--ui-scale')) || 1
    }

    // ---------- 镜头 ----------

    function orbitDirection(yaw, pitch, out) {
      const cosPitch = Math.cos(pitch)
      return out.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch)
    }

    function applyCamera() {
      orbitDirection(cam.yaw, cam.pitch, v1)
      camera.position.copy(cam.target).addScaledVector(v1, cam.distance)
      camera.near = Math.max(0.5, cam.distance * 0.02)
      camera.far = cam.distance + 8000
      camera.up.set(0, 1, 0)
      camera.lookAt(cam.target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
      camRight.setFromMatrixColumn(camera.matrixWorld, 0)
      camUp.setFromMatrixColumn(camera.matrixWorld, 1)
    }

    function resize() {
      const rect = overlay.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(rect.width))
      const height = Math.max(1, Math.round(rect.height))
      if (width === viewport.width && height === viewport.height && dpr === viewport.dpr) return
      viewport.width = width
      viewport.height = height
      viewport.dpr = dpr
      renderer.setPixelRatio(dpr)
      stars.material.uniforms.uScale.value = dpr
      renderer.setSize(width, height, false)
      overlay.width = Math.round(width * dpr)
      overlay.height = Math.round(height * dpr)
      camera.aspect = width / height
      fitDistance = getFitCamera(DEFAULT_YAW, DEFAULT_PITCH).distance
      if (!cameraTouched) fit({ animate: false })
      applyCamera()
      requestFrame()
    }

    const worldPerPixel = (depth) => (2 * TAN_V * depth) / viewport.height

    function projectPoint(point, out) {
      v4.copy(point).applyMatrix4(camera.matrixWorldInverse)
      out.depth = -v4.z
      v4.applyMatrix4(camera.projectionMatrix)
      out.x = (v4.x * 0.5 + 0.5) * viewport.width
      out.y = (-v4.y * 0.5 + 0.5) * viewport.height
      return out
    }

    function getFitCamera(yaw, pitch) {
      const target = new THREE.Vector3()
      if (!nodes.size) return { target, distance: 600, yaw, pitch }
      const axisZ = orbitDirection(yaw, pitch, new THREE.Vector3())
      const axisX = new THREE.Vector3(0, 1, 0).cross(axisZ).normalize()
      const axisY = new THREE.Vector3().crossVectors(axisZ, axisX)
      const min = [Infinity, Infinity, Infinity]
      const max = [-Infinity, -Infinity, -Infinity]
      const coords = []
      for (const node of nodes.values()) {
        v1.set(node.tx, node.ty, node.tz)
        const local = [v1.dot(axisX), v1.dot(axisY), v1.dot(axisZ)]
        coords.push({ local, r: node.r })
        for (let axis = 0; axis < 3; axis += 1) {
          min[axis] = Math.min(min[axis], local[axis] - node.r)
          max[axis] = Math.max(max[axis], local[axis] + node.r)
        }
      }
      const center = [0, 1, 2].map((axis) => (min[axis] + max[axis]) / 2)
      const tanH = TAN_V * camera.aspect * Math.max(0.5, 1 - (96 * uiScale) / viewport.width)
      const tanV = TAN_V * Math.max(0.5, 1 - (130 * uiScale) / viewport.height)
      let distance = 120
      for (const item of coords) {
        const depthOffset = item.local[2] - center[2]
        distance = Math.max(
          distance,
          (Math.abs(item.local[0] - center[0]) + item.r) / tanH + depthOffset,
          (Math.abs(item.local[1] - center[1]) + item.r) / tanV + depthOffset
        )
      }
      target.addScaledVector(axisX, center[0]).addScaledVector(axisY, center[1]).addScaledVector(axisZ, center[2])
      // 画面下方有提示条，整体往上让一点
      target.addScaledVector(axisY, -(14 * uiScale) * ((2 * TAN_V * distance) / viewport.height))
      return { target, distance, yaw, pitch }
    }

    function planetDistance(node) {
      const targetRadius = clamp((viewport.height - 110 * uiScale) * PLANET_VIEW_RATIO, 130, viewport.width * 0.3)
      return (node.r * viewport.height) / (2 * TAN_V * targetRadius)
    }

    // 看这颗星球时镜头放哪：尽量贴近想要的方向，但不能钻进别的星球里，也不能被别的星球挡住。
    // 在球面上均匀取一圈候选方向，从离想要的方向最近的开始试，第一个视线干净的就用。
    function getPlanetCamera(node, desired) {
      const distance = planetDistance(node)
      const center = new THREE.Vector3(node.tx, node.ty, node.tz)
      const blockage = (direction) => {
        let worst = 0
        for (const other of nodes.values()) {
          if (other === node) continue
          v1.set(other.tx, other.ty, other.tz).sub(center)
          const along = v1.dot(direction)
          if (along <= 0 || along > distance + other.r) continue
          const lateral = Math.sqrt(Math.max(0, v1.lengthSq() - along * along))
          // 视线是个锥：星球那头宽，镜头这头收成一点
          const cone = node.r * 1.3 * Math.max(0, 1 - along / distance)
          worst = Math.max(worst, other.r * 1.15 + cone - lateral)
        }
        return worst
      }

      const wanted = desired.clone().normalize()
      const candidates = [{ direction: wanted, angle: 0 }]
      for (let index = 0; index < CLEAR_SAMPLES; index += 1) {
        const y = 1 - (2 * (index + 0.5)) / CLEAR_SAMPLES
        if (Math.abs(y) > 0.9) continue
        const ring = Math.sqrt(1 - y * y)
        const azimuth = index * 2.399963
        const direction = new THREE.Vector3(Math.cos(azimuth) * ring, y, Math.sin(azimuth) * ring)
        candidates.push({ direction, angle: direction.angleTo(wanted) })
      }
      candidates.sort((left, right) => left.angle - right.angle)

      let best = candidates[0]
      let bestBlockage = Infinity
      for (const candidate of candidates) {
        const value = blockage(candidate.direction)
        if (value < bestBlockage) {
          best = candidate
          bestBlockage = value
        }
        if (value <= 0) break
      }
      return {
        target: center,
        distance,
        yaw: Math.atan2(best.direction.x, best.direction.z),
        pitch: Math.asin(clamp(best.direction.y, -1, 1)),
      }
    }

    function flyCamera(to, { duration = CAMERA_MS, animate = true } = {}) {
      const target = {
        target: to.target.clone(),
        distance: to.distance,
        yaw: cam.yaw + wrapAngle(to.yaw - cam.yaw),
        pitch: clamp(to.pitch, -MAX_PITCH, MAX_PITCH),
      }
      if (!animate) {
        cameraAnimation = null
        cam.target.copy(target.target)
        cam.distance = target.distance
        cam.yaw = wrapAngle(target.yaw)
        cam.pitch = target.pitch
        applyCamera()
        requestFrame()
        return
      }

      // 两头离得远时先拉远、再平移、再推近，中途两颗星球都还在画面里，不会飞进一片漆黑。
      // 平移速度跟着远近走：拉得越远挪得越快，所以目标在屏幕上是稳稳滑到中心的。
      const from = { target: cam.target.clone(), distance: cam.distance, yaw: cam.yaw, pitch: cam.pitch }
      const travelDistance = from.target.distanceTo(target.target)
      const spanDistance = (travelDistance / (2 * TAN_V)) * 1.5
      const dip = spanDistance > Math.max(from.distance, target.distance) * 1.02
      const logFrom = Math.log(from.distance)
      const logTo = Math.log(target.distance)
      const logControl = dip ? 2 * Math.log(spanDistance) - 0.5 * (logFrom + logTo) : 0
      const logDistance = (e) => (dip
        ? (1 - e) * (1 - e) * logFrom + 2 * (1 - e) * e * logControl + e * e * logTo
        : logFrom + (logTo - logFrom) * e)
      const steps = 48
      const travel = new Float64Array(steps + 1)
      for (let index = 1; index <= steps; index += 1) {
        travel[index] = travel[index - 1] + Math.exp(logDistance((index - 0.5) / steps))
      }
      cameraAnimation = {
        from,
        to: target,
        logDistance,
        travel,
        steps,
        progress: 0,
        start: performance.now(),
        duration: dip ? Math.max(duration, CAMERA_LONG_MS) : duration,
      }
      requestFrame()
    }

    function updateCameraAnimation(now) {
      if (!cameraAnimation) return false
      const { from, to, logDistance, travel, steps, start, duration } = cameraAnimation
      const progress = (now - start) / duration
      const eased = easeInOut(progress)
      const position = eased * steps
      const index = Math.min(steps - 1, Math.floor(position))
      const moved = (travel[index] + (travel[index + 1] - travel[index]) * (position - index)) / travel[steps]
      cam.distance = Math.exp(logDistance(eased))
      cam.target.lerpVectors(from.target, to.target, moved)
      cam.yaw = from.yaw + (to.yaw - from.yaw) * eased
      cam.pitch = from.pitch + (to.pitch - from.pitch) * eased
      cameraAnimation.progress = moved
      if (progress >= 1) {
        cam.target.copy(to.target)
        cam.distance = to.distance
        cam.yaw = wrapAngle(to.yaw)
        cam.pitch = to.pitch
        cameraAnimation = null
        return false
      }
      return true
    }

    function fit({ animate = true, resetOrientation = false } = {}) {
      if (resetOrientation) {
        overview.yaw = DEFAULT_YAW
        overview.pitch = DEFAULT_PITCH
      }
      cameraTouched = false
      flyCamera(getFitCamera(overview.yaw, overview.pitch), { animate })
    }

    function enterPlanet(id, { duration = CAMERA_MS } = {}) {
      const node = nodes.get(id)
      if (!node) return false
      cameraTouched = true
      spotlight.nodeId = null
      hoverSpot = null
      hoverMoon = null
      setHover(null)
      // 默认从现在这个角度飞过去；这颗星球正在播的话，转到正在播的那首歌朝着镜头
      const desired = orbitDirection(cam.yaw, cam.pitch, new THREE.Vector3())
      if (id === playback.playlistId) {
        const index = getSurface(node).indexById.get(playback.trackId)
        if (index !== undefined) getSpotDirection(node, index, desired)
      }
      flyCamera(getPlanetCamera(node, desired), { duration })
      return true
    }

    // 把星球转到某首歌朝着镜头
    function faceSpot(id, trackId, { animate = true } = {}) {
      const node = nodes.get(id)
      if (!node) return false
      const index = getSurface(node).indexById.get(trackId)
      if (index === undefined) return false
      cameraTouched = true
      flyCamera(getPlanetCamera(node, getSpotDirection(node, index, new THREE.Vector3())), { animate })
      return true
    }

    // ---------- 数据 ----------

    // ---------- 每种星球身上的东西 ----------
    // 一种风格一个点子，都长在轮廓上，离远了也认得出：
    // 古典 五线谱环和音符；爵士 一张黑胶唱片；摇滚 崩出去的碎石；电子 一圈会跳的频谱；民谣 比例夸张的大树；
    // 氛围 两极的极光；日系 一圈花瓣；说唱 一条金链子；流行 小月亮；原声 一簇簇水晶。

    const UP = new THREE.Vector3(0, 1, 0)
    // 这些星球腰上有一圈东西：整颗多歪一点，那一圈才看得出是个圈
    const RINGED_STYLES = new Set(['classical', 'jazz', 'electronic', 'anime', 'hiphop', 'pop'])
    const featureColor = new THREE.Color()
    const featureGeometry = {
      band: new THREE.RingGeometry(1.05, 2, 128, 1),
      rock: new THREE.IcosahedronGeometry(1, 0),
      bar: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      cone: new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
      trunk: new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0),
      crystal: new THREE.LatheGeometry([new THREE.Vector2(0.8, 0), new THREE.Vector2(1, 0.7), new THREE.Vector2(0, 1)], 6),
      link: new THREE.TorusGeometry(1, 0.26, 6, 14),
      petal: new THREE.CircleGeometry(1, 14),
      ball: new THREE.SphereGeometry(1, 14, 10),
      pyramid: new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0),
      mesa: new THREE.CylinderGeometry(0.42, 1, 1, 8).translate(0, 0.5, 0),
      curtain: new THREE.CylinderGeometry(1.16, 1, 1, 72, 1, true).translate(0, 0.5, 0),
    }

    function createRandom(seed) {
      let state = seed >>> 0
      return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let value = state
        value = Math.imul(value ^ (value >>> 15), value | 1)
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296
      }
    }

    function buildFeatures(node, styleId, hash, seed, dim) {
      const random = createRandom(hash)
      const between = (min, max) => min + (max - min) * random()
      const mix = (from, to, t) => from + (to - from) * t
      const materials = []
      const meshes = []
      // orbit：绕着星球慢慢转的那一圈东西。长在地表上的东西直接挂在 node.mesh 上，跟着星球自转
      const orbit = new THREE.Group()
      node.group.add(orbit)
      let orbitSpeed = 0
      let pulse = null

      const solid = ({ color, emissive = [0, 0, 0], spec = 0.1, flat = true, doubleSide = false }) => {
        const material = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Vector3(...color) },
            uEmissive: { value: new THREE.Vector3(...emissive) },
            uSpec: { value: spec },
            uFlat: { value: flat ? 1 : 0 },
            uPulse: { value: 0 },
            uSeed: { value: seed },
            uTime: shared.uTime,
            uLightDir: shared.uLightDir,
            uDim: dim,
          },
          vertexShader: shaders.FEATURE_VERTEX,
          fragmentShader: shaders.FEATURE_FRAGMENT,
          side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        })
        materials.push(material)
        return material
      }
      // 同一个模型摆很多个，各有各的位置和颜色
      const scatter = (parent, geometry, material, items) => {
        const mesh = new THREE.InstancedMesh(geometry, material, items.length)
        items.forEach((item, index) => {
          mesh.setMatrixAt(index, item.matrix)
          mesh.setColorAt(index, featureColor.setRGB(...(item.tint || [1, 1, 1])))
        })
        mesh.frustumCulled = false
        parent.add(mesh)
        meshes.push(mesh)
      }
      // 腰上的一圈平面（五线谱 / 黑胶唱片）
      const band = (mode, inner, outer) => {
        const material = new THREE.ShaderMaterial({
          uniforms: { uMode: { value: mode }, uInner: { value: inner }, uOuter: { value: outer }, uLightDir: shared.uLightDir, uDim: dim },
          vertexShader: shaders.RING_VERTEX,
          fragmentShader: shaders.RING_FRAGMENT,
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
        })
        materials.push(material)
        const mesh = new THREE.Mesh(featureGeometry.band, material)
        mesh.rotation.x = Math.PI / 2
        orbit.add(mesh)
      }
      // 腰上那一圈里 angle 处、离球心 radius、高出环面 lift 的位置，以及那里的径向和切线
      const onRing = (angle, radius, lift = 0) => {
        const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
        return {
          radial,
          tangent: new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)),
          position: radial.clone().multiplyScalar(radius).setY(lift),
        }
      }
      // 摆在 position：模型的 x、y 轴分别朝 axisX、axisY，再按 size 缩放
      const place = (position, axisX, axisY, size) => new THREE.Matrix4()
        .makeBasis(axisX, axisY, new THREE.Vector3().crossVectors(axisX, axisY))
        .scale(new THREE.Vector3(...size))
        .setPosition(position)
      // 立着长：底面在 base，朝 direction 长出去
      const standing = (base, direction, width, height, twist = 0) => new THREE.Matrix4().compose(
        base,
        new THREE.Quaternion().setFromUnitVectors(UP, direction).multiply(new THREE.Quaternion().setFromAxisAngle(UP, twist)),
        new THREE.Vector3(width, height, width)
      )
      // 随便朝一个方向翻着
      const tumbled = (position, size) => new THREE.Matrix4().compose(
        position,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(between(0, 6.28), between(0, 6.28), between(0, 6.28))),
        new THREE.Vector3(...size)
      )
      const randomDirection = () => {
        const y = between(-1, 1)
        const angle = between(0, Math.PI * 2)
        const ring = Math.sqrt(1 - y * y)
        return new THREE.Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring)
      }

      if (styleId === 'classical') {
        // 五线谱：五条线绕一圈，线上落着几个音符
        const inner = 1.4
        const outer = 1.9
        band(1, inner, outer)
        const heads = []
        const stems = []
        const count = 12
        for (let index = 0; index < count; index += 1) {
          const line = Math.floor(random() * 5)
          const spot = onRing((index / count) * Math.PI * 2 + between(-0.15, 0.15), inner + (0.1 + 0.2 * line) * (outer - inner))
          const outward = line < 3 ? 1 : -1
          heads.push({ matrix: place(spot.position, spot.tangent, spot.radial, [0.05, 0.036, 0.03]) })
          stems.push({
            matrix: place(
              spot.position.clone().addScaledVector(spot.tangent, 0.042 * outward),
              spot.tangent,
              spot.radial.clone().multiplyScalar(outward),
              [0.012, 0.17, 0.012]
            ),
          })
        }
        const ink = solid({ color: [0.96, 0.9, 0.76], emissive: [0.32, 0.29, 0.22], spec: 0.3, flat: false })
        scatter(orbit, featureGeometry.ball, ink, heads)
        scatter(orbit, featureGeometry.bar, ink, stems)
        orbitSpeed = 0.05
      } else if (styleId === 'jazz') {
        // 黑胶唱片：星球是中间那张标
        band(2, 1.14, 1.95)
      } else if (styleId === 'rock') {
        // 从一侧崩出去的碎石：越远越小、散得越开
        const angle = between(0, Math.PI * 2)
        const away = new THREE.Vector3(Math.cos(angle), between(0.15, 0.5), Math.sin(angle)).normalize()
        const sideA = new THREE.Vector3().crossVectors(away, UP).normalize()
        const sideB = new THREE.Vector3().crossVectors(away, sideA)
        const rocks = []
        for (let index = 0; index < 26; index += 1) {
          const far = Math.pow(random(), 0.8)
          const spread = 0.12 + far * 0.5
          const position = away.clone().multiplyScalar(1.02 + far)
            .addScaledVector(sideA, between(-spread, spread))
            .addScaledVector(sideB, between(-spread, spread))
          const size = (0.26 - far * 0.2) * between(0.6, 1.1)
          const shade = between(0.7, 1.2)
          rocks.push({
            matrix: tumbled(position, [size * between(0.7, 1.2), size * between(0.6, 1), size * between(0.7, 1.2)]),
            tint: [shade, shade * 0.95, shade * 0.92],
          })
        }
        scatter(node.mesh, featureGeometry.rock, solid({ color: [0.3, 0.27, 0.27], emissive: [0.05, 0.012, 0], spec: 0.15 }), rocks)
      } else if (styleId === 'electronic') {
        // 一圈频谱柱，朝外一伸一缩；正在播这张歌单时跳得更高
        const bars = []
        const count = 60
        for (let index = 0; index < count; index += 1) {
          const angle = (index / count) * Math.PI * 2
          const spot = onRing(angle, 1.36)
          const warm = 0.5 + 0.5 * Math.sin(angle * 2 + seed)
          bars.push({
            matrix: place(spot.position, spot.tangent, spot.radial, [0.034, 0.075, 0.03]),
            tint: [mix(0.2, 1, warm), mix(0.9, 0.32, warm), mix(1, 0.86, warm)],
          })
        }
        const neon = solid({ color: [0.03, 0.04, 0.06], emissive: [0.85, 0.85, 0.85], spec: 0 })
        pulse = neon.uniforms.uPulse
        pulse.value = 2.4
        scatter(orbit, featureGeometry.bar, neon, bars)
        orbitSpeed = 0.03
      } else if (styleId === 'folk') {
        // 十来棵比例夸张的大树，偶尔有一棵是秋天的颜色
        const trunks = []
        const lower = []
        const upper = []
        const planted = []
        for (let tries = 0; planted.length < 14 && tries < 120; tries += 1) {
          const direction = randomDirection()
          if (Math.abs(direction.y) > 0.9 || planted.some((other) => other.dot(direction) > 0.9)) continue
          planted.push(direction)
          const size = between(0.95, 1.4)
          const twist = between(0, 6.28)
          const shade = between(0.8, 1.15)
          const leaf = random() < 0.2 ? [0.78, 0.42, 0.16] : [0.18 * shade, 0.4 * shade, 0.18 * shade]
          const at = (height) => direction.clone().multiplyScalar(0.98 + height * size)
          trunks.push({ matrix: standing(at(0), direction, 0.02 * size, 0.08 * size), tint: [0.35, 0.24, 0.16] })
          lower.push({ matrix: standing(at(0.06), direction, 0.11 * size, 0.15 * size, twist), tint: leaf })
          upper.push({ matrix: standing(at(0.15), direction, 0.08 * size, 0.14 * size, twist + 0.4), tint: leaf })
        }
        const wood = solid({ color: [1, 1, 1], spec: 0.02 })
        scatter(node.mesh, featureGeometry.trunk, wood, trunks)
        scatter(node.mesh, featureGeometry.cone, wood, lower)
        scatter(node.mesh, featureGeometry.cone, wood, upper)
      } else if (styleId === 'ambient') {
        // 两极各立着一圈极光
        for (const side of [1, -1]) {
          const material = new THREE.ShaderMaterial({
            uniforms: { uTime: shared.uTime, uSeed: { value: seed + side * 3 }, uDim: dim },
            vertexShader: shaders.AURORA_VERTEX,
            fragmentShader: shaders.AURORA_FRAGMENT,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
          })
          materials.push(material)
          const curtain = new THREE.Mesh(featureGeometry.curtain, material)
          const latitude = between(0.82, 0.98)
          curtain.position.y = Math.sin(latitude) * side
          curtain.scale.set(Math.cos(latitude) * 1.02, 0.42 * side, Math.cos(latitude) * 1.02)
          curtain.frustumCulled = false
          node.group.add(curtain)
        }
      } else if (styleId === 'anime') {
        // 一圈飘着的花瓣
        const petals = []
        for (let index = 0; index < 64; index += 1) {
          const spot = onRing(between(0, Math.PI * 2), between(1.38, 1.9), between(-0.06, 0.06))
          const size = between(0.03, 0.06)
          const pale = random()
          petals.push({ matrix: tumbled(spot.position, [size, size * 0.62, 1]), tint: [1, 0.62 + 0.3 * pale, 0.74 + 0.2 * pale] })
        }
        scatter(orbit, featureGeometry.petal, solid({ color: [0.95, 0.95, 0.95], emissive: [0.22, 0.2, 0.21], spec: 0, flat: false, doubleSide: true }), petals)
        orbitSpeed = 0.07
      } else if (styleId === 'hiphop') {
        // 一条金链子：链环一个平着、一个立着，一环扣一环
        const links = []
        const count = 46
        for (let index = 0; index < count; index += 1) {
          const spot = onRing((index / count) * Math.PI * 2, 1.5)
          const axisY = index % 2 ? new THREE.Vector3().crossVectors(spot.tangent, spot.radial) : spot.radial
          links.push({ matrix: place(spot.position, spot.tangent, axisY, [0.125, 0.082, 0.1]) })
        }
        scatter(orbit, featureGeometry.link, solid({ color: [0.92, 0.68, 0.22], emissive: [0.12, 0.085, 0.02], spec: 0.9, flat: false }), links)
        orbitSpeed = 0.045
      } else if (styleId === 'pop') {
        // 一两颗小月亮
        const moons = []
        const count = random() < 0.5 ? 1 : 2
        for (let index = 0; index < count; index += 1) {
          const spot = onRing(between(0, Math.PI * 2), 1.75 + index * 0.45, between(-0.15, 0.15))
          const size = index ? 0.07 : 0.12
          moons.push({ matrix: new THREE.Matrix4().compose(spot.position, new THREE.Quaternion(), new THREE.Vector3(size, size, size)) })
        }
        scatter(orbit, featureGeometry.ball, solid({ color: [0.6, 0.6, 0.64], spec: 0.03, flat: false }), moons)
        orbitSpeed = 0.16
      } else if (styleId === 'ost') {
        // 几簇水晶：每簇一根高的，旁边岔出几根矮的；青到紫，自己微微发光
        const crystals = []
        for (let cluster = 0; cluster < 9; cluster += 1) {
          const center = randomDirection()
          const hue = random()
          const count = 3 + Math.floor(random() * 3)
          for (let index = 0; index < count; index += 1) {
            const lean = index ? center.clone().addScaledVector(randomDirection(), 0.45).normalize() : center
            const height = index ? between(0.12, 0.22) : between(0.26, 0.38)
            const shade = between(0.8, 1.15)
            crystals.push({
              matrix: standing(
                center.clone().multiplyScalar(0.96).addScaledVector(lean.clone().sub(center), 0.25),
                lean,
                height * between(0.28, 0.36),
                height,
                between(0, 1)
              ),
              tint: [mix(0.4, 0.72, hue) * shade, mix(0.88, 0.5, hue) * shade, mix(0.95, 1, hue) * shade],
            })
          }
        }
        scatter(node.mesh, featureGeometry.crystal, solid({ color: [0.62, 0.62, 0.68], emissive: [0.42, 0.42, 0.45], spec: 0.9 }), crystals)
      }

      return {
        materials,
        meshes,
        update(dt, playingHere) {
          if (orbitSpeed) orbit.rotation.y += dt * orbitSpeed
          if (pulse) pulse.value += ((playingHere ? 4.2 : 2.4) - pulse.value) * Math.min(1, dt * 3)
        },
      }
    }

    function createPlanet(node) {
      const styleId = node.style?.id || 'unknown'
      const hash = hashId(node.id)
      const seed = (hash % 997) / 9.97
      const randomA = ((hash >>> 8) % 1000) / 1000
      const randomB = ((hash >>> 18) % 1000) / 1000
      // 大气的颜色：风格色往冷白里兑一半，不那么艳
      const atmosphere = hexToVector(THREE, shaders.STYLE_COLORS[styleId] || shaders.STYLE_COLORS.unknown)
        .lerp(new THREE.Vector3(0.62, 0.74, 0.92), 0.5)
      const haloScale = styleId === 'unknown' ? 1.03 : HALO_SCALE

      const group = new THREE.Group()
      // 未知星球先不长风格的道具：收藏了才显形
      const ringed = !node.guest && RINGED_STYLES.has(styleId)
      group.rotation.set(ringed ? 0.28 + randomB * 0.3 : (randomB - 0.5) * 0.5, 0, (randomA - 0.5) * 0.9)

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uType: { value: shaders.STYLE_TYPES[styleId] || 0 },
          uSeed: { value: seed },
          uTime: shared.uTime,
          uOctaves: { value: 3 },
          uDetail: { value: 0 },
          uDim: { value: 1 },
          uLightDir: shared.uLightDir,
          uAtmo: { value: atmosphere },
          uStorms: { value: Array.from({ length: LANDMARK_LIMIT }, () => new THREE.Vector4()) },
        },
        vertexShader: shaders.PLANET_VERTEX,
        fragmentShader: shaders.PLANET_FRAGMENT,
      })
      const mesh = new THREE.Mesh(sphereGeometry, material)
      mesh.rotation.y = randomA * Math.PI * 2
      group.add(mesh)

      const haloMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: atmosphere },
          uLightDir: shared.uLightDir,
          uEdge: { value: Math.sqrt(1 - 1 / (haloScale * haloScale)) },
          uDim: material.uniforms.uDim,
        },
        vertexShader: shaders.HALO_VERTEX,
        fragmentShader: shaders.HALO_FRAGMENT,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
      const halo = new THREE.Mesh(sphereGeometry, haloMaterial)
      halo.scale.setScalar(haloScale)
      group.add(halo)

      scene.add(group)
      node.group = group
      node.mesh = mesh
      node.material = material
      node.halo = halo
      node.ringed = ringed
      node.features = buildFeatures(node, node.guest ? 'guest' : styleId, hash, seed, material.uniforms.uDim)
      node.disposables = [material, haloMaterial, ...node.features.materials]
      node.spin = (0.035 + randomB * 0.05) * (styleId === 'jazz' ? 1.8 : 1) * (randomA > 0.5 ? 1 : -1)
      node.spinFactor = 1
      node.dim = 1
      node.surfaceAlpha = 0
      node.surface = null
      node.spotLight = 0
      node.spotX = 0
      node.spotY = 0
      node.screen = { x: 0, y: 0, depth: 1, radius: 0 }
      node.worldQuaternion = new THREE.Quaternion()
      node.moons = null
      node.landmarks = null
      syncNodeMoons(node)
      syncLandmarks(node)
    }

    // ---------- 地貌 ----------
    // 每颗星球上最常听的几首歌，在自己的地点上长成地貌，听得越多越高（气态星球是风暴眼，越多越大）。
    // 长什么跟着星球走：岩浆星球是火山，沙漠星球是金字塔，城市星球是信号塔，白瓷星球是方尖碑，其余是山。

    const LANDMARK_STYLES = {
      rock: { kind: 'volcano', body: [0.15, 0.12, 0.11], cap: [1, 0.42, 0.1], glow: 1.15 },
      electronic: { kind: 'tower', body: [0.34, 0.4, 0.52], cap: [0.3, 0.9, 1], glow: 1 },
      folk: { kind: 'peak', body: [0.36, 0.33, 0.29], cap: [0.93, 0.95, 0.98], glow: 0 },
      pop: { kind: 'peak', body: [0.38, 0.35, 0.31], cap: [0.93, 0.95, 0.98], glow: 0 },
      ost: { kind: 'peak', body: [0.17, 0.16, 0.32], cap: [0.42, 0.88, 0.95], glow: 0.55 },
      unknown: { kind: 'peak', body: [0.34, 0.34, 0.35], cap: [0.52, 0.52, 0.54], glow: 0 },
      hiphop: { kind: 'pyramid', body: [0.7, 0.5, 0.33], cap: [0.95, 0.72, 0.25], glow: 0.3 },
      classical: { kind: 'obelisk', body: [0.9, 0.89, 0.86], cap: [0.92, 0.7, 0.28], glow: 0.3, ambient: 0.45 },
      jazz: { kind: 'storm' },
      ambient: { kind: 'storm' },
      anime: { kind: 'storm' },
    }
    const LANDMARK_BASE = 0.985

    function setLandmarks(next) {
      landmarkData = next instanceof Map ? next : new Map()
      for (const node of nodes.values()) syncLandmarks(node)
      requestFrame()
    }

    function disposeLandmarks(node) {
      const landmarks = node.landmarks
      if (!landmarks) return
      for (const mesh of landmarks.meshes) {
        node.mesh.remove(mesh)
        mesh.dispose()
      }
      for (const material of landmarks.materials) material.dispose()
      for (const storm of node.material.uniforms.uStorms.value) storm.set(0, 0, 0, 0)
      node.landmarks = null
    }

    function syncLandmarks(node) {
      const styleId = node.style?.id || 'unknown'
      const style = LANDMARK_STYLES[styleId] || LANDMARK_STYLES.unknown
      const surface = getSurface(node)
      const total = surface.tracks.length
      const entries = []
      for (const entry of (node.guest ? [] : landmarkData.get(node.id) || [])) {
        const index = surface.indexById.get(entry.trackId)
        if (index !== undefined && entries.length < LANDMARK_LIMIT) entries.push({ index, level: clamp(entry.level, 0, 1) })
      }
      const key = `${total}|${entries.map((entry) => `${entry.index}:${entry.level.toFixed(2)}`).join(',')}`
      if (node.landmarks && node.landmarks.key === key) return
      disposeLandmarks(node)
      // 地点的白点要跟着挪到山顶上
      disposeSpots(node.id)
      const landmarks = { key, meshes: [], materials: [], lifts: new Map(), order: entries.map((entry) => entry.index) }
      node.landmarks = landmarks
      if (!entries.length) return

      if (style.kind === 'storm') {
        entries.forEach((entry, order) => {
          const point = layout.surfacePoint(entry.index, total)
          node.material.uniforms.uStorms.value[order].set(point.x, point.y, point.z, 0.085 + 0.1 * entry.level)
        })
        return
      }

      const random = createRandom(hashId(node.id) ^ 0x51ed270b)
      const between = (min, max) => min + (max - min) * random()
      const spacing = layout.surfaceSpacing(total)
      const bodies = []
      const caps = []
      const direction = new THREE.Vector3()
      const side = new THREE.Vector3()
      const lean = new THREE.Vector3()
      // 底面在球面上 direction 方向、离球心 from 处，朝外长
      const standing = (from, width, height, twist, tint) => ({
        matrix: new THREE.Matrix4().compose(
          direction.clone().multiplyScalar(from),
          new THREE.Quaternion().setFromUnitVectors(UP, direction).multiply(new THREE.Quaternion().setFromAxisAngle(UP, twist)),
          new THREE.Vector3(width, height, width)
        ),
        tint,
      })
      let bodyGeometry = featureGeometry.cone
      let capGeometry = featureGeometry.cone
      for (const entry of entries) {
        const point = layout.surfacePoint(entry.index, total)
        direction.set(point.x, point.y, point.z)
        const height = 0.07 + 0.13 * entry.level
        const twist = between(0, 6.28)
        const shade = between(0.9, 1.1)
        const body = style.body.map((value) => value * shade)
        let top = height
        if (style.kind === 'volcano') {
          bodyGeometry = featureGeometry.mesa
          capGeometry = featureGeometry.mesa
          const width = Math.min(height * 1.05, Math.max(0.07, spacing * 1.4))
          top = height * 0.8
          bodies.push(standing(LANDMARK_BASE, width, top, twist, body))
          // 火山口里的岩浆
          caps.push(standing(LANDMARK_BASE + top - 0.004, width * 0.4, 0.012, twist, style.cap))
        } else if (style.kind === 'pyramid') {
          bodyGeometry = featureGeometry.pyramid
          capGeometry = featureGeometry.pyramid
          const width = height * 0.95
          bodies.push(standing(LANDMARK_BASE, width, height, twist, body))
          // 金顶
          caps.push(standing(LANDMARK_BASE + height * 0.72, width * 0.3, height * 0.3, twist, style.cap))
        } else if (style.kind === 'obelisk') {
          // 方尖碑：一根方柱，顶上一个金色的尖
          bodyGeometry = featureGeometry.bar
          capGeometry = featureGeometry.pyramid
          top = height * 1.35
          const width = top * 0.26
          bodies.push(standing(LANDMARK_BASE, width * 1.7, top * 0.07, twist, body))
          bodies.push(standing(LANDMARK_BASE, width, top * 0.84, twist, body))
          caps.push(standing(LANDMARK_BASE + top * 0.84, width * 0.72, top * 0.16, twist + Math.PI / 4, style.cap))
        } else if (style.kind === 'tower') {
          bodyGeometry = featureGeometry.bar
          capGeometry = featureGeometry.bar
          top = height * 1.5
          bodies.push(standing(LANDMARK_BASE, 0.07, top * 0.14, twist, body))
          bodies.push(standing(LANDMARK_BASE, 0.034, top, twist, body))
          // 塔身上两道灯、塔顶一盏
          caps.push(standing(LANDMARK_BASE + top * 0.45, 0.042, 0.01, twist, style.cap))
          caps.push(standing(LANDMARK_BASE + top * 0.72, 0.042, 0.01, twist, style.cap))
          caps.push(standing(LANDMARK_BASE + top, 0.046, 0.03, twist, style.cap))
          top += 0.03
        } else {
          // 山：一座主峰带两座矮一点的副峰，主峰顶上是雪（原声星球是发光的矿脉）
          const width = Math.min(height * 0.85, Math.max(0.06, spacing * 1.3))
          bodies.push(standing(LANDMARK_BASE, width, height, twist, body))
          caps.push(standing(LANDMARK_BASE + height * 0.6, width * 0.43, height * 0.42, twist, style.cap))
          side.crossVectors(direction, Math.abs(direction.y) > 0.9 ? lean.set(1, 0, 0) : UP).normalize().applyAxisAngle(direction, twist)
          const main = direction.clone()
          for (const turn of [1, -1]) {
            direction.copy(main).addScaledVector(side, turn * width * between(0.6, 0.85)).normalize()
            const scale = between(0.5, 0.72)
            bodies.push(standing(LANDMARK_BASE, width * scale * 1.05, height * scale, twist + turn, body.map((value) => value * 0.92)))
          }
          direction.copy(main)
        }
        landmarks.lifts.set(entry.index, LANDMARK_BASE + top + 0.012)
      }

      const solid = (glow) => {
        const material = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Vector3(1, 1, 1) },
            uEmissive: { value: new THREE.Vector3(glow, glow, glow) },
            uSpec: { value: 0.08 },
            uFlat: { value: 1 },
            uPulse: { value: 0 },
            uSeed: { value: 0 },
            uTime: shared.uTime,
            uLightDir: shared.uLightDir,
            uDim: node.material.uniforms.uDim,
          },
          vertexShader: shaders.FEATURE_VERTEX,
          fragmentShader: shaders.FEATURE_FRAGMENT,
        })
        landmarks.materials.push(material)
        return material
      }
      for (const [geometry, material, items] of [[bodyGeometry, solid(style.ambient || 0.08), bodies], [capGeometry, solid(Math.max(style.glow, 0.08)), caps]]) {
        const mesh = new THREE.InstancedMesh(geometry, material, items.length)
        items.forEach((item, index) => {
          mesh.setMatrixAt(index, item.matrix)
          mesh.setColorAt(index, featureColor.setRGB(...item.tint))
        })
        mesh.frustumCulled = false
        node.mesh.add(mesh)
        landmarks.meshes.push(mesh)
      }
    }

    // 第 index 首歌的地点离球心多远（星球半径为 1）：长了地貌的在顶上
    const spotLift = (node, index, fallback) => (node.landmarks && node.landmarks.lifts.get(index)) || fallback

    // ---------- 卫星 ----------
    // 绕着星球转的小卫星 = 跟这张歌单相似、但还没收进来的歌。
    // 轨道面接近水平、不跟着星球歪：飞到星球跟前时它们在星球左右两侧转，不会转出画面，也不会穿过星球腰上的环。

    function setMoons(next) {
      moonData = next instanceof Map ? next : new Map()
      for (const node of nodes.values()) syncNodeMoons(node)
      if (hoverMoon && !findMoon(hoverMoon.playlistId, hoverMoon.trackId)) hoverMoon = null
      requestFrame()
    }

    function findMoon(playlistId, trackId) {
      const node = nodes.get(playlistId)
      const item = node && node.moons ? node.moons.items.find((moon) => moon.track.id === trackId) : null
      return item ? { node, item } : null
    }

    function disposeMoons(node) {
      if (!node.moons) return
      scene.remove(node.moons.mesh)
      node.moons.mesh.dispose()
      node.moons.material.dispose()
      node.moons = null
    }

    function syncNodeMoons(node) {
      const tracks = node.guest ? [] : (moonData.get(node.id) || [])
      const key = tracks.map((track) => track.id).join(',')
      if (node.moons && node.moons.key === key) {
        node.moons.items.forEach((item, index) => { item.track = tracks[index] })
        return
      }
      disposeMoons(node)
      if (!tracks.length) return

      const random = createRandom(hashId(node.id) ^ 0x9e3779b9)
      const between = (min, max) => min + (max - min) * random()
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Vector3(0.6, 0.6, 0.64) },
          uEmissive: { value: new THREE.Vector3(0, 0, 0) },
          uSpec: { value: 0.03 },
          uFlat: { value: 0 },
          uPulse: { value: 0 },
          uSeed: { value: 0 },
          uTime: shared.uTime,
          uLightDir: shared.uLightDir,
          uDim: node.material.uniforms.uDim,
        },
        vertexShader: shaders.FEATURE_VERTEX,
        fragmentShader: shaders.FEATURE_FRAGMENT,
      })
      const mesh = new THREE.InstancedMesh(featureGeometry.ball, material, tracks.length)
      mesh.frustumCulled = false
      const tiltX = between(-0.3, 0.3)
      const tiltZ = between(-0.3, 0.3)
      const turn = random() < 0.5 ? 1 : -1
      const items = tracks.map((track, index) => {
        const orbit = tracks.length > 1
          ? MOON_ORBIT_INNER + ((MOON_ORBIT_OUTER - MOON_ORBIT_INNER) * index) / (tracks.length - 1)
          : (MOON_ORBIT_INNER + MOON_ORBIT_OUTER) / 2
        const shade = between(0.82, 1.12)
        mesh.setColorAt(index, featureColor.setRGB(shade, shade * 0.98, shade * 0.95))
        return {
          track,
          orbit,
          phase: (index / tracks.length) * Math.PI * 2 + between(-0.7, 0.7),
          // 外圈的转得慢
          speed: (0.17 * turn) / Math.pow(orbit / MOON_ORBIT_INNER, 1.5),
          size: 0.06 * between(0.85, 1.2),
          basis: new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX + between(-0.1, 0.1), 0, tiltZ + between(-0.1, 0.1))),
          local: new THREE.Vector3(),
          world: new THREE.Vector3(),
          worldRadius: 0,
          crossing: 1,
          screen: { x: 0, y: 0, depth: 0, radius: 0 },
        }
      })
      scene.add(mesh)
      node.moons = { key, mesh, material, items, angle: 0, hold: 1 }
    }

    function updateMoons(node, dt) {
      const moons = node.moons
      const scale = node.r * (0.3 + 0.7 * node.appear)
      moons.mesh.position.set(node.cx, node.cy, node.cz)
      moons.mesh.scale.setScalar(scale)
      // 凑近了转慢一点；鼠标指着其中一颗时全停下，好点
      const holdTarget = hoverMoon && hoverMoon.playlistId === node.id ? 0 : 0.35 + 0.65 * node.spinFactor
      moons.hold += (holdTarget - moons.hold) * Math.min(1, dt * 6)
      moons.angle += dt * moons.hold
      const depth = Math.max(node.screen.depth, camera.near)
      const minSize = (MOON_MIN_PX * uiScale * worldPerPixel(depth)) / scale
      moons.items.forEach((item, index) => {
        const angle = item.phase + moons.angle * item.speed
        item.local.set(Math.cos(angle) * item.orbit, 0, Math.sin(angle) * item.orbit).applyQuaternion(item.basis)
        item.world.copy(item.local).multiplyScalar(scale).add(moons.mesh.position)
        projectPoint(item.world, item.screen)
        // 转到星球和镜头中间时会像个黑球糊在星球脸上：滑进星球轮廓就缩没，滑出去再长回来
        const crossing = item.screen.depth < node.screen.depth
          ? smoothstep(0.92, 1.18, Math.hypot(item.screen.x - node.screen.x, item.screen.y - node.screen.y) / Math.max(node.screen.radius, 1))
          : 1
        item.crossing = crossing
        const size = Math.max(Math.max(item.size, minSize) * crossing, 1e-4)
        moons.mesh.setMatrixAt(index, m1.makeScale(size, size, size).setPosition(item.local))
        item.worldRadius = size * scale
        item.screen.radius = item.screen.depth > camera.near ? item.worldRadius / worldPerPixel(item.screen.depth) : 0
      })
      moons.mesh.instanceMatrix.needsUpdate = true
    }

    // 这颗卫星是不是被哪颗更靠前的星球（包括它自己绕的那颗）挡住了
    function isMoonHidden(item) {
      const { x, y, depth } = item.screen
      if (depth <= camera.near || item.crossing < 0.5) return true
      for (const other of nodes.values()) {
        if (other.screen.depth <= camera.near || other.screen.depth >= depth) continue
        if (Math.hypot(other.screen.x - x, other.screen.y - y) < other.screen.radius) return true
      }
      return false
    }

    function pickMoon(clientX, clientY) {
      const { x, y } = toLocal(clientX, clientY)
      let best = null
      let bestDistance = Infinity
      for (const node of nodes.values()) {
        if (!node.moons || node.screen.depth <= camera.near || node.screen.radius < MOON_PICK_MIN_RADIUS) continue
        if (Math.hypot(node.screen.x - x, node.screen.y - y) > node.screen.radius * (MOON_ORBIT_OUTER + 0.5) + 24) continue
        for (const item of node.moons.items) {
          const distance = Math.hypot(item.screen.x - x, item.screen.y - y)
          if (distance > Math.max(item.screen.radius, 5 * uiScale) + 4 || distance >= bestDistance) continue
          if (isMoonHidden(item)) continue
          best = { playlistId: node.id, trackId: item.track.id }
          bestDistance = distance
        }
      }
      return best
    }

    function disposePlanet(node) {
      disposeSpots(node.id)
      disposeMoons(node)
      if (node.mesh && node.material) disposeLandmarks(node)
      if (node.group) scene.remove(node.group)
      for (const mesh of node.features?.meshes || []) mesh.dispose()
      for (const material of node.disposables || []) material.dispose()
    }

    function setData(galaxy, { animate = true } = {}) {
      const firstData = nodes.size === 0
      const spread = firstData && animate ? 0.12 : 1
      const seen = new Set()
      for (const item of galaxy.nodes || []) {
        seen.add(item.id)
        const existing = nodes.get(item.id)
        if (
          existing
          && (existing.style?.id || 'unknown') === (item.style?.id || 'unknown')
          && Boolean(existing.guest) === Boolean(item.guest)
        ) {
          Object.assign(existing, item, {
            sx: existing.cx,
            sy: existing.cy,
            sz: existing.cz,
            tx: item.x,
            ty: item.y,
            tz: item.z,
            fromAppear: existing.appear,
            surface: null,
          })
          continue
        }
        // 第一次打开时所有星球从中心散开；之后新加的歌单在原地长出来
        const start = existing
          ? { x: existing.cx, y: existing.cy, z: existing.cz }
          : { x: item.x * spread, y: item.y * spread, z: item.z * spread }
        if (existing) disposePlanet(existing)
        const node = {
          ...item,
          sx: start.x,
          sy: start.y,
          sz: start.z,
          cx: animate ? start.x : item.x,
          cy: animate ? start.y : item.y,
          cz: animate ? start.z : item.z,
          tx: item.x,
          ty: item.y,
          tz: item.z,
          appear: animate ? 0 : 1,
          fromAppear: animate ? 0 : 1,
        }
        createPlanet(node)
        nodes.set(item.id, node)
      }
      for (const [id, node] of [...nodes]) {
        if (seen.has(id)) continue
        disposePlanet(node)
        nodes.delete(id)
      }
      for (const id of [...spotCache.keys()]) disposeSpots(id)
      for (const node of nodes.values()) syncLandmarks(node)
      order = [...nodes.values()].sort((left, right) => right.r - left.r)
      links = (galaxy.links || []).filter((link) => nodes.has(link.a) && nodes.has(link.b))
      if (hoverId !== null && !nodes.has(hoverId)) setHover(null)
      hoverSpot = null
      if (hoverMoon && !findMoon(hoverMoon.playlistId, hoverMoon.trackId)) hoverMoon = null

      if (animate) {
        moveAnimation = { start: performance.now() }
      } else {
        moveAnimation = null
        for (const node of nodes.values()) {
          node.cx = node.tx
          node.cy = node.ty
          node.cz = node.tz
          node.appear = 1
        }
      }
      rebuildLinkLines()
      fitDistance = getFitCamera(DEFAULT_YAW, DEFAULT_PITCH).distance
      if (!cameraTouched) fit({ animate: animate && !firstData })
      requestFrame()
    }

    function rebuildLinkLines() {
      const positions = new Float32Array(links.length * 6)
      const colors = new Float32Array(links.length * 6)
      links.forEach((link, index) => {
        const brightness = 0.12 + Math.min(1, link.score) * 0.5
        colors.fill(brightness, index * 6, index * 6 + 6)
      })
      linkLines.geometry.dispose()
      linkLines.geometry = new THREE.BufferGeometry()
      linkLines.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      linkLines.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      updateLinkPositions()
    }

    function updateLinkPositions() {
      const attribute = linkLines.geometry.getAttribute('position')
      if (!attribute) return
      links.forEach((link, index) => {
        const a = nodes.get(link.a)
        const b = nodes.get(link.b)
        attribute.setXYZ(index * 2, a.cx, a.cy, a.cz)
        attribute.setXYZ(index * 2 + 1, b.cx, b.cy, b.cz)
      })
      attribute.needsUpdate = true
      linkHighlightKey = ''
    }

    // 鼠标指着的星球、镜头盯着的星球：把它和最像的几颗之间的线提亮
    function updateFocusLines() {
      const centers = [...new Set([hoverId, enteredId].filter((id) => id !== null && nodes.has(id)))]
      const key = `${centers.join('|')}#${nodes.size}`
      if (key === linkHighlightKey) return
      linkHighlightKey = key
      const points = []
      for (const id of centers) {
        const center = nodes.get(id)
        for (const neighbor of center.neighbors || []) {
          const other = nodes.get(neighbor.id)
          if (other) points.push(center.cx, center.cy, center.cz, other.cx, other.cy, other.cz)
        }
      }
      focusLines.geometry.dispose()
      focusLines.geometry = new THREE.BufferGeometry()
      focusLines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3))
    }

    // 地点那粒白点的半径（屏幕像素），跟着地点之间的间隔走
    const spotCoreRadius = (spacing) => clamp(spacing * 0.055, 1.6, 2.4 * uiScale)

    function getSurface(node) {
      let surface = node.surface
      if (!surface) {
        const tracks = (options.getTracks ? options.getTracks(node.id) : null) || []
        surface = { tracks, indexById: new Map(tracks.map((track, index) => [track.id, index])) }
        node.surface = surface
      }
      return surface
    }

    // 第 index 首歌在星球上的方向（世界坐标里的单位向量，跟着星球自转）
    function getSpotDirection(node, index, out) {
      const point = layout.surfacePoint(index, getSurface(node).tracks.length)
      node.mesh.getWorldQuaternion(q1)
      return out.set(point.x, point.y, point.z).applyQuaternion(q1)
    }

    function ensureSpots(node) {
      let spots = spotCache.get(node.id)
      if (spots) return spots
      const surface = getSurface(node)
      const total = surface.tracks.length
      if (!total) return null
      const positions = new Float32Array(total * 3)
      for (let index = 0; index < total; index += 1) {
        const point = layout.surfacePoint(index, total)
        const lift = spotLift(node, index, 1.006)
        positions[index * 3] = point.x * lift
        positions[index * 3 + 1] = point.y * lift
        positions[index * 3 + 2] = point.z * lift
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uSize: { value: 6 },
          uOpacity: { value: 0 },
          uBase: { value: 0 },
          uLight: { value: 0 },
          uReach: { value: 0.1 },
          uAspect: { value: 1 },
          uPointer: { value: new THREE.Vector2(9, 9) },
        },
        vertexShader: shaders.SPOT_VERTEX,
        fragmentShader: shaders.SPOT_FRAGMENT,
        transparent: true,
        depthWrite: false,
      })
      spots = new THREE.Points(geometry, material)
      spots.frustumCulled = false
      node.mesh.add(spots)
      spotCache.set(node.id, spots)
      if (spotCache.size > SPOT_CACHE_LIMIT) {
        for (const id of spotCache.keys()) {
          const other = nodes.get(id)
          if (id !== node.id && (!other || other.surfaceAlpha <= 0)) {
            disposeSpots(id)
            break
          }
        }
      }
      return spots
    }

    function disposeSpots(id) {
      const spots = spotCache.get(id)
      if (!spots) return
      if (spots.parent) spots.parent.remove(spots)
      spots.geometry.dispose()
      spots.material.dispose()
      spotCache.delete(id)
    }

    function setHighlight(ids) {
      highlightIds = ids || null
      requestFrame()
    }

    function refreshTheme() {
      uiScale = readUiScale()
      fontFamily = getComputedStyle(document.body).fontFamily || 'sans-serif'
      labelCache.clear()
      requestFrame()
    }

    function getFocusSet() {
      if (hoverId !== null && nodes.has(hoverId)) {
        const focus = new Set([hoverId])
        for (const neighbor of nodes.get(hoverId).neighbors || []) focus.add(neighbor.id)
        return focus
      }
      return highlightIds
    }

    // ---------- 飞船 ----------

    function setPlayback(next) {
      const previous = playback
      playback = {
        playlistId: next?.playlistId ?? null,
        trackId: next?.trackId ?? null,
        upcoming: Array.isArray(next?.upcoming) ? next.upcoming : [],
        playing: Boolean(next?.playing),
      }
      const node = nodes.get(playback.playlistId)
      const moved = previous.playlistId !== playback.playlistId || previous.trackId !== playback.trackId
      const wasVisible = ship.visible
      if (!node) {
        ship.visible = false
        ship.flight = null
        requestFrame()
        return
      }
      if (!wasVisible) {
        ship.visible = true
        ship.flight = null
        ship.snap = true
      }
      if (moved) {
        const changedPlanet = previous.playlistId !== playback.playlistId
        let follow = false
        if (wasVisible && changedPlanet && enteredId !== null && enteredId === previous.playlistId) {
          // 镜头正盯着飞船起飞的那颗星球：跟着一起飞过去
          follow = enterPlanet(playback.playlistId, { duration: SHIP_FLIGHT_MS })
        } else if (enteredId === playback.playlistId && !pointer) {
          // 正看着这颗星球：要播的那首歌在背面或者贴着边，就把星球转过来
          const index = getSurface(node).indexById.get(playback.trackId)
          if (index !== undefined) {
            getSpotDirection(node, index, v2)
            orbitDirection(cam.yaw, cam.pitch, v3)
            if (v2.dot(v3) < 0.62) faceSpot(node.id, playback.trackId)
          }
        }
        if (wasVisible) {
          ship.flight = {
            kind: changedPlanet ? 'flight' : 'hop',
            from: ship.pos.clone(),
            // 起飞那一刻船头和船腹朝哪：飞的过程中从这里慢慢转到飞行方向，再转到落地姿势
            fromForward: new THREE.Vector3(0, 0, 1).applyQuaternion(ship.group.quaternion),
            fromUp: new THREE.Vector3(0, 1, 0).applyQuaternion(ship.group.quaternion),
            start: performance.now(),
            duration: changedPlanet ? SHIP_FLIGHT_MS : SHIP_HOP_MS,
            camera: follow ? cameraAnimation : null,
            progress: 0,
          }
        }
      }
      requestFrame()
    }

    const shipTarget = { pos: new THREE.Vector3(), up: new THREE.Vector3(), forward: new THREE.Vector3(), size: 1, node: null }
    const shipArcUp = new THREE.Vector3()
    const shipFlightDir = new THREE.Vector3()
    const shipForward = new THREE.Vector3()
    const shipUpBlend = new THREE.Vector3()
    const smoothstep = (edge0, edge1, value) => {
      const t = clamp01((value - edge0) / (edge1 - edge0))
      return t * t * (3 - 2 * t)
    }

    // 飞船该在哪：拉远时绕着星球转，推近后停在正在播的那首歌上空、船头对着下一站
    function computeShipTarget() {
      const node = nodes.get(playback.playlistId)
      if (!node) return null
      const center = v1.set(node.cx, node.cy, node.cz)
      const shipSize = SHIP_PX * uiScale * worldPerPixel(Math.max(node.screen.depth, camera.near))
      const axisA = v2.set(1, 0, 0).applyQuaternion(node.group.quaternion)
      const axisB = v3.set(0, 1, 0).applyQuaternion(node.group.quaternion)
      const cos = Math.cos(ship.orbitAngle)
      const sin = Math.sin(ship.orbitAngle)
      const orbitRadius = node.r * 1.3 + shipSize * 1.2

      shipTarget.up.copy(axisA).multiplyScalar(cos).addScaledVector(axisB, sin)
      shipTarget.forward.copy(axisA).multiplyScalar(-sin).addScaledVector(axisB, cos)
      shipTarget.pos.copy(center).addScaledVector(shipTarget.up, orbitRadius)

      const surface = getSurface(node)
      const index = surface.indexById.get(playback.trackId)
      const blend = index === undefined ? 0 : node.surfaceAlpha
      const moon = index === undefined && node.moons
        ? node.moons.items.find((item) => item.track.id === playback.trackId)
        : null
      if (moon) {
        // 正在试听一颗卫星：飞船停在它背着星球的那一侧，跟着它一起转
        const outward = v2.copy(moon.world).sub(center).normalize()
        shipTarget.pos.copy(moon.world).addScaledVector(outward, moon.worldRadius + shipSize * 0.75)
        shipTarget.up.copy(outward)
        shipTarget.forward.addScaledVector(outward, -shipTarget.forward.dot(outward))
        if (shipTarget.forward.lengthSq() < 1e-6) shipTarget.forward.copy(camRight)
        shipTarget.forward.normalize()
      } else if (blend > 0) {
        const spot = getSpotDirection(node, index, v2)
        v3.copy(center).addScaledVector(spot, node.r * 1.03 + shipSize * 0.6)
        shipTarget.pos.lerp(v3, blend)
        if (blend > 0.5) {
          shipTarget.up.copy(spot)
          const nextIndex = surface.indexById.get(playback.upcoming[0])
          if (nextIndex !== undefined && nextIndex !== index) {
            getSpotDirection(node, nextIndex, v3)
            v3.addScaledVector(spot, -v3.dot(spot))
            if (v3.lengthSq() > 1e-6) shipTarget.forward.copy(v3.normalize())
          } else {
            shipTarget.forward.addScaledVector(spot, -shipTarget.forward.dot(spot)).normalize()
          }
        }
      }
      shipTarget.size = shipSize
      shipTarget.node = node
      return shipTarget
    }

    function updateShip(now, dt) {
      if (!ship.visible) {
        ship.group.visible = false
        trail.visible = false
        return false
      }
      if (playback.playing) ship.orbitAngle += dt * 0.55
      const target = computeShipTarget()
      if (!target) {
        ship.visible = false
        ship.group.visible = false
        trail.visible = false
        return false
      }

      const previousPos = v4.copy(ship.pos)
      let forward = target.forward
      let flightUp = null
      if (ship.flight && !ship.snap) {
        const flight = ship.flight
        let progress = (now - flight.start) / flight.duration
        let eased = easeInOut(progress)
        if (flight.camera) {
          if (flight.camera === cameraAnimation) {
            eased = cameraAnimation.progress
            progress = Math.min(progress, 0.99)
          } else {
            // 镜头已经到了（或者被用户拖走了）：飞船从当前进度接着飞完，不往回跳
            eased = Math.max(eased, flight.progress)
          }
        }
        flight.progress = eased

        if (flight.kind === 'hop') {
          // 同一颗星球上换地点：贴着球面走一段弧线，中途抬高一点
          const node = target.node
          const center = v1.set(node.cx, node.cy, node.cz)
          const a = v2.copy(flight.from).sub(center)
          const b = v3.copy(target.pos).sub(center)
          const radiusA = a.length()
          const radiusB = b.length()
          a.normalize()
          b.normalize()
          const angle = Math.acos(clamp(a.dot(b), -1, 1))
          if (angle > 1e-4) {
            const sinAngle = Math.sin(angle)
            a.multiplyScalar(Math.sin((1 - eased) * angle) / sinAngle).addScaledVector(b, Math.sin(eased * angle) / sinAngle)
          }
          const lift = node.r * 0.16 * Math.sin(Math.PI * eased) * node.surfaceAlpha * Math.min(1, angle * 2)
          ship.pos.copy(center).addScaledVector(a.normalize(), radiusA + (radiusB - radiusA) * eased + lift)
          if (previousPos.distanceToSquared(ship.pos) > 1e-10) {
            forward = v2.copy(ship.pos).sub(previousPos).normalize()
          }
        } else {
          // 星球之间：起点到终点的连线上再抬出一道弧，不是贴着直线硬飞
          const dist = flight.from.distanceTo(target.pos)
          ship.pos.lerpVectors(flight.from, target.pos, eased)
          shipArcUp.copy(flight.fromUp).add(target.up).normalize()
          ship.pos.addScaledVector(shipArcUp, dist * 0.14 * Math.sin(Math.PI * eased))

          // 姿态分三段：起飞朝向 → 朝着目的地 → 落地姿势，每段都是渐变，不会突然一拧
          shipFlightDir.copy(target.pos).sub(ship.pos)
          if (shipFlightDir.lengthSq() < 1e-8) shipFlightDir.copy(target.forward)
          shipFlightDir.normalize()
          shipForward.copy(flight.fromForward)
            .lerp(shipFlightDir, smoothstep(0, 0.25, eased))
            .lerp(target.forward, smoothstep(0.72, 1, eased))
          if (shipForward.lengthSq() < 1e-8) shipForward.copy(shipFlightDir)
          forward = shipForward.normalize()
          flightUp = shipUpBlend.copy(flight.fromUp).lerp(target.up, smoothstep(0.1, 0.9, eased)).normalize()
        }

        if (progress >= 1) ship.flight = null
      } else {
        ship.pos.copy(target.pos)
      }

      // 船头朝前，船腹朝星球
      const shipUp = flightUp || target.up
      const axisZ = v1.copy(forward)
      const axisY = v3.copy(shipUp).addScaledVector(axisZ, -shipUp.dot(axisZ))
      if (axisY.lengthSq() < 1e-6) axisY.set(0, 1, 0)
      axisY.normalize()
      const axisX = v2.crossVectors(axisY, axisZ).normalize()
      q1.setFromRotationMatrix(m1.makeBasis(axisX, axisY, axisZ))
      if (ship.snap) ship.group.quaternion.copy(q1)
      else ship.group.quaternion.slerp(q1, Math.min(1, dt * 9))
      ship.snap = false

      ship.group.position.copy(ship.pos)
      ship.group.scale.setScalar(target.size)
      ship.group.visible = true
      ship.glow.material.opacity = playback.playing ? 0.75 + 0.25 * Math.sin(now * 0.012) : 0
      shipLight.position.copy(camera.position).addScaledVector(camUp, cam.distance * 0.6).addScaledVector(camRight, -cam.distance * 0.5)
      shipLight.target.position.copy(ship.pos)

      const flying = ship.flight && ship.flight.kind === 'flight'
      trail.visible = Boolean(flying)
      if (flying) {
        // 尾迹是飞船最近走过的一串点，跟着弧线弯，不是一条直线
        trailPoints.push(ship.pos.x, ship.pos.y, ship.pos.z)
        if (trailPoints.length > TRAIL_POINTS * 3) trailPoints.splice(0, 3)
        const attribute = trail.geometry.getAttribute('position')
        const count = trailPoints.length / 3
        for (let index = 0; index < count; index += 1) {
          attribute.setXYZ(index, trailPoints[index * 3], trailPoints[index * 3 + 1], trailPoints[index * 3 + 2])
        }
        attribute.needsUpdate = true
        trail.geometry.setDrawRange(0, count)
        trail.material.opacity = 0.75 * (1 - clamp01(ship.flight.progress))
      } else if (trailPoints.length) {
        trailPoints.length = 0
      }
      // 火焰：播放时一抖一抖，飞行时拉长
      const flame = ship.group.userData.flame
      if (flame) {
        const boost = flying ? 1.7 : 1
        const length = playback.playing ? boost * (0.85 + 0.15 * Math.sin(now * 0.05)) : 0.001
        flame.scale.set(1, length, 1)
        flame.position.z = -0.85 - 0.35 * length
      }
      return Boolean(ship.flight)
    }

    // ---------- 每一帧 ----------

    function requestFrame() {
      if (destroyed || frameHandle) return
      frameHandle = window.requestAnimationFrame(frame)
    }

    function frame(now) {
      frameHandle = 0
      if (destroyed) return
      // 没人在拖、镜头和飞船也没在飞：每秒画 30 帧就够了（星球慢慢自转），省显卡
      // 鼠标刚动过、照亮的那一小片还在亮起或熄灭：也全速画，光要跟手
      const busy = pointer || moveAnimation || cameraAnimation || ship.flight
        || spotTransition || now - lastPointerMoveTime < POINTER_ACTIVE_MS
      // 窗口切到后台（还看得见但没在用）：再降到每秒 10 帧
      const idleGap = document.hasFocus() ? IDLE_FRAME_MS : BACKGROUND_FRAME_MS
      if (!busy && lastFrameTime && now - lastFrameTime < idleGap) {
        requestFrame()
        return
      }
      const dt = lastFrameTime ? Math.min(0.1, (now - lastFrameTime) / 1000) : 0.016
      lastFrameTime = now
      shared.uTime.value = (now / 1000) % 10000

      if (moveAnimation) {
        const progress = (now - moveAnimation.start) / MOVE_MS
        const eased = easeOut(progress)
        for (const node of nodes.values()) {
          node.cx = node.sx + (node.tx - node.sx) * eased
          node.cy = node.sy + (node.ty - node.sy) * eased
          node.cz = node.sz + (node.tz - node.sz) * eased
          node.appear = node.fromAppear + (1 - node.fromAppear) * eased
        }
        if (progress >= 1) moveAnimation = null
        updateLinkPositions()
      }

      const cameraWasMoving = Boolean(cameraAnimation)
      updateCameraAnimation(now)
      applyCamera()
      stars.position.copy(camera.position)
      // 光从镜头的左侧偏上打过来：转到哪个角度，星球都是左边亮、右下一弯是暗的
      shared.uLightDir.value.copy(camera.position).sub(cam.target).normalize()
        .addScaledVector(camRight, -1.25).addScaledVector(camUp, 0.55).normalize()

      const focus = getFocusSet()
      let spotFading = false
      for (const node of nodes.values()) {
        node.group.position.set(node.cx, node.cy, node.cz)
        node.group.scale.setScalar(node.r * (0.3 + 0.7 * node.appear))
        node.halo.visible = camera.position.distanceToSquared(node.group.position) > (node.r * 1.25) ** 2
        projectPoint(node.group.position, node.screen)
        node.screen.radius = node.screen.depth > camera.near ? node.r / worldPerPixel(node.screen.depth) : 0
        node.surfaceAlpha = smoothstep(SURFACE_START, SURFACE_FULL, node.screen.radius)
        // 凑近了星球就停转，方便看清地点、点歌
        const spinTarget = 1 - smoothstep(0.1, 0.9, node.surfaceAlpha)
        node.spinFactor += (spinTarget - node.spinFactor) * Math.min(1, dt * 6)
        node.mesh.rotation.y += node.spin * dt * node.spinFactor
        node.features.update(dt, playback.playing && playback.playlistId === node.id)
        const dimTarget = !focus || focus.has(node.id) ? 1 : DIM_LEVEL
        node.dim += (dimTarget - node.dim) * Math.min(1, dt * 12)
        node.material.uniforms.uDim.value = node.dim * (0.25 + 0.75 * node.appear) * (node.guest ? GUEST_DIM : 1)
        if (node.moons) updateMoons(node, dt)
        const radius = node.screen.radius
        node.material.uniforms.uOctaves.value = radius < 18 ? 2 : radius < 60 ? 3 : radius < 170 ? 4 : 5
        node.material.uniforms.uDetail.value = smoothstep(45, 150, radius)

        const lit = spotlight.nodeId === node.id
        if (lit) {
          node.spotX = spotlight.x
          node.spotY = spotlight.y
        }
        node.spotLight += ((lit ? 1 : 0) - node.spotLight) * Math.min(1, dt * 11)
        if (Math.abs((lit ? 1 : 0) - node.spotLight) > 0.004) spotFading = true
        else node.spotLight = lit ? 1 : 0

        if (node.surfaceAlpha > 0.01) {
          const spacing = radius * layout.surfaceSpacing(getSurface(node).tracks.length)
          const base = smoothstep(SPOT_HIDE_SPACING * uiScale, SPOT_SHOW_SPACING * uiScale, spacing)
          const shown = base > 0.004 || node.spotLight > 0.004
          const spots = shown ? ensureSpots(node) : spotCache.get(node.id)
          if (spots) {
            const uniforms = spots.material.uniforms
            spots.visible = shown
            uniforms.uOpacity.value = node.surfaceAlpha * node.dim
            uniforms.uBase.value = base
            uniforms.uSize.value = (spotCoreRadius(spacing) * 2 * viewport.dpr) / SPOT_CORE_RATIO
            uniforms.uLight.value = node.spotLight
            // 照亮的范围跟着疏密走：歌再多的星球，亮起来的也只是鼠标周围二三十个地点。
            // 凑得很近时正对镜头的这一面会被透视放大，按这一面实际的间隔算
            const depth = node.screen.depth
            const facing = spacing * (depth / Math.max(depth - node.r, depth * 0.25))
            uniforms.uReach.value = (clamp(facing * 3.4, 48 * uiScale, 130 * uiScale) * 2) / viewport.height
            uniforms.uAspect.value = viewport.width / viewport.height
            uniforms.uPointer.value.set((node.spotX / viewport.width) * 2 - 1, 1 - (node.spotY / viewport.height) * 2)
          }
        } else if (spotCache.has(node.id)) {
          spotCache.get(node.id).visible = false
        }
      }
      spotTransition = spotFading
      scene.updateMatrixWorld()

      const shipMoving = updateShip(now, dt)
      updateFocusLines()
      linkLines.material.opacity = focus ? 0.18 : 0.42
      renderer.render(scene, camera)
      drawOverlay(focus)
      syncEntered()
      if (hoverId !== null) positionTooltip()
      // 镜头刚飞到位：飞的过程中鼠标没动过，按它现在停的位置重新认一次指着什么
      if (cameraWasMoving && !cameraAnimation && !pointer && lastPointerPosition) {
        updateHover(lastPointerPosition.x, lastPointerPosition.y)
      }

      if (enteredId === null && !cameraAnimation && !pointer && cameraTouched) {
        overview.yaw = cam.yaw
        overview.pitch = cam.pitch
      }
      if ((active && !document.hidden) || moveAnimation || cameraAnimation || shipMoving || spotTransition) requestFrame()
    }

    function syncEntered() {
      let best = null
      let bestDistance = Infinity
      for (const node of nodes.values()) {
        if (node.screen.radius < SURFACE_FULL * 0.85) continue
        const distance = cam.target.distanceTo(v1.set(node.cx, node.cy, node.cz))
        if (distance < node.r * 1.3 && distance < bestDistance) {
          best = node
          bestDistance = distance
        }
      }
      const nextId = best ? best.id : null
      if (nextId === enteredId) return
      enteredId = nextId
      if (options.onEnterChange) options.onEnterChange(best)
    }

    // ---------- 盖在上面的 2D 画布：字、航线、圈 ----------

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

    const overlaps = (rect, placed) => placed.some((other) => (
      rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top
    ))

    function drawText(text, x, top, alpha) {
      context.globalAlpha = alpha
      context.strokeStyle = 'rgba(4, 5, 10, 0.9)'
      context.lineWidth = 3.5
      context.strokeText(text, x, top)
      context.fillStyle = '#ffffff'
      context.fillText(text, x, top)
    }

    const surfaceScreen = { x: 0, y: 0, depth: 0, facing: 0 }
    const surfaceCenter = new THREE.Vector3()
    const surfaceToCamera = new THREE.Vector3()

    // 星球表面上某个方向的点投到屏幕上；转到背面去了就返回 null
    function projectSurface(node, direction, lift = 1.01) {
      surfaceCenter.set(node.cx, node.cy, node.cz)
      surfaceToCamera.copy(camera.position).sub(surfaceCenter)
      const cameraDistance = surfaceToCamera.length()
      const facing = direction.dot(surfaceToCamera) / cameraDistance
      // 地平线：再往外的点被星球自己挡住
      if (facing < node.r / cameraDistance + 0.03) return null
      projectPoint(surfaceToCamera.copy(surfaceCenter).addScaledVector(direction, node.r * lift), surfaceScreen)
      surfaceScreen.facing = facing
      return surfaceScreen
    }

    function drawOverlay(focus) {
      const { width, height, dpr } = viewport
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)
      chips = []
      if (!nodes.size) return

      const scale = uiScale
      const fontSize = Math.round(12 * scale)
      labelFont = `600 ${fontSize}px ${fontFamily}`
      const labelHeight = fontSize + 3
      const placed = []
      const labels = []
      const hoverNode = hoverId !== null ? nodes.get(hoverId) : null
      const enteredNode = enteredId !== null ? nodes.get(enteredId) : null

      context.lineCap = 'round'
      context.lineJoin = 'round'
      for (const node of nodes.values()) {
        if (node.screen.depth <= camera.near) continue
        if (node.surfaceAlpha > 0.02) drawSurfaceMarks(node, labels)
        if (node.moons) drawMoonMarks(node, labels)
        if (node.guest) drawGuestRing(node)
      }

      context.setLineDash([])
      context.font = labelFont
      context.textAlign = 'center'
      context.textBaseline = 'top'
      if (enteredNode) {
        // 顶上那条星球信息栏的位置先占住，名字不往它底下钻
        placed.push({ left: width / 2 - 270 * scale, right: width / 2 + 270 * scale, top: 0, bottom: 58 * scale })
        collectNeighborChips(enteredNode, labels)
      }

      // 地点名和方向标的名字先占位
      for (const label of labels) {
        const measured = getLabel(label.text, label.maxWidth)
        const rect = {
          left: label.x - measured.width / 2 - 3,
          right: label.x + measured.width / 2 + 3,
          top: label.top,
          bottom: label.top + labelHeight,
        }
        if (!label.forced && overlaps(rect, placed)) continue
        placed.push(rect)
        drawText(measured.text, label.x, label.top, label.alpha)
      }

      // 歌单名：悬停的、搜到的优先，其余看上去大的优先；放不下就不画，不叠字
      const maxLabelWidth = Math.round(118 * scale)
      const inFront = order.filter((node) => node.screen.depth > camera.near)
      const hiddenBehind = (node) => inFront.some((other) => (
        other !== node
        && other.screen.depth < node.screen.depth
        && Math.hypot(other.screen.x - node.screen.x, other.screen.y - node.screen.y) < other.screen.radius
      ))
      const visible = inFront.filter((node) => node.screen.radius < SURFACE_FULL * 0.85 && !hiddenBehind(node))
      visible.sort((left, right) => right.screen.radius - left.screen.radius)
      const candidates = focus
        ? [...visible.filter((node) => focus.has(node.id)), ...visible.filter((node) => !focus.has(node.id))]
        : visible.slice()
      if (hoverNode) {
        const index = candidates.indexOf(hoverNode)
        if (index > 0) {
          candidates.splice(index, 1)
          candidates.unshift(hoverNode)
        }
      }

      for (const node of candidates) {
        const { x, y, radius } = node.screen
        if (x < -80 || x > width + 80 || y + radius < -20 || y - radius > height + 20) continue
        const forced = Boolean(focus && focus.has(node.id))
        if (!forced && radius < 4) continue
        const label = getLabel(node.name || '', maxLabelWidth)
        // 名字先放星球下面，被挡住就换到上面，两边都放不下才不写
        const halo = node.guest ? radius * 0.24 + 7 * scale : radius * (node.ringed ? 0.22 : 0.05)
        let rect = null
        let blocked = true
        for (const top of [y + radius + halo + 4, y - radius - halo - 3 - labelHeight]) {
          rect = { left: x - label.width / 2 - 3, right: x + label.width / 2 + 3, top, bottom: top + labelHeight }
          blocked = overlaps(rect, placed)
          if (!blocked) {
            for (const other of inFront) {
              if (other === node) continue
              const otherRadius = other.screen.radius * 0.9
              const nearestX = clamp(other.screen.x, rect.left, rect.right)
              const nearestY = clamp(other.screen.y, rect.top, rect.bottom)
              if ((nearestX - other.screen.x) ** 2 + (nearestY - other.screen.y) ** 2 < otherRadius * otherRadius) {
                blocked = true
                break
              }
            }
          }
          if (!blocked) break
        }
        if (blocked && forced) {
          const top = y + radius + halo + 4
          rect = { left: x - label.width / 2 - 3, right: x + label.width / 2 + 3, top, bottom: top + labelHeight }
          blocked = node !== hoverNode && overlaps(rect, placed)
        }
        if (blocked && node !== hoverNode) continue
        placed.push(rect)
        const lit = !focus || focus.has(node.id)
        drawText(label.text, x, rect.top, (lit ? 1 : 0.3) * node.appear)
      }

      drawNeighborChips()
      context.globalAlpha = 1
    }

    // “还没收的”统一用虚线圈：未知星球外面一圈，卫星外面一小圈
    function drawGuestRing(node) {
      const { x, y, radius } = node.screen
      if (isCovered(node, x, y)) return
      const scale = uiScale
      const near = smoothstep(SURFACE_START, SURFACE_FULL, radius)
      const dash = (4 + 4 * near) * scale
      context.globalAlpha = (0.62 - 0.3 * near) * (0.35 + 0.65 * node.dim) * node.appear
      context.setLineDash([dash, dash * 1.25])
      context.lineDashOffset = -((shared.uTime.value * 5 * scale) % (dash * 2.25))
      context.strokeStyle = '#ffffff'
      context.lineWidth = 1.2
      context.beginPath()
      context.arc(x, y, Math.max(radius, 3) * 1.2 + 4 * scale, 0, Math.PI * 2)
      context.stroke()
      context.setLineDash([])
      context.lineDashOffset = 0
      context.globalAlpha = 1
    }

    function drawMoonMarks(node, labels) {
      const scale = uiScale
      const near = smoothstep(34, 110, node.screen.radius)
      const playingHere = node.id === playback.playlistId
      const entered = node.id === enteredId
      for (const item of node.moons.items) {
        const playing = playingHere && item.track.id === playback.trackId
        const hovered = Boolean(hoverMoon && hoverMoon.playlistId === node.id && hoverMoon.trackId === item.track.id)
        if (!playing && !hovered && near < 0.02) continue
        if (isMoonHidden(item)) continue
        const { x, y, radius } = item.screen
        if (x < -40 || x > viewport.width + 40 || y < -40 || y > viewport.height + 40) continue
        const ring = radius + (4 + (playing || hovered ? 3 : 0)) * scale
        context.beginPath()
        context.arc(x, y, ring, 0, Math.PI * 2)
        if (playing || hovered) {
          context.setLineDash([])
          context.globalAlpha = node.dim
          context.strokeStyle = 'rgba(4, 5, 10, 0.8)'
          context.lineWidth = 4
          context.stroke()
          context.strokeStyle = '#ffffff'
          context.lineWidth = hovered ? 2 : 1.6
          context.stroke()
        } else {
          context.setLineDash([3 * scale, 3.5 * scale])
          context.globalAlpha = near * 0.6 * node.dim
          context.strokeStyle = '#ffffff'
          context.lineWidth = 1
          context.stroke()
          context.setLineDash([])
        }
        if (playing || hovered || entered) {
          const full = playing || hovered
          labels.push({
            text: full && item.track.artist ? `${item.track.name} · ${item.track.artist}` : item.track.name,
            x,
            // 正在试听的那颗旁边停着飞船，名字往下多让一点
            top: y + ring + 3 + (playing ? SHIP_PX * scale * 0.5 : 0),
            maxWidth: Math.round((full ? 230 : 130) * scale),
            forced: hovered,
            alpha: node.dim * (full ? 1 : 0.75 * near),
          })
        }
      }
      context.globalAlpha = 1
    }

    // 屏幕上这个点是不是被一颗比 node 更靠前的星球盖住了
    function isCovered(node, x, y) {
      for (const other of nodes.values()) {
        if (other === node || other.screen.depth <= camera.near || other.screen.depth >= node.screen.depth) continue
        if (Math.hypot(other.screen.x - x, other.screen.y - y) < other.screen.radius) return true
      }
      return false
    }

    const routeFrom = new THREE.Vector3()
    const routeTo = new THREE.Vector3()
    const routePoint = new THREE.Vector3()
    const markDirection = new THREE.Vector3()

    // 推近后星球表面上的标记：前方航线、正在播的圈、鼠标指着的圈、地点名
    function drawSurfaceMarks(node, labels) {
      const surface = getSurface(node)
      const total = surface.tracks.length
      if (!total) return
      const scale = uiScale
      const alpha = node.surfaceAlpha * node.dim
      const radius = node.screen.radius
      const spacing = radius * layout.surfaceSpacing(total)
      const dot = spotCoreRadius(spacing)
      node.mesh.getWorldQuaternion(node.worldQuaternion)
      const directionOf = (index, out) => {
        const point = layout.surfacePoint(index, total)
        return out.set(point.x, point.y, point.z).applyQuaternion(node.worldQuaternion)
      }
      const screenOf = (index) => {
        const projected = projectSurface(node, directionOf(index, markDirection), spotLift(node, index, 1.01))
        return projected ? { x: projected.x, y: projected.y, facing: projected.facing } : null
      }

      const playingHere = node.id === playback.playlistId
      const currentIndex = playingHere ? surface.indexById.get(playback.trackId) : undefined
      const hoverIndex = hoverSpot && hoverSpot.playlistId === node.id ? hoverSpot.index : undefined
      const routeIndexes = []
      if (playingHere && currentIndex !== undefined) {
        for (const trackId of playback.upcoming.slice(0, ROUTE_STOPS)) {
          const index = surface.indexById.get(trackId)
          if (index !== undefined) routeIndexes.push(index)
        }
      }

      // 前方航线：贴着球面的虚线，从正在播的地点连到接下来几站，越远越淡
      if (routeIndexes.length) {
        directionOf(currentIndex, routeFrom)
        routeIndexes.forEach((index, stopOrder) => {
          directionOf(index, routeTo)
          const angle = Math.acos(clamp(routeFrom.dot(routeTo), -1, 1))
          const segments = Math.max(2, Math.ceil(angle / 0.07))
          const sinAngle = Math.sin(angle) || 1
          const path = []
          for (let step = 0; step <= segments; step += 1) {
            const t = step / segments
            if (angle > 1e-4) {
              routePoint.copy(routeFrom).multiplyScalar(Math.sin((1 - t) * angle) / sinAngle)
                .addScaledVector(routeTo, Math.sin(t * angle) / sinAngle).normalize()
            } else {
              routePoint.copy(routeFrom)
            }
            const projected = projectSurface(node, routePoint, 1.012)
            path.push(projected ? [projected.x, projected.y] : null)
          }
          const strokePath = () => {
            context.beginPath()
            let drawing = false
            for (const item of path) {
              if (!item) {
                drawing = false
                continue
              }
              if (drawing) context.lineTo(item[0], item[1])
              else context.moveTo(item[0], item[1])
              drawing = true
            }
            context.stroke()
          }
          const strength = alpha * Math.max(0.25, 1 - stopOrder * 0.14)
          context.setLineDash([])
          context.globalAlpha = strength * 0.55
          context.strokeStyle = 'rgba(4, 5, 10, 1)'
          context.lineWidth = 4.5
          strokePath()
          context.setLineDash([5 * scale, 5 * scale])
          context.globalAlpha = strength
          context.strokeStyle = '#ffffff'
          context.lineWidth = 1.8
          strokePath()
          routeFrom.copy(routeTo)
        })
        context.setLineDash([])

        routeIndexes.forEach((index, stopOrder) => {
          const point2d = screenOf(index)
          if (!point2d) return
          const ring = Math.min(dot + 6, Math.max(dot + 3, spacing * 0.38))
          context.globalAlpha = alpha * Math.max(0.35, 1 - stopOrder * 0.14)
          context.strokeStyle = 'rgba(4, 5, 10, 0.8)'
          context.lineWidth = 4
          context.beginPath()
          context.arc(point2d.x, point2d.y, ring, 0, Math.PI * 2)
          context.stroke()
          context.strokeStyle = '#ffffff'
          context.lineWidth = 1.8
          context.stroke()
        })
      }

      const ringAt = (index, size, lineWidth) => {
        const point2d = screenOf(index)
        if (!point2d) return
        context.globalAlpha = alpha
        context.strokeStyle = 'rgba(4, 5, 10, 0.8)'
        context.lineWidth = lineWidth + 2.5
        context.beginPath()
        context.arc(point2d.x, point2d.y, size, 0, Math.PI * 2)
        context.stroke()
        context.strokeStyle = '#ffffff'
        context.lineWidth = lineWidth
        context.stroke()
      }
      if (hoverIndex !== undefined) ringAt(hoverIndex, dot + 8, 2)
      if (currentIndex !== undefined) ringAt(currentIndex, dot + 11 * scale, 1.6)

      // 地点名：正在播的、鼠标指着的、接下来三站一定写；地方够大才全写
      const describe = (index, withArtist) => {
        const track = surface.tracks[index]
        return withArtist && track.artist ? `${track.name} · ${track.artist}` : track.name
      }
      const pushLabel = (index, { forced, withArtist, maxWidth, strength, extra }) => {
        const point2d = screenOf(index)
        if (!point2d) return
        if (point2d.x < -60 || point2d.x > viewport.width + 60 || point2d.y < -20 || point2d.y > viewport.height + 20) return
        if (!forced && isCovered(node, point2d.x, point2d.y)) return
        labels.push({
          text: describe(index, withArtist),
          x: point2d.x,
          top: point2d.y + dot + 3 + extra,
          maxWidth,
          forced,
          alpha: alpha * strength * (forced ? 1 : smoothstep(0.15, 0.5, point2d.facing)),
        })
      }
      const wide = Math.round(230 * scale)
      const written = new Set()
      if (hoverIndex !== undefined) {
        pushLabel(hoverIndex, { forced: true, withArtist: true, maxWidth: wide, strength: 1, extra: 9 })
        written.add(hoverIndex)
      }
      if (currentIndex !== undefined && !written.has(currentIndex)) {
        // 飞船停在这个地点上空，名字往下多让一点
        pushLabel(currentIndex, { forced: false, withArtist: true, maxWidth: wide, strength: 1, extra: 8 * scale + 6 })
        written.add(currentIndex)
      }
      for (const index of routeIndexes.slice(0, 3)) {
        if (written.has(index)) continue
        pushLabel(index, { forced: false, withArtist: false, maxWidth: Math.round(150 * scale), strength: 0.9, extra: 6 })
        written.add(index)
      }
      // 长了地貌的那几首：到了星球跟前就写上名字，像地图上的山名
      if (node.id === enteredId && node.landmarks) {
        for (const index of node.landmarks.order) {
          if (written.has(index)) continue
          pushLabel(index, { forced: false, withArtist: false, maxWidth: Math.round(150 * scale), strength: 0.9, extra: 5 })
          written.add(index)
        }
      }
      if (node.id === enteredId && spacing >= 92 * scale) {
        const maxWidth = clamp(spacing - 10, 40, Math.round(140 * scale))
        for (let index = 0; index < total; index += 1) {
          if (written.has(index)) continue
          pushLabel(index, { forced: false, withArtist: false, maxWidth, strength: 0.8, extra: 5 })
        }
      }
      context.globalAlpha = 1
    }

    // 到了星球跟前，最像的几颗邻星要是不在画面里，就在画面边上放个方向标，点了飞过去
    function collectNeighborChips(enteredNode, labels) {
      const scale = uiScale
      const { width, height } = viewport
      const chipRadius = 13 * scale
      const inset = { left: 34 * scale, right: width - 34 * scale, top: 62 * scale, bottom: height - 64 * scale }
      const originX = width / 2
      const originY = height / 2

      for (const neighbor of enteredNode.neighbors || []) {
        const other = nodes.get(neighbor.id)
        if (!other) continue
        const { x, y, depth } = other.screen
        if (depth > camera.near && x > inset.left && x < inset.right && y > inset.top && y < inset.bottom) continue
        // 在镜头背后的星球投影是反的，直接用它在镜头坐标里的左右上下
        v1.set(other.cx, other.cy, other.cz).applyMatrix4(camera.matrixWorldInverse)
        const dx = v1.x
        const dy = Math.abs(v1.x) + Math.abs(v1.y) < 1e-6 ? 1 : -v1.y
        let t = Infinity
        if (dx > 0) t = Math.min(t, (inset.right - originX) / dx)
        if (dx < 0) t = Math.min(t, (inset.left - originX) / dx)
        if (dy > 0) t = Math.min(t, (inset.bottom - originY) / dy)
        if (dy < 0) t = Math.min(t, (inset.top - originY) / dy)
        const chip = { id: other.id, node: other, x: originX + dx * t, y: originY + dy * t, r: chipRadius }
        if (chips.some((existing) => Math.hypot(existing.x - chip.x, existing.y - chip.y) < chipRadius * 2.6)) continue
        chips.push(chip)
        labels.unshift({
          text: other.name || '',
          x: clamp(chip.x, 70 * scale, width - 70 * scale),
          top: chip.y + chipRadius + 4,
          maxWidth: Math.round(126 * scale),
          forced: true,
          alpha: 1,
        })
      }
    }

    function drawNeighborChips() {
      for (const chip of chips) {
        const tone = hexToVector(THREE, shaders.STYLE_COLORS[chip.node.style?.id] || shaders.STYLE_COLORS.unknown)
          .lerp(v1.set(0.5, 0.52, 0.58), 0.45)
        const shade = (level) => `rgb(${[tone.x, tone.y, tone.z].map((value) => Math.round(value * level * 255)).join(', ')})`
        const gradient = context.createRadialGradient(chip.x - chip.r * 0.45, chip.y - chip.r * 0.35, chip.r * 0.2, chip.x - chip.r * 0.2, chip.y - chip.r * 0.15, chip.r * 1.25)
        gradient.addColorStop(0, shade(0.95))
        gradient.addColorStop(0.55, shade(0.6))
        gradient.addColorStop(1, shade(0.08))
        context.globalAlpha = 1
        context.setLineDash([])
        context.fillStyle = gradient
        context.beginPath()
        context.arc(chip.x, chip.y, chip.r, 0, Math.PI * 2)
        context.fill()
        context.strokeStyle = hoverId === chip.id ? '#ffffff' : 'rgba(255, 255, 255, 0.55)'
        context.lineWidth = hoverId === chip.id ? 1.8 : 1
        context.stroke()
      }
    }

    // ---------- 交互 ----------

    function toLocal(clientX, clientY) {
      const rect = overlay.getBoundingClientRect()
      return { x: clientX - rect.left, y: clientY - rect.top }
    }

    function pickChip(clientX, clientY) {
      const { x, y } = toLocal(clientX, clientY)
      return chips.find((chip) => Math.hypot(chip.x - x, chip.y - y) <= chip.r + 4) || null
    }

    function pickNodeAt(x, y) {
      let best = null
      for (const node of nodes.values()) {
        const screen = node.screen
        if (screen.depth <= camera.near) continue
        const reach = Math.max(screen.radius, 8) + 3
        if (Math.hypot(screen.x - x, screen.y - y) > reach) continue
        if (!best || screen.depth - node.r < best.screen.depth - best.r) best = node
      }
      return best
    }

    function pickNode(clientX, clientY) {
      const { x, y } = toLocal(clientX, clientY)
      return pickNodeAt(x, y)
    }

    // 鼠标那条视线打在星球上的哪一点，再找离它最近的地点
    function pickSpot(clientX, clientY, node) {
      if (!node || node.surfaceAlpha < 0.6) return null
      const surface = getSurface(node)
      const total = surface.tracks.length
      if (!total) return null
      const { x, y } = toLocal(clientX, clientY)
      const origin = camera.position
      const direction = v1.set((x / viewport.width) * 2 - 1, 1 - (y / viewport.height) * 2, 0.5)
        .unproject(camera).sub(origin).normalize()
      // 山顶比球面高，从侧面看会偏出去一截：先看鼠标是不是指着哪座山的顶
      if (node.landmarks && node.landmarks.lifts.size) {
        const peakReach = clamp(node.screen.radius * layout.surfaceSpacing(total) * 0.5, 7, 16 * uiScale)
        node.mesh.getWorldQuaternion(q1)
        for (const [index, lift] of node.landmarks.lifts) {
          const point = layout.surfacePoint(index, total)
          const projected = projectSurface(node, v2.set(point.x, point.y, point.z).applyQuaternion(q1), lift)
          if (projected && Math.hypot(projected.x - x, projected.y - y) <= peakReach) {
            return { playlistId: node.id, index, trackId: surface.tracks[index].id }
          }
        }
      }
      const center = v2.set(node.cx, node.cy, node.cz)
      const toCenter = v3.copy(center).sub(origin)
      const along = toCenter.dot(direction)
      const offsetSquared = toCenter.lengthSq() - along * along
      const radiusSquared = node.r * node.r
      if (offsetSquared > radiusSquared) return null
      const hit = v3.copy(origin).addScaledVector(direction, along - Math.sqrt(radiusSquared - offsetSquared)).sub(center).normalize()
      node.mesh.getWorldQuaternion(q1)
      hit.applyQuaternion(q1.invert())

      let bestIndex = -1
      let bestDot = -Infinity
      for (let index = 0; index < total; index += 1) {
        const point = layout.surfacePoint(index, total)
        const dot = point.x * hit.x + point.y * hit.y + point.z * hit.z
        if (dot > bestDot) {
          bestDot = dot
          bestIndex = index
        }
      }
      if (bestIndex === -1) return null
      const spacing = node.screen.radius * layout.surfaceSpacing(total)
      const reach = clamp(spacing * 0.5, 7, 16 * uiScale)
      if (Math.acos(clamp(bestDot, -1, 1)) * node.screen.radius > reach) return null
      return { playlistId: node.id, index: bestIndex, trackId: surface.tracks[bestIndex].id }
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
      requestFrame()
    }

    // 提示框放在星球的右、左、下、上四侧里最不挡东西的那一侧：
    // 它要说明的就是旁边那几颗最像的星球，不能把它们盖住
    function positionTooltip() {
      const node = hoverId === null ? null : nodes.get(hoverId)
      if (!tooltip || !node) return
      const chip = chips.find((item) => item.id === hoverId)
      const radius = chip ? chip.r : node.screen.radius * (node.ringed ? 1.4 : 1.15)
      const x = chip ? chip.x : node.screen.x
      const y = chip ? chip.y : node.screen.y
      const tipWidth = tooltip.offsetWidth
      const tipHeight = tooltip.offsetHeight
      const gap = 14
      const labelRoom = 20 * uiScale
      const sideReach = chip ? radius : Math.max(radius, 62 * uiScale)
      const neighbors = (node.neighbors || []).map((neighbor) => nodes.get(neighbor.id)).filter(Boolean)
      const overlapsCircle = (box, cx, cy, reach) => {
        const nearestX = clamp(cx, box.left, box.left + tipWidth)
        const nearestY = clamp(cy, box.top, box.top + tipHeight)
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
          left: clamp(side.left, 8, Math.max(8, viewport.width - tipWidth - 8)),
          top: clamp(side.top, 8, Math.max(8, viewport.height - tipHeight - 8)),
        }
        let cost = index * 0.01
        if (overlapsCircle(box, x, y, radius + 4)) cost += 10
        for (const other of neighbors) {
          if (overlapsCircle(box, other.screen.x, other.screen.y, other.screen.radius + labelRoom)) cost += 1
        }
        if (cost < bestCost) {
          best = box
          bestCost = cost
        }
      })
      tooltip.style.transform = `translate(${Math.round(best.left)}px, ${Math.round(best.top)}px)`
    }

    function updateHover(clientX, clientY) {
      spotlight.nodeId = null
      const chip = pickChip(clientX, clientY)
      if (chip) {
        hoverSpot = null
        hoverMoon = null
        setHover(chip.id)
        overlay.style.cursor = 'pointer'
        return
      }
      const moon = pickMoon(clientX, clientY)
      if (moon) {
        hoverSpot = null
        hoverMoon = moon
        setHover(null)
        overlay.style.cursor = 'pointer'
        requestFrame()
        return
      }
      if (hoverMoon) {
        hoverMoon = null
        requestFrame()
      }
      const node = pickNode(clientX, clientY)
      if (node && node.surfaceAlpha >= 0.6) {
        // 已经到这颗星球跟前了：指的是地点，不再弹“最像谁”
        const local = toLocal(clientX, clientY)
        spotlight.nodeId = node.id
        spotlight.x = local.x
        spotlight.y = local.y
        hoverSpot = pickSpot(clientX, clientY, node)
        setHover(null)
        overlay.style.cursor = hoverSpot ? 'pointer' : 'grab'
        requestFrame()
        return
      }
      hoverSpot = null
      setHover(node ? node.id : null)
      overlay.style.cursor = node ? 'pointer' : 'grab'
    }

    function getZoomLimits() {
      let min = 28
      for (const node of nodes.values()) {
        if (cam.target.distanceTo(v1.set(node.cx, node.cy, node.cz)) < node.r * 1.5) {
          min = Math.max(min, node.r * 2.3)
        }
      }
      return { min, max: Math.max(fitDistance * 2.2, min * 2) }
    }

    function handleWheel(event) {
      event.preventDefault()
      const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY
      const limits = getZoomLimits()
      const next = clamp(cam.distance * Math.exp(delta * 0.0016), limits.min, limits.max)
      if (next === cam.distance) return
      const { x, y } = toLocal(event.clientX, event.clientY)
      const under = next < cam.distance ? pickNodeAt(x, y) : null
      if (under) {
        // 对着一颗星球推近：朝它飞过去
        cam.target.lerp(v1.set(under.cx, under.cy, under.cz), 1 - next / cam.distance)
      } else {
        const shift = (cam.distance - next) * TAN_V
        cam.target
          .addScaledVector(camRight, ((x / viewport.width) * 2 - 1) * camera.aspect * shift)
          .addScaledVector(camUp, (1 - (y / viewport.height) * 2) * shift)
      }
      cam.distance = next
      cameraAnimation = null
      cameraTouched = true
      applyCamera()
      requestFrame()
    }

    let rightDragged = false

    function handlePointerDown(event) {
      if (event.button !== 0 && event.button !== 2) return
      if (event.button === 2) rightDragged = false
      pointer = {
        id: event.pointerId,
        pan: event.button === 2,
        lastX: event.clientX,
        lastY: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        dragging: false,
      }
      overlay.setPointerCapture(event.pointerId)
    }

    function handlePointerMove(event) {
      lastPointerPosition = { x: event.clientX, y: event.clientY }
      lastPointerMoveTime = performance.now()
      if (!pointer || pointer.id !== event.pointerId) {
        updateHover(event.clientX, event.clientY)
        return
      }
      if (!pointer.dragging && Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > DRAG_THRESHOLD) {
        pointer.dragging = true
        hoverSpot = null
        hoverMoon = null
        spotlight.nodeId = null
        setHover(null)
        overlay.style.cursor = 'grabbing'
      }
      if (!pointer.dragging) return
      const dx = event.clientX - pointer.lastX
      const dy = event.clientY - pointer.lastY
      pointer.lastX = event.clientX
      pointer.lastY = event.clientY
      cameraAnimation = null
      cameraTouched = true
      if (pointer.pan) {
        const unit = worldPerPixel(cam.distance)
        cam.target.addScaledVector(camRight, -dx * unit).addScaledVector(camUp, dy * unit)
      } else {
        cam.yaw = wrapAngle(cam.yaw - dx * 0.0055)
        cam.pitch = clamp(cam.pitch + dy * 0.0055, -MAX_PITCH, MAX_PITCH)
        // 到了星球跟前：绕着这颗星球转
        const entered = enteredId !== null ? nodes.get(enteredId) : null
        if (entered) cam.target.lerp(v1.set(entered.cx, entered.cy, entered.cz), 0.25)
      }
      applyCamera()
      requestFrame()
    }

    function handlePointerUp(event) {
      if (!pointer || pointer.id !== event.pointerId) return
      const finished = pointer
      pointer = null
      if (finished.pan) rightDragged = finished.dragging
      if (overlay.hasPointerCapture(event.pointerId)) overlay.releasePointerCapture(event.pointerId)
      if (finished.dragging || finished.pan || event.type === 'pointercancel') {
        updateHover(event.clientX, event.clientY)
        return
      }

      const chip = pickChip(event.clientX, event.clientY)
      if (chip) {
        enterPlanet(chip.id)
        return
      }
      const moon = pickMoon(event.clientX, event.clientY)
      if (moon) {
        if (options.onPlayMoon) options.onPlayMoon(moon.playlistId, moon.trackId)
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
      lastPointerPosition = null
      hoverSpot = null
      hoverMoon = null
      spotlight.nodeId = null
      setHover(null)
      requestFrame()
    }

    function handleDoubleClick(event) {
      if (pickNode(event.clientX, event.clientY) || pickChip(event.clientX, event.clientY) || pickMoon(event.clientX, event.clientY)) return
      fit({ resetOrientation: true })
    }

    // 右键按住拖是平移；没拖动、直接松开才算“在这个点上点右键”
    const handleContextMenu = (event) => {
      event.preventDefault()
      if (rightDragged || !options.onContextMenu) return
      const moon = pickMoon(event.clientX, event.clientY)
      if (moon) {
        options.onContextMenu({ playlistId: moon.playlistId, trackId: moon.trackId, moon: true, clientX: event.clientX, clientY: event.clientY })
        return
      }
      const node = pickNode(event.clientX, event.clientY)
      const spot = node ? pickSpot(event.clientX, event.clientY, node) : null
      if (spot) {
        options.onContextMenu({ playlistId: spot.playlistId, trackId: spot.trackId, moon: false, clientX: event.clientX, clientY: event.clientY })
      }
    }
    const handleVisibility = () => {
      lastFrameTime = 0
      if (active && !document.hidden) requestFrame()
    }

    overlay.addEventListener('wheel', handleWheel, { passive: false })
    overlay.addEventListener('pointerdown', handlePointerDown)
    overlay.addEventListener('pointermove', handlePointerMove)
    overlay.addEventListener('pointerup', handlePointerUp)
    overlay.addEventListener('pointercancel', handlePointerUp)
    overlay.addEventListener('pointerleave', handlePointerLeave)
    overlay.addEventListener('dblclick', handleDoubleClick)
    overlay.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('visibilitychange', handleVisibility)

    const resizeObserver = new ResizeObserver(() => resize())
    resizeObserver.observe(overlay)
    resize()

    function refreshNodeScreen(node) {
      applyCamera()
      projectPoint(v1.set(node.cx, node.cy, node.cz), node.screen)
      node.screen.radius = node.screen.depth > camera.near ? node.r / worldPerPixel(node.screen.depth) : 0
    }

    return {
      setData,
      setMoons,
      setLandmarks,
      setHighlight,
      setPlayback,
      refreshTheme,
      resize,
      fit,
      enterPlanet,
      faceSpot,
      // 星图开着才一直画（星球自转、岩浆闪烁）；关了就停，不占显卡
      setActive(next) {
        active = Boolean(next)
        lastFrameTime = 0
        if (active) requestFrame()
      },
      getEnteredId: () => enteredId,
      getEnteredNode: () => (enteredId !== null ? nodes.get(enteredId) || null : null),
      getPositions: () => new Map([...nodes.values()].map((node) => [node.id, { x: node.tx, y: node.ty, z: node.tz }])),
      getStyle: (id) => nodes.get(id)?.style || null,
      // 下面几个给自动化测试用：某颗星球 / 某个地点在窗口里的坐标
      getScreenPoint(id) {
        const node = nodes.get(id)
        if (!node) return null
        for (const other of nodes.values()) refreshNodeScreen(other)
        const rect = overlay.getBoundingClientRect()
        const hit = pickNodeAt(node.screen.x, node.screen.y)
        return {
          x: rect.left + node.screen.x,
          y: rect.top + node.screen.y,
          radius: node.screen.radius,
          occluded: !hit || hit.id !== id,
        }
      },
      getSpotScreenPoint(id, trackId) {
        const node = nodes.get(id)
        if (!node) return null
        const index = getSurface(node).indexById.get(trackId)
        if (index === undefined) return null
        refreshNodeScreen(node)
        scene.updateMatrixWorld()
        const projected = projectSurface(node, getSpotDirection(node, index, new THREE.Vector3()), spotLift(node, index, 1))
        if (!projected) return null
        const rect = overlay.getBoundingClientRect()
        return { x: rect.left + projected.x, y: rect.top + projected.y }
      },
      getMoonScreenPoint(id, trackId) {
        const found = findMoon(id, trackId)
        if (!found) return null
        const rect = overlay.getBoundingClientRect()
        return {
          x: rect.left + found.item.screen.x,
          y: rect.top + found.item.screen.y,
          radius: found.item.screen.radius,
          hidden: isMoonHidden(found.item),
        }
      },
      getMoonTrackIds: (id) => (nodes.get(id)?.moons?.items || []).map((item) => item.track.id),
      // 这颗星球上长成地貌的歌，从听得最多的排起
      getLandmarkTrackIds(id) {
        const node = nodes.get(id)
        return node && node.landmarks ? node.landmarks.order.map((index) => getSurface(node).tracks[index].id) : []
      },
      isGuest: (id) => Boolean(nodes.get(id)?.guest),
      isAnimating: () => Boolean(moveAnimation || cameraAnimation || ship.flight),
      getShip: () => ({
        visible: ship.visible,
        x: ship.pos.x,
        y: ship.pos.y,
        z: ship.pos.z,
        playlistId: playback.playlistId,
        trackId: playback.trackId,
      }),
      destroy() {
        destroyed = true
        resizeObserver.disconnect()
        if (frameHandle) window.cancelAnimationFrame(frameHandle)
        document.removeEventListener('visibilitychange', handleVisibility)
        overlay.removeEventListener('wheel', handleWheel)
        overlay.removeEventListener('pointerdown', handlePointerDown)
        overlay.removeEventListener('pointermove', handlePointerMove)
        overlay.removeEventListener('pointerup', handlePointerUp)
        overlay.removeEventListener('pointercancel', handlePointerUp)
        overlay.removeEventListener('pointerleave', handlePointerLeave)
        overlay.removeEventListener('dblclick', handleDoubleClick)
        overlay.removeEventListener('contextmenu', handleContextMenu)
        for (const node of nodes.values()) disposePlanet(node)
        renderer.dispose()
      },
    }
  }

  root.GalaxyView = { create }
})(window)
