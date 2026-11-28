// 歌单星图：把歌单按相似度排进一张二维地图。
// 纯计算模块，不碰 DOM；浏览器里挂到 window.GalaxyLayout，Node 测试里可以直接 require。
//
// 思路分三步：
// 1. 给每张歌单做“指纹”：歌手、专辑、歌曲、歌单名里的词、语种占比。
// 2. 两两比对指纹得到 0~1 的相似度（越冷门的共同点越值钱，人人都有的歌手不算数）。
// 3. 力导向排版：相似的互相拉近，所有星球互相推开，迭代到稳定。
;(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) {
    module.exports = api
  }
  if (root) {
    root.GalaxyLayout = api
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict'

  const WEIGHTS = { artist: 0.5, album: 0.1, track: 0.15, name: 0.15, lang: 0.1 }
  const NEIGHBOR_COUNT = 5
  const EDGE_MIN_SCORE = 0.06
  const LINK_MIN_SCORE = 0.14
  const TOOLTIP_NEIGHBOR_COUNT = 3
  const TOOLTIP_MIN_SCORE = 0.08
  const LAYOUT_ASPECT = 1.6
  const FULL_ITERATIONS = 420
  const WARM_ITERATIONS = 160
  const WARM_START_COVERAGE = 0.6

  const IGNORED_ARTISTS = new Set([
    '群星', '华语群星', '网络歌手', '未知', '未知艺术家', '未知歌手', '佚名',
    'various artists', 'various', 'v.a.', 'va', 'unknown', 'unknown artist',
  ])
  const NAME_STOPWORDS = new Set([
    'the', 'and', 'for', 'playlist', 'music', 'song', 'songs', 'bgm', 'ost', 'original', 'soundtrack',
  ])
  const LANGS = ['zh', 'ja', 'ko', 'en', 'ru']

  const RE_KANA = /[぀-ヿㇰ-ㇿ]/
  const RE_HANGUL = /[가-힯ᄀ-ᇿ]/
  const RE_HAN = /[一-鿿]/
  const RE_CYRILLIC = /[Ѐ-ӿ]/
  const RE_LATIN = /[a-z]/i

  function normalizeText(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
  }

  function detectScript(text) {
    if (!text) return ''
    if (RE_KANA.test(text)) return 'ja'
    if (RE_HANGUL.test(text)) return 'ko'
    if (RE_HAN.test(text)) return 'zh'
    if (RE_CYRILLIC.test(text)) return 'ru'
    if (RE_LATIN.test(text)) return 'en'
    return ''
  }

  function getTrackArtistNames(track) {
    const entries = Array.isArray(track?.artistEntries) && track.artistEntries.length
      ? track.artistEntries
      : (track?.artists || [])
    const names = []
    for (const entry of entries) {
      const name = String((entry && typeof entry === 'object' ? entry.name : entry) || '').trim()
      if (name) names.push(name)
    }
    return names
  }

  function tokenizePlaylistName(name) {
    const text = normalizeText(name)
    const tokens = new Set()
    for (const word of text.match(/[a-z][a-z0-9]{2,}/g) || []) {
      if (!NAME_STOPWORDS.has(word)) tokens.add(word)
    }
    for (const run of text.match(/[぀-ヿ一-鿿가-힯]+/g) || []) {
      for (let index = 0; index + 1 < run.length; index += 1) {
        tokens.add(run.slice(index, index + 2))
      }
    }
    return tokens
  }

  function radiusForTrackCount(trackCount) {
    const count = Math.max(0, Number(trackCount) || 0)
    return Math.max(11, Math.min(46, 7 + 1.5 * Math.sqrt(count)))
  }

  // 第 1 步：每张歌单的原始统计
  function collectPlaylistStats(playlists) {
    const artistDisplayNames = new Map()
    const artistScriptCounts = new Map()
    const seenArtistTrack = new Set()

    const stats = playlists.map((playlist) => {
      const artistCounts = new Map()
      const albumCounts = new Map()
      const trackIds = new Set()
      const trackArtists = []

      for (const track of playlist.tracks || []) {
        const trackId = Number(track?.id || 0)
        if (!trackId || trackIds.has(trackId)) continue
        trackIds.add(trackId)

        const artistKeys = []
        for (const name of getTrackArtistNames(track)) {
          const key = normalizeText(name)
          if (!key || IGNORED_ARTISTS.has(key)) continue
          artistKeys.push(key)
          artistCounts.set(key, (artistCounts.get(key) || 0) + 1)
          if (!artistDisplayNames.has(key)) artistDisplayNames.set(key, name)

          const seenKey = `${key}\u0000${trackId}`
          if (!seenArtistTrack.has(seenKey)) {
            seenArtistTrack.add(seenKey)
            const script = detectScript(`${track?.name || ''} ${name}`)
            if (script) {
              let counts = artistScriptCounts.get(key)
              if (!counts) {
                counts = { total: 0 }
                artistScriptCounts.set(key, counts)
              }
              counts[script] = (counts[script] || 0) + 1
              counts.total += 1
            }
          }
        }
        trackArtists.push({ artistKeys, fallbackScript: detectScript(String(track?.name || '')) })

        const albumId = Number(track?.albumId || 0)
        const albumKey = albumId > 0 ? `id:${albumId}` : normalizeText(track?.album)
        if (albumKey) albumCounts.set(albumKey, (albumCounts.get(albumKey) || 0) + 1)
      }

      return {
        id: playlist.id,
        name: String(playlist.name || ''),
        trackCount: Math.max(Number(playlist.trackCount || 0), trackIds.size),
        loadedTrackCount: trackIds.size,
        artistCounts,
        albumCounts,
        trackIds,
        trackArtists,
        nameTokens: tokenizePlaylistName(playlist.name),
        langShare: null,
      }
    })

    // 歌手的语种按 TA 所有歌的文字来定：有一成半的歌带假名就算日语歌手，
    // 这样《Lemon》这种英文歌名也能跟着米津玄师算进日语。
    const artistLang = new Map()
    for (const [key, counts] of artistScriptCounts) {
      const share = (lang) => (counts[lang] || 0) / counts.total
      let lang = 'en'
      if (share('ja') >= 0.15) lang = 'ja'
      else if (share('ko') >= 0.15) lang = 'ko'
      else if (share('zh') >= 0.3) lang = 'zh'
      else if (share('ru') >= 0.3) lang = 'ru'
      artistLang.set(key, lang)
    }

    for (const stat of stats) {
      const counts = { zh: 0, ja: 0, ko: 0, en: 0, ru: 0 }
      let total = 0
      for (const item of stat.trackArtists) {
        const lang = (item.artistKeys.length && artistLang.get(item.artistKeys[0])) || item.fallbackScript
        if (lang && counts[lang] !== undefined) {
          counts[lang] += 1
          total += 1
        }
      }
      stat.trackArtists = null
      if (total > 0) {
        stat.langShare = LANGS.map((lang) => counts[lang] / total)
      }
    }

    return { stats, artistDisplayNames }
  }

  // 第 2 步：TF-IDF 余弦相似度。posting 表累加，只算真有交集的歌单对。
  function addCosineSimilarity(target, count, featureMaps, weight, { sublinear = true } = {}) {
    const documentFrequency = new Map()
    for (const features of featureMaps) {
      for (const key of features.keys()) {
        documentFrequency.set(key, (documentFrequency.get(key) || 0) + 1)
      }
    }

    const postings = new Map()
    const idfByKey = new Map()
    featureMaps.forEach((features, index) => {
      let normSquared = 0
      const weighted = []
      for (const [key, tf] of features) {
        let idf = idfByKey.get(key)
        if (idf === undefined) {
          idf = Math.log(1 + count / documentFrequency.get(key))
          idfByKey.set(key, idf)
        }
        const value = (sublinear ? Math.sqrt(tf) : 1) * idf
        normSquared += value * value
        if (documentFrequency.get(key) > 1) weighted.push([key, value])
      }
      const norm = Math.sqrt(normSquared) || 1
      for (const [key, value] of weighted) {
        let list = postings.get(key)
        if (!list) {
          list = []
          postings.set(key, list)
        }
        list.push(index, value / norm)
      }
    })

    for (const list of postings.values()) {
      for (let a = 0; a < list.length; a += 2) {
        const i = list[a]
        const wa = list[a + 1] * weight
        for (let b = a + 2; b < list.length; b += 2) {
          const j = list[b]
          const contribution = wa * list[b + 1]
          target[i * count + j] += contribution
          target[j * count + i] += contribution
        }
      }
    }

    return idfByKey
  }

  function addLanguageSimilarity(target, count, stats, weight) {
    const mean = LANGS.map(() => 0)
    let known = 0
    for (const stat of stats) {
      if (!stat.langShare) continue
      known += 1
      stat.langShare.forEach((value, index) => { mean[index] += value })
    }
    if (known < 2) return
    for (let index = 0; index < mean.length; index += 1) mean[index] /= known

    const centered = stats.map((stat) => {
      if (!stat.langShare) return null
      const vector = stat.langShare.map((value, index) => value - mean[index])
      const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
      return norm > 0.05 ? vector.map((value) => value / norm) : null
    })

    for (let i = 0; i < count; i += 1) {
      if (!centered[i]) continue
      for (let j = i + 1; j < count; j += 1) {
        if (!centered[j]) continue
        let dot = 0
        for (let k = 0; k < LANGS.length; k += 1) dot += centered[i][k] * centered[j][k]
        if (dot > 0) {
          target[i * count + j] += dot * weight
          target[j * count + i] += dot * weight
        }
      }
    }
  }

  function buildSimilarity(stats) {
    const count = stats.length
    const similarity = new Float32Array(count * count)
    const artistIdf = addCosineSimilarity(similarity, count, stats.map((stat) => stat.artistCounts), WEIGHTS.artist)
    addCosineSimilarity(similarity, count, stats.map((stat) => stat.albumCounts), WEIGHTS.album)
    addCosineSimilarity(
      similarity,
      count,
      stats.map((stat) => new Map([...stat.trackIds].map((id) => [id, 1]))),
      WEIGHTS.track,
      { sublinear: false }
    )
    addCosineSimilarity(
      similarity,
      count,
      stats.map((stat) => new Map([...stat.nameTokens].map((token) => [token, 1]))),
      WEIGHTS.name,
      { sublinear: false }
    )
    addLanguageSimilarity(similarity, count, stats, WEIGHTS.lang)
    return { similarity, artistIdf }
  }

  function rankNeighbors(similarity, count, index) {
    const ranked = []
    for (let other = 0; other < count; other += 1) {
      if (other === index) continue
      const score = similarity[index * count + other]
      if (score > 0) ranked.push({ index: other, score })
    }
    ranked.sort((left, right) => right.score - left.score || left.index - right.index)
    return ranked
  }

  function describeSharedArtists(left, right, artistIdf, artistDisplayNames, limit = 3) {
    const [small, large] = left.artistCounts.size <= right.artistCounts.size
      ? [left.artistCounts, right.artistCounts]
      : [right.artistCounts, left.artistCounts]
    const shared = []
    for (const [key, countInSmall] of small) {
      const countInLarge = large.get(key)
      if (!countInLarge) continue
      shared.push({
        key,
        weight: Math.sqrt(Math.min(countInSmall, countInLarge)) * (artistIdf.get(key) || 1),
      })
    }
    shared.sort((a, b) => b.weight - a.weight || (a.key < b.key ? -1 : 1))
    return {
      total: shared.length,
      names: shared.slice(0, limit).map((item) => artistDisplayNames.get(item.key) || item.key),
    }
  }

  function countSharedTracks(left, right) {
    const [small, large] = left.trackIds.size <= right.trackIds.size
      ? [left.trackIds, right.trackIds]
      : [right.trackIds, left.trackIds]
    let shared = 0
    for (const id of small) {
      if (large.has(id)) shared += 1
    }
    return shared
  }

  function createSeededRandom(seed) {
    let value = seed >>> 0
    return () => {
      value = (value + 0x6d2b79f5) >>> 0
      let t = value
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  // 冷启动的初始位置：经典 MDS（把“1 - 相似度”当距离，取最大的两个主轴）。
  // 这样大格局每次都一样，不靠随机数碰运气。
  function computeInitialPositions(similarity, count) {
    const centered = new Float64Array(count * count)
    const rowMean = new Float64Array(count)
    let totalMean = 0
    for (let i = 0; i < count; i += 1) {
      for (let j = 0; j < count; j += 1) {
        const distance = i === j ? 0 : 1 - Math.min(1, similarity[i * count + j])
        const squared = distance * distance
        centered[i * count + j] = squared
        rowMean[i] += squared / count
      }
      totalMean += rowMean[i] / count
    }
    for (let i = 0; i < count; i += 1) {
      for (let j = 0; j < count; j += 1) {
        centered[i * count + j] = -0.5 * (centered[i * count + j] - rowMean[i] - rowMean[j] + totalMean)
      }
    }

    const random = createSeededRandom(20261128)
    const axes = []
    for (let axis = 0; axis < 2; axis += 1) {
      let vector = Float64Array.from({ length: count }, () => random() - 0.5)
      let eigenvalue = 0
      for (let iteration = 0; iteration < 80; iteration += 1) {
        const next = new Float64Array(count)
        for (let i = 0; i < count; i += 1) {
          let sum = 0
          const offset = i * count
          for (let j = 0; j < count; j += 1) sum += centered[offset + j] * vector[j]
          next[i] = sum
        }
        for (const previous of axes) {
          let dot = 0
          for (let i = 0; i < count; i += 1) dot += next[i] * previous.vector[i]
          for (let i = 0; i < count; i += 1) next[i] -= dot * previous.vector[i]
        }
        let norm = 0
        for (let i = 0; i < count; i += 1) norm += next[i] * next[i]
        norm = Math.sqrt(norm)
        if (norm < 1e-12) break
        eigenvalue = norm
        for (let i = 0; i < count; i += 1) next[i] /= norm
        vector = next
      }
      axes.push({ vector, eigenvalue })
    }

    return { xs: axes[0].vector, ys: axes[1].vector }
  }

  // 第 3 步：力导向。相似的拉近，所有星球互相推开，再轻轻往中心收。
  function runForceLayout({ xs, ys, radii, edges, iterations, startTemperature }) {
    const count = xs.length
    if (count < 2) return
    const averageRadius = radii.reduce((sum, radius) => sum + radius, 0) / count
    const ideal = averageRadius * 2.4 + 26
    const maxStep = ideal * 0.9
    const dx = new Float64Array(count)
    const dy = new Float64Array(count)

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      const progress = iteration / iterations
      const temperature = startTemperature * (1 - progress) + 0.01
      dx.fill(0)
      dy.fill(0)

      for (let i = 0; i < count; i += 1) {
        for (let j = i + 1; j < count; j += 1) {
          let vx = xs[i] - xs[j]
          let vy = ys[i] - ys[j]
          let distance = Math.sqrt(vx * vx + vy * vy)
          if (distance < 0.01) {
            const angle = ((i * 31 + j * 17) % 360) * (Math.PI / 180)
            vx = Math.cos(angle) * 0.01
            vy = Math.sin(angle) * 0.01
            distance = 0.01
          }
          const mass = (radii[i] + radii[j]) / (2 * averageRadius)
          let force = (ideal * ideal * mass) / distance
          const minDistance = radii[i] + radii[j] + 22
          if (distance < minDistance) {
            force += (minDistance - distance) * 6
          }
          const fx = (vx / distance) * force
          const fy = (vy / distance) * force
          dx[i] += fx
          dy[i] += fy
          dx[j] -= fx
          dy[j] -= fy
        }
      }

      for (const edge of edges) {
        const vx = xs[edge.a] - xs[edge.b]
        const vy = ys[edge.a] - ys[edge.b]
        const distance = Math.sqrt(vx * vx + vy * vy) || 0.01
        const rest = radii[edge.a] + radii[edge.b] + 10
        if (distance <= rest) continue
        const force = (edge.pull * (distance - rest) * (distance - rest)) / ideal
        const fx = (vx / distance) * force
        const fy = (vy / distance) * force
        dx[edge.a] -= fx
        dy[edge.a] -= fy
        dx[edge.b] += fx
        dy[edge.b] += fy
      }

      // 画面是横的，往中心收的力纵向更强一点，星图自然摊成横向的椭圆
      const gravity = ideal * 0.022
      for (let i = 0; i < count; i += 1) {
        dx[i] -= xs[i] * gravity / (LAYOUT_ASPECT * LAYOUT_ASPECT)
        dy[i] -= ys[i] * gravity
      }

      const stepLimit = maxStep * temperature
      for (let i = 0; i < count; i += 1) {
        const length = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i])
        if (length < 1e-9) continue
        const step = Math.min(length, stepLimit)
        xs[i] += (dx[i] / length) * step
        ys[i] += (dy[i] / length) * step
      }
    }
  }

  function buildGalaxy(playlists, options = {}) {
    const source = (Array.isArray(playlists) ? playlists : []).filter((playlist) => playlist && playlist.id !== undefined)
    const count = source.length
    if (!count) {
      return { nodes: [], links: [], bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } }
    }

    const { stats, artistDisplayNames } = collectPlaylistStats(source)
    const { similarity, artistIdf } = buildSimilarity(stats)
    const radii = stats.map((stat) => radiusForTrackCount(stat.trackCount))
    const rankedNeighbors = stats.map((_, index) => rankNeighbors(similarity, count, index))

    const edgeMap = new Map()
    rankedNeighbors.forEach((ranked, index) => {
      for (const neighbor of ranked.slice(0, NEIGHBOR_COUNT)) {
        if (neighbor.score < EDGE_MIN_SCORE) break
        const a = Math.min(index, neighbor.index)
        const b = Math.max(index, neighbor.index)
        const key = a * count + b
        if (!edgeMap.has(key)) {
          edgeMap.set(key, { a, b, score: neighbor.score, pull: Math.pow(Math.min(1, neighbor.score), 0.8) * 2.2 })
        }
      }
    })
    const edges = [...edgeMap.values()]

    const xs = new Float64Array(count)
    const ys = new Float64Array(count)
    const previous = options.previousPositions instanceof Map ? options.previousPositions : null
    const hasPrevious = stats.map((stat) => Boolean(previous && previous.has(stat.id)))
    const coverage = hasPrevious.filter(Boolean).length / count
    const warmStart = coverage >= WARM_START_COVERAGE

    if (warmStart) {
      // 上次排好的位置接着用，新歌单落在最像它的那颗旁边，只做小幅调整。
      // 这样加一张歌单不会让整张图换个样。
      stats.forEach((stat, index) => {
        if (!hasPrevious[index]) return
        const position = previous.get(stat.id)
        xs[index] = Number(position.x) || 0
        ys[index] = Number(position.y) || 0
      })
      stats.forEach((stat, index) => {
        if (hasPrevious[index]) return
        const anchor = rankedNeighbors[index].find((neighbor) => hasPrevious[neighbor.index])
        const angle = ((index * 137.5) % 360) * (Math.PI / 180)
        const baseX = anchor ? xs[anchor.index] : 0
        const baseY = anchor ? ys[anchor.index] : 0
        const offset = anchor ? radii[index] + radii[anchor.index] + 12 : 0
        xs[index] = baseX + Math.cos(angle) * offset
        ys[index] = baseY + Math.sin(angle) * offset
      })
    } else if (count > 2) {
      const initial = computeInitialPositions(similarity, count)
      const averageRadius = radii.reduce((sum, radius) => sum + radius, 0) / count
      const spread = (averageRadius * 2.4 + 26) * Math.sqrt(count) * 1.6
      for (let index = 0; index < count; index += 1) {
        xs[index] = initial.xs[index] * spread * LAYOUT_ASPECT
        ys[index] = initial.ys[index] * spread
      }
    } else if (count === 2) {
      xs[0] = -40
      xs[1] = 40
    }

    // settled：这些位置就是同一份歌单上次排出来的，原样沿用，重开应用星球不会挪窝
    if (!(options.settled && coverage === 1)) {
      runForceLayout({
        xs,
        ys,
        radii,
        edges,
        iterations: warmStart ? WARM_ITERATIONS : FULL_ITERATIONS,
        startTemperature: warmStart ? 0.25 : 1,
      })
    }

    let centerX = 0
    let centerY = 0
    for (let index = 0; index < count; index += 1) {
      centerX += xs[index] / count
      centerY += ys[index] / count
    }

    const nodes = stats.map((stat, index) => ({
      id: stat.id,
      name: stat.name,
      trackCount: stat.trackCount,
      x: xs[index] - centerX,
      y: ys[index] - centerY,
      r: radii[index],
      neighbors: rankedNeighbors[index]
        .slice(0, TOOLTIP_NEIGHBOR_COUNT)
        .filter((neighbor) => neighbor.score >= TOOLTIP_MIN_SCORE)
        .map((neighbor) => {
          const shared = describeSharedArtists(stat, stats[neighbor.index], artistIdf, artistDisplayNames)
          return {
            id: stats[neighbor.index].id,
            name: stats[neighbor.index].name,
            score: neighbor.score,
            sharedArtists: shared.names,
            sharedArtistCount: shared.total,
            sharedTrackCount: countSharedTracks(stat, stats[neighbor.index]),
          }
        }),
    }))

    const linkKeys = new Set()
    const links = []
    rankedNeighbors.forEach((ranked, index) => {
      for (const neighbor of ranked.slice(0, 2)) {
        if (neighbor.score < LINK_MIN_SCORE) break
        const a = Math.min(index, neighbor.index)
        const b = Math.max(index, neighbor.index)
        const key = a * count + b
        if (linkKeys.has(key)) continue
        linkKeys.add(key)
        links.push({ a: stats[a].id, b: stats[b].id, score: neighbor.score })
      }
    })

    const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    for (const node of nodes) {
      bounds.minX = Math.min(bounds.minX, node.x - node.r)
      bounds.minY = Math.min(bounds.minY, node.y - node.r)
      bounds.maxX = Math.max(bounds.maxX, node.x + node.r)
      bounds.maxY = Math.max(bounds.maxY, node.y + node.r)
    }

    return { nodes, links, bounds }
  }

  // 星球表面的“地点”：歌单里第 index 首歌在单位圆盘上的位置。
  // 沿一条从中心往外绕的螺旋等距排开，所以顺序播放时飞船是一站挨一站地绕着走，不会满星球乱跳。
  const SURFACE_FILL = 0.88
  function surfacePoint(index, total) {
    if (total <= 1) return { x: 0, y: 0 }
    const t = index + 0.5
    const distance = Math.sqrt(t / total) * SURFACE_FILL
    const angle = 2 * Math.sqrt(Math.PI * t)
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance }
  }

  // 相邻两个地点之间的间隔（同样以星球半径为 1）
  function surfaceSpacing(total) {
    return total <= 1 ? SURFACE_FILL : SURFACE_FILL * Math.sqrt(Math.PI / total)
  }

  // 歌单内容没变就不用重算：id、歌曲数、更新时间拼成一个签名。
  function buildSignature(playlists) {
    let hash = 2166136261
    const feed = (text) => {
      for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index)
        hash = Math.imul(hash, 16777619)
      }
    }
    for (const playlist of playlists || []) {
      feed(`${playlist.id}:${(playlist.tracks || []).length}:${playlist.trackUpdateTime || 0}:${playlist.name || ''}|`)
    }
    return `${(playlists || []).length}-${(hash >>> 0).toString(36)}`
  }

  return { buildGalaxy, buildSignature, radiusForTrackCount, surfacePoint, surfaceSpacing }
})
