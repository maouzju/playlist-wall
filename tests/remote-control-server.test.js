const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { PassThrough } = require('node:stream')

const {
  buildPairingUrl,
  createPairingToken,
  createRemoteControlServer,
  isPrivateIpv4,
  listLanAddresses,
  normalizeRemoteCommand,
  summarizeLibrary,
} = require('../src/main/remote-control-server')

test('pairing helpers create URL-safe private LAN links', () => {
  const first = createPairingToken()
  const second = createPairingToken()

  assert.match(first, /^[A-Za-z0-9_-]{32}$/)
  assert.notEqual(first, second)
  assert.equal(
    buildPairingUrl('192.168.1.9', 41234, 'a token'),
    'http://192.168.1.9:41234/?token=a+token'
  )
  assert.equal(isPrivateIpv4('10.0.0.1'), true)
  assert.equal(isPrivateIpv4('172.31.255.254'), true)
  assert.equal(isPrivateIpv4('192.168.2.3'), true)
  assert.equal(isPrivateIpv4('172.32.0.1'), false)
  assert.equal(isPrivateIpv4('198.18.0.1'), false)
  assert.equal(isPrivateIpv4('bad-address'), false)
})

test('remote static bundle includes the interactive client script', () => {
  const remoteDirectory = path.join(__dirname, '..', 'src', 'remote')
  const html = fs.readFileSync(path.join(remoteDirectory, 'index.html'), 'utf8')
  const clientPath = path.join(remoteDirectory, 'app.js')
  assert.equal(fs.existsSync(clientPath), true)
  const client = fs.readFileSync(clientPath, 'utf8')
  assert.match(html, /<script\s+src="app\.js"/)
  assert.match(client, /EventSource/)
  assert.match(client, /\/api\/state/)
  assert.match(client, /\/api\/command/)
})

test('listLanAddresses prioritizes physical private adapters and removes unusable addresses', () => {
  const addresses = listLanAddresses({
    'vEthernet (Default Switch)': [
      { family: 'IPv4', internal: false, address: '172.26.48.1' },
    ],
    '以太网': [
      { family: 4, internal: false, address: '192.168.3.9' },
      { family: 4, internal: false, address: '192.168.3.9' },
    ],
    Loopback: [
      { family: 'IPv4', internal: true, address: '127.0.0.1' },
    ],
    Tunnel: [
      { family: 'IPv4', internal: false, address: '169.254.1.2' },
    ],
  })

  assert.deepEqual(addresses, [
    { name: '以太网', address: '192.168.3.9' },
    { name: 'vEthernet (Default Switch)', address: '172.26.48.1' },
  ])
})

test('normalizeRemoteCommand accepts only supported commands and clamps numeric values', () => {
  assert.deepEqual(normalizeRemoteCommand({ action: 'next', payload: { ignored: true } }), {
    action: 'next',
    payload: {},
  })
  assert.deepEqual(normalizeRemoteCommand({
    action: 'play-track',
    payload: { playlistId: '-42', trackId: '123' },
  }), {
    action: 'play-track',
    payload: { playlistId: -42, trackId: 123 },
  })
  assert.deepEqual(normalizeRemoteCommand({ action: 'seek', payload: { positionSeconds: -10 } }), {
    action: 'seek',
    payload: { positionSeconds: 0 },
  })
  assert.deepEqual(normalizeRemoteCommand({ action: 'set-volume', payload: { volume: 9 } }), {
    action: 'set-volume',
    payload: { volume: 1 },
  })
  assert.deepEqual(normalizeRemoteCommand({ action: 'set-repeat', payload: { mode: 'one' } }), {
    action: 'set-repeat',
    payload: { mode: 'one' },
  })
  assert.equal(normalizeRemoteCommand({ action: 'play-track', payload: { playlistId: 0, trackId: 1 } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'set-shuffle', payload: { enabled: 'yes' } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'delete-playlist', payload: {} }), null)
  assert.equal(normalizeRemoteCommand(null), null)
})

test('summarizeLibrary keeps playlist metadata but does not expose every track', () => {
  const summary = summarizeLibrary({
    ready: true,
    account: { userId: 1, nickname: '测试账号' },
    playlists: [{
      id: 10,
      name: '测试歌单',
      tracks: [{ id: 100 }, { id: 101 }],
      creatorName: '用户',
    }],
  })

  assert.deepEqual(summary, {
    ready: true,
    account: { userId: 1, nickname: '测试账号' },
    playlists: [{
      id: 10,
      key: '10',
      name: '测试歌单',
      coverUrl: '',
      trackCount: 2,
      category: '',
      creatorName: '用户',
      sourcePlatform: '',
      hydrating: false,
      tracksError: '',
    }],
  })
  assert.equal(Object.hasOwn(summary.playlists[0], 'tracks'), false)
})

test('remote server protects state and commands with a rotatable pairing token', async (t) => {
  const staticDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-wall-remote-'))
  fs.writeFileSync(path.join(staticDirectory, 'index.html'), '<!doctype html><title>Remote fixture</title>')
  fs.writeFileSync(path.join(staticDirectory, 'app.js'), 'window.remoteFixture = true')

  const commands = []
  const statuses = []
  const remote = createRemoteControlServer({
    staticDirectory,
    host: '127.0.0.1',
    port: 0,
    token: 'known-token',
    getNetworkInterfaces: () => ({}),
    qrCode: { toDataURL: async (url) => `data:image/mock,${encodeURIComponent(url)}` },
    onCommand: async (command) => {
      commands.push(command)
      return { ok: true }
    },
    onStatusChange: (status) => statuses.push(status),
  })

  t.after(async () => {
    await remote.stop()
    fs.rmSync(staticDirectory, { recursive: true, force: true })
  })

  const pairing = await remote.start()
  const baseUrl = `http://127.0.0.1:${pairing.port}`
  assert.equal(pairing.ok, true)
  assert.equal(pairing.running, true)
  assert.equal(pairing.lanAvailable, false)
  assert.equal(pairing.url, `${baseUrl}/?token=known-token`)
  assert.match(pairing.qrImage, /^data:image\/mock,/)

  const staticResponse = await fetch(`${baseUrl}/`)
  assert.equal(staticResponse.status, 200)
  assert.match(await staticResponse.text(), /Remote fixture/)
  assert.equal(staticResponse.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(staticResponse.headers.get('x-frame-options'), 'DENY')

  const headResponse = await fetch(`${baseUrl}/app.js`, { method: 'HEAD' })
  assert.equal(headResponse.status, 200)
  assert.equal(await headResponse.text(), '')

  const traversalResponse = await fetch(`${baseUrl}/..%2Fpackage.json`)
  assert.equal(traversalResponse.status, 404)

  const unauthorizedState = await fetch(`${baseUrl}/api/state`)
  assert.equal(unauthorizedState.status, 401)

  remote.updateState('library', {
    ready: true,
    account: { userId: 1, nickname: '遥控测试' },
    playlists: [{
      id: 7,
      key: 'playlist-7',
      name: '歌单 7',
      tracks: [{ id: 701, name: '歌曲 701' }],
    }],
  })
  remote.updateState('playback', { isPlaying: true, positionSeconds: 12 })
  remote.updateState('queue', { items: [{ id: 701 }], index: 0 })
  assert.equal(remote.updateState('unknown', {}), false)

  const stateResponse = await fetch(`${baseUrl}/api/state`, {
    headers: { 'x-remote-token': 'known-token' },
  })
  assert.equal(stateResponse.status, 200)
  const snapshot = await stateResponse.json()
  assert.equal(snapshot.library.playlists[0].name, '歌单 7')
  assert.equal(Object.hasOwn(snapshot.library.playlists[0], 'tracks'), false)
  assert.equal(snapshot.playback.positionSeconds, 12)
  assert.equal(snapshot.queue.index, 0)

  const playlistResponse = await fetch(`${baseUrl}/api/playlist?key=playlist-7&token=known-token`)
  assert.equal(playlistResponse.status, 200)
  const playlistPayload = await playlistResponse.json()
  assert.equal(playlistPayload.playlist.tracks[0].id, 701)

  const invalidCommand = await fetch(`${baseUrl}/api/command?token=known-token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'remove-track', payload: { trackId: 701 } }),
  })
  assert.equal(invalidCommand.status, 400)

  const commandResponse = await fetch(`${baseUrl}/api/command?token=known-token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'set-volume', payload: { volume: 0.35 } }),
  })
  assert.equal(commandResponse.status, 202)
  assert.deepEqual(commands, [{ action: 'set-volume', payload: { volume: 0.35 } }])

  const wrongMethod = await fetch(`${baseUrl}/api/command?token=known-token`)
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.headers.get('allow'), 'POST')

  const rotated = await remote.rotateToken()
  assert.notEqual(rotated.url, pairing.url)
  assert.equal((await fetch(`${baseUrl}/api/state?token=known-token`)).status, 401)
  const rotatedUrl = new URL(rotated.url)
  assert.equal((await fetch(`${baseUrl}/api/state?token=${encodeURIComponent(rotatedUrl.searchParams.get('token'))}`)).status, 200)

  await remote.stop()
  assert.equal(remote.getStatus().running, false)
  assert.equal(remote.getStatus().port, 0)
  assert.equal(statuses.at(-1).running, false)
  await assert.rejects(fetch(`${baseUrl}/api/state?token=known-token`))
})

function createRemoteFixture(t, options = {}) {
  const staticDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-wall-remote-regression-'))
  fs.writeFileSync(path.join(staticDirectory, 'index.html'), '<!doctype html><title>Remote regression fixture</title>')
  const remote = createRemoteControlServer({
    staticDirectory,
    host: '127.0.0.1',
    port: 0,
    token: 'known-token',
    getNetworkInterfaces: () => ({}),
    qrCode: { toDataURL: async (url) => `data:image/mock,${encodeURIComponent(url)}` },
    onCommand: async () => ({ ok: true }),
    ...options,
  })
  t.after(async () => {
    await remote.stop()
    fs.rmSync(staticDirectory, { recursive: true, force: true })
  })
  return { remote, staticDirectory }
}

function createDeferred() {
  let resolve
  let reject
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

async function waitFor(predicate, timeoutMilliseconds = 1000) {
  const deadline = Date.now() + timeoutMilliseconds
  while (Date.now() < deadline) {
    if (predicate()) return
    await delay(10)
  }
  assert.fail('Timed out waiting for condition')
}

async function readSseUntil(reader, pattern, initialText = '') {
  let text = initialText
  const timeout = new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for SSE pattern ${pattern}`)), 1000)
    timer.unref?.()
  })
  while (!pattern.test(text)) {
    const { value, done } = await Promise.race([reader.read(), timeout])
    if (done) break
    text += Buffer.from(value).toString('utf8')
  }
  assert.match(text, pattern)
  return text
}

test('strict IPv4 and command parsing reject coercion-prone input', () => {
  assert.equal(isPrivateIpv4('10..0.1'), false)
  assert.equal(isPrivateIpv4('010.0.0.1'), false)
  assert.deepEqual(listLanAddresses({
    Public: [{ family: 'IPv4', internal: false, address: '203.0.113.4' }],
  }), [])

  assert.equal(normalizeRemoteCommand({ action: ['next'] }), null)
  assert.equal(normalizeRemoteCommand({ action: 'set-volume', payload: { volume: null } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'seek', payload: { positionSeconds: false } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'play-queue-index', payload: { index: [] } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'play-queue-index', payload: { index: '0x10' } }), null)
  assert.equal(normalizeRemoteCommand({ action: 'next', payload: [] }), null)
  assert.deepEqual(normalizeRemoteCommand({ action: 'set-volume', payload: { volume: ' .5 ' } }), {
    action: 'set-volume',
    payload: { volume: 0.5 },
  })
})

test('state updates validate before commit and public snapshots are isolated copies', (t) => {
  const { remote } = createRemoteFixture(t)
  assert.equal(remote.updateState('library', {
    ready: true,
    account: { nickname: 'Account' },
    playlists: [{ id: 1, name: 'Original', tracks: [{ id: 11 }] }],
  }), true)
  assert.equal(remote.updateState('playback', { isPlaying: true }), true)
  assert.equal(remote.updateState('queue', { items: [{ id: 11 }], index: 0 }), true)
  const baseline = remote.getPublicSnapshot()

  const circularLibrary = { ready: true, account: null, playlists: [] }
  circularLibrary.self = circularLibrary
  assert.equal(remote.updateState('library', { playlists: {} }), false)
  assert.equal(remote.updateState('library', { playlists: [null] }), false)
  assert.equal(remote.updateState('library', circularLibrary), false)
  assert.equal(remote.updateState('queue', { items: {}, index: 0 }), false)
  assert.equal(remote.updateState('queue', { items: [], index: '0' }), false)
  assert.equal(remote.updateState('playback', []), false)
  assert.deepEqual(remote.getPublicSnapshot(), baseline)

  const exposed = remote.getPublicSnapshot()
  exposed.library.account.nickname = 'Mutated'
  exposed.library.playlists[0].name = 'Mutated'
  exposed.playback.isPlaying = false
  exposed.queue.items[0].id = 999
  assert.deepEqual(remote.getPublicSnapshot(), baseline)
})

test('concurrent starts share one listener and one pairing operation', async (t) => {
  const qrStarted = createDeferred()
  const releaseQr = createDeferred()
  let qrCalls = 0
  const { remote } = createRemoteFixture(t, {
    qrCode: {
      toDataURL: async () => {
        qrCalls += 1
        qrStarted.resolve()
        await releaseQr.promise
        return 'data:image/mock,pairing'
      },
    },
  })

  const firstStart = remote.start()
  await qrStarted.promise
  const secondStart = remote.start()
  releaseQr.resolve()
  const [first, second] = await Promise.all([firstStart, secondStart])
  assert.equal(first.port, second.port)
  assert.equal(qrCalls, 1)

  const baseUrl = `http://127.0.0.1:${first.port}`
  await remote.stop()
  assert.equal(remote.getStatus().running, false)
  await assert.rejects(fetch(`${baseUrl}/`))
})

test('QR generation failure rolls back the listening server', async (t) => {
  const { remote } = createRemoteFixture(t, {
    qrCode: { toDataURL: async () => { throw new Error('qr failed') } },
  })
  await assert.rejects(remote.start(), /qr failed/)
  assert.equal(remote.getStatus().running, false)
  assert.equal(remote.getStatus().port, 0)
})

test('rotating the token revokes a command whose body is still in flight', async (t) => {
  const commands = []
  const { remote } = createRemoteFixture(t, {
    onCommand: async (command) => {
      commands.push(command)
      return { ok: true }
    },
  })
  const pairing = await remote.start()
  const body = JSON.stringify({ action: 'next' })
  let request
  const connected = new Promise((resolve, reject) => {
    request = http.request({
      host: '127.0.0.1',
      port: pairing.port,
      path: '/api/command?token=known-token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    })
    request.once('error', reject)
    request.once('socket', (socket) => {
      if (socket.connecting) socket.once('connect', resolve)
      else resolve()
    })
  })
  const responsePromise = new Promise((resolve, reject) => {
    request.once('response', (response) => {
      const chunks = []
      response.on('data', (chunk) => chunks.push(chunk))
      response.once('end', () => resolve({ statusCode: response.statusCode, body: Buffer.concat(chunks).toString('utf8') }))
    })
    request.once('error', reject)
  })
  request.flushHeaders()
  await connected
  await delay(30)
  await remote.rotateToken()
  request.end(body)

  const response = await responsePromise
  assert.equal(response.statusCode, 401)
  assert.match(response.body, /invalid or expired/)
  assert.deepEqual(commands, [])
})

test('known API routes return 405 with Allow for unsupported methods', async (t) => {
  const { remote } = createRemoteFixture(t)
  const pairing = await remote.start()
  const baseUrl = `http://127.0.0.1:${pairing.port}`
  for (const [pathname, method, allow] of [
    ['/api/state', 'POST', 'GET'],
    ['/api/playlist', 'POST', 'GET'],
    ['/api/events', 'POST', 'GET'],
    ['/api/command', 'GET', 'POST'],
  ]) {
    const response = await fetch(`${baseUrl}${pathname}?token=known-token`, { method })
    assert.equal(response.status, 405, pathname)
    assert.equal(response.headers.get('allow'), allow, pathname)
  }
  assert.equal((await fetch(`${baseUrl}/api/missing?token=known-token`)).status, 404)
})

test('SSE publishes state, enforces its client cap, and expires clients on rotation', async (t) => {
  const { remote } = createRemoteFixture(t, { maxEventClients: 1 })
  const pairing = await remote.start()
  const baseUrl = `http://127.0.0.1:${pairing.port}`
  const controller = new AbortController()
  t.after(() => controller.abort())

  const eventsResponse = await fetch(`${baseUrl}/api/events?token=known-token`, { signal: controller.signal })
  assert.equal(eventsResponse.status, 200)
  const reader = eventsResponse.body.getReader()
  let events = await readSseUntil(reader, /event: snapshot/)
  assert.equal(remote.getStatus().clientCount, 1)

  const extraResponse = await fetch(`${baseUrl}/api/events?token=known-token`)
  assert.equal(extraResponse.status, 429)
  assert.equal(extraResponse.headers.get('retry-after'), '5')

  assert.equal(remote.updateState('playback', { isPlaying: true }), true)
  events = await readSseUntil(reader, /event: playback/, events)
  const rotation = remote.rotateToken()
  events = await readSseUntil(reader, /event: pairing-expired/, events)
  await rotation
  assert.match(events, /"expired":true/)
  await waitFor(() => remote.getStatus().clientCount === 0)
})

test('SSE disconnects a client that remains under write backpressure', async (t) => {
  const originalWrite = http.ServerResponse.prototype.write
  const { remote } = createRemoteFixture(t, { eventBackpressureTimeoutMs: 10 })
  const pairing = await remote.start()
  http.ServerResponse.prototype.write = function patchedWrite(...args) {
    const result = originalWrite.apply(this, args)
    if (String(this.getHeader('content-type') || '').startsWith('text/event-stream')) return false
    return result
  }
  try {
    const response = await fetch(`http://127.0.0.1:${pairing.port}/api/events?token=known-token`)
    assert.equal(response.status, 200)
  } finally {
    http.ServerResponse.prototype.write = originalWrite
  }
  await waitFor(() => remote.getStatus().clientCount === 0)
})

test('static read-stream failures return 500 without crashing the server', async (t) => {
  const fileSystem = Object.create(fs)
  fileSystem.createReadStream = () => {
    const stream = new PassThrough()
    queueMicrotask(() => stream.emit('error', new Error('read failed')))
    return stream
  }
  const { remote } = createRemoteFixture(t, { fileSystem })
  const pairing = await remote.start()
  const baseUrl = `http://127.0.0.1:${pairing.port}`
  const staticResponse = await fetch(`${baseUrl}/`)
  assert.equal(staticResponse.status, 500)
  assert.deepEqual(await staticResponse.json(), { ok: false, error: 'Unable to read static file' })
  assert.equal((await fetch(`${baseUrl}/api/state?token=known-token`)).status, 200)
})

test('JSON body limits, malformed JSON, and command callback failures are contained', async (t) => {
  const exactBody = JSON.stringify({ action: 'next' })
  let callbackMode = 'ok'
  const { remote } = createRemoteFixture(t, {
    maxBodyBytes: Buffer.byteLength(exactBody),
    onCommand: async () => {
      if (callbackMode === 'throw') throw new Error('private callback details')
      if (callbackMode === 'reject') return { ok: false, statusCode: 99, error: 'x'.repeat(400) }
      return { ok: true }
    },
  })
  const pairing = await remote.start()
  const commandUrl = `http://127.0.0.1:${pairing.port}/api/command?token=known-token`
  const post = (body) => fetch(commandUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  })

  assert.equal((await post(exactBody)).status, 202)
  assert.equal((await post(`${exactBody} `)).status, 413)
  assert.equal((await post('{')).status, 400)

  callbackMode = 'reject'
  const rejected = await post(exactBody)
  assert.equal(rejected.status, 503)
  assert.equal((await rejected.json()).error.length, 300)

  callbackMode = 'throw'
  const failed = await post(exactBody)
  assert.equal(failed.status, 500)
  assert.deepEqual(await failed.json(), { ok: false, error: 'Remote server error' })
})
