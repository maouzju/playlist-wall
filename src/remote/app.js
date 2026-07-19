/*
 * 手机遥控客户端
 *
 * 这个页面是一个完全独立的静态页面，只通过 remote-control-server 提供的
 * 三个 API 与桌面端通信。不要在这里依赖 Electron 的 preload 或 renderer
 * 状态，这样手机浏览器和桌面端的行为会保持一致。
 */
(function bootstrapRemoteApp() {
  'use strict'

  const CATEGORY_LABELS = {
    all: '全部',
    owned: '我的歌单',
    subscribed: '收藏歌单',
    spotify: 'Spotify',
    explore: '发现',
    artists: '艺术家',
    concerts: '演出',
  }

  const refs = {}
  const state = {
    revision: -1,
    library: { ready: false, account: null, playlists: [] },
    playback: {},
    queue: { items: [], index: -1, contextLabel: '', playlistId: null },
    view: 'library',
    category: 'all',
    query: '',
    selectedPlaylist: null,
    selectedPlaylistKey: '',
    detailLoading: false,
    detailError: '',
    connected: false,
    expired: false,
  }

  let token = ''
  let eventSource = null
  let statePollTimer = 0
  let reconnectProbeTimer = 0
  let toastTimer = 0
  let detailRequestId = 0
  let stateRequestInFlight = false

  function byId(id) {
    return document.getElementById(id)
  }

  function initRefs() {
    ;[
      'pairing-error', 'remote-app', 'account-name', 'connection-status', 'connection-label',
      'library-view', 'playlist-search', 'category-filter', 'playlist-count', 'library-status',
      'playlist-list', 'playlist-view', 'playlist-back', 'playlist-track-count', 'playlist-cover',
      'playlist-cover-fallback', 'playlist-title', 'playlist-meta', 'playlist-play', 'playlist-loading',
      'track-list', 'queue-view', 'queue-context', 'queue-count', 'queue-empty', 'queue-list',
      'mini-player', 'mini-player-open', 'mini-cover', 'mini-cover-fallback', 'mini-title', 'mini-meta',
      'mini-play', 'mini-progress', 'player-backdrop', 'player-sheet', 'player-close', 'player-cover',
      'player-cover-fallback', 'player-title', 'player-meta', 'player-progress', 'player-current-time',
      'player-total-time', 'shuffle-button', 'sheet-play', 'repeat-button', 'player-volume',
      'player-volume-value', 'toast',
    ].forEach((id) => { refs[id.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = byId(id) })
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }

  function finiteNumber(value, fallback = 0) {
    const number = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(number) ? number : fallback
  }

  function optimizeImageUrl(value, size = 240) {
    const raw = String(value || '').trim()
    if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return raw
    try {
      const url = new URL(raw, window.location.href)
      if (/\.music\.126\.net$/i.test(url.hostname)) {
        const edge = Math.max(48, Math.min(1024, Math.round(Number(size) || 240)))
        url.searchParams.set('param', `${edge}y${edge}`)
        return url.toString()
      }
    } catch {}
    return raw
  }

  function positiveId(value) {
    const number = finiteNumber(value, 0)
    return Number.isSafeInteger(number) && number > 0 ? number : 0
  }

  // Explore / artists / concerts 歌单使用负数 ID；命令协议允许任意非零
  // safe integer 作为 playlistId，但歌曲和账号 ID 仍然必须为正数。
  function nonZeroSafeId(value) {
    const number = finiteNumber(value, 0)
    return Number.isSafeInteger(number) && number !== 0 ? number : 0
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value))
  }

  function normalizeTrack(raw) {
    if (!isObject(raw)) return null
    const id = positiveId(raw.id)
    if (!id) return null
    const artists = Array.isArray(raw.artists)
      ? raw.artists.map((artist) => String(artist || '').trim()).filter(Boolean)
      : (raw.artist ? [String(raw.artist).trim()] : [])
    const durationMs = Math.max(0, Math.round(finiteNumber(raw.durationMs ?? raw.duration, 0)))
    return {
      id,
      name: String(raw.name || raw.title || `歌曲 ${id}`),
      artists,
      album: String(raw.album || ''),
      albumCoverUrl: String(raw.albumCoverUrl || raw.coverUrl || ''),
      durationMs,
      sourcePlatform: String(raw.sourcePlatform || ''),
    }
  }

  function normalizePlaylist(raw) {
    if (!isObject(raw)) return null
    const id = nonZeroSafeId(raw.id)
    const key = String(raw.key || (id ? id : '')).trim()
    if (!key && !id) return null
    const tracks = Array.isArray(raw.tracks) ? raw.tracks.map(normalizeTrack).filter(Boolean) : []
    return {
      id,
      key: key || String(id),
      name: String(raw.name || '未命名歌单'),
      coverUrl: String(raw.coverUrl || raw.dominantAlbumCoverUrl || ''),
      category: String(raw.category || ''),
      creatorName: String(raw.creatorName || ''),
      sourcePlatform: String(raw.sourcePlatform || ''),
      trackCount: Math.max(0, Math.trunc(finiteNumber(raw.trackCount, tracks.length))),
      hydrating: Boolean(raw.hydrating),
      tracksError: String(raw.tracksError || ''),
      tracks,
    }
  }

  function normalizeLibrary(raw) {
    const source = isObject(raw) ? raw : {}
    const account = isObject(source.account)
      ? {
        userId: positiveId(source.account.userId),
        nickname: String(source.account.nickname || '').trim(),
        avatarUrl: String(source.account.avatarUrl || ''),
        sourcePlatform: String(source.account.sourcePlatform || ''),
      }
      : null
    const playlists = Array.isArray(source.playlists)
      ? source.playlists.map(normalizePlaylist).filter(Boolean)
      : []
    return { ready: Boolean(source.ready), account, playlists }
  }

  function normalizeQueue(raw) {
    const source = isObject(raw) ? raw : {}
    const items = Array.isArray(source.items) ? source.items.map(normalizeTrack).filter(Boolean) : []
    let index = Number.isSafeInteger(source.index) ? source.index : Math.trunc(finiteNumber(source.index, -1))
    if (!Number.isFinite(index)) index = -1
    index = items.length ? clamp(index, -1, items.length - 1) : -1
    return {
      items,
      index,
      contextLabel: String(source.contextLabel || ''),
      playlistId: nonZeroSafeId(source.playlistId) || null,
    }
  }

  function normalizePlayback(raw) {
    const source = isObject(raw) ? raw : {}
    const track = normalizeTrack(source.track)
    return {
      track,
      isPlaying: Boolean(source.isPlaying),
      isResolving: Boolean(source.isResolving),
      positionSeconds: Math.max(0, finiteNumber(source.positionSeconds, 0)),
      durationSeconds: Math.max(0, finiteNumber(source.durationSeconds, track ? track.durationMs / 1000 : 0)),
      volume: clamp(finiteNumber(source.volume, 0.78), 0, 1),
      shuffle: Boolean(source.shuffle),
      repeat: ['all', 'one', 'off'].includes(source.repeat) ? source.repeat : 'all',
      queueIndex: Number.isSafeInteger(source.queueIndex) ? source.queueIndex : Math.trunc(finiteNumber(source.queueIndex, -1)),
      contextLabel: String(source.contextLabel || ''),
    }
  }

  function currentTrack() {
    return normalizeTrack(state.playback.track)
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(finiteNumber(seconds, 0)))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const remainder = total % 60
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    return `${minutes}:${String(remainder).padStart(2, '0')}`
  }

  function setConnection(kind, label) {
    if (!refs.connectionStatus) return
    refs.connectionStatus.dataset.state = kind
    if (refs.connectionLabel) refs.connectionLabel.textContent = label
  }

  function showToast(message, duration = 2600) {
    if (!refs.toast) return
    window.clearTimeout(toastTimer)
    refs.toast.textContent = String(message || '')
    refs.toast.classList.toggle('hidden', !message)
    if (message) toastTimer = window.setTimeout(() => refs.toast.classList.add('hidden'), duration)
  }

  function showPairingError(message = '请在电脑端重新打开手机遥控二维码。') {
    state.expired = true
    state.connected = false
    closeEventStream()
    window.clearTimeout(statePollTimer)
    window.clearTimeout(reconnectProbeTimer)
    refs.remoteApp?.classList.add('hidden')
    refs.pairingError?.classList.remove('hidden')
    const paragraph = refs.pairingError?.querySelector('p')
    if (paragraph) paragraph.textContent = message
    setConnection('error', '配对已失效')
  }

  function parseErrorMessage(payload, fallback = '请求失败') {
    if (isObject(payload) && typeof payload.error === 'string' && payload.error.trim()) return payload.error.trim()
    return fallback
  }

  function buildApiUrl(pathname, query = {}) {
    const url = new URL(pathname, window.location.href)
    if (token) url.searchParams.set('token', token)
    Object.entries(query || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
    })
    return url.toString()
  }

  async function requestJson(pathname, options = {}) {
    const { query, timeout = 15000, ...fetchOptions } = options
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    const timer = controller ? window.setTimeout(() => controller.abort(), timeout) : 0
    let response
    try {
      response = await fetch(buildApiUrl(pathname, query), {
        cache: 'no-store',
        ...fetchOptions,
        signal: controller ? controller.signal : fetchOptions.signal,
      })
    } catch (error) {
      if (error?.name === 'AbortError') throw Object.assign(new Error('请求超时，请检查电脑是否仍在运行'), { code: 'timeout' })
      throw error
    } finally {
      if (timer) window.clearTimeout(timer)
    }
    const text = await response.text()
    let payload = null
    if (text) {
      try { payload = JSON.parse(text) } catch { payload = null }
    }
    if (!response.ok) {
      const error = new Error(parseErrorMessage(payload, `请求失败（${response.status}）`))
      error.status = response.status
      error.payload = payload
      throw error
    }
    return payload || {}
  }

  function applySnapshot(payload, channel = '') {
    if (!isObject(payload)) return false
    let revision = Number.isFinite(Number(payload.revision)) ? Number(payload.revision) : state.revision
    let source = payload
    if (channel) {
      source = isObject(payload.state) ? payload.state : {}
    }
    if (revision < state.revision) return false
    if (channel === 'library') state.library = normalizeLibrary(source)
    else if (channel === 'playback') state.playback = normalizePlayback(source)
    else if (channel === 'queue') state.queue = normalizeQueue(source)
    else {
      if (Object.prototype.hasOwnProperty.call(source, 'library')) state.library = normalizeLibrary(source.library)
      if (Object.prototype.hasOwnProperty.call(source, 'playback')) state.playback = normalizePlayback(source.playback)
      if (Object.prototype.hasOwnProperty.call(source, 'queue')) state.queue = normalizeQueue(source.queue)
    }
    state.revision = revision
    if (state.selectedPlaylistKey) {
      const summary = state.library.playlists.find((item) => item.key === state.selectedPlaylistKey)
      if (summary && !state.selectedPlaylist?.tracks?.length) state.selectedPlaylist = { ...state.selectedPlaylist, ...summary }
    }
    // playback 高频事件不需要重建歌单卡片；只刷新对应面板，避免手机端频繁
    // 创建大量 DOM 节点。snapshot 仍然一次性刷新全部视图。
    if (channel === 'library') {
      renderLibrary()
      renderPlaylistDetail()
    } else if (channel === 'playback') {
      renderPlayback()
    } else if (channel === 'queue') {
      renderQueue()
      renderPlayback()
    } else {
      renderAll()
    }
    return true
  }

  function closeEventStream() {
    if (eventSource) {
      try { eventSource.close() } catch { /* noop */ }
      eventSource = null
    }
  }

  function scheduleProbe() {
    if (state.expired || reconnectProbeTimer) return
    reconnectProbeTimer = window.setTimeout(async () => {
      reconnectProbeTimer = 0
      try {
        const payload = await requestJson('/api/state', { timeout: 8000 })
        if (!state.expired) {
          applySnapshot(payload)
          setConnection('connected', '已连接')
        }
      } catch (error) {
        if (error?.status === 401) showPairingError()
        else scheduleProbe()
      }
    }, 5000)
  }

  function handleSsePayload(event, channel = '') {
    try {
      const payload = JSON.parse(event.data || '{}')
      applySnapshot(payload, channel)
    } catch {
      // 忽略损坏的单条事件，后续 heartbeat 或轮询会重新同步状态。
    }
  }

  function openEventStream() {
    if (state.expired || !token || typeof window.EventSource !== 'function') {
      if (typeof window.EventSource !== 'function') scheduleProbe()
      return
    }
    closeEventStream()
    setConnection('connecting', '连接中…')
    let source
    try { source = new EventSource(buildApiUrl('/api/events')) } catch {
      setConnection('error', '无法建立连接')
      scheduleProbe()
      return
    }
    eventSource = source
    source.onopen = () => {
      if (eventSource !== source || state.expired) return
      state.connected = true
      setConnection('connected', '已连接')
    }
    source.onerror = () => {
      if (eventSource !== source || state.expired) return
      state.connected = false
      setConnection('connecting', '连接中…')
      scheduleProbe()
    }
    source.addEventListener('snapshot', (event) => handleSsePayload(event))
    source.addEventListener('library', (event) => handleSsePayload(event, 'library'))
    source.addEventListener('playback', (event) => handleSsePayload(event, 'playback'))
    source.addEventListener('queue', (event) => handleSsePayload(event, 'queue'))
    source.addEventListener('pairing-expired', () => showPairingError())
  }

  async function refreshState({ silent = false } = {}) {
    if (state.expired || stateRequestInFlight) return false
    stateRequestInFlight = true
    if (!silent) setConnection('connecting', '正在读取歌单…')
    try {
      const payload = await requestJson('/api/state')
      applySnapshot(payload)
      state.connected = true
      setConnection('connected', '已连接')
      return true
    } catch (error) {
      if (error?.status === 401) {
        showPairingError()
      } else {
        state.connected = false
        setConnection('error', '读取失败，重试中…')
        if (!silent) setLibraryStatus(`无法读取歌单：${error?.message || '网络连接失败'}`, true, refreshState)
        scheduleProbe()
      }
      return false
    } finally {
      stateRequestInFlight = false
    }
  }

  function startStatePolling() {
    window.clearInterval(statePollTimer)
    statePollTimer = window.setInterval(() => { void refreshState({ silent: true }) }, 15000)
  }

  function setLibraryStatus(message, isError = false, retry) {
    if (!refs.libraryStatus) return
    refs.libraryStatus.classList.toggle('hidden', !message)
    refs.libraryStatus.classList.toggle('is-error', Boolean(isError))
    refs.libraryStatus.textContent = ''
    if (!message) return
    refs.libraryStatus.append(document.createTextNode(message))
    if (typeof retry === 'function') {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = '重试'
      button.addEventListener('click', () => void retry())
      refs.libraryStatus.append(document.createElement('br'), button)
    }
  }

  function setArtwork(frame, image, fallback, url) {
    if (!frame || !image) return
    const nextUrl = optimizeImageUrl(url, frame === refs.playerCover?.parentElement ? 512 : 220)
    if (frame.dataset.artworkUrl === nextUrl) return
    frame.dataset.artworkUrl = nextUrl
    frame.classList.remove('has-image')
    image.removeAttribute('src')
    image.alt = ''
    if (!nextUrl) return
    image.alt = '封面'
    image.onload = () => frame.classList.add('has-image')
    image.onerror = () => {
      frame.classList.remove('has-image')
      image.removeAttribute('src')
    }
    image.loading = frame === refs.playerCover?.parentElement ? 'eager' : 'lazy'
    image.decoding = 'async'
    image.src = nextUrl
    if (fallback) fallback.textContent = '歌'
  }

  function playlistMeta(playlist) {
    const pieces = []
    if (playlist.creatorName) pieces.push(playlist.creatorName)
    if (playlist.trackCount || playlist.tracks.length) pieces.push(`${playlist.trackCount || playlist.tracks.length} 首歌曲`)
    if (playlist.sourcePlatform) pieces.push(playlist.sourcePlatform)
    return pieces.join(' · ')
  }

  function getFilteredPlaylists() {
    const query = state.query.trim().toLocaleLowerCase()
    return state.library.playlists.filter((playlist) => {
      if (state.category !== 'all' && playlist.category !== state.category) return false
      if (!query) return true
      return [playlist.name, playlist.creatorName, playlist.category, playlist.sourcePlatform]
        .join(' ').toLocaleLowerCase().includes(query)
    })
  }

  function renderCategories() {
    if (!refs.categoryFilter) return
    refs.categoryFilter.textContent = ''
    const categories = ['all', ...new Set(state.library.playlists.map((item) => item.category).filter(Boolean))]
    categories.forEach((category) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `filter-chip${state.category === category ? ' is-active' : ''}`
      button.dataset.category = category
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-selected', state.category === category ? 'true' : 'false')
      button.textContent = CATEGORY_LABELS[category] || category
      button.addEventListener('click', () => {
        state.category = category
        renderLibrary()
      })
      refs.categoryFilter.append(button)
    })
    if (!categories.includes(state.category)) state.category = 'all'
  }

  function makePlayIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    svg.innerHTML = '<path class="fill" d="m8 5 11 7-11 7z"></path>'
    return svg
  }

  function makePlaylistCard(playlist) {
    const card = document.createElement('article')
    card.className = 'playlist-card'
    card.dataset.playlistKey = playlist.key
    card.dataset.playlistId = String(playlist.id || '')
    card.tabIndex = 0
    card.setAttribute('role', 'button')

    const cover = document.createElement('div')
    cover.className = 'playlist-card__cover artwork-frame'
    const image = document.createElement('img')
    const fallback = document.createElement('span')
    fallback.className = 'artwork-fallback'
    fallback.textContent = '歌'
    cover.append(image, fallback)
    setArtwork(cover, image, fallback, playlist.coverUrl)

    const name = document.createElement('strong')
    name.className = 'playlist-card__name'
    name.title = playlist.name
    name.textContent = playlist.name
    const meta = document.createElement('span')
    meta.className = 'playlist-card__meta'
    meta.textContent = playlistMeta(playlist) || '歌单'
    card.append(cover, name, meta)
    const open = () => { void openPlaylist(playlist) }
    card.addEventListener('click', open)
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open() }
    })
    return card
  }

  function renderLibrary() {
    if (!refs.playlistList) return
    const accountName = state.library.account?.nickname || '手机遥控'
    if (refs.accountName) refs.accountName.textContent = accountName
    const playlists = getFilteredPlaylists()
    if (refs.playlistCount) refs.playlistCount.textContent = String(playlists.length)
    renderCategories()
    refs.playlistList.textContent = ''
    playlists.forEach((playlist) => refs.playlistList.append(makePlaylistCard(playlist)))
    if (!state.library.ready && !state.library.playlists.length) {
      setLibraryStatus('正在等待电脑端读取歌单…')
    } else if (!state.library.playlists.length) {
      setLibraryStatus('暂无歌单')
    } else if (!playlists.length) {
      setLibraryStatus('没有匹配的歌单')
    } else {
      setLibraryStatus('')
    }
  }

  function setView(view) {
    state.view = view
    refs.libraryView?.classList.toggle('hidden', view !== 'library')
    refs.playlistView?.classList.toggle('hidden', view !== 'playlist')
    refs.queueView?.classList.toggle('hidden', view !== 'queue')
    document.querySelectorAll('.bottom-nav__item[data-view]').forEach((button) => {
      const active = button.dataset.view === (view === 'playlist' ? 'library' : view)
      button.classList.toggle('is-active', active)
      if (active) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    })
  }

  function renderPlaylistDetail() {
    const playlist = state.selectedPlaylist
    if (!playlist) return
    if (refs.playlistTitle) refs.playlistTitle.textContent = playlist.name
    if (refs.playlistMeta) {
      refs.playlistMeta.textContent = playlistMeta(playlist) || (playlist.hydrating ? '正在读取歌曲…' : '')
    }
    if (refs.playlistTrackCount) refs.playlistTrackCount.textContent = `${playlist.trackCount || playlist.tracks.length} 首`
    setArtwork(refs.playlistCover?.parentElement, refs.playlistCover, refs.playlistCoverFallback, playlist.coverUrl)
    if (refs.playlistLoading) {
      refs.playlistLoading.classList.toggle('hidden', !state.detailLoading && !state.detailError)
      refs.playlistLoading.textContent = state.detailError || '正在读取歌曲…'
      refs.playlistLoading.classList.toggle('is-error', Boolean(state.detailError))
    }
    if (refs.playlistPlay) refs.playlistPlay.disabled = state.detailLoading || !playlist.tracks.length
    renderTrackList(refs.trackList, playlist.tracks, 'playlist')
  }

  async function openPlaylist(summary) {
    const base = normalizePlaylist(summary)
    if (!base) return
    state.view = 'playlist'
    state.selectedPlaylistKey = base.key
    state.selectedPlaylist = base
    state.detailLoading = true
    state.detailError = ''
    setView('playlist')
    renderPlaylistDetail()
    const requestId = ++detailRequestId
    try {
      const payload = await requestJson('/api/playlist', { query: { key: base.key } })
      if (requestId !== detailRequestId || state.expired) return
      const playlist = normalizePlaylist(payload.playlist || payload)
      if (!playlist) throw new Error('歌单数据格式错误')
      state.selectedPlaylist = { ...base, ...playlist, key: base.key || playlist.key }
      state.detailLoading = false
      state.detailError = ''
      renderPlaylistDetail()
    } catch (error) {
      if (requestId !== detailRequestId) return
      state.detailLoading = false
      state.detailError = error?.status === 401 ? '配对已失效' : (error?.message || '读取歌单失败')
      renderPlaylistDetail()
      if (error?.status === 401) showPairingError()
    }
  }

  function renderTrackList(container, tracks, mode) {
    if (!container) return
    container.textContent = ''
    const list = Array.isArray(tracks) ? tracks : []
    const current = currentTrack()
    list.forEach((track, index) => {
      const row = document.createElement('div')
      row.className = `track-row${current && current.id === track.id ? ' is-current' : ''}`
      row.dataset.trackId = String(track.id)
      row.dataset.index = String(index)
      const number = document.createElement('span')
      number.className = 'track-row__number'
      number.textContent = String(index + 1)
      const copy = document.createElement('div')
      copy.className = 'track-row__copy'
      const title = document.createElement('strong')
      title.className = 'track-row__title'
      title.textContent = track.name
      const meta = document.createElement('span')
      meta.className = 'track-row__meta'
      meta.textContent = [track.artists.join(' / '), track.album].filter(Boolean).join(' · ')
      copy.append(title, meta)
      const duration = document.createElement('span')
      duration.className = 'track-row__duration'
      duration.textContent = track.durationMs ? formatTime(track.durationMs / 1000) : ''
      const play = document.createElement('button')
      play.type = 'button'
      play.className = 'icon-button track-row__play'
      play.setAttribute('aria-label', `播放 ${track.name}`)
      play.title = '播放'
      play.append(makePlayIcon())
      const playTrack = () => {
        if (mode === 'queue') void sendCommand('play-queue-index', { index })
        else void sendCommand('play-track', {
          playlistId: state.selectedPlaylist?.id || 0,
          trackId: track.id,
        })
      }
      copy.addEventListener('click', playTrack)
      play.addEventListener('click', (event) => { event.stopPropagation(); playTrack() })
      row.append(number, copy, duration, play)
      container.append(row)
    })
  }

  function renderQueue() {
    const queue = state.queue
    if (refs.queueCount) refs.queueCount.textContent = String(queue.items.length)
    if (refs.queueContext) refs.queueContext.textContent = queue.contextLabel || ''
    if (refs.queueEmpty) refs.queueEmpty.classList.toggle('hidden', queue.items.length > 0)
    renderTrackList(refs.queueList, queue.items, 'queue')
  }

  function renderPlayback() {
    const playback = state.playback
    const track = currentTrack()
    const playing = Boolean(playback.isPlaying)
    const duration = Math.max(0, finiteNumber(playback.durationSeconds, track?.durationMs ? track.durationMs / 1000 : 0))
    const position = clamp(finiteNumber(playback.positionSeconds, 0), 0, duration || Number.MAX_SAFE_INTEGER)
    const progress = duration > 0 ? clamp(position / duration, 0, 1) : 0
    const meta = track ? [track.artists.join(' / '), track.album, playback.contextLabel].filter(Boolean).join(' · ') : '选择一首歌'
    if (refs.miniPlayer) {
      refs.miniPlayer.classList.toggle('is-empty', !track)
      refs.miniPlayer.dataset.playing = playing ? 'true' : 'false'
      refs.miniPlayer.style.setProperty('--progress', `${progress * 100}%`)
    }
    if (refs.miniTitle) refs.miniTitle.textContent = track?.name || '还未开始播放'
    if (refs.miniMeta) refs.miniMeta.textContent = meta
    setArtwork(refs.miniCover?.parentElement, refs.miniCover, refs.miniCoverFallback, track?.albumCoverUrl || '')
    if (refs.playerSheet) {
      refs.playerSheet.dataset.playing = playing ? 'true' : 'false'
      refs.playerSheet.dataset.repeat = playback.repeat
    }
    if (refs.playerTitle) refs.playerTitle.textContent = track?.name || '还未开始播放'
    if (refs.playerMeta) refs.playerMeta.textContent = meta
    setArtwork(refs.playerCover?.parentElement, refs.playerCover, refs.playerCoverFallback, track?.albumCoverUrl || '')
    if (refs.playerProgress) {
      refs.playerProgress.value = String(Math.round(progress * 1000))
      refs.playerProgress.disabled = !track
    }
    if (refs.playerCurrentTime) refs.playerCurrentTime.textContent = formatTime(position)
    if (refs.playerTotalTime) refs.playerTotalTime.textContent = formatTime(duration)
    if (refs.playerVolume) refs.playerVolume.value = String(Math.round(playback.volume * 100))
    if (refs.playerVolumeValue) refs.playerVolumeValue.textContent = `${Math.round(playback.volume * 100)}%`
    if (refs.shuffleButton) refs.shuffleButton.classList.toggle('is-active', playback.shuffle)
    if (refs.repeatButton) {
      refs.repeatButton.dataset.repeat = playback.repeat
      refs.repeatButton.classList.toggle('is-active', playback.repeat !== 'off')
    }
    if (refs.miniPlay) refs.miniPlay.disabled = !track
    if (refs.sheetPlay) refs.sheetPlay.disabled = !track
    updateCurrentTrackMarkers()
  }

  function updateCurrentTrackMarkers() {
    const id = currentTrack()?.id || 0
    document.querySelectorAll('.track-row[data-track-id]').forEach((row) => {
      row.classList.toggle('is-current', Boolean(id) && Number(row.dataset.trackId) === id)
    })
  }

  function renderAll() {
    renderLibrary()
    renderPlaylistDetail()
    renderQueue()
    renderPlayback()
    setView(state.view)
  }

  async function sendCommand(action, payload = {}) {
    if (state.expired || !token) return false
    try {
      await requestJson('/api/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action, payload }),
      })
      return true
    } catch (error) {
      if (error?.status === 401) showPairingError()
      else showToast(error?.message || '操作失败')
      return false
    }
  }

  function openPlayer() {
    refs.playerBackdrop?.classList.remove('hidden')
    refs.playerSheet?.classList.remove('hidden')
  }

  function closePlayer() {
    refs.playerBackdrop?.classList.add('hidden')
    refs.playerSheet?.classList.add('hidden')
  }

  function bindEvents() {
    refs.playlistSearch?.addEventListener('input', (event) => {
      state.query = String(event.target.value || '')
      renderLibrary()
    })
    refs.playlistBack?.addEventListener('click', () => {
      state.selectedPlaylist = null
      state.selectedPlaylistKey = ''
      detailRequestId += 1
      setView('library')
      renderLibrary()
    })
    refs.playlistPlay?.addEventListener('click', () => {
      const track = state.selectedPlaylist?.tracks?.[0]
      if (track) void sendCommand('play-track', { playlistId: state.selectedPlaylist.id, trackId: track.id })
    })
    document.querySelectorAll('.bottom-nav__item[data-view]').forEach((button) => {
      button.addEventListener('click', () => setView(button.dataset.view || 'library'))
    })
    document.querySelectorAll('[data-command]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.command
        if (action) void sendCommand(action)
      })
    })
    refs.miniPlayerOpen?.addEventListener('click', openPlayer)
    refs.playerClose?.addEventListener('click', closePlayer)
    refs.playerBackdrop?.addEventListener('click', closePlayer)
    refs.playerProgress?.addEventListener('input', (event) => {
      const duration = finiteNumber(state.playback.durationSeconds, 0)
      const value = clamp(finiteNumber(event.target.value, 0) / 1000, 0, 1) * duration
      if (refs.playerCurrentTime) refs.playerCurrentTime.textContent = formatTime(value)
    })
    refs.playerProgress?.addEventListener('change', (event) => {
      const duration = finiteNumber(state.playback.durationSeconds, 0)
      const position = clamp(finiteNumber(event.target.value, 0) / 1000, 0, 1) * duration
      void sendCommand('seek', { positionSeconds: position })
    })
    refs.playerVolume?.addEventListener('input', (event) => {
      const volume = clamp(finiteNumber(event.target.value, 0) / 100, 0, 1)
      if (refs.playerVolumeValue) refs.playerVolumeValue.textContent = `${Math.round(volume * 100)}%`
      void sendCommand('set-volume', { volume })
    })
    refs.shuffleButton?.addEventListener('click', () => void sendCommand('set-shuffle', { enabled: !state.playback.shuffle }))
    refs.repeatButton?.addEventListener('click', () => {
      const next = state.playback.repeat === 'all' ? 'one' : state.playback.repeat === 'one' ? 'off' : 'all'
      void sendCommand('set-repeat', { mode: next })
    })
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closePlayer()
    })
  }

  function readToken() {
    try { return new URL(window.location.href).searchParams.get('token') || '' } catch { return '' }
  }

  async function start() {
    initRefs()
    bindEvents()
    token = readToken()
    if (!token) {
      showPairingError('请使用电脑端显示的二维码进入手机遥控。')
      return
    }
    setView('library')
    setConnection('connecting', '正在连接…')
    setLibraryStatus('正在读取歌单…')
    await refreshState()
    if (!state.expired) {
      openEventStream()
      startStatePolling()
    }
  }

  window.addEventListener('beforeunload', () => {
    closeEventStream()
    window.clearInterval(statePollTimer)
    window.clearTimeout(reconnectProbeTimer)
  })

  // 暴露只读调试入口，便于在手机浏览器远程调试；不包含 token。
  window.remoteApp = { state, refresh: refreshState, sendCommand, openPlaylist, openPlayer, closePlayer }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else void start()
}())
