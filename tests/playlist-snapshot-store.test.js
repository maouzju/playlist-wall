const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')

const {
  SNAPSHOT_RETENTION_PER_ACCOUNT,
  cleanupPlaylistSnapshots,
  createPlaylistSnapshot,
  getPlaylistSnapshotDirectoryInfo,
  readPlaylistSnapshot,
  restorePlaylistSnapshot,
  validatePlaylistSnapshot,
  writePlaylistSnapshot,
} = require('../src/main/playlist-snapshot-store')

function buildSnapshot() {
  return createPlaylistSnapshot({
    createdAt: '2026-07-12T02:03:04.000Z',
    account: { userId: 1, nickname: 'Tester', cookie: 'must-not-be-saved' },
    playlists: [
      {
        id: 10,
        name: '我喜欢的音乐',
        creatorId: 1,
        specialType: 5,
        trackCount: 2,
        tracks: [{ id: 1, title: 'One' }, { id: 2, title: 'Two' }],
      },
      {
        id: 20,
        name: 'Road',
        description: 'Driving',
        privacy: 10,
        creatorId: 1,
        trackCount: 2,
        tracks: [{ id: 3 }, { id: 4 }],
      },
      {
        id: 30,
        name: 'Collected',
        creatorId: 9,
        subscribed: true,
        trackCount: 1,
        tracks: [{ id: 8 }],
      },
      {
        id: 40,
        name: 'Existing',
        creatorId: 1,
        trackCount: 2,
        tracks: [{ id: 5 }, { id: 6 }],
      },
    ],
  })
}

test('writePlaylistSnapshot stores a readable timestamped snapshot without session secrets', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-wall-snapshot-'))
  try {
    const result = writePlaylistSnapshot({
      baseDirectory: directory,
      account: { userId: 1, nickname: 'Tester', cookie: 'secret' },
      playlists: [{
        id: 10,
        name: 'List',
        creatorId: 1,
        trackCount: 1,
        tracks: [{ id: 99, title: 'Song' }],
      }],
      createdAt: '2026-07-12T02:03:04.000Z',
    })

    assert.equal(path.basename(result.filePath), 'netease-1-2026-07-12T02-03-04-000Z.json')
    assert.equal(readPlaylistSnapshot(result.filePath).playlists[0].tracks[0].id, 99)
    assert.equal(fs.readFileSync(result.filePath, 'utf8').includes('secret'), false)

    const info = getPlaylistSnapshotDirectoryInfo(directory)
    assert.equal(info.count, 1)
    assert.equal(info.latestFilePath, result.filePath)
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('writePlaylistSnapshot cleans up old generated snapshots after reaching the per-account limit', () => {
  const baseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-wall-snapshot-cleanup-'))
  try {
    const snapshotDirectory = path.join(baseDirectory, 'playlist-snapshots')
    let latestFilePath = ''

    for (let index = 0; index < SNAPSHOT_RETENTION_PER_ACCOUNT + 3; index += 1) {
      const result = writePlaylistSnapshot({
        baseDirectory,
        account: { userId: 1, nickname: 'Tester' },
        playlists: [],
        createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
      })
      latestFilePath = result.filePath
      fs.utimesSync(result.filePath, new Date(index * 1000), new Date(index * 1000))
    }

    const generatedFiles = fs.readdirSync(snapshotDirectory)
      .filter((name) => name.startsWith('netease-1-') && name.endsWith('.json'))
    assert.equal(generatedFiles.length, SNAPSHOT_RETENTION_PER_ACCOUNT)
    assert.equal(fs.existsSync(latestFilePath), true)
    assert.equal(generatedFiles.some((name) => name.includes('2026-01-01')), false)
  } finally {
    fs.rmSync(baseDirectory, { recursive: true, force: true })
  }
})

test('cleanupPlaylistSnapshots keeps separate limits per account and ignores unrelated JSON files', () => {
  const baseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-wall-snapshot-cleanup-'))
  try {
    const snapshotDirectory = path.join(baseDirectory, 'playlist-snapshots')
    for (const userId of [1, 2]) {
      for (let index = 0; index < 3; index += 1) {
        const result = writePlaylistSnapshot({
          baseDirectory,
          account: { userId, nickname: `Tester ${userId}` },
          playlists: [],
          createdAt: new Date(Date.UTC(2026, userId, index + 1)).toISOString(),
        })
        fs.utimesSync(result.filePath, new Date(index * 1000), new Date(index * 1000))
      }
    }
    const unrelatedFile = path.join(snapshotDirectory, 'netease-1-manual-backup.json')
    fs.writeFileSync(unrelatedFile, '{}\n', 'utf8')

    const cleanup = cleanupPlaylistSnapshots({ baseDirectory, maxPerAccount: 2 })

    assert.equal(cleanup.deletedCount, 2)
    assert.equal(cleanup.remainingCount, 4)
    assert.equal(fs.existsSync(unrelatedFile), true)
  } finally {
    fs.rmSync(baseDirectory, { recursive: true, force: true })
  }
})

test('validatePlaylistSnapshot rejects unrelated JSON files', () => {
  assert.throws(
    () => validatePlaylistSnapshot({ version: 1, playlists: [] }),
    /有效的歌单墙快照文件/
  )
})

test('restorePlaylistSnapshot additively rebuilds owned, liked, and subscribed playlists', async () => {
  const addedTracks = []
  const subscribedIds = []
  const descriptions = []
  const orderedTracks = []
  const service = {
    listPlaylists: async () => [
      { id: 100, name: '我喜欢的音乐', creatorId: 1, specialType: 5, trackCount: 1 },
      { id: 40, name: 'Existing', creatorId: 1, specialType: 0, trackCount: 1 },
    ],
    subscribePlaylist: async (playlistId) => subscribedIds.push(playlistId),
    createPlaylist: async (name, options) => ({ id: 200, name, creatorId: 1, privacy: options.privacy ? 10 : 0 }),
    updatePlaylistDescription: async (playlistId, description) => descriptions.push([playlistId, description]),
    getPlaylistTracks: async (playlistId) => {
      if (playlistId === 100) return [{ id: 1 }]
      if (playlistId === 40) return [{ id: 5 }]
      return []
    },
    addTrackToPlaylist: async (playlistId, trackIds) => addedTracks.push([playlistId, [...trackIds]]),
    updatePlaylistTrackOrder: async (playlistId, trackIds) => orderedTracks.push([playlistId, [...trackIds]]),
  }

  const summary = await restorePlaylistSnapshot({
    snapshot: buildSnapshot(),
    service,
    currentAccount: { userId: 1, nickname: 'Tester' },
  })

  assert.deepEqual(subscribedIds, [30])
  assert.deepEqual(descriptions, [[200, 'Driving']])
  assert.deepEqual(addedTracks, [
    [100, [2]],
    [200, [3, 4]],
    [40, [6]],
  ])
  assert.deepEqual(orderedTracks, [[200, [3, 4]]])
  assert.equal(summary.createdPlaylistCount, 1)
  assert.equal(summary.subscribedPlaylistCount, 1)
  assert.equal(summary.restoredTrackCount, 4)
  assert.equal(summary.failureCount, 0)
})

test('restorePlaylistSnapshot refuses to restore into another account', async () => {
  await assert.rejects(
    restorePlaylistSnapshot({
      snapshot: buildSnapshot(),
      service: {},
      currentAccount: { userId: 2 },
    }),
    /当前登录账号不一致/
  )
})
