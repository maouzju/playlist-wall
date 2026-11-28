// 歌单星图：把歌单按相似度排进一片三维星空，并判断每张歌单的风格。
// 纯计算模块，不碰 DOM；浏览器里挂到 window.GalaxyLayout，Node 测试里可以直接 require。
//
// 思路分四步：
// 1. 给每张歌单做“指纹”：歌手、专辑、歌曲、歌单名里的词、语种占比。
// 2. 两两比对指纹得到 0~1 的相似度（越冷门的共同点越值钱，人人都有的歌手不算数）。
// 3. 力导向排版：相似的互相拉近，所有星球互相推开，迭代到稳定。
// 4. 认风格：先看歌单名和简介里的词，再看歌名专辑名的特征，还认不出来就跟最像的邻居走。
//    风格决定这颗星球长什么样（摇滚是熔岩星球，古典是带环的冰星球……）。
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
  // 三个方向摊开的比例：横向最宽（屏幕是横的），高度和纵深一样。
  // 纵深不能比高度收得更紧，否则歌单少的时候会被压成一张平面，转起来就不像 3D 了
  const AXIS_SPREAD = [1.6, 1, 1]
  // 排版时每颗星球按自己半径的两倍占地方：星球之间隔着大片空，才像太空，不会挤成一堆球
  const ORBIT_ROOM = 2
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

  // 风格 → 星球。words 里的英文按整词匹配，中文按包含匹配。
  const STYLES = [
    {
      id: 'classical', label: '古典', planet: '五线谱星球',
      words: ['classical', 'classic', 'baroque', 'bach', 'mozart', 'beethoven', 'chopin', 'debussy', 'satie', 'piano',
        'symphony', 'orchestra', 'impressionism', 'neoclassical', 'chamber',
        '古典', '巴赫', '莫扎特', '贝多芬', '肖邦', '德彪西', '萨蒂', '钢琴', '交响', '室内乐', '巴洛克', '管风琴', '协奏', '奏鸣', '印象派'],
    },
    {
      id: 'jazz', label: '爵士', planet: '唱片星球',
      words: ['jazz', 'bossa', 'bossanova', 'swing', 'blues', 'soul', 'funk', 'bebop', '爵士', '蓝调', '布鲁斯', '放克', '灵魂乐'],
    },
    {
      id: 'rock', label: '摇滚', planet: '碎裂星球',
      words: ['rock', 'postrock', 'metal', 'punk', 'grunge', 'emo', 'hardcore', 'shoegaze', 'indie',
        '摇滚', '金属', '朋克', '后摇', '数摇', '乐队'],
    },
    {
      id: 'electronic', label: '电子', planet: '频谱星球',
      words: ['electro', 'electronic', 'electronica', 'edm', 'synth', 'synthwave', 'house', 'techno', 'trance', 'dubstep',
        'dnb', 'breakcore', 'idm', 'vaporwave', 'chiptune', 'cyber', 'cyberpunk', 'digital', 'minimal', 'remix', 'aero',
        '电子', '电音', '赛博', '蒸汽波', '合成器', '舞曲'],
    },
    {
      id: 'folk', label: '民谣', planet: '森林星球',
      words: ['folk', 'acoustic', 'country', 'bluegrass', '民谣', '乡村', '木吉他', '弹唱'],
    },
    {
      id: 'ambient', label: '氛围', planet: '极光星球',
      words: ['ambient', 'chill', 'chillout', 'lofi', 'sleep', 'relax', 'calm', 'meditation', 'dreamy', 'liminal', 'peace',
        'nostalgia', 'doomer',
        '氛围', '助眠', '睡眠', '安眠', '睡前', '冥想', '脑波', '白噪', '自然音', '治愈', '放松', '轻音乐', '纯音乐',
        '空灵', '缥缈', '学习', '专注', '起床'],
    },
    {
      id: 'anime', label: '日系', planet: '樱花星球',
      words: ['anime', 'acg', 'vocaloid', 'touhou', 'jpop', 'jmusic', 'japan', 'japanese', 'kawaii', 'shibuya', 'citypop',
        '二次元', '动漫', '动画', '番剧', '初音', '东方', '原曲', '术力口', '日系', '日语', '中二'],
    },
    {
      id: 'hiphop', label: '说唱', planet: '金链星球',
      words: ['hiphop', 'rap', 'trap', 'rnb', '说唱', '嘻哈', '饶舌'],
    },
    {
      id: 'ost', label: '原声', planet: '水晶星球',
      words: ['ost', 'soundtrack', 'bgm', 'score', 'game', 'games', 'combat', 'dungeon',
        '原声', '配乐', '游戏', '电影', '影视', '电动'],
    },
    {
      id: 'pop', label: '流行', planet: '海陆星球',
      words: ['pop', 'kpop', 'mandopop', 'cpop', 'hits', '流行', '华语', '热歌', '粤语', '国语', '喜欢的音乐'],
    },
  ]
  const UNKNOWN_STYLE = { id: 'unknown', label: '', planet: '荒月' }
  const STYLE_BY_ID = new Map(STYLES.map((style) => [style.id, style]))

  const TRACK_HINTS = {
    classical: /\b(op\.?\s?\d|bwv|k\.\s?\d|sonata|concerto|symphony|prelude|fugue|nocturne|partita|cantata|allegro|adagio|andante)\b|奏鸣曲|协奏曲|交响曲|前奏曲|赋格|圆舞曲/i,
    ost: /original soundtrack|\bo\.?s\.?t\b|soundtrack|原声|サウンドトラック|サントラ|配乐/i,
    electronic: /\bremix\b|\bmix\)|\bedit\)|\bvip\)/i,
  }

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
    return Math.max(5.5, Math.min(23, 3.5 + 0.75 * Math.sqrt(count)))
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
      const hintCounts = { classical: 0, ost: 0, electronic: 0 }

      for (const track of playlist.tracks || []) {
        const trackId = Number(track?.id || 0)
        if (!trackId || trackIds.has(trackId)) continue
        trackIds.add(trackId)

        const hintText = `${track?.name || ''} ${track?.album || ''}`
        for (const key of Object.keys(TRACK_HINTS)) {
          if (TRACK_HINTS[key].test(hintText)) hintCounts[key] += 1
        }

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
        description: String(playlist.description || ''),
        trackCount: Math.max(Number(playlist.trackCount || 0), trackIds.size),
        loadedTrackCount: trackIds.size,
        artistCounts,
        albumCounts,
        trackIds,
        trackArtists,
        hintCounts,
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

  // 第 4 步：认风格
  function scoreStyleWords(text, weight, scores) {
    if (!text) return
    // 英文先把连字符去掉再切词：hip-hop → hiphop，post-rock → postrock，j-pop → jpop；
    // 相邻两个词也拼起来试一次：math rock → mathrock，city pop → citypop
    const joined = text.replace(/[-']/g, '')
    const compact = joined.replace(/[^a-z0-9]+/g, '')
    const latin = joined.match(/[a-z0-9]+/g) || []
    const words = new Set(latin)
    for (let index = 0; index + 1 < latin.length; index += 1) words.add(latin[index] + latin[index + 1])

    for (const style of STYLES) {
      let best = 0
      for (const word of style.words) {
        const isLatin = /^[a-z0-9]+$/.test(word)
        if (isLatin && !words.has(word)) continue
        const haystack = isLatin ? compact : text
        const position = haystack.indexOf(word)
        if (position < 0) continue
        // 写在前面的词更说明问题：“jazz hip-hop”先算爵士
        best = Math.max(best, 1 + 0.2 * (1 - position / Math.max(1, haystack.length)))
      }
      if (best > 0) scores.set(style.id, (scores.get(style.id) || 0) + best * weight)
    }
  }

  function detectStyles(stats, rankedNeighbors) {
    const picks = stats.map((stat) => {
      const scores = new Map()
      scoreStyleWords(normalizeText(stat.name), 3, scores)
      scoreStyleWords(normalizeText(stat.description).slice(0, 300), 0.6, scores)

      const loaded = stat.loadedTrackCount
      if (loaded >= 4) {
        if (stat.hintCounts.classical / loaded >= 0.2) scores.set('classical', (scores.get('classical') || 0) + 2.4)
        if (stat.hintCounts.ost / loaded >= 0.3) scores.set('ost', (scores.get('ost') || 0) + 2)
        if (stat.hintCounts.electronic / loaded >= 0.25) scores.set('electronic', (scores.get('electronic') || 0) + 1.6)
        if (stat.langShare) {
          const [zh, ja] = stat.langShare
          if (ja >= 0.55) scores.set('anime', (scores.get('anime') || 0) + 1.2)
          if (zh >= 0.6) scores.set('pop', (scores.get('pop') || 0) + 0.9)
        }
      }

      let best = ''
      let bestScore = 0
      for (const [id, score] of scores) {
        if (score > bestScore) {
          best = id
          bestScore = score
        }
      }
      return { id: best, source: best ? 'own' : '' }
    })

    // 自己认不出来的，看最像的几个邻居是什么风格，票数够就跟着走（做两轮，能隔一层传过去）
    for (let round = 0; round < 2; round += 1) {
      const next = picks.map((pick) => ({ ...pick }))
      picks.forEach((pick, index) => {
        if (pick.id) return
        const votes = new Map()
        for (const neighbor of rankedNeighbors[index].slice(0, NEIGHBOR_COUNT)) {
          if (neighbor.score < TOOLTIP_MIN_SCORE) break
          const other = picks[neighbor.index]
          if (!other.id) continue
          votes.set(other.id, (votes.get(other.id) || 0) + neighbor.score * (other.source === 'own' ? 1 : 0.6))
        }
        let best = ''
        let bestVote = 0
        for (const [id, vote] of votes) {
          if (vote > bestVote) {
            best = id
            bestVote = vote
          }
        }
        if (best && bestVote >= 0.12) next[index] = { id: best, source: 'neighbors' }
      })
      next.forEach((pick, index) => { picks[index] = pick })
    }

    return picks.map((pick) => {
      const style = STYLE_BY_ID.get(pick.id) || UNKNOWN_STYLE
      return { id: style.id, label: style.label, planet: style.planet, guessed: pick.source === 'neighbors' }
    })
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

  // 冷启动的初始位置：经典 MDS（把“1 - 相似度”当距离，取最大的三个主轴）。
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
    for (let axis = 0; axis < 3; axis += 1) {
      let vector = Float64Array.from({ length: count }, () => random() - 0.5)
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
          for (let i = 0; i < count; i += 1) dot += next[i] * previous[i]
          for (let i = 0; i < count; i += 1) next[i] -= dot * previous[i]
        }
        let norm = 0
        for (let i = 0; i < count; i += 1) norm += next[i] * next[i]
        norm = Math.sqrt(norm)
        if (norm < 1e-12) break
        for (let i = 0; i < count; i += 1) next[i] /= norm
        vector = next
      }
      axes.push(vector)
    }
    return axes
  }

  // 第 3 步：力导向。相似的拉近，所有星球互相推开，再轻轻往中心收。
  // points[axis][index]，三个轴一起算。
  function runForceLayout({ points, radii, edges, iterations, startTemperature }) {
    const count = radii.length
    if (count < 2) return
    const averageRadius = radii.reduce((sum, radius) => sum + radius, 0) / count
    const ideal = averageRadius * 2.4 + 26
    const maxStep = ideal * 0.9
    const [xs, ys, zs] = points
    const dx = new Float64Array(count)
    const dy = new Float64Array(count)
    const dz = new Float64Array(count)

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      const temperature = startTemperature * (1 - iteration / iterations) + 0.01
      dx.fill(0)
      dy.fill(0)
      dz.fill(0)

      for (let i = 0; i < count; i += 1) {
        for (let j = i + 1; j < count; j += 1) {
          let vx = xs[i] - xs[j]
          let vy = ys[i] - ys[j]
          let vz = zs[i] - zs[j]
          let distance = Math.sqrt(vx * vx + vy * vy + vz * vz)
          if (distance < 0.01) {
            const angle = ((i * 31 + j * 17) % 360) * (Math.PI / 180)
            vx = Math.cos(angle) * 0.01
            vy = Math.sin(angle) * 0.01
            vz = 0
            distance = 0.01
          }
          const mass = (radii[i] + radii[j]) / (2 * averageRadius)
          let force = (ideal * ideal * mass) / distance
          const minDistance = radii[i] + radii[j] + 22
          if (distance < minDistance) {
            force += (minDistance - distance) * 6
          }
          const scale = force / distance
          dx[i] += vx * scale
          dy[i] += vy * scale
          dz[i] += vz * scale
          dx[j] -= vx * scale
          dy[j] -= vy * scale
          dz[j] -= vz * scale
        }
      }

      for (const edge of edges) {
        const vx = xs[edge.a] - xs[edge.b]
        const vy = ys[edge.a] - ys[edge.b]
        const vz = zs[edge.a] - zs[edge.b]
        const distance = Math.sqrt(vx * vx + vy * vy + vz * vz) || 0.01
        const rest = radii[edge.a] + radii[edge.b] + 10
        if (distance <= rest) continue
        const scale = (edge.pull * (distance - rest) * (distance - rest)) / ideal / distance
        dx[edge.a] -= vx * scale
        dy[edge.a] -= vy * scale
        dz[edge.a] -= vz * scale
        dx[edge.b] += vx * scale
        dy[edge.b] += vy * scale
        dz[edge.b] += vz * scale
      }

      // 往中心收的力：摊得越开的方向收得越轻
      const gravity = ideal * 0.03
      for (let i = 0; i < count; i += 1) {
        dx[i] -= xs[i] * gravity / (AXIS_SPREAD[0] * AXIS_SPREAD[0])
        dy[i] -= ys[i] * gravity / (AXIS_SPREAD[1] * AXIS_SPREAD[1])
        dz[i] -= zs[i] * gravity / (AXIS_SPREAD[2] * AXIS_SPREAD[2])
      }

      const stepLimit = maxStep * temperature
      for (let i = 0; i < count; i += 1) {
        const length = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i] + dz[i] * dz[i])
        if (length < 1e-9) continue
        const step = Math.min(length, stepLimit) / length
        xs[i] += dx[i] * step
        ys[i] += dy[i] * step
        zs[i] += dz[i] * step
      }
    }
  }

  function buildGalaxy(playlists, options = {}) {
    const source = (Array.isArray(playlists) ? playlists : []).filter((playlist) => playlist && playlist.id !== undefined)
    const count = source.length
    if (!count) {
      return { nodes: [], links: [] }
    }

    const { stats, artistDisplayNames } = collectPlaylistStats(source)
    const { similarity, artistIdf } = buildSimilarity(stats)
    const radii = stats.map((stat) => radiusForTrackCount(stat.trackCount))
    const rooms = radii.map((radius) => radius * ORBIT_ROOM)
    const rankedNeighbors = stats.map((_, index) => rankNeighbors(similarity, count, index))
    const styles = detectStyles(stats, rankedNeighbors)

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

    const points = [new Float64Array(count), new Float64Array(count), new Float64Array(count)]
    const previous = options.previousPositions instanceof Map ? options.previousPositions : null
    const hasPrevious = stats.map((stat) => {
      const position = previous && previous.get(stat.id)
      return Boolean(position && Number.isFinite(position.x) && Number.isFinite(position.y) && Number.isFinite(position.z))
    })
    const coverage = hasPrevious.filter(Boolean).length / count
    const warmStart = coverage >= WARM_START_COVERAGE

    if (warmStart) {
      // 上次排好的位置接着用，新歌单落在最像它的那颗旁边，只做小幅调整。
      // 这样加一张歌单不会让整片星空换个样。
      stats.forEach((stat, index) => {
        if (!hasPrevious[index]) return
        const position = previous.get(stat.id)
        points[0][index] = position.x
        points[1][index] = position.y
        points[2][index] = position.z
      })
      stats.forEach((stat, index) => {
        if (hasPrevious[index]) return
        const anchor = rankedNeighbors[index].find((neighbor) => hasPrevious[neighbor.index])
        const angle = ((index * 137.5) % 360) * (Math.PI / 180)
        const offset = anchor ? rooms[index] + rooms[anchor.index] + 12 : 0
        points[0][index] = (anchor ? points[0][anchor.index] : 0) + Math.cos(angle) * offset
        points[1][index] = (anchor ? points[1][anchor.index] : 0) + Math.sin(angle) * offset
        points[2][index] = (anchor ? points[2][anchor.index] : 0) + Math.sin(angle * 2) * offset * 0.5
      })
    } else if (count > 3) {
      const initial = computeInitialPositions(similarity, count)
      const averageRadius = rooms.reduce((sum, radius) => sum + radius, 0) / count
      const spread = (averageRadius * 2.4 + 26) * Math.cbrt(count) * 2.2
      for (let axis = 0; axis < 3; axis += 1) {
        for (let index = 0; index < count; index += 1) {
          points[axis][index] = initial[axis][index] * spread * AXIS_SPREAD[axis]
        }
      }
    } else {
      for (let index = 0; index < count; index += 1) {
        points[0][index] = (index - (count - 1) / 2) * 90
        points[1][index] = (index % 2) * 30
      }
    }

    // settled：这些位置就是同一份歌单上次排出来的，原样沿用，重开应用星球不会挪窝
    if (!(options.settled && coverage === 1)) {
      runForceLayout({
        points,
        radii: rooms,
        edges,
        iterations: warmStart ? WARM_ITERATIONS : FULL_ITERATIONS,
        startTemperature: warmStart ? 0.25 : 1,
      })
    }

    const center = points.map((axis) => axis.reduce((sum, value) => sum + value, 0) / count)

    const nodes = stats.map((stat, index) => ({
      id: stat.id,
      name: stat.name,
      trackCount: stat.trackCount,
      x: points[0][index] - center[0],
      y: points[1][index] - center[1],
      z: points[2][index] - center[2],
      r: radii[index],
      style: styles[index],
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

    const guestNodes = Array.isArray(options.guests) && options.guests.length
      ? placeGuests(source, nodes, options.guests)
      : []
    return { nodes: guestNodes.length ? [...nodes, ...guestNodes] : nodes, links }
  }

  // 未知星球：网易云推荐过来、用户还没收藏的歌单。
  // 自己的星球一颗都不挪；每颗未知星球落在最像它的那几颗自己的星球中间，
  // 跟谁都不像的排到星图外沿去。
  const GUEST_MIN_SCORE = 0.06
  const GUEST_RADIUS_SCALE = 0.85
  function placeGuests(corePlaylists, coreNodes, guestPlaylists) {
    const coreIds = new Set(corePlaylists.map((playlist) => playlist.id))
    const seenGuestIds = new Set()
    const guests = guestPlaylists.filter((playlist) => {
      if (!playlist || playlist.id === undefined || coreIds.has(playlist.id) || seenGuestIds.has(playlist.id)) return false
      seenGuestIds.add(playlist.id)
      return true
    })
    const coreCount = corePlaylists.length
    if (!guests.length || !coreCount) return []

    const all = [...corePlaylists, ...guests]
    const count = all.length
    const { stats, artistDisplayNames } = collectPlaylistStats(all)
    const { similarity, artistIdf } = buildSimilarity(stats)
    const rankedNeighbors = stats.map((_, index) => rankNeighbors(similarity, count, index))
    const styles = detectStyles(stats, rankedNeighbors)

    let rim = 0
    for (const node of coreNodes) {
      rim = Math.max(rim, Math.hypot(node.x / AXIS_SPREAD[0], node.y / AXIS_SPREAD[1], node.z / AXIS_SPREAD[2]) + node.r)
    }

    const bodies = coreNodes.map((node) => ({ x: node.x, y: node.y, z: node.z, room: node.r * ORBIT_ROOM }))
    const placed = guests.map((playlist, guestIndex) => {
      const index = coreCount + guestIndex
      const radius = radiusForTrackCount(stats[index].trackCount) * GUEST_RADIUS_SCALE
      const room = radius * ORBIT_ROOM
      // 真的像：有共同的歌手或者同一首歌。只是语种、歌单名沾边的不算，不然中文推荐歌单会全挤到同一个角落
      const likeNeighbors = rankedNeighbors[index]
        .filter((neighbor) => neighbor.index < coreCount && neighbor.score >= GUEST_MIN_SCORE)
        .slice(0, 8)
      const coreNeighbors = likeNeighbors.filter((neighbor) => (
        describeSharedArtists(stats[index], stats[neighbor.index], artistIdf, artistDisplayNames, 1).total > 0
        || countSharedTracks(stats[index], stats[neighbor.index]) > 0
      ))
      const anchors = coreNeighbors.slice(0, 3)

      let hash = 2166136261
      for (const char of String(playlist.id)) {
        hash ^= char.charCodeAt(0)
        hash = Math.imul(hash, 16777619)
      }
      const random = createSeededRandom(hash)
      const up = random() * 2 - 1
      const angle = random() * Math.PI * 2
      const ring = Math.sqrt(1 - up * up)
      const direction = [Math.cos(angle) * ring, up, Math.sin(angle) * ring]

      const home = [0, 0, 0]
      let start
      if (anchors.length) {
        let total = 0
        for (const anchor of anchors) {
          const node = coreNodes[anchor.index]
          home[0] += node.x * anchor.score
          home[1] += node.y * anchor.score
          home[2] += node.z * anchor.score
          total += anchor.score
        }
        for (let axis = 0; axis < 3; axis += 1) home[axis] /= total
        // 从最像的那颗旁边出发，再被拉向几颗相像的星球中间
        const nearest = coreNodes[anchors[0].index]
        const offset = nearest.r * ORBIT_ROOM + room + 12
        start = [nearest.x + direction[0] * offset, nearest.y + direction[1] * offset, nearest.z + direction[2] * offset]
      } else {
        // 不像任何一颗：排到外沿。语种之类沾点边的话，排在沾边的那一侧
        const lean = [0, 0, 0]
        for (const neighbor of likeNeighbors.slice(0, 3)) {
          const node = coreNodes[neighbor.index]
          lean[0] += node.x / AXIS_SPREAD[0]
          lean[1] += node.y / AXIS_SPREAD[1]
          lean[2] += node.z / AXIS_SPREAD[2]
        }
        const leanLength = Math.hypot(lean[0], lean[1], lean[2])
        if (leanLength > 1) {
          for (let axis = 0; axis < 3; axis += 1) direction[axis] = direction[axis] * 0.45 + lean[axis] / leanLength
          const length = Math.hypot(direction[0], direction[1], direction[2]) || 1
          for (let axis = 0; axis < 3; axis += 1) direction[axis] /= length
        }
        const distance = rim + room + 30
        for (let axis = 0; axis < 3; axis += 1) home[axis] = direction[axis] * distance * AXIS_SPREAD[axis]
        start = home.slice()
      }
      return { x: start[0], y: start[1], z: start[2], room, radius, home, index, coreNeighbors }
    })

    // 松弛：被“家”拉着，同时不许挤进任何星球的地盘。最后一段只管推开，保证不重叠
    const ROUNDS = 220
    for (let round = 0; round < ROUNDS; round += 1) {
      const pull = round < ROUNDS - 50 ? 0.08 : 0
      placed.forEach((guest, guestIndex) => {
        guest.x += (guest.home[0] - guest.x) * pull
        guest.y += (guest.home[1] - guest.y) * pull
        guest.z += (guest.home[2] - guest.z) * pull
        const pushAway = (other, share) => {
          let vx = guest.x - other.x
          let vy = guest.y - other.y
          let vz = guest.z - other.z
          let distance = Math.sqrt(vx * vx + vy * vy + vz * vz)
          const minDistance = guest.room + other.room + 22
          if (distance >= minDistance) return
          if (distance < 0.01) {
            const angle = (guestIndex * 137.5 * Math.PI) / 180
            vx = Math.cos(angle)
            vy = Math.sin(angle)
            vz = 0.3
            distance = Math.sqrt(vx * vx + vy * vy + vz * vz)
          }
          const step = ((minDistance - distance) / distance) * share
          guest.x += vx * step
          guest.y += vy * step
          guest.z += vz * step
        }
        for (const body of bodies) pushAway(body, 1)
        placed.forEach((other, otherIndex) => {
          if (otherIndex !== guestIndex) pushAway(other, 0.5)
        })
      })
    }

    return placed.map((guest) => {
      const stat = stats[guest.index]
      return {
        id: stat.id,
        name: stat.name,
        trackCount: stat.trackCount,
        x: guest.x,
        y: guest.y,
        z: guest.z,
        r: guest.radius,
        style: styles[guest.index],
        guest: true,
        neighbors: guest.coreNeighbors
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
      }
    })
  }

  // 星球表面的“地点”：歌单里第 index 首歌在单位球面上的位置。
  // 沿一条螺旋从星球的一头绕到另一头、等距排开，所以顺序播放时飞船是一站挨一站地绕着星球走，不会满星球乱跳。
  // 螺旋的起点不放在极点，而是放在北纬 35° 上：从歌单开头播时镜头正对着起点，
  // 对着极点看条纹星球是一圈圈靶心，斜着看才是条纹，星环也是个好看的椭圆。
  const SPIRAL_TILT = (55 * Math.PI) / 180
  const SPIRAL_COS = Math.cos(SPIRAL_TILT)
  const SPIRAL_SIN = Math.sin(SPIRAL_TILT)
  function surfacePoint(index, total) {
    let along = 1
    let sideX = 0
    let sideZ = 0
    if (total > 1) {
      along = 1 - (2 * (index + 0.5)) / total
      const polar = Math.acos(along)
      const azimuth = Math.sqrt(Math.PI * total) * polar
      const ring = Math.sqrt(Math.max(0, 1 - along * along))
      sideX = Math.cos(azimuth) * ring
      sideZ = Math.sin(azimuth) * ring
    }
    return {
      x: sideX * SPIRAL_COS + along * SPIRAL_SIN,
      y: along * SPIRAL_COS - sideX * SPIRAL_SIN,
      z: sideZ,
    }
  }

  // 相邻两个地点之间的间隔（星球半径为 1）
  function surfaceSpacing(total) {
    return total <= 1 ? 2 : Math.sqrt((4 * Math.PI) / total)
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

  return { buildGalaxy, buildSignature, radiusForTrackCount, surfacePoint, surfaceSpacing, STYLES }
})
