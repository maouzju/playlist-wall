const crypto = require('crypto')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')

const DEFAULT_MAX_BODY_BYTES = 32 * 1024
const DEFAULT_MAX_EVENT_CLIENTS = 32
const DEFAULT_MAX_EVENT_BUFFER_BYTES = 512 * 1024
const EVENT_BACKPRESSURE_TIMEOUT_MS = 10 * 1000
const REMOTE_STATE_CHANNELS = new Set(['library', 'playback', 'queue'])
const STATIC_MIME_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.webp', 'image/webp'],
])

class RemoteHttpError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.statusCode = statusCode
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function createPairingToken() {
  return crypto.randomBytes(24).toString('base64url')
}

function isPrivateIpv4(address) {
  const text = String(address || '').trim()
  const rawParts = text.split('.')
  if (rawParts.length !== 4 || rawParts.some((part) => !/^(?:0|[1-9]\d{0,2})$/.test(part))) {
    return false
  }
  const parts = rawParts.map(Number)
  if (parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false

  return parts[0] === 10
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168)
}

function isUsableIpv4(entry) {
  const family = entry?.family
  const address = String(entry?.address || '')
  return (family === 'IPv4' || family === 4)
    && !entry?.internal
    && address !== '0.0.0.0'
    && !address.startsWith('127.')
    && !address.startsWith('169.254.')
}

function scoreNetworkAddress(candidate) {
  const name = candidate.name.toLowerCase()
  let score = isPrivateIpv4(candidate.address) ? 100 : 20
  if (/wi-?fi|wlan|wireless|ethernet|以太网|无线/.test(name)) score += 20
  if (/virtual|vmware|hyper-v|vethernet|docker|wsl|vpn|loopback|tunnel|tap|tailscale/.test(name)) score -= 50
  return score
}

function listLanAddresses(networkInterfaces = os.networkInterfaces()) {
  const candidates = []
  for (const [name, entries] of Object.entries(networkInterfaces || {})) {
    for (const entry of entries || []) {
      if (!isUsableIpv4(entry) || !isPrivateIpv4(entry.address)) continue
      candidates.push({ name, address: entry.address })
    }
  }

  candidates.sort((left, right) => {
    const scoreDiff = scoreNetworkAddress(right) - scoreNetworkAddress(left)
    return scoreDiff || left.name.localeCompare(right.name) || left.address.localeCompare(right.address)
  })

  return candidates.filter((candidate, index) => (
    candidates.findIndex((other) => other.address === candidate.address) === index
  ))
}

function buildPairingUrl(address, port, token) {
  const url = new URL(`http://${address}:${port}/`)
  url.searchParams.set('token', token)
  return url.toString()
}

function normalizeRemoteCommand(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  if (typeof input.action !== 'string') return null
  const action = input.action
  if (Object.prototype.hasOwnProperty.call(input, 'payload')
    && (!input.payload || typeof input.payload !== 'object' || Array.isArray(input.payload))) {
    return null
  }
  const payload = input.payload || {}

  const readNumber = (value, { integer = false } = {}) => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return null
      if (integer && !Number.isSafeInteger(value)) return null
      return value
    }
    if (typeof value !== 'string') return null
    const text = value.trim()
    if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null
    const number = Number(text)
    if (!Number.isFinite(number)) return null
    if (integer && !Number.isSafeInteger(number)) return null
    return number
  }

  if (['toggle-playback', 'play', 'pause', 'previous', 'next'].includes(action)) {
    return { action, payload: {} }
  }

  if (action === 'play-track') {
    const playlistId = readNumber(payload.playlistId, { integer: true })
    const trackId = readNumber(payload.trackId, { integer: true })
    if (playlistId === null || playlistId === 0 || trackId === null || trackId <= 0) {
      return null
    }
    return { action, payload: { playlistId, trackId } }
  }

  if (action === 'play-queue-index') {
    const index = readNumber(payload.index, { integer: true })
    if (index === null || index < 0) return null
    return { action, payload: { index } }
  }

  if (action === 'seek') {
    const positionSeconds = readNumber(payload.positionSeconds)
    if (positionSeconds === null) return null
    return { action, payload: { positionSeconds: clamp(positionSeconds, 0, 24 * 60 * 60) } }
  }

  if (action === 'set-volume') {
    const volume = readNumber(payload.volume)
    if (volume === null) return null
    return { action, payload: { volume: clamp(volume, 0, 1) } }
  }

  if (action === 'set-shuffle' && typeof payload.enabled === 'boolean') {
    return { action, payload: { enabled: payload.enabled } }
  }

  if (action === 'set-repeat' && ['all', 'one', 'off'].includes(payload.mode)) {
    return { action, payload: { mode: payload.mode } }
  }

  return null
}

function cloneJsonValue(value, fallback) {
  try {
    const serialized = JSON.stringify(value)
    if (serialized === undefined) return fallback
    return JSON.parse(serialized)
  } catch {
    try {
      const serializedFallback = JSON.stringify(fallback)
      return serializedFallback === undefined ? fallback : JSON.parse(serializedFallback)
    } catch {
      return fallback
    }
  }
}

function summarizeLibrary(library = {}) {
  const source = library && typeof library === 'object' && !Array.isArray(library) ? library : {}
  const playlists = Array.isArray(source.playlists) ? source.playlists : []
  return {
    ready: Boolean(source.ready),
    account: cloneJsonValue(source.account || null, null),
    playlists: playlists.filter((playlist) => playlist && typeof playlist === 'object' && !Array.isArray(playlist)).map((playlist) => ({
      id: playlist.id,
      key: playlist.key || String(playlist.id),
      name: playlist.name || '',
      coverUrl: playlist.coverUrl || '',
      trackCount: Number(playlist.trackCount || playlist.tracks?.length || 0),
      category: playlist.category || '',
      creatorName: playlist.creatorName || '',
      sourcePlatform: playlist.sourcePlatform || '',
      hydrating: Boolean(playlist.hydrating),
      tracksError: playlist.tracksError || '',
    })),
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function validateStateValue(channel, value) {
  if (!REMOTE_STATE_CHANNELS.has(channel)) return null
  if (!isPlainObject(value)) return null
  value = cloneJsonValue(value, null)
  if (!isPlainObject(value)) return null

  if (channel === 'library') {
    if (Object.prototype.hasOwnProperty.call(value, 'playlists') && !Array.isArray(value.playlists)) return null
    const playlists = value.playlists || []
    if (playlists.some((playlist) => !isPlainObject(playlist))) return null
    if (playlists.some((playlist) => (
      Object.prototype.hasOwnProperty.call(playlist, 'tracks')
      && (!Array.isArray(playlist.tracks) || playlist.tracks.some((track) => !isPlainObject(track)))
    ))) return null
    if (Object.prototype.hasOwnProperty.call(value, 'account')
      && value.account !== null && !isPlainObject(value.account)) return null
    const normalized = cloneJsonValue({
      ready: Boolean(value.ready),
      account: value.account || null,
      playlists,
    }, null)
    return normalized && isPlainObject(normalized) ? normalized : null
  }

  if (channel === 'queue') {
    if (Object.prototype.hasOwnProperty.call(value, 'items') && !Array.isArray(value.items)) return null
    if (Array.isArray(value.items) && value.items.some((item) => !isPlainObject(item))) return null
    if (Object.prototype.hasOwnProperty.call(value, 'index')
      && (!Number.isSafeInteger(value.index) || value.index < -1)) return null
    const normalized = cloneJsonValue({
      ...value,
      items: value.items || [],
      index: value.index ?? -1,
    }, null)
    return normalized && isPlainObject(normalized) ? normalized : null
  }

  const normalized = cloneJsonValue(value, null)
  return normalized && isPlainObject(normalized) ? normalized : null
}

function setSecurityHeaders(response) {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  response.setHeader('Referrer-Policy', 'no-referrer')
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: http: https:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
  )
}

function sendJson(response, statusCode, payload) {
  if (response.writableEnded || response.destroyed) return
  const body = JSON.stringify(payload)
  setSecurityHeaders(response)
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  })
  response.end(body)
}

function readJsonBody(request, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let totalBytes = 0
    let settled = false

    request.on('data', (chunk) => {
      if (settled) return
      totalBytes += chunk.length
      if (totalBytes > maxBytes) {
        settled = true
        reject(new RemoteHttpError(413, 'Request body is too large'))
        request.resume()
        return
      }
      chunks.push(chunk)
    })

    request.on('end', () => {
      if (settled) return
      settled = true
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new RemoteHttpError(400, 'Invalid JSON'))
      }
    })

    request.on('error', (error) => {
      if (settled) return
      settled = true
      reject(error)
    })
  })
}

function createRemoteControlServer(options = {}) {
  const staticDirectory = path.resolve(options.staticDirectory || path.join(__dirname, '../remote'))
  const fileSystem = options.fileSystem || fs
  const host = options.host || '0.0.0.0'
  const preferredPort = Number.isInteger(options.port) ? options.port : 0
  const configuredMaxBodyBytes = Number(options.maxBodyBytes)
  const maxBodyBytes = Number.isSafeInteger(configuredMaxBodyBytes) && configuredMaxBodyBytes > 0
    ? configuredMaxBodyBytes
    : DEFAULT_MAX_BODY_BYTES
  const configuredMaxEventClients = Number(options.maxEventClients)
  const maxEventClients = Number.isSafeInteger(configuredMaxEventClients) && configuredMaxEventClients > 0
    ? configuredMaxEventClients
    : DEFAULT_MAX_EVENT_CLIENTS
  const configuredMaxEventBufferBytes = Number(options.maxEventBufferBytes)
  const maxEventBufferBytes = Number.isSafeInteger(configuredMaxEventBufferBytes) && configuredMaxEventBufferBytes > 0
    ? configuredMaxEventBufferBytes
    : DEFAULT_MAX_EVENT_BUFFER_BYTES
  const configuredBackpressureTimeout = Number(options.eventBackpressureTimeoutMs)
  const eventBackpressureTimeoutMs = Number.isSafeInteger(configuredBackpressureTimeout) && configuredBackpressureTimeout >= 0
    ? configuredBackpressureTimeout
    : EVENT_BACKPRESSURE_TIMEOUT_MS
  const getNetworkInterfaces = options.getNetworkInterfaces || (() => os.networkInterfaces())
  const qrCode = options.qrCode || require('qrcode')
  const onCommand = typeof options.onCommand === 'function' ? options.onCommand : async () => ({ ok: false, statusCode: 503 })
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {}

  let server = null
  let startPromise = null
  let token = options.token || createPairingToken()
  let tokenGeneration = 0
  let port = 0
  let revision = 0
  let heartbeatTimer = null
  const eventClients = new Set()
  const eventClientStates = new Map()
  const sockets = new Set()
  const remoteState = {
    library: { ready: false, account: null, playlists: [] },
    playback: {},
    queue: { items: [], index: -1 },
  }

  function getAddresses() {
    return listLanAddresses(getNetworkInterfaces()).map((candidate) => candidate.address)
  }

  function getStatus() {
    const addresses = getAddresses()
    const primaryAddress = addresses[0] || '127.0.0.1'
    return {
      running: Boolean(server?.listening),
      port,
      clientCount: eventClients.size,
      lanAvailable: addresses.length > 0,
      addresses,
      url: port ? buildPairingUrl(primaryAddress, port, token) : '',
    }
  }

  function notifyStatusChange() {
    try {
      onStatusChange(getStatus())
    } catch (error) {
      console.warn('remote control status callback failed', error)
    }
  }

  function getAuthorizationGeneration(requestUrl, request) {
    const providedToken = requestUrl.searchParams.get('token') || request.headers['x-remote-token'] || ''
    const expected = Buffer.from(token)
    const provided = Buffer.from(String(providedToken))
    if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) return -1
    return tokenGeneration
  }

  function getPublicSnapshot() {
    return cloneJsonValue({
      revision,
      library: summarizeLibrary(remoteState.library),
      playback: remoteState.playback,
      queue: remoteState.queue,
    }, { revision, library: summarizeLibrary({}), playback: {}, queue: { items: [], index: -1 } })
  }

  function writeEvent(response, eventName, payload) {
    if (response.writableEnded || response.destroyed) return false
    let body
    try {
      body = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`
    } catch {
      return false
    }
    const state = eventClientStates.get(response)
    if (state?.waitingForDrain) {
      state.close('backpressure')
      return false
    }
    if (state && (response.writableLength || 0) + Buffer.byteLength(body) > maxEventBufferBytes) {
      state.close('buffer-limit')
      return false
    }
    try {
      const writable = response.write(body)
      if (writable === false && state && !state.backpressureTimer) {
        state.backpressureTimer = setTimeout(() => state.close('backpressure'), eventBackpressureTimeoutMs)
        state.backpressureTimer.unref?.()
        state.waitingForDrain = true
      }
      return writable !== false
    } catch {
      state?.close('write-error')
      return false
    }
  }

  function broadcast(eventName, payload) {
    for (const response of eventClients) {
      writeEvent(response, eventName, payload)
    }
  }

  function updateState(channel, value) {
    if (!REMOTE_STATE_CHANNELS.has(channel)) return false
    const normalized = validateStateValue(channel, value)
    if (!normalized) return false
    remoteState[channel] = normalized
    revision += 1
    const eventPayload = channel === 'library'
      ? summarizeLibrary(remoteState.library)
      : cloneJsonValue(remoteState[channel], {})
    broadcast(channel, { revision, state: eventPayload })
    return true
  }

  function findPlaylist(key) {
    return (remoteState.library.playlists || []).find((playlist) => (
      String(playlist.key || playlist.id) === String(key)
    )) || null
  }

  function handleEvents(request, response) {
    if (eventClients.size >= maxEventClients) {
      response.setHeader('Retry-After', '5')
      sendJson(response, 429, { ok: false, error: 'Too many event connections' })
      return
    }

    let closed = false
    const cleanup = () => {
      if (closed) return
      closed = true
      const state = eventClientStates.get(response)
      if (state?.backpressureTimer) clearTimeout(state.backpressureTimer)
      eventClientStates.delete(response)
      if (eventClients.delete(response)) notifyStatusChange()
    }
    const clientState = {
      backpressureTimer: null,
      waitingForDrain: false,
      close: (reason = 'normal') => {
        cleanup()
        if (response.writableEnded || response.destroyed) return
        if (['backpressure', 'buffer-limit', 'write-error'].includes(reason)) {
          response.destroy()
        } else {
          response.end()
        }
      },
    }

    setSecurityHeaders(response)
    response.writeHead(200, {
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Content-Type': 'text/event-stream; charset=utf-8',
    })
    eventClients.add(response)
    eventClientStates.set(response, clientState)
    writeEvent(response, 'snapshot', getPublicSnapshot())
    notifyStatusChange()

    request.on('close', cleanup)
    response.on('close', cleanup)
    response.on('drain', () => {
      const state = eventClientStates.get(response)
      if (!state) return
      state.waitingForDrain = false
      if (state.backpressureTimer) {
        clearTimeout(state.backpressureTimer)
        state.backpressureTimer = null
      }
    })
  }

  async function handleCommand(request, response, authorizedGeneration) {
    const body = await readJsonBody(request, maxBodyBytes)
    const command = normalizeRemoteCommand(body)
    if (!command) {
      sendJson(response, 400, { ok: false, error: 'Invalid remote command' })
      return
    }

    if (authorizedGeneration !== tokenGeneration) {
      sendJson(response, 401, { ok: false, error: 'Pairing token is invalid or expired' })
      return
    }

    const result = await onCommand(command)
    if (result === false || result?.ok === false) {
      const rawStatusCode = Number(result?.statusCode || 503)
      const statusCode = Number.isInteger(rawStatusCode) && rawStatusCode >= 400 && rawStatusCode <= 599
        ? rawStatusCode
        : 503
      const error = typeof result?.error === 'string' && result.error.trim()
        ? result.error.trim().slice(0, 300)
        : 'Desktop player is not ready'
      sendJson(response, statusCode, { ok: false, error })
      return
    }

    sendJson(response, 202, { ok: true })
  }

  function serveStatic(request, response, requestUrl) {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD')
      sendJson(response, 405, { ok: false, error: 'Method not allowed' })
      return
    }

    let pathname
    try {
      pathname = decodeURIComponent(requestUrl.pathname)
    } catch {
      sendJson(response, 400, { ok: false, error: 'Invalid path' })
      return
    }

    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    const filePath = path.resolve(staticDirectory, relativePath)
    if (filePath !== staticDirectory && !filePath.startsWith(`${staticDirectory}${path.sep}`)) {
      sendJson(response, 404, { ok: false, error: 'Not found' })
      return
    }

    let realStaticDirectory
    let realFilePath
    try {
      realStaticDirectory = fileSystem.realpathSync(staticDirectory)
      realFilePath = fileSystem.realpathSync(filePath)
    } catch {
      sendJson(response, 404, { ok: false, error: 'Not found' })
      return
    }
    const relativeRealPath = path.relative(realStaticDirectory, realFilePath)
    if (!relativeRealPath || relativeRealPath.startsWith(`..${path.sep}`) || path.isAbsolute(relativeRealPath)) {
      sendJson(response, 404, { ok: false, error: 'Not found' })
      return
    }

    let stat
    try {
      stat = fileSystem.statSync(realFilePath)
    } catch {
      sendJson(response, 404, { ok: false, error: 'Not found' })
      return
    }
    if (!stat.isFile()) {
      sendJson(response, 404, { ok: false, error: 'Not found' })
      return
    }

    const headers = {
      'Cache-Control': path.extname(realFilePath) === '.html' ? 'no-store' : 'public, max-age=3600',
      'Content-Length': stat.size,
      'Content-Type': STATIC_MIME_TYPES.get(path.extname(realFilePath).toLowerCase()) || 'application/octet-stream',
    }
    if (request.method === 'HEAD') {
      setSecurityHeaders(response)
      response.writeHead(200, headers)
      response.end()
      return
    }

    let stream
    try {
      stream = fileSystem.createReadStream(realFilePath)
    } catch {
      sendJson(response, 500, { ok: false, error: 'Unable to read static file' })
      return
    }
    let opened = false
    stream.on('error', () => {
      if (response.writableEnded || response.destroyed) return
      if (!opened && !response.headersSent) sendJson(response, 500, { ok: false, error: 'Unable to read static file' })
      else response.destroy()
    })
    stream.once('open', () => {
      if (response.writableEnded || response.destroyed) {
        stream.destroy()
        return
      }
      opened = true
      setSecurityHeaders(response)
      response.writeHead(200, headers)
      stream.pipe(response)
    })
    response.once('close', () => {
      if (!stream.destroyed) stream.destroy()
    })
  }

  async function handleRequest(request, response) {
    let requestUrl
    try {
      requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
    } catch {
      sendJson(response, 400, { ok: false, error: 'Invalid request URL' })
      return
    }
    if (!requestUrl.pathname.startsWith('/api/')) {
      serveStatic(request, response, requestUrl)
      return
    }

    const authorizedGeneration = getAuthorizationGeneration(requestUrl, request)
    if (authorizedGeneration < 0) {
      sendJson(response, 401, { ok: false, error: 'Pairing token is invalid or expired' })
      return
    }

    if (requestUrl.pathname === '/api/state' && request.method === 'GET') {
      sendJson(response, 200, { ok: true, ...getPublicSnapshot() })
      return
    }

    if (requestUrl.pathname === '/api/playlist' && request.method === 'GET') {
      const playlist = findPlaylist(requestUrl.searchParams.get('key') || '')
      if (!playlist) {
        sendJson(response, 404, { ok: false, error: 'Playlist not found' })
        return
      }
      sendJson(response, 200, { ok: true, playlist })
      return
    }

    if (requestUrl.pathname === '/api/events' && request.method === 'GET') {
      handleEvents(request, response)
      return
    }

    if (requestUrl.pathname === '/api/command' && request.method === 'POST') {
      await handleCommand(request, response, authorizedGeneration)
      return
    }

    const allowedMethods = {
      '/api/state': 'GET',
      '/api/playlist': 'GET',
      '/api/events': 'GET',
      '/api/command': 'POST',
    }[requestUrl.pathname]
    const methodNotAllowed = Boolean(allowedMethods)
    if (methodNotAllowed) response.setHeader('Allow', allowedMethods)
    sendJson(response, methodNotAllowed ? 405 : 404, {
      ok: false,
      error: methodNotAllowed ? 'Method not allowed' : 'Not found',
    })
  }

  async function closeServerInstance(instance) {
    if (!instance) return
    await new Promise((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      instance.close(done)
      if (!instance.listening) done()
      for (const socket of sockets) socket.destroy()
      sockets.clear()
    })
  }

  async function start() {
    if (startPromise) return startPromise
    if (server?.listening) {
      try {
        return await getPairingInfo()
      } catch (error) {
        await stop()
        throw error
      }
    }
    const nextServer = http.createServer((request, response) => {
      void handleRequest(request, response).catch((error) => {
        const rawStatusCode = Number(error?.statusCode || 500)
        const statusCode = Number.isInteger(rawStatusCode) && rawStatusCode >= 400 && rawStatusCode <= 599
          ? rawStatusCode
          : 500
        sendJson(response, statusCode, {
          ok: false,
          error: statusCode === 500 ? 'Remote server error' : String(error?.message || 'Request failed').slice(0, 300),
        })
      })
    })
    nextServer.on('connection', (socket) => {
      sockets.add(socket)
      socket.on('close', () => sockets.delete(socket))
    })

    const promise = (async () => {
      try {
        await new Promise((resolve, reject) => {
          const handleError = (error) => {
            nextServer.removeListener('listening', handleListening)
            reject(error)
          }
          const handleListening = () => {
            nextServer.removeListener('error', handleError)
            resolve()
          }
          nextServer.once('error', handleError)
          nextServer.once('listening', handleListening)
          nextServer.listen(preferredPort, host)
        })

        server = nextServer
        port = Number(nextServer.address()?.port || 0)
        heartbeatTimer = setInterval(() => broadcast('heartbeat', { now: Date.now() }), 15000)
        heartbeatTimer.unref?.()
        notifyStatusChange()
        try {
          return await getPairingInfo()
        } catch (error) {
          if (heartbeatTimer) {
            clearInterval(heartbeatTimer)
            heartbeatTimer = null
          }
          if (server === nextServer) {
            server = null
            port = 0
          }
          await closeServerInstance(nextServer)
          notifyStatusChange()
          throw error
        }
      } catch (error) {
        if (server === nextServer) {
          server = null
          port = 0
        }
        await closeServerInstance(nextServer)
        throw error
      }
    })()
    startPromise = promise
    try {
      return await promise
    } finally {
      if (startPromise === promise) startPromise = null
    }
  }

  async function getPairingInfo() {
    const status = getStatus()
    let qrImage = ''
    if (status.url) {
      qrImage = await qrCode.toDataURL(status.url, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 360,
        color: { dark: '#111111ff', light: '#ffffffff' },
      })
    }
    return { ok: true, ...status, qrImage }
  }

  async function rotateToken() {
    token = createPairingToken()
    tokenGeneration += 1
    for (const response of [...eventClients]) {
      writeEvent(response, 'pairing-expired', { expired: true })
      eventClientStates.get(response)?.close('token-rotation')
      if (!response.writableEnded && !response.destroyed) response.end()
    }
    notifyStatusChange()
    return getPairingInfo()
  }

  async function stop() {
    if (startPromise) {
      try {
        await startPromise
      } catch {
        // A failed start already cleans up its listener; stop remains idempotent.
      }
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
    for (const response of [...eventClients]) {
      eventClientStates.get(response)?.close('stop')
      if (!response.writableEnded && !response.destroyed) response.end()
    }
    const activeServer = server
    server = null
    port = 0
    if (!activeServer) {
      notifyStatusChange()
      return
    }
    await closeServerInstance(activeServer)
    notifyStatusChange()
  }

  return {
    getPairingInfo,
    getPublicSnapshot,
    getStatus,
    normalizeRemoteCommand,
    rotateToken,
    start,
    stop,
    updateState,
  }
}

module.exports = {
  buildPairingUrl,
  createPairingToken,
  createRemoteControlServer,
  isPrivateIpv4,
  listLanAddresses,
  normalizeRemoteCommand,
  summarizeLibrary,
}
