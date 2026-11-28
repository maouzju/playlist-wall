const { AsyncLocalStorage } = require('async_hooks')
const fs = require('fs')
const os = require('os')
const path = require('path')
const vm = require('vm')

// NeteaseCloudMusicApi 的包入口会在 require 时同步加载全部 366 个接口模块（共 900+ 文件，
// 冷启动可达数秒）。这里改成按需加载：第一次用到某个接口才加载对应模块文件，
// 第一次真正发请求才加载共享的 util/request 工具链（axios 等）。
const API_NAME_PATTERN = /^[a-z0-9_]+$/i
const apiModuleCache = new Map()
const neteaseRequestContext = new AsyncLocalStorage()
let neteaseRequest = null
let neteaseCookieToJson = null
let axiosRequestControlsReady = false

function ensureAnonymousTokenFile() {
  // NeteaseCloudMusicApi/util/request 顶层会同步读取该文件，原包入口负责创建它
  try {
    const anonymousTokenPath = path.resolve(os.tmpdir(), 'anonymous_token')
    if (!fs.existsSync(anonymousTokenPath)) {
      fs.writeFileSync(anonymousTokenPath, '', 'utf-8')
    }
  } catch (error) {
    console.warn('failed to ensure anonymous token file', error)
  }
}

function callNeteaseRequest(...args) {
  if (!neteaseRequest) {
    ensureAnonymousTokenFile()
    neteaseRequest = require('NeteaseCloudMusicApi/util/request')
  }
  return neteaseRequest(...args)
}

function ensureAxiosRequestControls() {
  if (axiosRequestControlsReady) {
    return
  }

  const axiosModule = require('axios')
  const axios = axiosModule.default || axiosModule
  axios.interceptors.request.use((config) => {
    const context = neteaseRequestContext.getStore()
    if (!context) {
      return config
    }

    const timeoutMs = Number(context.timeoutMs || 0)
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      const configuredTimeoutMs = Number(config.timeout || 0)
      config.timeout = configuredTimeoutMs > 0
        ? Math.min(configuredTimeoutMs, timeoutMs)
        : timeoutMs
    }

    if (context.signal && !config.signal) {
      config.signal = context.signal
    }

    return config
  })
  axiosRequestControlsReady = true
}

function invokeApiWithRequestControls(fn, params, options = {}) {
  ensureAxiosRequestControls()
  return neteaseRequestContext.run({
    timeoutMs: Number(options.timeoutMs || 0),
    signal: options.signal || null,
  }, () => fn(params))
}

function loadApiModule(name) {
  const normalizedName = String(name || '')
  if (apiModuleCache.has(normalizedName)) {
    return apiModuleCache.get(normalizedName)
  }

  let moduleFn = null
  if (API_NAME_PATTERN.test(normalizedName)) {
    try {
      moduleFn = require(`NeteaseCloudMusicApi/module/${normalizedName}.js`)
    } catch {
      moduleFn = null
    }
  }

  apiModuleCache.set(normalizedName, moduleFn)
  return moduleFn
}

function invokeApi(moduleFn, data = {}) {
  if (!neteaseCookieToJson) {
    neteaseCookieToJson = require('NeteaseCloudMusicApi/util/index').cookieToJson
  }

  const cookie = typeof data.cookie === 'string'
    ? neteaseCookieToJson(data.cookie)
    : data.cookie || {}

  return moduleFn({ ...data, cookie }, (...args) => callNeteaseRequest(...args))
}

let packageEntryPath

function getLoadedPackageEntryExports() {
  if (packageEntryPath === undefined) {
    try {
      packageEntryPath = require.resolve('NeteaseCloudMusicApi')
    } catch {
      packageEntryPath = null
    }
  }

  if (!packageEntryPath) {
    return null
  }

  return require.cache[packageEntryPath]?.exports || null
}

function resolveApiFunction(name) {
  // 若完整包入口已被显式加载（例如测试先 require 整包并在其上打桩），
  // 优先复用入口导出，保证打桩生效；入口函数自带 cookie 处理与 request 注入。
  const entryExports = getLoadedPackageEntryExports()
  if (entryExports && typeof entryExports[name] === 'function') {
    return entryExports[name]
  }

  const moduleFn = loadApiModule(name)
  if (typeof moduleFn !== 'function') {
    return null
  }

  return (params) => invokeApi(moduleFn, params)
}

const PLAYLIST_PAGE_SIZE = 1000
const EXPLORE_DETAIL_CONCURRENCY = 4
const ARTIST_EXPLORE_SEED_TRACK_LIMIT = 20
const ARTIST_EXPLORE_PLAYLISTS_PER_SEED = 10
const ARTIST_EXPLORE_VALIDATE_CONCURRENCY = 3
const API_REQUEST_TIMEOUT_MS = 15000
const API_MAX_ATTEMPTS = 5
const API_RETRY_DELAY_MS = 2000
const API_TIMEOUT_MESSAGE = '\u8bf7\u6c42\u8d85\u65f6\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5'
const PLAYBACK_SOURCE_REQUEST_TIMEOUT_MS = 2500
const PLAYBACK_SOURCE_FALLBACK_CRYPTO = 'weapi'
// 取播放地址时必须带桌面端 UA：库默认用 iPhone UA 配 pc 设备信息，会被网易云风控拦成 -460。
const PLAYBACK_SOURCE_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/3.0.18.203152'
const AUDIO_QUALITY_BEST = 'best'
const AUDIO_QUALITY_LOSSLESS = 'lossless'
const AUDIO_QUALITY_EXHIGH = 'exhigh'
const AUDIO_QUALITY_STANDARD = 'standard'
const AUDIO_QUALITY_LEVELS_BEST = [
  'jymaster',
  'sky',
  'jyeffect',
  'hires',
  'lossless',
  'exhigh',
  'standard',
]
const CONCERT_LOOKAHEAD_DAYS = 365
const CONCERT_DETAIL_CONCURRENCY = 1
const CONCERT_DETAIL_REQUEST_DELAY_MS = 1200
const CONCERT_TITLE_FALLBACK = '\u6f14\u51fa'
const CONCERT_EVENT_KEYWORD_RE = /(\u6f14\u5531\u4f1a|\u5de1\u6f14|\u97f3\u4e50\u8282|\u6f14\u51fa|\u7968\u52a1|\u5f00\u7968|livehouse|live house|concert|tour|festival|show)/i
const CONCERT_TICKET_SOURCE_TIMEOUT_MS = 8000
const CONCERT_TICKET_SOURCE_LIMIT = 20
const CONCERT_EXTERNAL_SOURCE_LIMIT = 80
const CONCERT_EXTERNAL_KEYWORD_LIMIT = 100
const CONCERT_EXTERNAL_SEARCH_CONCURRENCY = 4
const CONCERT_EXTERNAL_TICKET_SOURCES = [
  {
    id: 'damai',
    name: '\u5927\u9ea6',
    url: (keyword) => `https://search.damai.cn/search.html?keyword=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'maoyan',
    name: '\u732b\u773c',
    url: (keyword) => `https://www.maoyan.com/search?kw=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'piaoxingqiu',
    name: '\u7968\u661f\u7403',
    url: (keyword) => `https://www.piaoxingqiu.com/search?keyword=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'showstart',
    name: '\u79c0\u52a8',
    url: (keyword) => `https://www.showstart.com/event/list?keyword=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'fenwandao',
    name: '\u7eb7\u73a9\u5c9b',
    url: (keyword) => `https://www.fenwandao.com/search?keyword=${encodeURIComponent(keyword)}`,
  },
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function createTimeoutError(message = API_TIMEOUT_MESSAGE) {
  const error = new Error(message)
  error.code = 'ETIMEDOUT'
  error.status = 408
  return error
}

function createAbortError() {
  const error = new Error('\u8bf7\u6c42\u5df2\u53d6\u6d88')
  error.name = 'AbortError'
  error.code = 'ABORT_ERR'
  return error
}

function isAbortError(error) {
  return error?.name === 'AbortError'
    || error?.code === 'ABORT_ERR'
    || error?.code === 'ERR_CANCELED'
}

function isRetryableApiError(error) {
  const causes = [error, error?.cause].filter(Boolean)
  const status = causes
    .map((item) => Number(item?.status || item?.body?.code || 0))
    .find((value) => value > 0) || 0
  const details = causes.map((item) => [
    item?.code || '',
    item?.message || '',
    item?.body?.msg || '',
    item?.body?.message || '',
  ].join(' ')).join(' ')

  return [408, 429, 500, 502, 503, 504].includes(status)
    || /(ETIMEDOUT|ECONNABORTED|ECONNRESET|EAI_AGAIN|ENETUNREACH|socket hang up|timeout)/i.test(details)
}

// 网易云风控（-460 / -462，「网络环境存在风险」）：换一条路由通常就能过。
function isRiskControlApiError(error) {
  return [error, error?.cause].filter(Boolean).some((item) => {
    const code = Number(item?.body?.code || 0)
    return code === -460 || code === -462
  })
}

function withTimeout(promise, timeoutMs, timeoutMessage = API_TIMEOUT_MESSAGE, signal = null) {
  const normalizedTimeoutMs = Number(timeoutMs || 0)
  if (normalizedTimeoutMs <= 0 && !signal) {
    return Promise.resolve(promise)
  }

  return new Promise((resolve, reject) => {
    let settled = false
    let timer = null

    const cleanup = () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (signal) {
        signal.removeEventListener('abort', handleAbort)
      }
    }

    const settle = (callback, value) => {
      if (settled) {
        return
      }
      settled = true
      cleanup()
      callback(value)
    }

    const handleAbort = () => settle(reject, createAbortError())

    if (signal?.aborted) {
      handleAbort()
      return
    }

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true })
    }

    if (normalizedTimeoutMs > 0) {
      timer = setTimeout(() => {
        settle(reject, createTimeoutError(timeoutMessage))
      }, normalizedTimeoutMs)
    }

    Promise.resolve(promise).then(
      (value) => settle(resolve, value),
      (error) => settle(reject, error)
    )
  })
}

function createApiError(error, fallbackMessage, codeMessages = {}) {
  const body = error?.body || null
  const status = Number(error?.status || body?.code || 0)
  const explicitMessage = status > 0 && codeMessages[status]
    ? codeMessages[status]
    : ''
  const rawMessage = body?.message || body?.msg || error?.message || ''
  const message = explicitMessage
    || (rawMessage && rawMessage !== '[object Object]' ? String(rawMessage) : '')
    || fallbackMessage
    || `API request failed (${status || 'unknown'})`
  const wrapped = new Error(message)
  wrapped.status = status
  wrapped.body = body
  wrapped.cause = error
  return wrapped
}

function ensureApiSuccess(body, fallbackMessage, codeMessages = {}) {
  if (!body || typeof body !== 'object') {
    throw createApiError({}, fallbackMessage, codeMessages)
  }

  const code = Number(body.code || 0)
  if (code > 0 && code !== 200) {
    throw createApiError({ body, status: code }, fallbackMessage, codeMessages)
  }
}

function normalizeSongSource(data, level) {
  return {
    url: data?.url || null,
    level,
    streamDurationMs: Number(data?.time || data?.duration || 0),
    previewStartMs: Number(data?.freeTrialInfo?.start || data?.start || 0),
    previewEndMs: Number(data?.freeTrialInfo?.end || data?.end || 0),
    fee: Number(data?.fee || 0),
    code: Number(data?.code || 0),
    freeTrialInfo: data?.freeTrialInfo || null,
  }
}

function normalizeAudioQualityPreference(input) {
  if (input === AUDIO_QUALITY_LOSSLESS) {
    return AUDIO_QUALITY_LOSSLESS
  }

  if (input === AUDIO_QUALITY_EXHIGH) {
    return AUDIO_QUALITY_EXHIGH
  }

  if (input === AUDIO_QUALITY_STANDARD) {
    return AUDIO_QUALITY_STANDARD
  }

  return AUDIO_QUALITY_BEST
}

function buildSongUrlLevelCandidates(input) {
  const preference = normalizeAudioQualityPreference(input)

  if (preference === AUDIO_QUALITY_LOSSLESS) {
    return ['lossless', 'exhigh', 'standard']
  }

  if (preference === AUDIO_QUALITY_EXHIGH) {
    return ['exhigh', 'standard']
  }

  if (preference === AUDIO_QUALITY_STANDARD) {
    return ['standard']
  }

  return [...AUDIO_QUALITY_LEVELS_BEST]
}

function normalizeArtistEntries(source) {
  const artists = source?.ar || source?.artists || source?.artistNames || []
  if (Array.isArray(artists)) {
    return artists.map((artist) => {
      if (typeof artist === 'string') {
        return {
          id: 0,
          name: artist.trim(),
        }
      }

      return {
        id: Number(artist?.id || artist?.artistId || 0),
        name: String(artist?.name || artist?.artistName || '').trim(),
      }
    }).filter((artist) => artist.name)
  }

  if (typeof artists === 'string') {
    return artists.split(/[\/,\u3001]/).map((item) => ({
      id: 0,
      name: item.trim(),
    })).filter((artist) => artist.name)
  }

  return []
}

function normalizeArtists(source) {
  return normalizeArtistEntries(source).map((artist) => artist.name)
}

function normalizeArtistLookupText(input) {
  return String(input || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function getArtistSearchCandidateNames(artist) {
  return [
    artist?.name,
    ...(Array.isArray(artist?.alias) ? artist.alias : []),
    ...(Array.isArray(artist?.alia) ? artist.alia : []),
    ...(Array.isArray(artist?.transNames) ? artist.transNames : []),
    artist?.trans,
  ]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
}

function pickBestArtistSearchMatch(artists, artistName) {
  const normalizedArtistName = normalizeArtistLookupText(artistName)
  if (!normalizedArtistName) {
    return Array.isArray(artists) && artists.length ? artists[0] : null
  }

  const exactMatch = (artists || []).find((artist) =>
    getArtistSearchCandidateNames(artist)
      .some((candidate) => normalizeArtistLookupText(candidate) === normalizedArtistName)
  )

  return exactMatch || ((artists || [])[0] || null)
}

function dedupeLookupValues(values, limit = 6) {
  const result = []
  const seen = new Set()

  for (const value of values || []) {
    const normalizedValue = normalizeArtistLookupText(value)
    if (!normalizedValue || seen.has(normalizedValue)) {
      continue
    }

    seen.add(normalizedValue)
    result.push(normalizedValue)
    if (result.length >= limit) {
      break
    }
  }

  return result
}

function normalizeArtistResolveContext(context = {}) {
  return {
    trackNames: dedupeLookupValues(context?.trackNames, 6),
    albumNames: dedupeLookupValues(context?.albumNames, 6),
  }
}

function buildArtistResolveQueries(artistName, context = {}) {
  const normalizedArtistName = String(artistName || '').trim()
  if (!normalizedArtistName) {
    return []
  }

  return dedupeLookupValues([
    ...dedupeLookupValues(context.trackNames, 4),
    ...dedupeLookupValues(context.albumNames, 2),
  ], 6).map((value) => `${normalizedArtistName} ${value}`)
}

function normalizeTrackIds(trackIds) {
  return [...new Set(
    (Array.isArray(trackIds) ? trackIds : [trackIds])
      .map((id) => Number(id))
      .filter((id) => id > 0)
  )]
}

function collectMatchedTrackIds(tracks, trackIdSet) {
  if (!(trackIdSet instanceof Set) || !trackIdSet.size || !Array.isArray(tracks)) {
    return []
  }

  return normalizeTrackIds(
    tracks
      .map((track) => Number(track?.id || 0))
      .filter((trackId) => trackIdSet.has(trackId))
  )
}

function getTrackArtistEntries(track) {
  const entries = Array.isArray(track?.artistEntries) && track.artistEntries.length
    ? track.artistEntries
    : normalizeArtistEntries(track)

  return entries
    .map((artist) => ({
      id: Number(artist?.id || artist?.artistId || 0),
      name: String(artist?.name || artist?.artistName || artist || '').trim(),
    }))
    .filter((artist) => artist.id > 0 || artist.name)
}

function collectMatchedArtistTrackIds(tracks, options = {}) {
  if (!Array.isArray(tracks) || !tracks.length) {
    return []
  }

  const targetArtistId = Number(options?.artistId || 0)
  const targetArtistNames = new Set(dedupeLookupValues(options?.artistNames || [], 12))
  if (targetArtistId <= 0 && !targetArtistNames.size) {
    return []
  }

  return normalizeTrackIds(
    tracks.flatMap((track) => {
      const matchesArtist = getTrackArtistEntries(track).some((artist) =>
        (targetArtistId > 0 && Number(artist?.id || 0) === targetArtistId)
        || targetArtistNames.has(normalizeArtistLookupText(artist?.name || ''))
      )
      return matchesArtist ? [Number(track?.id || 0)] : []
    })
  )
}

function shouldHydrateExplorePlaylistTracks(playlist) {
  if (playlist?.tracksError) {
    return false
  }

  const playlistId = Number(playlist?.sourcePlaylistId || playlist?.id || 0)
  const trackCount = Math.max(Number(playlist?.trackCount || 0), 0)
  const loadedTrackCount = Array.isArray(playlist?.tracks) ? playlist.tracks.length : 0
  return playlistId > 0 && trackCount > loadedTrackCount
}

function normalizeTrackRecord(track, index = 0) {
  const source = track?.songInfo || track?.songData || track?.song || track?.track || track || {}
  const album = source?.al || source?.album || {}
  const artistEntries = normalizeArtistEntries(source)

  return {
    id: Number(source?.id || track?.songId || track?.id || 0),
    name: source?.name || track?.name || '',
    artists: artistEntries.map((artist) => artist.name),
    artistEntries,
    album: album?.name || source?.albumName || '',
    albumId: Number(album?.id || source?.albumId || 0),
    albumCoverUrl: album?.picUrl || album?.coverUrl || source?.albumPicUrl || '',
    durationMs: Number(source?.dt || source?.duration || track?.durationMs || 0),
    position: Number(track?.position || source?.position || index + 1),
  }
}

function normalizePlaylistSummary(playlist, overrides = {}) {
  const creator = playlist?.creator || {}

  return {
    id: Number(overrides.id || playlist?.id || 0),
    sourcePlaylistId: Number(overrides.sourcePlaylistId || playlist?.sourcePlaylistId || playlist?.id || 0),
    name: playlist?.name || '',
    trackCount: Number(playlist?.trackCount || 0),
    coverUrl: playlist?.coverImgUrl || playlist?.coverUrl || '',
    specialType: Number(playlist?.specialType || 0),
    trackUpdateTime: Number(playlist?.trackUpdateTime || playlist?.trackNumberUpdateTime || 0),
    updateTime: Number(playlist?.updateTime || 0),
    subscribed: overrides.subscribed !== undefined
      ? Boolean(overrides.subscribed)
      : Boolean(playlist?.subscribed),
    creatorId: Number(overrides.creatorId || creator?.userId || playlist?.creatorId || 0),
    creatorName: overrides.creatorName || creator?.nickname || playlist?.creatorName || '',
    description: overrides.description !== undefined
      ? String(overrides.description || '')
      : String(playlist?.description || playlist?.desc || ''),
    privacy: Number(overrides.privacy !== undefined ? overrides.privacy : playlist?.privacy || 0) === 10 ? 10 : 0,
    playCount: Number(overrides.playCount || playlist?.playCount || 0),
    copywriter: overrides.copywriter || playlist?.copywriter || '',
    exploreSourceLabel: overrides.exploreSourceLabel || playlist?.exploreSourceLabel || '',
    isExplore: overrides.isExplore !== undefined
      ? Boolean(overrides.isExplore)
      : Boolean(playlist?.isExplore),
  }
}

function normalizeExplorePlaylistDetail(playlist, detail, overrides = {}) {
  const summary = normalizePlaylistSummary(detail || playlist, {
    ...overrides,
    id: Number(playlist?.id || detail?.id || 0),
    sourcePlaylistId: Number(playlist?.sourcePlaylistId || playlist?.id || detail?.id || 0),
    isExplore: true,
  })
  const tracks = Array.isArray(detail?.tracks)
    ? detail.tracks.map((track, index) => normalizeTrackRecord(track, index))
    : []
  const expectedTrackCount = Math.max(Number(detail?.trackCount || summary.trackCount || 0), tracks.length)

  return {
    ...summary,
    trackCount: expectedTrackCount,
    tracks,
    tracksError: overrides.tracksError || '',
    hydrated: tracks.length >= expectedTrackCount,
    hydrating: false,
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function isPlainObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function hashPositiveString(input, offset = 900000000) {
  const text = String(input || '')
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return offset + (hash >>> 0) % 99999999
}

function firstNonEmptyString(...values) {
  for (const value of values) {
    if (value === null || value === undefined) {
      continue
    }
    if (Array.isArray(value)) {
      const nested = firstNonEmptyString(...value)
      if (nested) return nested
      continue
    }
    const text = String(value || '').trim()
    if (text) {
      return text
    }
  }
  return ''
}

function getNestedValue(source, path) {
  if (!source || !path) {
    return undefined
  }

  return String(path).split('.').reduce((value, key) => (
    value === null || value === undefined ? undefined : value[key]
  ), source)
}

function firstExistingValue(source, paths = []) {
  for (const path of paths) {
    const value = getNestedValue(source, path)
    if (value !== null && value !== undefined && value !== '') {
      return value
    }
  }

  return undefined
}

function firstNonEmptyStringByPaths(source, paths = []) {
  for (const path of paths) {
    const value = getNestedValue(source, path)
    const text = firstNonEmptyString(value)
    if (text) {
      return text
    }
  }

  return ''
}

function parseCalendarTimestamp(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') {
      continue
    }

    if (typeof value === 'number' || /^\d+$/.test(String(value))) {
      const numericValue = Number(value)
      if (!Number.isFinite(numericValue) || numericValue <= 0) {
        continue
      }
      return numericValue < 100000000000 ? numericValue * 1000 : numericValue
    }

    const parsed = Date.parse(String(value))
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed
    }
  }

  return 0
}

function stripHtml(input) {
  return String(input || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeSongCommentUser(user = {}) {
  return {
    userId: Math.trunc(Number(user?.userId || user?.id || 0)),
    nickname: String(user?.nickname || user?.name || '').trim(),
    avatarUrl: String(user?.avatarUrl || user?.avatar || '').trim(),
    vipType: Math.max(0, Math.trunc(Number(user?.vipRights?.redVipAnnualCount || user?.vipType || 0))),
  }
}

function normalizeSongCommentReference(reference = {}) {
  return {
    commentId: Math.trunc(Number(reference?.beRepliedCommentId || reference?.commentId || 0)),
    content: String(reference?.content || '').trim(),
    user: normalizeSongCommentUser(reference?.user),
  }
}

function normalizeSongCommentLocation(ipLocation) {
  const seen = new Set()
  const parts = []
  const preferredKeys = [
    'location',
    'displayName',
    'name',
    'label',
    'text',
    'zh-CN',
    'zhCN',
    'zh',
    'cn',
    'country',
    'province',
    'city',
    'district',
  ]

  const append = (value, depth = 0) => {
    if (typeof value === 'string') {
      const text = value.trim()
      if (text && text !== '[object Object]' && !seen.has(text)) {
        seen.add(text)
        parts.push(text)
      }
      return
    }
    if (!value || typeof value !== 'object' || depth >= 3) {
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item) => append(item, depth + 1))
      return
    }
    preferredKeys.forEach((key) => append(value[key], depth + 1))
  }

  append(ipLocation)
  return parts.join(' ')
}

function normalizeSongComment(comment = {}) {
  const floor = comment?.showFloorComment && typeof comment.showFloorComment === 'object'
    ? comment.showFloorComment
    : {}
  return {
    commentId: Math.trunc(Number(comment?.commentId || comment?.id || 0)),
    content: String(comment?.content || '').trim(),
    time: Math.max(0, Number(comment?.time || 0)),
    timeStr: String(comment?.timeStr || comment?.timeText || '').trim(),
    liked: Boolean(comment?.liked),
    likedCount: Math.max(0, Math.trunc(Number(comment?.likedCount || 0))),
    user: normalizeSongCommentUser(comment?.user),
    beReplied: asArray(comment?.beReplied).map(normalizeSongCommentReference),
    replyCount: Math.max(
      0,
      Math.trunc(Number(floor?.replyCount || floor?.showReplyCount || comment?.replyCount || 0))
    ),
    ipLocation: normalizeSongCommentLocation(comment?.ipLocation),
  }
}

function normalizeSongCommentPage(body = {}, pageSize = 20) {
  const data = body?.data && typeof body.data === 'object' ? body.data : body
  const comments = asArray(data?.comments || body?.comments).map(normalizeSongComment)
  const totalCount = Math.max(
    comments.length,
    Math.trunc(Number(data?.totalCount ?? body?.totalCount ?? body?.total ?? comments.length) || 0)
  )
  const explicitHasMore = data?.hasMore ?? body?.hasMore
  return {
    comments,
    totalCount,
    hasMore: explicitHasMore === undefined
      ? comments.length >= Math.max(1, Math.trunc(Number(pageSize || 20)))
      : Boolean(explicitHasMore),
    cursor: String(data?.cursor ?? body?.cursor ?? ''),
    time: Number(data?.time ?? body?.time ?? comments.at(-1)?.time ?? -1),
    sortType: Math.trunc(Number(data?.sortType ?? body?.sortType ?? 99) || 99),
  }
}

function normalizeSongCommentId(value, errorMessage) {
  const id = Math.trunc(Number(value || 0))
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(errorMessage)
  }
  return id
}

function normalizeConcertLookupText(input) {
  return normalizeArtistLookupText(stripHtml(input))
}

function normalizeConcertArtistNameForMatch(input) {
  return normalizeConcertLookupText(input)
    .replace(/[\s\u3000"'“”‘’·・•._\-—–:：,，;；/\\|、!?！？()[\]（）【】{}《》<>]+/g, '')
}

// V.A. / 群星 这类合辑占位名不是真实歌手，缩写后只剩 "va" 之类，会子串命中大量演出标题。
const CONCERT_PLACEHOLDER_ARTIST_NAMES = new Set([
  'va', 'vas', 'various', 'variousartist', 'variousartists', 'unknown', 'unknownartist', 'anonymous',
  '群星', '华语群星', '欧美群星', '日韩群星',
  '未知', '未知歌手', '未知艺人', '佚名',
])

function isConcertPlaceholderArtistName(normalizedName) {
  return CONCERT_PLACEHOLDER_ARTIST_NAMES.has(String(normalizedName || ''))
}

// 纯英文短名（如 "eli"、"mew"）子串匹配很容易误伤，要求至少 4 个字符才允许包含匹配。
function canConcertArtistNameSubstringMatch(normalizedName) {
  const name = String(normalizedName || '')
  return /^[\x00-\x7f]+$/.test(name) ? name.length >= 4 : name.length >= 2
}

function normalizeConcertFilterArtistEntries(options = {}) {
  const rawArtists = [
    ...asArray(options?.artistEntries),
    ...asArray(options?.artists),
    ...asArray(options?.favoriteArtistEntries),
    ...asArray(options?.favoriteArtists),
    ...asArray(options?.libraryArtistEntries),
    ...asArray(options?.libraryArtists),
  ]

  const seen = new Set()
  return rawArtists.flatMap((artist) => {
    const name = typeof artist === 'string'
      ? artist.trim()
      : firstNonEmptyString(artist?.name, artist?.artistName)
    const id = Number(typeof artist === 'object' ? (artist?.id || artist?.artistId || 0) : 0)
    const key = id > 0 ? `id:${Math.trunc(id)}` : `name:${normalizeConcertArtistNameForMatch(name)}`
    if ((!name && id <= 0) || seen.has(key) || isConcertPlaceholderArtistName(normalizeConcertArtistNameForMatch(name))) {
      return []
    }
    seen.add(key)
    return [{
      id: Number.isFinite(id) && id > 0 ? Math.trunc(id) : 0,
      name,
      normalizedName: normalizeConcertArtistNameForMatch(name),
    }]
  })
}

function concertEventMatchesFilterArtist(event, artist) {
  if (!event || !artist) {
    return false
  }

  const eventArtists = normalizeCalendarArtistEntries(event)
  if (artist.id > 0 && eventArtists.some((entry) => Number(entry.id || 0) === artist.id)) {
    return true
  }

  const artistName = String(artist.normalizedName || normalizeConcertArtistNameForMatch(artist.name || '')).trim()
  if (!artistName || artistName.length < 2 || isConcertPlaceholderArtistName(artistName)) {
    return false
  }

  const eventArtistNames = eventArtists
    .map((entry) => normalizeConcertArtistNameForMatch(entry.name))
    .filter((name) => name.length >= 2 && !isConcertPlaceholderArtistName(name))
  const artistCanSubstringMatch = canConcertArtistNameSubstringMatch(artistName)
  if (eventArtistNames.some((name) =>
    name === artistName
    || (artistCanSubstringMatch && name.includes(artistName))
    || (canConcertArtistNameSubstringMatch(name) && artistName.includes(name))
  )) {
    return true
  }

  const titleText = normalizeConcertArtistNameForMatch([event.title, event.name].join(' '))
  return Boolean(titleText && artistCanSubstringMatch && titleText.includes(artistName))
}

function filterConcertEventsByArtists(events, options = {}) {
  const artists = normalizeConcertFilterArtistEntries(options)
  if (!artists.length) {
    return asArray(events)
  }

  return asArray(events).filter((event) =>
    artists.some((artist) => concertEventMatchesFilterArtist(event, artist))
  )
}

function normalizeCalendarTargetUrl(input) {
  const raw = String(input || '').trim()
  if (!raw) {
    return ''
  }

  const openUrlPrefix = 'orpheus://openurl?'
  if (raw.toLowerCase().startsWith(openUrlPrefix)) {
    try {
      const params = new URLSearchParams(raw.slice(openUrlPrefix.length))
      const nestedUrl = params.get('url') || ''
      if (nestedUrl) {
        return nestedUrl
      }
    } catch {}
  }

  return raw
}

const CONCERT_TITLE_PATHS = [
  'title',
  'name',
  'eventName',
  'activityName',
  'resourceName',
  'mainTitle',
  'subTitle',
  'subject',
  'showName',
  'performanceName',
  'concertName',
  'resource.title',
  'resource.name',
  'resource.eventName',
  'resource.activityName',
  'resource.resourceName',
  'resource.mainTitle',
  'resource.subTitle',
  'resource.showName',
  'resource.performanceName',
  'resource.concertName',
  'resourceExtInfo.title',
  'resourceExtInfo.name',
  'resourceExtInfo.eventName',
  'resourceExtInfo.activityName',
  'resourceExtInfo.resourceName',
  'resourceExtInfo.mainTitle',
  'resourceExtInfo.subTitle',
  'resourceExtInfo.showName',
  'resourceExtInfo.performanceName',
  'resourceExtInfo.concertName',
  'concert.title',
  'concert.name',
  'concert.eventName',
  'concert.concertName',
  'item.title',
  'item.name',
]

const CONCERT_TIME_PATHS = [
  'startTime',
  'beginTime',
  'eventTime',
  'showTime',
  'performanceTime',
  'time',
  'onlineTime',
  'offlineTime',
  'sellTime',
  'date',
  'showDate',
  'startDate',
  'showStartTime',
  'performanceStartTime',
  'resource.startTime',
  'resource.beginTime',
  'resource.eventTime',
  'resource.showTime',
  'resource.performanceTime',
  'resource.time',
  'resource.onlineTime',
  'resource.offlineTime',
  'resource.sellTime',
  'resource.showDate',
  'resource.showStartTime',
  'resourceExtInfo.startTime',
  'resourceExtInfo.beginTime',
  'resourceExtInfo.eventTime',
  'resourceExtInfo.showTime',
  'resourceExtInfo.performanceTime',
  'resourceExtInfo.time',
  'resourceExtInfo.onlineTime',
  'resourceExtInfo.offlineTime',
  'resourceExtInfo.sellTime',
  'resourceExtInfo.showDate',
  'resourceExtInfo.showStartTime',
  'concert.startTime',
  'concert.beginTime',
  'concert.eventTime',
  'concert.showTime',
  'concert.performanceTime',
  'concert.showStartTime',
]

const CONCERT_END_TIME_PATHS = [
  'endTime',
  'finishTime',
  'stopTime',
  'offlineTime',
  'endDate',
  'showEndTime',
  'performanceEndTime',
  'resource.endTime',
  'resource.finishTime',
  'resource.stopTime',
  'resource.offlineTime',
  'resource.showEndTime',
  'resourceExtInfo.endTime',
  'resourceExtInfo.finishTime',
  'resourceExtInfo.stopTime',
  'resourceExtInfo.offlineTime',
  'resourceExtInfo.showEndTime',
  'concert.endTime',
  'concert.finishTime',
  'concert.stopTime',
  'concert.showEndTime',
]

const CONCERT_CITY_PATHS = [
  'city',
  'cityName',
  'cityname',
  'location.city',
  'location.cityName',
  'venue.city',
  'venue.cityName',
  'venueInfo.city',
  'venueInfo.cityName',
  'site.city',
  'site.cityName',
  'addressInfo.city',
  'addressInfo.cityName',
  'resource.city',
  'resource.cityName',
  'resource.location.city',
  'resource.venue.city',
  'resource.venueInfo.city',
  'resourceExtInfo.city',
  'resourceExtInfo.cityName',
  'resourceExtInfo.location.city',
  'resourceExtInfo.venue.city',
  'resourceExtInfo.venueInfo.city',
  'concert.city',
  'concert.cityName',
  'concert.venue.city',
  'concert.venueInfo.city',
]

const CONCERT_VENUE_PATHS = [
  'venueName',
  'venue.name',
  'venue.title',
  'venue',
  'siteName',
  'site.name',
  'site.title',
  'site',
  'place',
  'placeName',
  'location.name',
  'location.title',
  'address',
  'venueInfo.name',
  'venueInfo.title',
  'venueInfo.venueName',
  'resource.venueName',
  'resource.venue.name',
  'resource.venue.title',
  'resource.venue',
  'resource.siteName',
  'resource.site.name',
  'resource.site',
  'resource.place',
  'resource.location.name',
  'resource.address',
  'resource.venueInfo.name',
  'resource.venueInfo.venueName',
  'resourceExtInfo.venueName',
  'resourceExtInfo.venue.name',
  'resourceExtInfo.venue.title',
  'resourceExtInfo.venue',
  'resourceExtInfo.siteName',
  'resourceExtInfo.site.name',
  'resourceExtInfo.site',
  'resourceExtInfo.place',
  'resourceExtInfo.location.name',
  'resourceExtInfo.address',
  'resourceExtInfo.venueInfo.name',
  'resourceExtInfo.venueInfo.venueName',
  'concert.venueName',
  'concert.venue.name',
  'concert.venue',
  'concert.siteName',
  'concert.place',
  'concert.location.name',
  'concert.address',
]

const CONCERT_URL_PATHS = [
  'url',
  'webUrl',
  'h5Url',
  'linkUrl',
  'targetUrl',
  'actionUrl',
  'shareUrl',
  'schemeUrl',
  'nativeUrl',
  'resource.url',
  'resource.webUrl',
  'resource.h5Url',
  'resource.linkUrl',
  'resource.targetUrl',
  'resource.actionUrl',
  'resource.shareUrl',
  'resource.schemeUrl',
  'resource.nativeUrl',
  'resourceExtInfo.url',
  'resourceExtInfo.webUrl',
  'resourceExtInfo.h5Url',
  'resourceExtInfo.linkUrl',
  'resourceExtInfo.targetUrl',
  'resourceExtInfo.actionUrl',
  'resourceExtInfo.shareUrl',
  'resourceExtInfo.schemeUrl',
  'resourceExtInfo.nativeUrl',
  'concert.url',
  'concert.webUrl',
  'concert.h5Url',
  'concert.targetUrl',
  'concert.shareUrl',
]

const CONCERT_COVER_PATHS = [
  'coverUrl',
  'cover',
  'picUrl',
  'imgUrl',
  'imageUrl',
  'posterUrl',
  'poster',
  'bannerUrl',
  'resource.coverUrl',
  'resource.cover',
  'resource.picUrl',
  'resource.imgUrl',
  'resource.imageUrl',
  'resource.posterUrl',
  'resource.poster',
  'resource.bannerUrl',
  'resourceExtInfo.coverUrl',
  'resourceExtInfo.cover',
  'resourceExtInfo.picUrl',
  'resourceExtInfo.imgUrl',
  'resourceExtInfo.imageUrl',
  'resourceExtInfo.posterUrl',
  'resourceExtInfo.poster',
  'resourceExtInfo.bannerUrl',
  'concert.coverUrl',
  'concert.cover',
  'concert.picUrl',
  'concert.imgUrl',
  'concert.posterUrl',
]

function extractConcertIdFromCalendarObject(source) {
  const nestedResource = source?.resource || source?.resourceExtInfo || source?.concert || {}
  const directId = Number(
    source?.concertId
    || source?.concertID
    || nestedResource.concertId
    || nestedResource.concertID
    || source?.concert?.id
    || 0
  )
  if (Number.isFinite(directId) && directId > 0) {
    return Math.trunc(directId)
  }

  const resourceType = String(source?.resourceType || nestedResource.resourceType || '').trim().toUpperCase()
  const resourceId = Number(source?.resourceId || source?.resId || nestedResource.resourceId || nestedResource.resId || 0)
  if (/CONCERT|\u6f14\u51fa|\u6f14\u5531\u4f1a/.test(resourceType) && Number.isFinite(resourceId) && resourceId > 0) {
    return Math.trunc(resourceId)
  }

  const idText = firstNonEmptyString(source?.id, source?.eventId, source?.activityId, nestedResource.id, nestedResource.eventId)
  const idMatch = idText.match(/concertEvent_(\d+)_/i)
  if (idMatch) {
    return Number(idMatch[1])
  }

  const targetUrl = normalizeCalendarTargetUrl(firstNonEmptyStringByPaths(source, CONCERT_URL_PATHS))
  const queryMatch = targetUrl.match(/[?&](?:concertId|id)=(\d+)/i)
  if (queryMatch) {
    return Number(queryMatch[1])
  }

  return 0
}

function normalizeCalendarArtistEntries(source) {
  const entries = []
  const pushArtist = (artist) => {
    if (artist === null || artist === undefined) {
      return
    }

    if (typeof artist === 'string') {
      const name = artist.trim()
      if (name) {
        entries.push({ id: 0, name })
      }
      return
    }

    if (Array.isArray(artist)) {
      artist.forEach(pushArtist)
      return
    }

    if (typeof artist !== 'object') {
      return
    }

    const name = firstNonEmptyString(
      artist.name,
      artist.artistName,
      artist.nickname,
      artist.title,
      artist.username
    )
    if (!name && Array.isArray(artist.artistInfoList)) {
      pushArtist(artist.artistInfoList)
    }
    if (!name && Array.isArray(artist.artists)) {
      pushArtist(artist.artists)
    }
    const id = Number(artist.id || artist.artistId || artist.userId || artist.uid || 0)
    if (name) {
      entries.push({ id: Number.isFinite(id) && id > 0 ? id : 0, name })
    }
  }

  pushArtist(source?.artists)
  pushArtist(source?.ar)
  pushArtist(source?.artist)
  pushArtist(source?.artistList)
  pushArtist(source?.artistInfoList)
  pushArtist(source?.artistName)
  pushArtist(source?.artistNames)
  pushArtist(source?.singers)
  pushArtist(source?.performers)
  pushArtist(source?.participants)
  const nestedSources = [
    source?.resource,
    source?.resourceExtInfo,
    source?.concert,
    source?.item,
  ].filter(Boolean)
  nestedSources.forEach((nested) => {
    pushArtist(nested?.artists)
    pushArtist(nested?.ar)
    pushArtist(nested?.artist)
    pushArtist(nested?.artistList)
    pushArtist(nested?.artistInfoList)
    pushArtist(nested?.artistName)
    pushArtist(nested?.artistNames)
    pushArtist(nested?.singers)
    pushArtist(nested?.performers)
    pushArtist(nested?.participants)
  })

  const seen = new Set()
  return entries.filter((artist) => {
    const key = artist.id > 0 ? `id:${artist.id}` : `name:${normalizeArtistLookupText(artist.name)}`
    if (!artist.name || seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

function collectCalendarObjects(source, out = [], depth = 0) {
  if (depth > 5 || source === null || source === undefined) {
    return out
  }

  if (Array.isArray(source)) {
    source.forEach((item) => collectCalendarObjects(item, out, depth + 1))
    return out
  }

  if (typeof source !== 'object') {
    return out
  }

  const title = firstNonEmptyStringByPaths(source, [...CONCERT_TITLE_PATHS, 'tag', 'typeName'])
  const startTime = parseCalendarTimestamp(firstExistingValue(source, CONCERT_TIME_PATHS), source.publishTime)
  const concertId = extractConcertIdFromCalendarObject(source)
  const searchText = getCalendarObjectSearchText(source)
  if (title || startTime || concertId || CONCERT_EVENT_KEYWORD_RE.test(searchText)) {
    out.push(source)
  }

  const nestedKeys = [
    'data',
    'result',
    'events',
    'eventList',
    'calendarEvents',
    'calendarList',
    'concerts',
    'concertList',
    'performances',
    'performanceList',
    'activityList',
    'list',
    'items',
    'resources',
    'resourceList',
    'blocks',
    'cards',
    'modules',
  ]
  for (const key of nestedKeys) {
    if (source[key] !== undefined) {
      collectCalendarObjects(source[key], out, depth + 1)
    }
  }

  return out
}

function getCalendarObjectSearchText(source) {
  const shallow = { ...source }
  for (const key of Object.keys(shallow)) {
    if (typeof shallow[key] === 'object' && shallow[key] !== null) {
      delete shallow[key]
    }
  }

  return [
    firstNonEmptyStringByPaths(source, CONCERT_TITLE_PATHS),
    firstNonEmptyString(source?.category, source?.type, source?.typeName, source?.tag, source?.label),
    firstNonEmptyString(source?.desc, source?.description, source?.content, source?.copywriter),
    firstNonEmptyStringByPaths(source, CONCERT_CITY_PATHS),
    firstNonEmptyStringByPaths(source, CONCERT_VENUE_PATHS),
    normalizeCalendarTargetUrl(firstNonEmptyStringByPaths(source, CONCERT_URL_PATHS)),
    JSON.stringify(shallow),
  ].filter(Boolean).join(' ')
}

function isConcertLikeCalendarObject(source, searchText = '') {
  if (!isPlainObject(source)) {
    return false
  }

  const resourceType = String(
    source.resourceType
    || source.type
    || source.category
    || source.resource?.resourceType
    || source.resourceExtInfo?.resourceType
    || source.concert?.resourceType
    || ''
  ).trim().toUpperCase()

  return Boolean(
    extractConcertIdFromCalendarObject(source)
    || /CONCERT|\u6f14\u51fa|\u6f14\u5531\u4f1a|PERFORMANCE|SHOW/.test(resourceType)
    || CONCERT_EVENT_KEYWORD_RE.test(searchText)
  )
}

function normalizeConcertEvent(source, index = 0, options = {}) {
  if (!source || typeof source !== 'object') {
    return null
  }

  const searchText = getCalendarObjectSearchText(source)
  if (!isConcertLikeCalendarObject(source, searchText)) {
    return null
  }

  const nestedResource = source.resource || source.resourceExtInfo || source.concert || {}
  const title = firstNonEmptyStringByPaths(source, CONCERT_TITLE_PATHS)
  const startTime = parseCalendarTimestamp(firstExistingValue(source, CONCERT_TIME_PATHS))
  const endTime = parseCalendarTimestamp(firstExistingValue(source, CONCERT_END_TIME_PATHS))

  if (!title && !startTime) {
    return null
  }

  const rangeStart = Number(options.startTime || 0)
  const rangeEnd = Number(options.endTime || 0)
  const rangeSlackMs = 24 * 60 * 60 * 1000
  if (startTime > 0 && rangeStart > 0 && startTime < rangeStart - rangeSlackMs) {
    return null
  }
  if (startTime > 0 && rangeEnd > 0 && startTime > rangeEnd + rangeSlackMs) {
    return null
  }

  const concertId = extractConcertIdFromCalendarObject(source)
  const rawId = firstNonEmptyString(
    source.id,
    source.eventId,
    source.activityId,
    source.resourceId,
    source.resId,
    nestedResource.id,
    nestedResource.eventId,
    nestedResource.resourceId,
    nestedResource.resId,
    concertId,
    `${title}:${startTime}:${index}`
  )
  const numericId = Number(rawId)
  const id = Number.isFinite(numericId) && numericId > 0
    ? Math.trunc(numericId)
    : hashPositiveString(rawId || `${title}:${startTime}:${index}`)
  const artistEntries = normalizeCalendarArtistEntries(source)
  const city = firstNonEmptyStringByPaths(source, CONCERT_CITY_PATHS)
  const venue = firstNonEmptyStringByPaths(source, CONCERT_VENUE_PATHS)
  const externalUrl = normalizeCalendarTargetUrl(firstNonEmptyStringByPaths(source, CONCERT_URL_PATHS))

  return {
    id,
    eventId: String(rawId || id),
    concertId,
    title: title || CONCERT_TITLE_FALLBACK,
    name: title || CONCERT_TITLE_FALLBACK,
    artists: artistEntries.map((artist) => artist.name),
    artistEntries,
    city,
    venue,
    startTime,
    endTime,
    coverUrl: firstNonEmptyStringByPaths(source, CONCERT_COVER_PATHS),
    externalUrl,
    source: 'netease-calendar',
  }
}

function normalizeConcertEvents(body, options = {}) {
  const rawObjects = collectCalendarObjects(body?.data || body || {})
  const deduped = new Map()

  rawObjects.forEach((item, index) => {
    const event = normalizeConcertEvent(item, index, options)
    if (!event) {
      return
    }

    const key = event.concertId > 0
      ? `concert:${event.concertId}:${event.startTime || 0}`
      : event.eventId && !/^0$/.test(event.eventId)
      ? `id:${normalizeArtistLookupText(event.eventId)}`
      : `event:${normalizeArtistLookupText(event.title)}:${event.startTime}:${normalizeArtistLookupText(event.venue)}`
    const existing = deduped.get(key)
    if (!existing) {
      deduped.set(key, event)
      return
    }

    const existingScore = [
      existing.title && existing.title !== CONCERT_TITLE_FALLBACK,
      existing.city,
      existing.venue,
      existing.coverUrl,
      existing.externalUrl,
      existing.artists?.length,
    ].filter(Boolean).length
    const eventScore = [
      event.title && event.title !== CONCERT_TITLE_FALLBACK,
      event.city,
      event.venue,
      event.coverUrl,
      event.externalUrl,
      event.artists?.length,
    ].filter(Boolean).length
    if (eventScore > existingScore) {
      deduped.set(key, { ...existing, ...event, id: existing.id, eventId: existing.eventId || event.eventId })
    }
  })

  return [...deduped.values()].sort((left, right) => {
    const leftTime = Number(left.startTime || Number.MAX_SAFE_INTEGER)
    const rightTime = Number(right.startTime || Number.MAX_SAFE_INTEGER)
    return leftTime - rightTime || String(left.title || '').localeCompare(String(right.title || ''), 'zh-CN')
  })
}

function buildConcertTicketSources(event, options = {}) {
  const limit = Math.max(1, Math.min(
    CONCERT_TICKET_SOURCE_LIMIT,
    Math.trunc(Number(options.limit || CONCERT_TICKET_SOURCE_LIMIT))
  ))
  const title = stripHtml(event?.title || event?.name || '')
  const artists = asArray(event?.artists).map(stripHtml).filter(Boolean)
  const city = stripHtml(event?.city || '')
  const venue = stripHtml(event?.venue || '')
  const fallbackKeyword = [title, city].filter(Boolean).join(' ')
  const keywords = [
    [title, city, venue].filter(Boolean).join(' '),
    [title, city].filter(Boolean).join(' '),
    [title, venue].filter(Boolean).join(' '),
    ...artists.map((artist) => [artist, city, '\u6f14\u51fa'].filter(Boolean).join(' ')),
    fallbackKeyword,
  ].filter(Boolean)

  const seenKeywords = new Set()
  const normalizedKeywords = keywords.filter((keyword) => {
    const key = normalizeConcertLookupText(keyword)
    if (!key || seenKeywords.has(key)) {
      return false
    }
    seenKeywords.add(key)
    return true
  }).slice(0, 3)

  const keyword = normalizedKeywords[0] || title || city || '\u6f14\u51fa'
  return CONCERT_EXTERNAL_TICKET_SOURCES.slice(0, limit).map((source) => ({
    id: source.id,
    name: source.name,
    url: source.url(keyword),
    keyword,
  }))
}

function normalizeConcertTicketSourceList(source) {
  if (!source) {
    return []
  }
  if (Array.isArray(source)) {
    return source
  }
  if (typeof source === 'object') {
    return [source]
  }
  return []
}

function mergeConcertTicketSources(...sourceLists) {
  const deduped = new Map()
  sourceLists.flatMap(normalizeConcertTicketSourceList).forEach((source) => {
    const id = String(source?.id || source?.name || '').trim()
    const url = String(source?.url || '').trim()
    if (!id || !url || deduped.has(id)) {
      return
    }
    deduped.set(id, {
      id,
      name: String(source?.name || id).trim(),
      url,
      keyword: String(source?.keyword || '').trim(),
    })
  })

  return [...deduped.values()]
}

function addTicketSourcesToConcertEvents(events, options = {}) {
  return asArray(events).map((event) => {
    const ticketSources = mergeConcertTicketSources(
      event?.ticketSources,
      buildConcertTicketSources(event, options)
    )
    return {
      ...event,
      ticketSources,
      ticketSourceCount: ticketSources.length,
    }
  })
}

function normalizeExternalTicketEvent(source, ticketSource, index = 0) {
  if (!isPlainObject(source)) {
    return null
  }

  const rawId = firstNonEmptyString(
    source.id,
    source.activityId,
    source.projectid,
    source.projectId,
    source.goodsId,
    `${ticketSource?.id || 'ticket'}:${source.title || source.name || index}`
  )
  const title = stripHtml(firstNonEmptyString(
    source.title,
    source.name,
    source.projectName,
    source.projectname,
    source.goodsName,
    source.activityName
  ))
  const city = stripHtml(firstNonEmptyString(source.city, source.cityName, source.cityname))
  const venue = stripHtml(firstNonEmptyString(
    source.venue,
    source.venueName,
    source.siteName,
    source.site,
    source.addr,
    source.address
  ))
  const startTime = parseCalendarTimestamp(
    source.showTime,
    source.showtime,
    source.startTime,
    source.beginTime,
    source.performanceTime
  )
  const externalUrl = firstNonEmptyString(
    source.externalUrl,
    source.url,
    source.link,
    source.detailUrl,
    source.href,
    source.activityId ? `/event/${source.activityId}` : '',
    source.id ? `/event/${source.id}` : ''
  )
  const normalizedUrl = externalUrl
    ? new URL(externalUrl, ticketSource?.baseUrl || ticketSource?.homeUrl || 'https://www.showstart.com').toString()
    : ticketSource?.url || ''

  if (!title || !normalizedUrl) {
    return null
  }

  const artists = firstNonEmptyString(source.performers, source.artistName, source.artist)
    .split(/[,，、/|]/)
    .map((artist) => artist.trim())
    .filter(Boolean)

  return {
    id: hashPositiveString(`${ticketSource?.id || 'ticket'}:${rawId}`, 820000000),
    eventId: `${ticketSource?.id || 'ticket'}:${rawId}`,
    concertId: 0,
    title,
    name: title,
    artists,
    artistEntries: artists.map((name) => ({ id: 0, name })),
    city,
    venue,
    startTime,
    endTime: 0,
    coverUrl: firstNonEmptyString(source.poster, source.avatar, source.coverUrl, source.verticalPic, source.imgUrl),
    externalUrl: normalizedUrl,
    source: ticketSource?.id || 'ticket',
    sourceLabel: ticketSource?.name || '',
    ticketSources: mergeConcertTicketSources({
      id: ticketSource?.id || 'ticket',
      name: ticketSource?.name || '',
      url: normalizedUrl,
      keyword: ticketSource?.keyword || '',
    }),
  }
}

function normalizeExternalTicketEvents(items, ticketSource, options = {}) {
  const startTime = Number(options.startTime || 0)
  const endTime = Number(options.endTime || 0)
  const limit = Math.max(1, Math.min(
    CONCERT_EXTERNAL_SOURCE_LIMIT,
    Math.trunc(Number(options.limit || CONCERT_EXTERNAL_SOURCE_LIMIT))
  ))

  return asArray(items)
    .map((item, index) => normalizeExternalTicketEvent(item, ticketSource, index))
    .filter((event) => {
      if (!event) {
        return false
      }
      if (startTime > 0 && event.startTime > 0 && event.startTime < startTime - 24 * 60 * 60 * 1000) {
        return false
      }
      if (endTime > 0 && event.startTime > 0 && event.startTime > endTime + 24 * 60 * 60 * 1000) {
        return false
      }
      return true
    })
    .slice(0, limit)
}

function findShowstartListData(source, depth = 0) {
  if (!source || typeof source !== 'object' || depth > 6) {
    return null
  }
  if (Array.isArray(source.listData)) {
    return source.listData
  }
  for (const value of Object.values(source)) {
    const found = findShowstartListData(value, depth + 1)
    if (found) {
      return found
    }
  }
  return null
}

function extractShowstartNuxtListData(html) {
  const text = String(html || '')
  // 秀动页面的 __NUXT__ 是压缩后的 IIFE，listData 里会引用 a/b/Z 这类形参，
  // 单独截取 listData 求值会抛 ReferenceError，所以要在隔离上下文里执行整段脚本。
  const scriptMatch = text.match(/window\.__NUXT__\s*=\s*([\s\S]*?)<\/script>/)
  if (scriptMatch) {
    try {
      const nuxt = vm.runInNewContext(
        `(${scriptMatch[1].trim().replace(/;+$/, '')})`,
        Object.create(null),
        { timeout: 1000 }
      )
      const listData = findShowstartListData(nuxt)
      if (listData) {
        return JSON.parse(JSON.stringify(listData))
      }
    } catch {}
  }

  const match = text.match(/listData\s*:\s*(\[[\s\S]*?\])\s*,\s*timeOption/)
  if (!match) {
    return []
  }

  try {
    return Function(`"use strict";return (${match[1]})`)()
  } catch {
    return []
  }
}

function mergeConcertEventLists(...eventLists) {
  const deduped = new Map()
  eventLists.flatMap((list) => asArray(list)).forEach((event) => {
    if (!event) {
      return
    }
    const key = event.concertId > 0
      ? `concert:${event.concertId}:${event.startTime || 0}`
      : `event:${normalizeConcertLookupText(event.title)}:${event.startTime || 0}:${normalizeConcertLookupText(event.city)}:${normalizeConcertLookupText(event.venue)}`
    const existing = deduped.get(key)
    if (!existing) {
      deduped.set(key, event)
      return
    }
    deduped.set(key, {
      ...existing,
      ...event,
      ticketSources: mergeConcertTicketSources(event.ticketSources, existing.ticketSources),
      id: existing.id,
      eventId: existing.eventId || event.eventId,
      concertId: existing.concertId || event.concertId || 0,
      title: existing.title || event.title,
      name: existing.name || event.name,
      city: existing.city || event.city,
      venue: existing.venue || event.venue,
      startTime: existing.startTime || event.startTime,
      endTime: existing.endTime || event.endTime,
      coverUrl: existing.coverUrl || event.coverUrl,
      externalUrl: existing.externalUrl || event.externalUrl,
      artists: existing.artists?.length ? existing.artists : event.artists,
      artistEntries: existing.artistEntries?.length ? existing.artistEntries : event.artistEntries,
    })
  })

  return [...deduped.values()].sort((left, right) => {
    const leftTime = Number(left.startTime || Number.MAX_SAFE_INTEGER)
    const rightTime = Number(right.startTime || Number.MAX_SAFE_INTEGER)
    return leftTime - rightTime || String(left.title || '').localeCompare(String(right.title || ''), 'zh-CN')
  })
}

function getConcertDetailFromApiBody(body) {
  if (body?.data && typeof body.data === 'object') {
    return body.data
  }

  const batched = body?.['/api/concert/detail/v3']
  if (batched?.data && typeof batched.data === 'object') {
    return batched.data
  }

  return null
}

function mergeConcertEventDetail(event, detail) {
  if (!event || !detail || typeof detail !== 'object') {
    return event
  }

  const detailEvent = normalizeConcertEvent({
    ...detail,
    eventId: event.eventId,
    concertId: event.concertId,
    resourceId: event.concertId || detail.id,
    resourceType: 'CONCERT',
    targetUrl: event.externalUrl,
  })

  if (!detailEvent) {
    return event
  }

  return {
    ...event,
    ...detailEvent,
    id: event.id,
    eventId: event.eventId,
    concertId: event.concertId || detailEvent.concertId,
    title: detailEvent.title || event.title,
    name: detailEvent.name || event.name,
    externalUrl: event.externalUrl || detailEvent.externalUrl,
    source: event.source,
  }
}

function getSearchResultItems(body, keys = []) {
  const result = body && typeof body === 'object' ? body.result : null
  if (!result || typeof result !== 'object') {
    return []
  }

  for (const key of keys) {
    const items = result[key]
    if (Array.isArray(items)) {
      return items
    }
  }

  return []
}

async function mapWithConcurrency(items, limit, mapper) {
  const sourceItems = asArray(items)
  const results = new Array(sourceItems.length)
  let cursor = 0

  async function worker() {
    while (cursor < sourceItems.length) {
      const index = cursor
      cursor += 1
      results[index] = await mapper(sourceItems[index], index)
    }
  }

  const normalizedLimit = Number.isFinite(Number(limit)) && Number(limit) > 0
    ? Math.max(1, Math.floor(Number(limit)))
    : 1
  const workerCount = Math.max(1, Math.min(normalizedLimit, sourceItems.length || 1))
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
  return results
}

async function callApi(name, params, options = {}) {
  const fn = resolveApiFunction(name)
  if (typeof fn !== 'function') {
    throw new Error(`Unknown API: ${name}`)
  }

  const maxAttempts = Number.isInteger(options.maxAttempts) && options.maxAttempts > 0
    ? options.maxAttempts
    : API_MAX_ATTEMPTS
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? Math.round(options.timeoutMs)
    : API_REQUEST_TIMEOUT_MS
  const retryDelayMs = Number.isFinite(options.retryDelayMs) && options.retryDelayMs >= 0
    ? Number(options.retryDelayMs)
    : API_RETRY_DELAY_MS
  const timeoutMessage = typeof options.timeoutMessage === 'string' && options.timeoutMessage.trim()
    ? options.timeoutMessage.trim()
    : API_TIMEOUT_MESSAGE
  const signal = options.signal || null

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      if (signal?.aborted) {
        throw createAbortError()
      }

      const response = await withTimeout(
        invokeApiWithRequestControls(fn, params, { timeoutMs, signal }),
        timeoutMs,
        timeoutMessage,
        signal
      )
      if (!response || typeof response !== 'object') {
        throw new Error(`Bad response from ${name}`)
      }
      return response
    } catch (error) {
      if (signal?.aborted || isAbortError(error)) {
        throw createAbortError()
      }

      const retryable = isRetryableApiError(error)
      if (!retryable || attempt === maxAttempts) {
        throw createApiError(
          error,
          options.fallbackMessage || `API request failed: ${name}`,
          options.codeMessages || {}
        )
      }
      await sleep(retryDelayMs * attempt)
    }
  }

  throw new Error(`API retry budget exhausted for ${name}`)
}

function normalizeSongs(body) {
  if (!body || typeof body !== 'object') {
    throw new Error('Invalid playlist track payload')
  }

  if (body.code && body.code !== 200) {
    throw new Error(`Playlist track request failed: ${body.code}`)
  }

  if (!Array.isArray(body.songs)) {
    throw new Error('Playlist track payload does not contain songs')
  }

  return body.songs
}

class NeteaseService {
  constructor(cookie) {
    this.cookie = cookie
  }

  async resolveArtistSearchMatch(artists, artistName, resolveContext = null) {
    const normalizedContext = normalizeArtistResolveContext(resolveContext)
    const artistCandidates = Array.isArray(artists) ? artists.filter((artist) => Number(artist?.id || 0) > 0) : []
    if (!artistCandidates.length) {
      return null
    }

    const exactMatches = artistCandidates.filter((artist) =>
      getArtistSearchCandidateNames(artist)
        .some((candidate) => normalizeArtistLookupText(candidate) === normalizeArtistLookupText(artistName))
    )
    if (exactMatches.length === 1) {
      return exactMatches[0]
    }

    const candidates = exactMatches.length ? exactMatches : artistCandidates
    const queries = buildArtistResolveQueries(artistName, normalizedContext)
    if (!queries.length) {
      return null
    }

    const candidateIds = new Set(candidates.map((artist) => Number(artist.id || 0)).filter((artistId) => artistId > 0))
    const trackNameHints = new Set(normalizedContext.trackNames)
    const albumNameHints = new Set(normalizedContext.albumNames)
    const candidateScores = new Map()

    for (const keywords of queries) {
      const response = await callApi('search', {
        cookie: this.cookie,
        keywords,
        type: 1,
        limit: 10,
        offset: 0,
      }, {
        fallbackMessage: '\u641c\u7d22\u6b4c\u66f2\u5931\u8d25',
      })

      ensureApiSuccess(response.body, '\u641c\u7d22\u6b4c\u66f2\u5931\u8d25')
      const songs = getSearchResultItems(response.body, ['songs'])

      songs.forEach((song, index) => {
        const track = normalizeTrackRecord(song, index)
        const matchedArtistEntries = track.artistEntries.filter((artist) => candidateIds.has(Number(artist?.id || 0)))
        if (!matchedArtistEntries.length) {
          return
        }

        const matchesTrackName = trackNameHints.has(normalizeArtistLookupText(track.name))
        const matchesAlbumName = albumNameHints.has(normalizeArtistLookupText(track.album))
        if (!matchesTrackName && !matchesAlbumName) {
          return
        }

        const score = (matchesTrackName ? 12 : 0) + (matchesAlbumName ? 6 : 0) + Math.max(0, 5 - index)
        for (const artist of matchedArtistEntries) {
          const artistId = Number(artist.id || 0)
          candidateScores.set(artistId, Number(candidateScores.get(artistId) || 0) + score)
        }
      })
    }

    const [bestMatch] = [...candidateScores.entries()].sort((left, right) =>
      right[1] - left[1] || left[0] - right[0]
    )
    if (!bestMatch || bestMatch[1] <= 0) {
      return null
    }

    return candidates.find((artist) => Number(artist?.id || 0) === bestMatch[0]) || null
  }

  async resolveArtistReference(artistRef, options = {}) {
    const normalizedArtistId = Number(artistRef || 0)
    if (normalizedArtistId > 0) {
      return {
        artistId: normalizedArtistId,
        artistName: '',
      }
    }

    const artistName = String(artistRef || '').trim()
    if (!artistName) {
      throw new Error('\u827a\u4eba\u4e0d\u5b58\u5728')
    }

    const response = await callApi('search', {
      cookie: this.cookie,
      keywords: artistName,
      type: 100,
      limit: 10,
      offset: 0,
    }, {
      fallbackMessage: '\u641c\u7d22\u827a\u4eba\u5931\u8d25',
    })

    ensureApiSuccess(response.body, '\u641c\u7d22\u827a\u4eba\u5931\u8d25')
    const artists = getSearchResultItems(response.body, ['artists'])
    const matchedArtist = await this.resolveArtistSearchMatch(artists, artistName, options?.resolveContext)
      || pickBestArtistSearchMatch(artists, artistName)
    const resolvedArtistId = Number(matchedArtist?.id || 0)
    if (resolvedArtistId <= 0) {
      throw new Error('\u827a\u4eba\u4e0d\u5b58\u5728')
    }

    return {
      artistId: resolvedArtistId,
      artistName: String(matchedArtist?.name || artistName).trim(),
    }
  }

  async searchSongs(keywords, options = {}) {
    const normalizedKeywords = String(keywords || '').trim()
    if (!normalizedKeywords) {
      return []
    }

    const limit = Math.max(1, Math.min(50, Math.round(Number(options?.limit || 12) || 12)))
    const response = await callApi('search', {
      cookie: this.cookie,
      keywords: normalizedKeywords,
      type: 1,
      limit,
      offset: 0,
    }, {
      fallbackMessage: '\u641c\u7d22\u6b4c\u66f2\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u641c\u7d22\u6b4c\u66f2\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u641c\u7d22\u6b4c\u66f2\u5931\u8d25', {
      301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u641c\u7d22\u6b4c\u66f2\u3002',
    })

    return getSearchResultItems(response.body, ['songs'])
      .map((song, index) => normalizeTrackRecord(song, index))
      .filter((track) => track.id > 0)
  }

  async createQrLogin() {
    const keyResponse = await callApi('login_qr_key', {
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u751f\u6210\u767b\u5f55\u4e8c\u7ef4\u7801\u5931\u8d25',
    })

    const key = keyResponse.body?.data?.unikey || keyResponse.body?.data?.key || ''
    if (!key) {
      throw new Error('\u751f\u6210\u767b\u5f55\u4e8c\u7ef4\u7801\u5931\u8d25')
    }

    const imageResponse = await callApi('login_qr_create', {
      key,
      qrimg: true,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u751f\u6210\u767b\u5f55\u4e8c\u7ef4\u7801\u5931\u8d25',
    })

    return {
      key,
      qrUrl: imageResponse.body?.data?.qrurl || '',
      qrImage: imageResponse.body?.data?.qrimg || '',
    }
  }

  async checkQrLogin(key) {
    const response = await callApi('login_qr_check', {
      key,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u68c0\u67e5\u4e8c\u7ef4\u7801\u767b\u5f55\u72b6\u6001\u5931\u8d25',
    })

    const body = response.body || {}
    const code = Number(body.code || 0)
    if (code === 800) {
      return {
        status: 'expired',
        message: '\u4e8c\u7ef4\u7801\u5df2\u8fc7\u671f\uff0c\u8bf7\u5237\u65b0\u540e\u91cd\u8bd5\u3002',
        cookie: '',
      }
    }

    if (code === 801) {
      return {
        status: 'waiting',
        message: '\u8bf7\u4f7f\u7528\u7f51\u6613\u4e91\u97f3\u4e50\u626b\u7801\u3002',
        cookie: '',
      }
    }

    if (code === 802) {
      return {
        status: 'confirm',
        message: '\u5df2\u626b\u7801\uff0c\u8bf7\u5728\u624b\u673a\u4e0a\u786e\u8ba4\u767b\u5f55\u3002',
        cookie: '',
      }
    }

    if (code === 803 || (code === 200 && body.cookie)) {
      return {
        status: 'authorized',
        message: '\u767b\u5f55\u6210\u529f',
        cookie: body.cookie || '',
      }
    }

    throw createApiError(
      { body, status: code },
      '\u68c0\u67e5\u4e8c\u7ef4\u7801\u767b\u5f55\u72b6\u6001\u5931\u8d25'
    )
  }

  async getAccount() {
    const response = await callApi('login_status', { cookie: this.cookie })
    const profile = response.body?.data?.profile || {}
    return {
      userId: profile.userId,
      nickname: profile.nickname || '',
      avatarUrl: profile.avatarUrl || '',
    }
  }

  async listPlaylists(userId, options = {}) {
    const response = await callApi('user_playlist', {
      cookie: this.cookie,
      uid: userId,
      limit: 1000,
      timestamp: Date.now(),
    }, {
      maxAttempts: options.maxAttempts,
      timeoutMs: options.timeoutMs,
      retryDelayMs: options.retryDelayMs,
    })

    const playlists = asArray(response.body?.playlist)
    return playlists.map((playlist) => normalizePlaylistSummary(playlist))
  }

  async getPlaylistDetailSummary(playlistId) {
    const normalizedPlaylistId = Number(playlistId || 0)
    if (normalizedPlaylistId <= 0) {
      throw new Error('\u6b4c\u5355\u4e0d\u5b58\u5728')
    }

    const response = await callApi('playlist_detail', {
      cookie: this.cookie,
      id: normalizedPlaylistId,
      s: 0,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u83b7\u53d6\u6b4c\u5355\u8be6\u60c5\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u83b7\u53d6\u6b4c\u5355\u8be6\u60c5\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u83b7\u53d6\u6b4c\u5355\u8be6\u60c5\u5931\u8d25')
    return normalizePlaylistSummary(response.body?.playlist || { id: normalizedPlaylistId })
  }

  async getUserPlayCounts(userId, options = {}) {
    const response = await callApi('user_record', {
      cookie: this.cookie,
      uid: userId,
      type: 0,
    }, {
      fallbackMessage: '\u83b7\u53d6\u542c\u6b4c\u6392\u884c\u5931\u8d25',
      codeMessages: {
        301: '\u542c\u6b4c\u6392\u884c\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
      },
      maxAttempts: options.maxAttempts,
      timeoutMs: options.timeoutMs,
      retryDelayMs: options.retryDelayMs,
    })

    const body = response.body || {}
    ensureApiSuccess(body, '\u83b7\u53d6\u542c\u6b4c\u6392\u884c\u5931\u8d25', {
      301: '\u542c\u6b4c\u6392\u884c\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
    })

    const playCounts = {}
    for (const item of asArray(body.allData)) {
      const trackId = Number(item?.song?.id || item?.id || 0)
      const playCount = Number(item?.playCount || item?.score || item?.listenCount || 0)
      if (trackId > 0 && playCount > 0) {
        playCounts[String(trackId)] = Math.max(Number(playCounts[String(trackId)] || 0), playCount)
      }
    }

    return playCounts
  }

  async scrobbleTrackPlay(trackId, options = {}) {
    const normalizedTrackId = Math.trunc(Number(trackId || 0))
    if (!Number.isSafeInteger(normalizedTrackId) || normalizedTrackId <= 0) {
      throw new Error('\u6b4c\u66f2\u4e0d\u5b58\u5728')
    }

    const normalizedSourceId = Math.max(
      0,
      Math.trunc(Number(options?.sourceId || options?.sourceid || options?.playlistId || 0) || 0)
    )
    const listenedSeconds = Math.max(
      1,
      Math.round(Number(options?.listenedSeconds || options?.playedSeconds || options?.time || 0) || 0)
    )
    const codeMessages = {
      301: '\u540c\u6b65\u542c\u6b4c\u8bb0\u5f55\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
    }

    const response = await callApi('scrobble', {
      cookie: this.cookie,
      id: normalizedTrackId,
      sourceid: normalizedSourceId,
      time: listenedSeconds,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u540c\u6b65\u542c\u6b4c\u8bb0\u5f55\u5931\u8d25',
      codeMessages,
      maxAttempts: 2,
      timeoutMs: 8000,
      retryDelayMs: 500,
    })

    ensureApiSuccess(response.body, '\u540c\u6b65\u542c\u6b4c\u8bb0\u5f55\u5931\u8d25', codeMessages)
    return true
  }

  async getPlaylistTracks(playlistId, expectedCount = 0, options = {}) {
    const tracks = []
    let offset = 0
    const normalizedExpectedCount = Math.max(0, Math.trunc(Number(expectedCount || 0)))

    while (true) {
      const remaining = normalizedExpectedCount > 0
        ? Math.max(1, normalizedExpectedCount - tracks.length)
        : PLAYLIST_PAGE_SIZE
      const limit = Math.min(PLAYLIST_PAGE_SIZE, remaining)
      const response = await callApi('playlist_track_all', {
        cookie: this.cookie,
        id: playlistId,
        limit,
        offset,
        timestamp: Date.now(),
      }, {
        maxAttempts: options.maxAttempts,
        timeoutMs: options.timeoutMs,
        retryDelayMs: options.retryDelayMs,
      })

      const songs = normalizeSongs(response.body)
      if (!songs.length) {
        break
      }

      tracks.push(...songs.map((track, index) => normalizeTrackRecord(track, offset + index)))

      if (songs.length < PLAYLIST_PAGE_SIZE) {
        break
      }

      offset += songs.length
      if (normalizedExpectedCount > 0 && tracks.length >= normalizedExpectedCount) {
        break
      }
    }

    const limitedTracks = normalizedExpectedCount > 0 ? tracks.slice(0, normalizedExpectedCount) : tracks

    return limitedTracks.map((track, index) => ({
      ...track,
      position: index + 1,
    }))
  }

  async getArtistSongs(artistRef, maxCount = 100, options = {}) {
    const resolvedArtist = await this.resolveArtistReference(artistRef, {
      resolveContext: options?.resolveContext,
    })
    const normalizedArtistId = Number(resolvedArtist.artistId || 0)
    const numericMaxCount = Number(maxCount)
    const fetchAll = !Number.isFinite(numericMaxCount) || numericMaxCount <= 0
    const normalizedMaxCount = fetchAll ? 0 : Math.max(1, Math.round(numericMaxCount))
    if (normalizedArtistId <= 0) {
      throw new Error('\u827a\u4eba\u4e0d\u5b58\u5728')
    }

    const tracks = []
    const seen = new Set()
    let offset = 0

    while (fetchAll || tracks.length < normalizedMaxCount) {
      const pageLimit = fetchAll ? 100 : Math.min(100, normalizedMaxCount - tracks.length)
      const response = await callApi('artist_songs', {
        cookie: this.cookie,
        id: normalizedArtistId,
        order: 'hot',
        offset,
        limit: pageLimit,
      }, {
        fallbackMessage: '\u83b7\u53d6\u827a\u4eba\u6b4c\u66f2\u5931\u8d25',
      })

      ensureApiSuccess(response.body, '\u83b7\u53d6\u827a\u4eba\u6b4c\u66f2\u5931\u8d25')
      const songs = asArray(response.body?.songs)
      if (!songs.length) {
        break
      }

      for (const song of songs) {
        const track = normalizeTrackRecord(song, tracks.length)
        if (track.id <= 0 || seen.has(track.id)) {
          continue
        }

        seen.add(track.id)
        tracks.push(track)
        if (!fetchAll && tracks.length >= normalizedMaxCount) {
          break
        }
      }

      if (songs.length < pageLimit) {
        break
      }

      offset += songs.length
    }

    const normalizedTracks = tracks.map((track, index) => ({
      ...track,
      position: index + 1,
    }))

    if (options?.includeArtistId) {
      return {
        artistId: normalizedArtistId,
        artistName: resolvedArtist.artistName,
        tracks: normalizedTracks,
      }
    }

    return normalizedTracks
  }

  async getSongUrl(songId, options = {}) {
    const levels = buildSongUrlLevelCandidates(options?.preferredQuality)
    const requestTimeoutMs = Number.isFinite(Number(options?.requestTimeoutMs))
      && Number(options.requestTimeoutMs) > 0
      ? Math.max(50, Math.round(Number(options.requestTimeoutMs)))
      : PLAYBACK_SOURCE_REQUEST_TIMEOUT_MS
    let fallbackSource = null

    for (const level of levels) {
      const requestOptions = {
        timeoutMs: requestTimeoutMs,
        maxAttempts: 1,
        retryDelayMs: 0,
        fallbackMessage: '获取播放地址失败',
        signal: options?.signal || null,
      }
      let response

      try {
        response = await callApi('song_url_v1', {
          cookie: this.cookie,
          id: songId,
          level,
          ua: PLAYBACK_SOURCE_USER_AGENT,
        }, requestOptions)
      } catch (error) {
        if (
          options?.signal?.aborted
          || isAbortError(error)
          || (!isRetryableApiError(error) && !isRiskControlApiError(error))
        ) {
          throw error
        }

        // 主接口偶发挂起或被风控拦截时，切到另一个域名的 Web 路由，避免在同一条坏路由上重复等待。
        response = await callApi('song_url_v1', {
          cookie: this.cookie,
          id: songId,
          level,
          crypto: PLAYBACK_SOURCE_FALLBACK_CRYPTO,
        }, requestOptions)
      }
      const data = response.body?.data?.[0]
      if (data?.url) {
        return normalizeSongSource(data, level)
      }

      if (!fallbackSource && data) {
        fallbackSource = normalizeSongSource(data, level)
      }
    }

    return fallbackSource || normalizeSongSource(null, levels[levels.length - 1] || 'standard')
  }

  async removeTrackFromPlaylist(playlistId, trackIds) {
    const normalizedTrackIds = normalizeTrackIds(trackIds)
    if (!normalizedTrackIds.length) {
      throw new Error('移出歌单失败')
    }

    const response = await callApi('playlist_tracks', {
      cookie: this.cookie,
      op: 'del',
      pid: playlistId,
      tracks: normalizedTrackIds.join(','),
    }, {
      fallbackMessage: '\u79fb\u51fa\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u79fb\u51fa\u6b4c\u66f2\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u79fb\u51fa\u6b4c\u5355\u5931\u8d25')
  }

  async addTrackToPlaylist(playlistId, trackIds) {
    const normalizedTrackIds = normalizeTrackIds(trackIds)
    if (!normalizedTrackIds.length) {
      throw new Error('加入歌单失败')
    }

    const response = await callApi('playlist_tracks', {
      cookie: this.cookie,
      op: 'add',
      pid: playlistId,
      tracks: normalizedTrackIds.join(','),
    }, {
      fallbackMessage: '\u52a0\u5165\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u6536\u85cf\u63a8\u8350\u6b4c\u66f2\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u52a0\u5165\u6b4c\u5355\u5931\u8d25')
  }

  async createPlaylist(name, options = {}) {
    const normalizedName = String(name || '').trim()
    if (!normalizedName) {
      throw new Error('\u6b4c\u5355\u540d\u4e0d\u80fd\u4e3a\u7a7a')
    }

    const response = await callApi('playlist_create', {
      cookie: this.cookie,
      name: normalizedName,
      privacy: options?.privacy ? '10' : '0',
      type: options?.type || 'NORMAL',
    }, {
      fallbackMessage: '\u65b0\u5efa\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u65b0\u5efa\u6b4c\u5355\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u65b0\u5efa\u6b4c\u5355\u5931\u8d25')
    const playlistId = Number(
      response.body?.id
      || response.body?.playlistId
      || response.body?.playlist?.id
      || 0
    )
    if (playlistId <= 0) {
      throw new Error('\u65b0\u5efa\u6b4c\u5355\u5931\u8d25')
    }

    return this.getPlaylistDetailSummary(playlistId)
  }

  async renamePlaylist(playlistId, name) {
    const normalizedPlaylistId = Number(playlistId || 0)
    const normalizedName = String(name || '').trim()
    if (normalizedPlaylistId <= 0 || !normalizedName) {
      throw new Error('\u91cd\u547d\u540d\u6b4c\u5355\u5931\u8d25')
    }

    const response = await callApi('playlist_name_update', {
      cookie: this.cookie,
      id: normalizedPlaylistId,
      name: normalizedName,
    }, {
      fallbackMessage: '\u91cd\u547d\u540d\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u91cd\u547d\u540d\u6b4c\u5355\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u91cd\u547d\u540d\u6b4c\u5355\u5931\u8d25')
  }

  async updatePlaylistDescription(playlistId, description) {
    const normalizedPlaylistId = Number(playlistId || 0)
    if (normalizedPlaylistId <= 0) {
      throw new Error('\u4fee\u6539\u6b4c\u5355\u7b80\u4ecb\u5931\u8d25')
    }

    const response = await callApi('playlist_desc_update', {
      cookie: this.cookie,
      id: normalizedPlaylistId,
      desc: String(description || ''),
    }, {
      fallbackMessage: '\u4fee\u6539\u6b4c\u5355\u7b80\u4ecb\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u4fee\u6539\u6b4c\u5355\u7b80\u4ecb\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u4fee\u6539\u6b4c\u5355\u7b80\u4ecb\u5931\u8d25')
  }

  async updatePlaylistCover(playlistId, coverFile) {
    const normalizedPlaylistId = Number(playlistId || 0)
    const fileName = String(coverFile?.name || '').trim()
    const fileData = coverFile?.data
    if (normalizedPlaylistId <= 0 || !fileName || !fileData) {
      throw new Error('\u4fee\u6539\u6b4c\u5355\u5c01\u9762\u5931\u8d25')
    }

    const response = await callApi('playlist_cover_update', {
      cookie: this.cookie,
      id: normalizedPlaylistId,
      imgFile: {
        name: fileName,
        data: fileData,
      },
    }, {
      fallbackMessage: '\u4fee\u6539\u6b4c\u5355\u5c01\u9762\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u4fee\u6539\u6b4c\u5355\u5c01\u9762\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u4fee\u6539\u6b4c\u5355\u5c01\u9762\u5931\u8d25')
  }

  async deletePlaylist(playlistId) {
    const normalizedPlaylistId = Number(playlistId || 0)
    if (normalizedPlaylistId <= 0) {
      throw new Error('\u5220\u9664\u81ea\u5efa\u6b4c\u5355\u5931\u8d25')
    }

    const response = await callApi('playlist_delete', {
      cookie: this.cookie,
      id: normalizedPlaylistId,
    }, {
      fallbackMessage: '\u5220\u9664\u81ea\u5efa\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u5220\u9664\u81ea\u5efa\u6b4c\u5355\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u5220\u9664\u81ea\u5efa\u6b4c\u5355\u5931\u8d25')
  }

  async subscribePlaylist(playlistId) {
    const response = await callApi('playlist_subscribe', {
      cookie: this.cookie,
      id: playlistId,
      t: 1,
    }, {
      fallbackMessage: '\u6536\u85cf\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u6536\u85cf\u6b4c\u5355\u3002',
        405: '\u7f51\u6613\u4e91\u8fd4\u56de 405\uff1a\u64cd\u4f5c\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5\u3002\u82e5\u6301\u7eed\u5931\u8d25\uff0c\u53ef\u5148\u5728\u7f51\u6613\u4e91\u5b98\u65b9\u5ba2\u6237\u7aef\u6216\u7f51\u9875\u5b8c\u6210\u6536\u85cf\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u6536\u85cf\u6b4c\u5355\u5931\u8d25')
  }

  async unsubscribePlaylist(playlistId) {
    const response = await callApi('playlist_subscribe', {
      cookie: this.cookie,
      id: playlistId,
      t: 2,
    }, {
      fallbackMessage: '\u5220\u9664\u6536\u85cf\u6b4c\u5355\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u5220\u9664\u6536\u85cf\u6b4c\u5355\u3002',
        405: '\u7f51\u6613\u4e91\u8fd4\u56de 405\uff1a\u64cd\u4f5c\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5\u3002\u82e5\u6301\u7eed\u5931\u8d25\uff0c\u53ef\u5148\u5728\u7f51\u6613\u4e91\u5b98\u65b9\u5ba2\u6237\u7aef\u6216\u7f51\u9875\u5b8c\u6210\u53d6\u6d88\u6536\u85cf\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u5220\u9664\u6536\u85cf\u6b4c\u5355\u5931\u8d25')
  }

  async updatePlaylistTrackOrder(playlistId, trackIds) {
    const normalizedTrackIds = [...new Set((trackIds || []).map((id) => Number(id)).filter((id) => id > 0))]
    if (!normalizedTrackIds.length) {
      throw new Error('\u66f4\u65b0\u6b4c\u5355\u987a\u5e8f\u5931\u8d25')
    }

    const response = await callApi('song_order_update', {
      cookie: this.cookie,
      pid: playlistId,
      ids: JSON.stringify(normalizedTrackIds),
    }, {
      fallbackMessage: '\u66f4\u65b0\u6b4c\u5355\u987a\u5e8f\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u8c03\u6574\u6b4c\u5355\u987a\u5e8f\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u66f4\u65b0\u6b4c\u5355\u987a\u5e8f\u5931\u8d25')
  }

  async updatePlaylistOrder(playlistIds) {
    const normalizedIds = [...new Set((playlistIds || []).map((id) => Number(id)).filter((id) => id > 0))]
    if (!normalizedIds.length) {
      throw new Error('\u66f4\u65b0\u6b4c\u5355\u5217\u8868\u987a\u5e8f\u5931\u8d25')
    }

    const response = await callApi('playlist_order_update', {
      cookie: this.cookie,
      ids: JSON.stringify(normalizedIds),
    }, {
      fallbackMessage: '\u66f4\u65b0\u6b4c\u5355\u5217\u8868\u987a\u5e8f\u5931\u8d25',
      codeMessages: {
        301: '\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u624d\u80fd\u8c03\u6574\u6b4c\u5355\u5217\u8868\u987a\u5e8f\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u66f4\u65b0\u6b4c\u5355\u5217\u8868\u987a\u5e8f\u5931\u8d25')
  }

  async getPlaylistRecommendations(seedTrackIds, count = 12) {
    const normalizedSeedTrackIds = [...new Set((seedTrackIds || []).map((id) => Number(id)).filter((id) => id > 0))]
    const seen = new Set()
    const tracks = []
    let lastError = null

    for (const seedTrackId of normalizedSeedTrackIds) {
      try {
        const response = await callApi('simi_song', {
          cookie: this.cookie,
          id: seedTrackId,
          limit: Math.max(count, 8),
        }, {
          fallbackMessage: '\u83b7\u53d6\u6b4c\u5355\u76f8\u4f3c\u6b4c\u66f2\u5931\u8d25',
          codeMessages: {
            301: '\u76f8\u4f3c\u63a8\u8350\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
          },
        })

        const body = response.body || {}
        ensureApiSuccess(body, '\u83b7\u53d6\u6b4c\u5355\u76f8\u4f3c\u6b4c\u66f2\u5931\u8d25', {
          301: '\u76f8\u4f3c\u63a8\u8350\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
        })

        for (const item of asArray(body.songs)) {
          const track = normalizeTrackRecord(item, tracks.length)
          if (track.id <= 0 || seen.has(track.id)) {
            continue
          }
          seen.add(track.id)
          tracks.push(track)
        }
      } catch (error) {
        lastError = error
      }
    }

    if (!tracks.length && lastError) {
      throw lastError
    }

    return tracks
  }

  async getExplorePlaylists(query = '', options = {}) {
    const normalizedQuery = String(query || '').trim()
    const resolvedArtistRef = Number(options?.artistRef || 0) > 0
      ? Number(options.artistRef || 0)
      : String(options?.artistRef || options?.artistName || '').trim()
    const seedTrackId = Number(options?.seedTrackId || 0)
    return normalizedQuery
      ? ((resolvedArtistRef || seedTrackId > 0)
        ? this.searchExplorePlaylistsByArtist(normalizedQuery, resolvedArtistRef, options)
        : this.searchExplorePlaylists(normalizedQuery, options))
      : this.getDefaultExplorePlaylists(options)
  }

  async getDefaultExplorePlaylists(options = {}) {
    const dailyLimit = Math.max(1, Number(options.dailyLimit || 6))
    const communityLimit = Math.max(1, Number(options.communityLimit || 12))
    const merged = []
    let fallbackError = null

    try {
      const daily = await this.getDailyRecommendedPlaylistPreviews(dailyLimit)
      merged.push(...daily)
    } catch (error) {
      fallbackError = error
    }

    try {
      const community = await this.getCommunityPlaylistPreviews(communityLimit, options.cat || '全部')
      merged.push(...community)
    } catch (error) {
      fallbackError = fallbackError || error
    }

    if (!merged.length && fallbackError) {
      throw fallbackError
    }

    return [...new Map(
      merged
        .filter((playlist) => Number(playlist?.sourcePlaylistId || playlist?.id || 0) > 0)
        .map((playlist) => [Number(playlist.sourcePlaylistId || playlist.id), playlist])
    ).values()]
  }

  async searchExplorePlaylists(keywords, options = {}) {
    const response = await callApi('search', {
      cookie: this.cookie,
      keywords,
      type: 1000,
      limit: Math.max(1, Number(options.limit || 18)),
      offset: Math.max(0, Number(options.offset || 0)),
    }, {
      fallbackMessage: '搜索社区歌单失败',
      codeMessages: {
        301: '搜索社区歌单需要有效的网易云登录态，请刷新登录后再试。',
      },
    })

    ensureApiSuccess(response.body, '\u641c\u7d22\u793e\u533a\u6b4c\u5355\u5931\u8d25', {
      301: '\u641c\u7d22\u793e\u533a\u6b4c\u5355\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
    })

    const playlists = getSearchResultItems(response.body, ['playlists'])
    return this.expandExplorePlaylistPreviews(
      playlists.map((playlist) => normalizePlaylistSummary(playlist, {
        sourcePlaylistId: Number(playlist?.id || 0),
        exploreSourceLabel: '搜索结果',
        isExplore: true,
      })),
      { exploreSourceLabel: '搜索结果' }
    )
  }

  async searchExplorePlaylistsByArtist(keywords, artistRef, options = {}) {
    const finalLimit = Math.max(1, Math.round(Number(options.limit || 18) || 18))
    const candidateLimit = Math.min(48, Math.max(finalLimit * 2, 24))
    const selectedTrackId = Number(options?.seedTrackId || 0)
    const resolvedArtistNameFallback = String(options?.artistName || artistRef || keywords || '').trim()
    let resolvedArtistId = Number(options?.artistRef || 0)
    let resolvedArtistName = resolvedArtistNameFallback
    let artistSeedTracks = []
    let artistSongsError = null
    let artistSearchError = null
    const candidateEntries = new Map()

    const addCandidatePlaylist = (rawPlaylist, overrides = {}, metadata = {}) => {
      const normalizedPlaylist = normalizePlaylistSummary(rawPlaylist, {
        ...overrides,
        sourcePlaylistId: Number(rawPlaylist?.sourcePlaylistId || rawPlaylist?.id || 0),
        isExplore: true,
      })
      const playlistId = Number(normalizedPlaylist?.sourcePlaylistId || normalizedPlaylist?.id || 0)
      if (playlistId <= 0) {
        return
      }

      const seedTrackId = Number(metadata?.seedTrackId || 0)
      const existingEntry = candidateEntries.get(playlistId)
      if (existingEntry) {
        if (seedTrackId > 0) {
          existingEntry.seedTrackIds.add(seedTrackId)
          if (selectedTrackId > 0 && seedTrackId === selectedTrackId) {
            existingEntry.containsSelectedTrack = true
          }
        }
        existingEntry.searchHitCount += metadata?.searchHit ? 1 : 0
        if (!existingEntry.playlist.exploreSourceLabel && normalizedPlaylist.exploreSourceLabel) {
          existingEntry.playlist = {
            ...existingEntry.playlist,
            exploreSourceLabel: normalizedPlaylist.exploreSourceLabel,
          }
        }
        return
      }

      candidateEntries.set(playlistId, {
        containsSelectedTrack: seedTrackId > 0 && selectedTrackId > 0 && seedTrackId === selectedTrackId,
        playlist: normalizedPlaylist,
        searchHitCount: metadata?.searchHit ? 1 : 0,
        seedTrackIds: seedTrackId > 0 ? new Set([seedTrackId]) : new Set(),
      })
    }

    if (artistRef) {
      try {
        const artistResult = await this.getArtistSongs(artistRef, ARTIST_EXPLORE_SEED_TRACK_LIMIT, {
          includeArtistId: true,
          resolveContext: options?.resolveContext,
        })
        resolvedArtistId = Number(artistResult?.artistId || resolvedArtistId || 0)
        resolvedArtistName = String(artistResult?.artistName || resolvedArtistNameFallback).trim()
        artistSeedTracks = Array.isArray(artistResult?.tracks) ? artistResult.tracks : []
      } catch (error) {
        artistSongsError = error
      }
    }

    const seedTrackIds = normalizeTrackIds([
      selectedTrackId,
      ...artistSeedTracks.map((track) => Number(track?.id || 0)),
    ])

    for (const seedTrackId of seedTrackIds) {
      const response = await callApi('simi_playlist', {
        cookie: this.cookie,
        id: seedTrackId,
        limit: ARTIST_EXPLORE_PLAYLISTS_PER_SEED,
        offset: 0,
      }, {
        fallbackMessage: '获取相似歌单失败',
        codeMessages: {
          301: '获取相似歌单需要有效的网易云登录态，请刷新登录后再试。',
        },
      })

      ensureApiSuccess(response.body, '获取相似歌单失败', {
        301: '获取相似歌单需要有效的网易云登录态，请刷新登录后再试。',
      })

      for (const rawPlaylist of asArray(response.body?.playlists)) {
        addCandidatePlaylist(rawPlaylist, {
          exploreSourceLabel: '相似歌单',
          isExplore: true,
        }, {
          seedTrackId,
        })
      }
    }

    const artistSearchKeywords = String(resolvedArtistName || resolvedArtistNameFallback || keywords || '').trim()
    if (artistSearchKeywords) {
      try {
        const response = await callApi('search', {
          cookie: this.cookie,
          keywords: artistSearchKeywords,
          type: 1000,
          limit: candidateLimit,
          offset: 0,
        }, {
          fallbackMessage: '搜索社区歌单失败',
          codeMessages: {
            301: '搜索社区歌单需要有效的网易云登录态，请刷新登录后再试。',
          },
        })

        ensureApiSuccess(response.body, '搜索社区歌单失败', {
          301: '搜索社区歌单需要有效的网易云登录态，请刷新登录后再试。',
        })

        for (const rawPlaylist of getSearchResultItems(response.body, ['playlists'])) {
          addCandidatePlaylist(rawPlaylist, {
            exploreSourceLabel: '艺人相关歌单',
            isExplore: true,
          }, {
            searchHit: true,
          })
        }
      } catch (error) {
        artistSearchError = error
      }
    }

    if (!candidateEntries.size) {
      if (artistSearchError) {
        throw artistSearchError
      }
      if (artistSongsError && !artistSearchKeywords) {
        throw artistSongsError
      }
      return []
    }

    const artistMatchNames = [
      resolvedArtistName,
      resolvedArtistNameFallback,
      keywords,
    ].filter(Boolean)
    const rankedCandidateEntries = [...candidateEntries.values()]
      .sort((left, right) =>
        Number(right.containsSelectedTrack) - Number(left.containsSelectedTrack)
        || right.seedTrackIds.size - left.seedTrackIds.size
        || right.searchHitCount - left.searchHitCount
        || Number(right.playlist?.playCount || 0) - Number(left.playlist?.playCount || 0)
        || Number(right.playlist?.trackCount || 0) - Number(left.playlist?.trackCount || 0)
        || Number(left.playlist?.sourcePlaylistId || left.playlist?.id || 0) - Number(right.playlist?.sourcePlaylistId || right.playlist?.id || 0))
      .slice(0, candidateLimit)
    const rankedCandidateEntryById = new Map(
      rankedCandidateEntries.map((entry) => [Number(entry.playlist?.sourcePlaylistId || entry.playlist?.id || 0), entry])
    )
    const expandedCandidates = await this.expandExplorePlaylistPreviews(
      rankedCandidateEntries.map((entry) => entry.playlist),
      { exploreSourceLabel: '相似歌单' }
    )
    const validatedCandidates = await mapWithConcurrency(
      expandedCandidates,
      ARTIST_EXPLORE_VALIDATE_CONCURRENCY,
      async (playlist) => {
        const playlistId = Number(playlist?.sourcePlaylistId || playlist?.id || 0)
        const rankedEntry = rankedCandidateEntryById.get(playlistId)
        if (!rankedEntry) {
          return null
        }

        const candidateSeedTrackIdSet = rankedEntry.seedTrackIds || new Set()
        let matchedSeedTrackIds = collectMatchedTrackIds(playlist?.tracks || [], candidateSeedTrackIdSet)
        let matchedArtistTrackIds = collectMatchedArtistTrackIds(playlist?.tracks || [], {
          artistId: resolvedArtistId,
          artistNames: artistMatchNames,
        })
        if (shouldHydrateExplorePlaylistTracks(playlist)) {
          try {
            const fullTracks = await this.getPlaylistTracks(playlistId, playlist.trackCount)
            const fullyMatchedSeedTrackIds = collectMatchedTrackIds(fullTracks, candidateSeedTrackIdSet)
            const fullyMatchedArtistTrackIds = collectMatchedArtistTrackIds(fullTracks, {
              artistId: resolvedArtistId,
              artistNames: artistMatchNames,
            })
            if (fullyMatchedSeedTrackIds.length) {
              matchedSeedTrackIds = fullyMatchedSeedTrackIds
            }
            if (fullyMatchedArtistTrackIds.length || !matchedArtistTrackIds.length) {
              matchedArtistTrackIds = fullyMatchedArtistTrackIds
            }
          } catch {}
        }

        if (!matchedSeedTrackIds.length && !matchedArtistTrackIds.length) {
          return null
        }

        return {
          containsSelectedTrack: selectedTrackId > 0 && matchedSeedTrackIds.includes(selectedTrackId),
          matchedArtistTrackCount: matchedArtistTrackIds.length,
          matchedSeedTrackCount: matchedSeedTrackIds.length,
          playlist: normalizePlaylistSummary(playlist, {
            sourcePlaylistId: playlistId,
            coverUrl: playlist?.coverUrl,
            creatorId: Number(playlist?.creatorId || 0),
            creatorName: playlist?.creatorName || '',
            description: String(playlist?.description || ''),
            exploreSourceLabel: playlist?.exploreSourceLabel || '相似歌单',
            id: Number(playlist?.id || 0),
            isExplore: true,
            playCount: Number(playlist?.playCount || 0),
          }),
          previewTracks: Array.isArray(playlist?.tracks) ? playlist.tracks : [],
          sourcePlaylist: playlist,
        }
      }
    )

    return validatedCandidates
      .filter(Boolean)
      .sort((left, right) =>
        Number(right.containsSelectedTrack) - Number(left.containsSelectedTrack)
        || right.matchedArtistTrackCount - left.matchedArtistTrackCount
        || right.matchedSeedTrackCount - left.matchedSeedTrackCount
        || Number(right.playlist?.playCount || 0) - Number(left.playlist?.playCount || 0)
        || Number(right.playlist?.trackCount || 0) - Number(left.playlist?.trackCount || 0)
        || Number(left.playlist?.sourcePlaylistId || left.playlist?.id || 0) - Number(right.playlist?.sourcePlaylistId || right.playlist?.id || 0))
      .slice(0, finalLimit)
      .map((entry) => ({
        ...entry.sourcePlaylist,
        artistId: resolvedArtistId,
        artistName: resolvedArtistName || resolvedArtistNameFallback,
        tracks: entry.previewTracks,
      }))
  }

  async getDailyRecommendedPlaylistPreviews(limit = 6) {
    let playlists = []

    try {
      const response = await callApi('recommend_resource', {
        cookie: this.cookie,
      }, {
        fallbackMessage: '获取每日推荐歌单失败',
        codeMessages: {
          301: '获取每日推荐歌单需要有效的网易云登录态，请刷新登录后再试。',
        },
      })
      playlists = asArray(response.body?.recommend)
        .slice(0, limit)
        .map((playlist) => normalizePlaylistSummary(playlist, {
          sourcePlaylistId: Number(playlist?.id || 0),
          exploreSourceLabel: playlist?.copywriter || '每日推荐',
          isExplore: true,
        }))
    } catch (error) {
      if (Number(error?.status || error?.body?.code || 0) !== 301) {
        throw error
      }
    }

    if (!playlists.length) {
      const fallback = await callApi('personalized', {
        cookie: this.cookie,
        limit,
      }, {
        fallbackMessage: '获取推荐歌单失败',
      })
      playlists = asArray(fallback.body?.result)
        .slice(0, limit)
        .map((playlist) => normalizePlaylistSummary(playlist, {
          sourcePlaylistId: Number(playlist?.id || 0),
          exploreSourceLabel: '推荐歌单',
          isExplore: true,
        }))
    }

    return this.expandExplorePlaylistPreviews(playlists, { exploreSourceLabel: '每日推荐' })
  }

  async getCommunityPlaylistPreviews(limit = 12, cat = '全部') {
    const response = await callApi('top_playlist_highquality', {
      cookie: this.cookie,
      cat,
      limit,
    }, {
      fallbackMessage: '获取社区歌单失败',
    })

    const playlists = asArray(response.body?.playlists)
      .slice(0, limit)
      .map((playlist) => normalizePlaylistSummary(playlist, {
        sourcePlaylistId: Number(playlist?.id || 0),
        exploreSourceLabel: cat && cat !== '全部' ? `${cat} 社区精选` : '社区精选',
        isExplore: true,
      }))

    return this.expandExplorePlaylistPreviews(playlists, {
      exploreSourceLabel: cat && cat !== '全部' ? `${cat} 社区精选` : '社区精选',
    })
  }

  async expandExplorePlaylistPreviews(playlists, overrides = {}) {
    const normalizedPlaylists = [...new Map(
      asArray(playlists)
        .map((playlist) => normalizePlaylistSummary(playlist, {
          ...overrides,
          sourcePlaylistId: Number(playlist?.sourcePlaylistId || playlist?.id || 0),
          isExplore: true,
        }))
        .filter((playlist) => playlist.sourcePlaylistId > 0)
        .map((playlist) => [playlist.sourcePlaylistId, playlist])
    ).values()]

    return mapWithConcurrency(normalizedPlaylists, EXPLORE_DETAIL_CONCURRENCY, async (playlist) => {
      try {
        const detail = await callApi('playlist_detail', {
          cookie: this.cookie,
          id: playlist.sourcePlaylistId,
          s: 8,
        }, {
          fallbackMessage: '获取探索歌单详情失败',
        })
        return normalizeExplorePlaylistDetail(playlist, detail.body?.playlist || {}, {
          exploreSourceLabel: playlist.exploreSourceLabel,
        })
      } catch (error) {
        return {
          ...normalizeExplorePlaylistDetail(playlist, {}, {
            exploreSourceLabel: playlist.exploreSourceLabel,
            tracksError: error.message || '该歌单暂时无法展开。',
          }),
          hydrated: true,
        }
      }
    })
  }

  async getConcertDetail(concertId) {
    const normalizedConcertId = Math.trunc(Number(concertId || 0))
    if (!Number.isSafeInteger(normalizedConcertId) || normalizedConcertId <= 0) {
      return null
    }

    const response = await callApi('api', {
      cookie: this.cookie,
      uri: '/api/concert/detail/v3',
      data: { concertId: normalizedConcertId },
      crypto: '',
    }, {
      fallbackMessage: '\u83b7\u53d6\u6f14\u51fa\u8be6\u60c5\u5931\u8d25',
      maxAttempts: 2,
      timeoutMs: 10000,
      retryDelayMs: 500,
    })

    ensureApiSuccess(response.body, '\u83b7\u53d6\u6f14\u51fa\u8be6\u60c5\u5931\u8d25')
    return getConcertDetailFromApiBody(response.body)
  }

  async hydrateConcertEventDetails(events) {
    const sourceEvents = asArray(events)
    if (!sourceEvents.length) {
      return []
    }

    const hydrated = await mapWithConcurrency(sourceEvents, CONCERT_DETAIL_CONCURRENCY, async (event, index) => {
      const concertId = Number(event?.concertId || 0)
      if (!concertId) {
        return event
      }

      if (index > 0) {
        await sleep(CONCERT_DETAIL_REQUEST_DELAY_MS)
      }

      try {
        const detail = await this.getConcertDetail(concertId)
        return mergeConcertEventDetail(event, detail)
      } catch (error) {
        console.warn('failed to hydrate concert detail', concertId, error)
        return event
      }
    })

    return hydrated.sort((left, right) => {
      const leftTime = Number(left.startTime || Number.MAX_SAFE_INTEGER)
      const rightTime = Number(right.startTime || Number.MAX_SAFE_INTEGER)
      return leftTime - rightTime || String(left.title || '').localeCompare(String(right.title || ''), 'zh-CN')
    })
  }

  async searchExternalTicketEvents(options = {}) {
    const seenKeywords = new Set()
    const uniqueKeywords = asArray(options?.keywords)
      .map(stripHtml)
      .filter((keyword) => {
        const key = normalizeConcertLookupText(keyword)
        if (!key || seenKeywords.has(key) || isConcertPlaceholderArtistName(normalizeConcertArtistNameForMatch(keyword))) {
          return false
        }
        seenKeywords.add(key)
        return true
      })
      .slice(0, CONCERT_EXTERNAL_KEYWORD_LIMIT)

    if (!uniqueKeywords.length) {
      return []
    }

    const tasks = []
    for (const keyword of uniqueKeywords) {
      tasks.push({
        id: 'showstart',
        name: '\u79c0\u52a8',
        keyword,
        url: `https://www.showstart.com/event/list?keyword=${encodeURIComponent(keyword)}`,
        baseUrl: 'https://www.showstart.com',
      })
    }

    const results = await mapWithConcurrency(tasks, CONCERT_EXTERNAL_SEARCH_CONCURRENCY, async (ticketSource) => {
      try {
        const response = await fetch(ticketSource.url, {
          headers: {
            'user-agent': 'Mozilla/5.0',
            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(CONCERT_TICKET_SOURCE_TIMEOUT_MS),
        })
        if (!response.ok) {
          return []
        }
        const html = await response.text()
        const items = extractShowstartNuxtListData(html)
        return normalizeExternalTicketEvents(items, ticketSource, options)
      } catch (error) {
        console.warn('failed to fetch external ticket events', ticketSource.id, error?.message || error)
        return []
      }
    })

    return mergeConcertEventLists(...results)
  }

  async getConcertEvents(options = {}) {
    const now = Date.now()
    const startTime = parseCalendarTimestamp(options?.startTime) || now
    const endTime = parseCalendarTimestamp(options?.endTime)
      || (startTime + (CONCERT_LOOKAHEAD_DAYS * 24 * 60 * 60 * 1000))

    const response = await callApi('calendar', {
      cookie: this.cookie,
      startTime,
      endTime,
    }, {
      fallbackMessage: '\u83b7\u53d6\u6f14\u51fa\u65e5\u5386\u5931\u8d25',
      codeMessages: {
        301: '\u83b7\u53d6\u6f14\u51fa\u65e5\u5386\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
      },
    })

    ensureApiSuccess(response.body, '\u83b7\u53d6\u6f14\u51fa\u65e5\u5386\u5931\u8d25', {
      301: '\u83b7\u53d6\u6f14\u51fa\u65e5\u5386\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\uff0c\u8bf7\u5237\u65b0\u767b\u5f55\u540e\u518d\u8bd5\u3002',
    })

    const calendarEvents = filterConcertEventsByArtists(
      normalizeConcertEvents(response.body, { startTime, endTime }),
      options
    )
    const hydratedEvents = await this.hydrateConcertEventDetails(calendarEvents)
    const withTicketSources = addTicketSourcesToConcertEvents(hydratedEvents)

    if (options?.includeExternalTicketEvents === false) {
      return withTicketSources
    }

    // 关注歌手优先：之前日历活动标题排在前面，会把有限的搜索名额占满，导致歌手本身搜不到。
    const keywordSet = new Set()
    asArray(options?.keywords).map(stripHtml).filter(Boolean).forEach((keyword) => keywordSet.add(keyword))
    withTicketSources.forEach((event) => {
      asArray(event.artists).map(stripHtml).filter(Boolean).forEach((keyword) => keywordSet.add(keyword))
    })
    withTicketSources.forEach((event) => {
      const title = stripHtml(event.title)
      if (title) {
        keywordSet.add(title)
      }
    })

    const externalEvents = filterConcertEventsByArtists(await this.searchExternalTicketEvents({
      ...options,
      startTime,
      endTime,
      keywords: [...keywordSet],
    }), options)

    return addTicketSourcesToConcertEvents(mergeConcertEventLists(withTicketSources, externalEvents))
  }

  async getSongComments(songId, options = {}) {
    const id = normalizeSongCommentId(songId, '\u6b4c\u66f2\u4e0d\u5b58\u5728')
    const pageSize = Math.max(1, Math.min(50, Math.trunc(Number(options?.pageSize || 20)) || 20))
    const pageNo = Math.max(1, Math.trunc(Number(options?.pageNo || 1)) || 1)
    const requestedSortType = Math.trunc(Number(options?.sortType || 99))
    const sortType = [2, 3, 99].includes(requestedSortType) ? requestedSortType : 99
    const response = await callApi('comment_new', {
      cookie: this.cookie,
      type: 0,
      id,
      pageNo,
      pageSize,
      sortType,
      cursor: String(options?.cursor || ''),
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u83b7\u53d6\u8bc4\u8bba\u5931\u8d25',
      codeMessages: {
        301: '\u67e5\u770b\u8bc4\u8bba\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\u3002',
      },
      maxAttempts: 2,
      timeoutMs: 10000,
      retryDelayMs: 600,
    })
    ensureApiSuccess(response.body, '\u83b7\u53d6\u8bc4\u8bba\u5931\u8d25')
    return normalizeSongCommentPage(response.body, pageSize)
  }

  async getSongCommentReplies(songId, parentCommentId, options = {}) {
    const id = normalizeSongCommentId(songId, '\u6b4c\u66f2\u4e0d\u5b58\u5728')
    const commentId = normalizeSongCommentId(parentCommentId, '\u8bc4\u8bba\u4e0d\u5b58\u5728')
    const limit = Math.max(1, Math.min(50, Math.trunc(Number(options?.limit || 20)) || 20))
    const time = Number.isFinite(Number(options?.time)) ? Number(options.time) : -1
    const response = await callApi('comment_floor', {
      cookie: this.cookie,
      type: 0,
      id,
      parentCommentId: commentId,
      time,
      limit,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u83b7\u53d6\u56de\u590d\u5931\u8d25',
      maxAttempts: 2,
      timeoutMs: 10000,
      retryDelayMs: 600,
    })
    ensureApiSuccess(response.body, '\u83b7\u53d6\u56de\u590d\u5931\u8d25')
    return normalizeSongCommentPage(response.body, limit)
  }

  async setSongCommentLiked(songId, commentId, liked) {
    const id = normalizeSongCommentId(songId, '\u6b4c\u66f2\u4e0d\u5b58\u5728')
    const cid = normalizeSongCommentId(commentId, '\u8bc4\u8bba\u4e0d\u5b58\u5728')
    const response = await callApi('comment_like', {
      cookie: this.cookie,
      type: 0,
      id,
      cid,
      t: liked ? 1 : 0,
      timestamp: Date.now(),
    }, {
      fallbackMessage: liked ? '\u8bc4\u8bba\u70b9\u8d5e\u5931\u8d25' : '\u53d6\u6d88\u8bc4\u8bba\u70b9\u8d5e\u5931\u8d25',
      codeMessages: {
        301: '\u70b9\u8d5e\u8bc4\u8bba\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\u3002',
      },
      maxAttempts: 1,
      timeoutMs: 10000,
    })
    ensureApiSuccess(response.body, '\u8bc4\u8bba\u70b9\u8d5e\u5931\u8d25')
    return true
  }

  async sendSongComment(songId, content, options = {}) {
    const id = normalizeSongCommentId(songId, '\u6b4c\u66f2\u4e0d\u5b58\u5728')
    const normalizedContent = String(content || '').trim()
    if (!normalizedContent) {
      throw new Error('\u8bf7\u5148\u8f93\u5165\u8bc4\u8bba\u5185\u5bb9')
    }
    if (normalizedContent.length > 1000) {
      throw new Error('\u8bc4\u8bba\u5185\u5bb9\u8fc7\u957f')
    }

    const replyToCommentId = Math.trunc(Number(options?.replyToCommentId || 0))
    const response = await callApi('comment', {
      cookie: this.cookie,
      type: 0,
      id,
      t: replyToCommentId > 0 ? 2 : 1,
      commentId: replyToCommentId > 0 ? replyToCommentId : undefined,
      content: normalizedContent,
      timestamp: Date.now(),
    }, {
      fallbackMessage: replyToCommentId > 0 ? '\u56de\u590d\u8bc4\u8bba\u5931\u8d25' : '\u53d1\u5e03\u8bc4\u8bba\u5931\u8d25',
      codeMessages: {
        301: '\u53d1\u5e03\u8bc4\u8bba\u9700\u8981\u6709\u6548\u7684\u7f51\u6613\u4e91\u767b\u5f55\u6001\u3002',
        405: '\u64cd\u4f5c\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5\u3002',
      },
      maxAttempts: 1,
      timeoutMs: 10000,
    })
    ensureApiSuccess(response.body, '\u53d1\u5e03\u8bc4\u8bba\u5931\u8d25')
    const comment = response.body?.comment || response.body?.data?.comment || null
    return comment ? normalizeSongComment(comment) : null
  }

  async logout() {
    if (!this.cookie) {
      return
    }

    const response = await callApi('logout', {
      cookie: this.cookie,
      timestamp: Date.now(),
    }, {
      fallbackMessage: '\u9000\u51fa\u767b\u5f55\u5931\u8d25',
    })

    ensureApiSuccess(response.body, '\u9000\u51fa\u767b\u5f55\u5931\u8d25')
  }

  async getLyrics(songId) {
    const id = Math.trunc(Number(songId))
    if (!Number.isSafeInteger(id) || id <= 0) {
      return { lrc: '', tlrc: '', noLyric: false }
    }

    try {
      const response = await callApi('lyric', {
        cookie: this.cookie,
        id,
      }, {
        fallbackMessage: '\u83b7\u53d6\u6b4c\u8bcd\u5931\u8d25',
      })
      const body = response?.body || {}
      return {
        lrc: body?.lrc?.lyric || '',
        tlrc: body?.tlyric?.lyric || '',
        noLyric: Boolean(body?.nolyric),
      }
    } catch (error) {
      console.warn('failed to fetch lyrics', error?.message || error)
      return { lrc: '', tlrc: '', noLyric: false, error: error?.message || String(error) }
    }
  }
}

module.exports = {
  NeteaseService,
  __testing: {
    buildSongUrlLevelCandidates,
    callApi,
    normalizeAudioQualityPreference,
    normalizeConcertEvents,
    normalizeConcertEvent,
    extractConcertIdFromCalendarObject,
    mergeConcertEventDetail,
    buildConcertTicketSources,
    addTicketSourcesToConcertEvents,
    normalizeExternalTicketEvents,
    extractShowstartNuxtListData,
    mergeConcertEventLists,
    filterConcertEventsByArtists,
    normalizeConcertFilterArtistEntries,
    normalizeSongComment,
    normalizeSongCommentPage,
    withTimeout,
  },
}
