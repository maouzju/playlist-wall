const fs = require('fs')
const path = require('path')

const SNAPSHOT_FORMAT = 'playlist-wall-playlist-snapshot'
const SNAPSHOT_VERSION = 1
const SNAPSHOT_DIRECTORY_NAME = 'playlist-snapshots'
const SNAPSHOT_RETENTION_PER_ACCOUNT = 30
const TRACK_BATCH_SIZE = 100
const SNAPSHOT_FILE_PATTERN = /^netease-(\d+)-(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)\.json$/i

function normalizePositiveInteger(value) {
  const normalized = Math.trunc(Number(value || 0))
  return Number.isSafeInteger(normalized) && normalized > 0 ? normalized : 0
}

function normalizeText(value) {
  return String(value || '').trim()
}

function normalizeSnapshotTrack(track, index = 0) {
  const id = normalizePositiveInteger(track?.id)
  if (!id) {
    return null
  }

  const artistEntries = Array.isArray(track?.artistEntries)
    ? track.artistEntries
    : Array.isArray(track?.artists)
      ? track.artists.map((artist) => ({
        id: artist?.id,
        name: typeof artist === 'string' ? artist : artist?.name,
      }))
      : []

  return {
    id,
    title: normalizeText(track?.title || track?.name),
    artists: artistEntries.map((artist) => normalizeText(artist?.name)).filter(Boolean),
    artistEntries: artistEntries.map((artist) => ({
      id: normalizePositiveInteger(artist?.id || artist?.artistId),
      name: normalizeText(artist?.name),
    })).filter((artist) => artist.name),
    album: normalizeText(track?.album || track?.albumName),
    albumId: normalizePositiveInteger(track?.albumId || track?.album?.id),
    coverUrl: normalizeText(track?.coverUrl || track?.album?.picUrl),
    duration: Math.max(0, Math.trunc(Number(track?.duration || track?.durationMs || 0) || 0)),
    position: Math.max(1, Math.trunc(Number(track?.position || index + 1) || index + 1)),
  }
}

function normalizeSnapshotPlaylist(playlist, accountUserId = 0) {
  const id = normalizePositiveInteger(playlist?.id || playlist?.sourcePlaylistId)
  if (!id) {
    return null
  }

  const tracks = (Array.isArray(playlist?.tracks) ? playlist.tracks : [])
    .map(normalizeSnapshotTrack)
    .filter(Boolean)
    .map((track, index) => ({ ...track, position: index + 1 }))
  const creatorId = normalizePositiveInteger(
    playlist?.creatorId || playlist?.creatorUserId || playlist?.creator?.userId
  )
  const subscribed = playlist?.subscribed === true || (creatorId > 0 && creatorId !== accountUserId)

  return {
    id,
    name: normalizeText(playlist?.name),
    description: normalizeText(playlist?.description || playlist?.desc),
    coverUrl: normalizeText(playlist?.coverUrl || playlist?.coverImgUrl),
    privacy: Number(playlist?.privacy || 0) === 10 ? 10 : 0,
    specialType: Math.trunc(Number(playlist?.specialType || 0) || 0),
    subscribed,
    creatorId,
    creatorName: normalizeText(playlist?.creatorName || playlist?.creator?.nickname),
    trackCount: Math.max(Math.trunc(Number(playlist?.trackCount || 0) || 0), tracks.length),
    tracksComplete: tracks.length >= Math.max(0, Math.trunc(Number(playlist?.trackCount || 0) || 0)),
    tracks,
  }
}

function createPlaylistSnapshot({ account, playlists, createdAt = new Date().toISOString() } = {}) {
  const userId = normalizePositiveInteger(account?.userId)
  if (!userId) {
    throw new Error('\u5feb\u7167\u7f3a\u5c11\u6709\u6548\u7684\u8d26\u53f7\u4fe1\u606f')
  }

  const normalizedPlaylists = (Array.isArray(playlists) ? playlists : [])
    .map((playlist) => normalizeSnapshotPlaylist(playlist, userId))
    .filter(Boolean)
  const incompletePlaylistCount = normalizedPlaylists.filter((playlist) => !playlist.tracksComplete).length

  return {
    format: SNAPSHOT_FORMAT,
    version: SNAPSHOT_VERSION,
    createdAt: new Date(createdAt).toISOString(),
    account: {
      userId,
      nickname: normalizeText(account?.nickname),
    },
    summary: {
      playlistCount: normalizedPlaylists.length,
      trackCount: normalizedPlaylists.reduce((sum, playlist) => sum + playlist.tracks.length, 0),
      incompletePlaylistCount,
    },
    playlists: normalizedPlaylists,
  }
}

function validatePlaylistSnapshot(payload) {
  if (!payload || payload.format !== SNAPSHOT_FORMAT || Number(payload.version) !== SNAPSHOT_VERSION) {
    throw new Error('\u8fd9\u4e0d\u662f\u6709\u6548\u7684\u6b4c\u5355\u5899\u5feb\u7167\u6587\u4ef6')
  }

  return createPlaylistSnapshot({
    account: payload.account,
    playlists: payload.playlists,
    createdAt: payload.createdAt,
  })
}

function getPlaylistSnapshotDirectory(baseDirectory) {
  return path.join(path.resolve(baseDirectory), SNAPSHOT_DIRECTORY_NAME)
}

function buildSnapshotFileName(snapshot) {
  const timestamp = String(snapshot.createdAt || new Date().toISOString())
    .replace(/[:.]/g, '-')
    .replace(/[^0-9TZ-]/g, '')
  return `netease-${snapshot.account.userId}-${timestamp}.json`
}

function cleanupPlaylistSnapshots({
  baseDirectory,
  maxPerAccount = SNAPSHOT_RETENTION_PER_ACCOUNT,
} = {}) {
  const directory = getPlaylistSnapshotDirectory(baseDirectory)
  const retentionCount = Math.max(1, Math.trunc(Number(maxPerAccount) || SNAPSHOT_RETENTION_PER_ACCOUNT))
  let entries = []

  try {
    entries = fs.readdirSync(directory, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return { directory, deletedCount: 0, remainingCount: 0 }
    }
    throw error
  }

  const snapshotsByAccount = new Map()
  for (const entry of entries) {
    if (!entry.isFile()) {
      continue
    }
    const match = entry.name.match(SNAPSHOT_FILE_PATTERN)
    if (!match) {
      continue
    }

    const snapshotEntry = {
      filePath: path.join(directory, entry.name),
      createdAtKey: match[2],
    }
    const accountSnapshots = snapshotsByAccount.get(match[1]) || []
    accountSnapshots.push(snapshotEntry)
    snapshotsByAccount.set(match[1], accountSnapshots)
  }

  let deletedCount = 0
  let remainingCount = 0
  for (const accountSnapshots of snapshotsByAccount.values()) {
    accountSnapshots.sort((left, right) => right.createdAtKey.localeCompare(left.createdAtKey))
    remainingCount += Math.min(accountSnapshots.length, retentionCount)
    for (const snapshotEntry of accountSnapshots.slice(retentionCount)) {
      fs.rmSync(snapshotEntry.filePath, { force: true })
      deletedCount += 1
    }
  }

  return { directory, deletedCount, remainingCount }
}

function writePlaylistSnapshot({ baseDirectory, account, playlists, createdAt } = {}) {
  const snapshot = createPlaylistSnapshot({ account, playlists, createdAt })
  const directory = getPlaylistSnapshotDirectory(baseDirectory)
  const filePath = path.join(directory, buildSnapshotFileName(snapshot))
  const temporaryPath = `${filePath}.tmp-${process.pid}-${Date.now()}`

  fs.mkdirSync(directory, { recursive: true })
  fs.writeFileSync(temporaryPath, `${JSON.stringify(snapshot)}\n`, 'utf8')
  fs.renameSync(temporaryPath, filePath)
  const cleanup = cleanupPlaylistSnapshots({ baseDirectory })

  return { snapshot, directory, filePath, cleanup }
}

function readPlaylistSnapshot(filePath) {
  const resolvedPath = path.resolve(filePath)
  const payload = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'))
  return validatePlaylistSnapshot(payload)
}

function getPlaylistSnapshotDirectoryInfo(baseDirectory) {
  const directory = getPlaylistSnapshotDirectory(baseDirectory)
  let files = []

  try {
    files = fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
      .map((entry) => {
        const filePath = path.join(directory, entry.name)
        return {
          name: entry.name,
          filePath,
          modifiedAt: fs.statSync(filePath).mtime.toISOString(),
        }
      })
      .sort((left, right) => right.modifiedAt.localeCompare(left.modifiedAt))
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error
    }
  }

  return {
    directory,
    count: files.length,
    latestFilePath: files[0]?.filePath || '',
    latestFileName: files[0]?.name || '',
    latestModifiedAt: files[0]?.modifiedAt || '',
  }
}

function chunk(items, size = TRACK_BATCH_SIZE) {
  const chunks = []
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }
  return chunks
}

function isOwnedPlaylist(playlist, userId) {
  const creatorId = normalizePositiveInteger(playlist?.creatorId || playlist?.creatorUserId || playlist?.creator?.userId)
  return playlist?.subscribed !== true && (!creatorId || creatorId === userId)
}

function normalizePlaylistName(name) {
  return normalizeText(name).toLocaleLowerCase()
}

async function restorePlaylistSnapshot({ snapshot: inputSnapshot, service, currentAccount } = {}) {
  const snapshot = validatePlaylistSnapshot(inputSnapshot)
  const userId = normalizePositiveInteger(currentAccount?.userId)
  if (!userId || userId !== snapshot.account.userId) {
    throw new Error('\u5feb\u7167\u6240\u5c5e\u8d26\u53f7\u4e0e\u5f53\u524d\u767b\u5f55\u8d26\u53f7\u4e0d\u4e00\u81f4')
  }
  if (!service) {
    throw new Error('\u7f51\u6613\u4e91\u670d\u52a1\u5c1a\u672a\u51c6\u5907\u5b8c\u6210')
  }

  const currentPlaylists = await service.listPlaylists(userId)
  const currentById = new Map(currentPlaylists.map((playlist) => [normalizePositiveInteger(playlist?.id), playlist]))
  const ownedByName = new Map()
  for (const playlist of currentPlaylists) {
    if (!isOwnedPlaylist(playlist, userId)) {
      continue
    }
    const key = normalizePlaylistName(playlist?.name)
    if (key && !ownedByName.has(key)) {
      ownedByName.set(key, playlist)
    }
  }

  const summary = {
    snapshotPlaylistCount: snapshot.playlists.length,
    createdPlaylistCount: 0,
    subscribedPlaylistCount: 0,
    matchedPlaylistCount: 0,
    restoredTrackCount: 0,
    skippedExistingTrackCount: 0,
    unchangedPlaylistCount: 0,
    failureCount: 0,
    failures: [],
  }
  const recordFailure = (playlist, error) => {
    summary.failureCount += 1
    summary.failures.push({
      playlistId: normalizePositiveInteger(playlist?.id),
      playlistName: normalizeText(playlist?.name),
      error: error?.message || String(error),
    })
  }

  for (const playlist of snapshot.playlists.filter((item) => item.subscribed)) {
    if (currentById.has(playlist.id)) {
      summary.unchangedPlaylistCount += 1
      continue
    }
    try {
      await service.subscribePlaylist(playlist.id)
      summary.subscribedPlaylistCount += 1
    } catch (error) {
      recordFailure(playlist, error)
    }
  }

  const currentLikedPlaylist = currentPlaylists.find((playlist) => Number(playlist?.specialType || 0) === 5) || null
  for (const playlist of snapshot.playlists.filter((item) => !item.subscribed)) {
    let destination = null
    let created = false

    if (playlist.specialType === 5) {
      destination = currentLikedPlaylist
    } else {
      const sameIdPlaylist = currentById.get(playlist.id)
      if (sameIdPlaylist && isOwnedPlaylist(sameIdPlaylist, userId)) {
        destination = sameIdPlaylist
      } else {
        destination = ownedByName.get(normalizePlaylistName(playlist.name)) || null
      }
    }

    try {
      if (playlist.specialType === 5 && !destination) {
        throw new Error('\u5f53\u524d\u8d26\u53f7\u7f3a\u5c11\u201c\u6211\u559c\u6b22\u7684\u97f3\u4e50\u201d\u6b4c\u5355')
      }
      if (!destination) {
        destination = await service.createPlaylist(playlist.name || '\u6062\u590d\u7684\u6b4c\u5355', {
          privacy: playlist.privacy === 10,
        })
        created = true
        summary.createdPlaylistCount += 1
        if (playlist.description && typeof service.updatePlaylistDescription === 'function') {
          await service.updatePlaylistDescription(destination.id, playlist.description)
        }
      } else {
        summary.matchedPlaylistCount += 1
      }

      const destinationId = normalizePositiveInteger(destination?.id)
      if (!destinationId) {
        throw new Error('\u65e0\u6cd5\u786e\u5b9a\u8981\u6062\u590d\u5230\u54ea\u5f20\u6b4c\u5355')
      }

      const desiredTrackIds = [...new Set(playlist.tracks.map((track) => normalizePositiveInteger(track?.id)).filter(Boolean))]
      if (!desiredTrackIds.length) {
        summary.unchangedPlaylistCount += 1
        continue
      }

      const currentTracks = created
        ? []
        : await service.getPlaylistTracks(destinationId, Number(destination?.trackCount || 0))
      const currentTrackIds = new Set(currentTracks.map((track) => normalizePositiveInteger(track?.id)).filter(Boolean))
      const missingTrackIds = desiredTrackIds.filter((trackId) => !currentTrackIds.has(trackId))
      summary.skippedExistingTrackCount += desiredTrackIds.length - missingTrackIds.length

      for (const trackIds of chunk(missingTrackIds)) {
        await service.addTrackToPlaylist(destinationId, trackIds)
        summary.restoredTrackCount += trackIds.length
      }

      if (created && desiredTrackIds.length > 1 && typeof service.updatePlaylistTrackOrder === 'function') {
        await service.updatePlaylistTrackOrder(destinationId, desiredTrackIds)
      }

      if (!missingTrackIds.length) {
        summary.unchangedPlaylistCount += 1
      }
    } catch (error) {
      recordFailure(playlist, error)
    }
  }

  return summary
}

module.exports = {
  SNAPSHOT_DIRECTORY_NAME,
  SNAPSHOT_FORMAT,
  SNAPSHOT_RETENTION_PER_ACCOUNT,
  SNAPSHOT_VERSION,
  cleanupPlaylistSnapshots,
  createPlaylistSnapshot,
  getPlaylistSnapshotDirectory,
  getPlaylistSnapshotDirectoryInfo,
  readPlaylistSnapshot,
  restorePlaylistSnapshot,
  validatePlaylistSnapshot,
  writePlaylistSnapshot,
}
