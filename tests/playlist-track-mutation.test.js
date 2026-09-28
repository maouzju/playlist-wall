const test = require('node:test')
const assert = require('node:assert/strict')

const { mutatePlaylistTracksReliably } = require('../src/main/playlist-track-mutation')

function toTrackIds(trackIds) {
  return (Array.isArray(trackIds) ? trackIds : [trackIds]).map(Number)
}

function toTracks(trackIdSet) {
  return [...trackIdSet].map((id) => ({ id }))
}

test('multi-track move mutations use one batch add and one batch remove', async () => {
  const playlists = new Map([
    [11, new Set([110])],
    [22, new Set([201, 202, 203])],
  ])
  const writes = []
  const reads = []
  const service = {
    async addTrackToPlaylist(playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(['add', playlistId, ids])
      ids.forEach((trackId) => playlists.get(playlistId).add(trackId))
    },
    async removeTrackFromPlaylist(playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(['remove', playlistId, ids])
      ids.forEach((trackId) => playlists.get(playlistId).delete(trackId))
    },
    async getPlaylistTracks(playlistId) {
      reads.push(playlistId)
      return toTracks(playlists.get(playlistId))
    },
  }
  const wait = async () => {}

  await mutatePlaylistTracksReliably(service, {
    operation: 'add',
    playlistId: 11,
    trackIds: [111, 112],
    expectedCount: 3,
    wait,
  })
  await mutatePlaylistTracksReliably(service, {
    operation: 'remove',
    playlistId: 22,
    trackIds: [201, 202],
    expectedCount: 3,
    wait,
  })

  assert.deepEqual(writes, [
    ['add', 11, [111, 112]],
    ['remove', 22, [201, 202]],
  ])
  assert.deepEqual(reads, [11, 22])
  assert.deepEqual([...playlists.get(11)], [110, 111, 112])
  assert.deepEqual([...playlists.get(22)], [203])
})

test('batch mutation verifies the result and throttles fallback to missing songs only', async () => {
  const tracks = new Set([100])
  const writes = []
  const waits = []
  const service = {
    async addTrackToPlaylist(_playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(ids)
      const appliedIds = ids.length > 1 ? ids.slice(0, 1) : ids
      appliedIds.forEach((trackId) => tracks.add(trackId))
    },
    async removeTrackFromPlaylist(_playlistId, trackIds) {
      toTrackIds(trackIds).forEach((trackId) => tracks.delete(trackId))
    },
    async getPlaylistTracks() {
      return toTracks(tracks)
    },
  }

  await mutatePlaylistTracksReliably(service, {
    operation: 'add',
    playlistId: 10,
    trackIds: [101, 102, 103],
    expectedCount: 4,
    wait: async (ms) => waits.push(ms),
  })

  assert.deepEqual(writes, [[101, 102, 103], [102], [103]])
  assert.deepEqual(waits, [300, 500, 500, 300])
  assert.deepEqual([...tracks], [100, 101, 102, 103])
})

test('a batch 405 is verified before missing songs are retried', async () => {
  const tracks = new Set([500])
  const writes = []
  let firstCall = true
  const service = {
    async addTrackToPlaylist(_playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(ids)
      if (firstCall) {
        firstCall = false
        const error = new Error('操作过于频繁，请稍后再试')
        error.status = 405
        throw error
      }
      ids.forEach((trackId) => tracks.add(trackId))
    },
    async removeTrackFromPlaylist(_playlistId, trackIds) {
      toTrackIds(trackIds).forEach((trackId) => tracks.delete(trackId))
    },
    async getPlaylistTracks() {
      return toTracks(tracks)
    },
  }

  await mutatePlaylistTracksReliably(service, {
    operation: 'add',
    playlistId: 50,
    trackIds: [501, 502],
    expectedCount: 3,
    wait: async () => {},
  })

  assert.deepEqual(writes, [[501, 502], [501], [502]])
  assert.deepEqual([...tracks], [500, 501, 502])
})

test('an incomplete fallback rolls back songs confirmed by verification', async () => {
  const tracks = new Set([700])
  const writes = []
  const service = {
    async addTrackToPlaylist(_playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(['add', ids])
      if (ids.length > 1) {
        tracks.add(ids[0])
        return
      }
      const error = new Error('补偿写入失败')
      error.status = 500
      throw error
    },
    async removeTrackFromPlaylist(_playlistId, trackIds) {
      const ids = toTrackIds(trackIds)
      writes.push(['remove', ids])
      ids.forEach((trackId) => tracks.delete(trackId))
    },
    async getPlaylistTracks() {
      return toTracks(tracks)
    },
  }

  await assert.rejects(
    mutatePlaylistTracksReliably(service, {
      operation: 'add',
      playlistId: 70,
      trackIds: [701, 702],
      expectedCount: 3,
      wait: async () => {},
      logger: { warn() {} },
    }),
    (error) => {
      assert.deepEqual(error.pendingTrackIds, [702])
      return /补偿写入失败/.test(error.message)
    }
  )

  assert.deepEqual(writes, [
    ['add', [701, 702]],
    ['add', [702]],
    ['remove', [701]],
  ])
  assert.deepEqual([...tracks], [700])
})
