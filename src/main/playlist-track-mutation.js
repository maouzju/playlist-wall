const PLAYLIST_MUTATION_SETTLE_DELAY_MS = 300
const PLAYLIST_MUTATION_FALLBACK_DELAY_MS = 500
const PLAYLIST_MUTATION_AUTH_CODES = new Set([301, 401, 403])

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function normalizeTrackIds(trackIds) {
  return [...new Set(
    (Array.isArray(trackIds) ? trackIds : [trackIds])
      .map((trackId) => Number(trackId))
      .filter((trackId) => Number.isSafeInteger(trackId) && trackId > 0)
  )]
}

function getErrorStatus(error) {
  return Number(error?.status || error?.body?.code || error?.cause?.status || error?.cause?.body?.code || 0)
}

function getPendingTrackIds(operation, trackIds, actualTrackIdSet) {
  return operation === 'add'
    ? trackIds.filter((trackId) => !actualTrackIdSet.has(trackId))
    : trackIds.filter((trackId) => actualTrackIdSet.has(trackId))
}

async function runPlaylistMutation(service, operation, playlistId, trackIds) {
  if (operation === 'add') {
    await service.addTrackToPlaylist(playlistId, trackIds)
    return
  }

  await service.removeTrackFromPlaylist(playlistId, trackIds)
}

async function readPlaylistTrackIdSet(service, playlistId, expectedCount, readOptions = {}) {
  const tracks = await service.getPlaylistTracks(playlistId, expectedCount, readOptions)
  return new Set((tracks || []).map((track) => Number(track?.id || 0)).filter((trackId) => trackId > 0))
}

async function rollbackConfirmedMutation(service, operation, playlistId, trackIds, logger = console) {
  const normalizedTrackIds = normalizeTrackIds(trackIds)
  if (!normalizedTrackIds.length) {
    return
  }

  try {
    await runPlaylistMutation(
      service,
      operation === 'add' ? 'remove' : 'add',
      playlistId,
      normalizedTrackIds
    )
  } catch (error) {
    logger?.warn?.('failed to rollback partial playlist track mutation', {
      operation,
      playlistId,
      trackIds: normalizedTrackIds,
      error,
    })
  }
}

async function mutatePlaylistTracksReliably(service, options = {}) {
  const operation = options.operation === 'remove' ? 'remove' : 'add'
  const playlistId = Number(options.playlistId || 0)
  const trackIds = normalizeTrackIds(options.trackIds)
  const expectedCount = Math.max(0, Math.trunc(Number(options.expectedCount || 0)))
  const wait = typeof options.wait === 'function' ? options.wait : sleep
  const settleDelayMs = Math.max(0, Number(options.settleDelayMs ?? PLAYLIST_MUTATION_SETTLE_DELAY_MS) || 0)
  const fallbackDelayMs = Math.max(0, Number(options.fallbackDelayMs ?? PLAYLIST_MUTATION_FALLBACK_DELAY_MS) || 0)
  const initialDelayMs = Math.max(0, Number(options.initialDelayMs || 0) || 0)
  const logger = options.logger || console
  const readOptions = {
    maxAttempts: 2,
    timeoutMs: 10000,
    retryDelayMs: 500,
    ...(options.readOptions || {}),
  }

  if (!service || playlistId <= 0 || !trackIds.length) {
    throw new Error(operation === 'add' ? '加入歌单失败' : '移出歌单失败')
  }

  if (initialDelayMs > 0) {
    await wait(initialDelayMs)
  }

  let batchError = null
  try {
    await runPlaylistMutation(service, operation, playlistId, trackIds)
  } catch (error) {
    batchError = error
  }

  if (batchError && PLAYLIST_MUTATION_AUTH_CODES.has(getErrorStatus(batchError))) {
    throw batchError
  }

  // 单首成功不需要额外读回；多选则读回验证，兼容接口只落下第一首的情况。
  if (!batchError && trackIds.length === 1) {
    return trackIds
  }

  if (typeof service.getPlaylistTracks !== 'function') {
    if (batchError) {
      throw batchError
    }
    return trackIds
  }

  if (settleDelayMs > 0) {
    await wait(settleDelayMs)
  }

  let actualTrackIdSet
  try {
    actualTrackIdSet = await readPlaylistTrackIdSet(service, playlistId, expectedCount, readOptions)
  } catch (verifyError) {
    if (!batchError) {
      // 写请求已明确成功时，不把一次读回失败误判成移动失败。
      return trackIds
    }

    await rollbackConfirmedMutation(service, operation, playlistId, trackIds, logger)
    throw batchError || verifyError
  }

  let pendingTrackIds = getPendingTrackIds(operation, trackIds, actualTrackIdSet)
  if (!pendingTrackIds.length) {
    return trackIds
  }

  let lastError = batchError
  for (const trackId of pendingTrackIds) {
    if (fallbackDelayMs > 0) {
      await wait(fallbackDelayMs)
    }

    try {
      await runPlaylistMutation(service, operation, playlistId, trackId)
    } catch (error) {
      lastError = error
      if (PLAYLIST_MUTATION_AUTH_CODES.has(getErrorStatus(error))) {
        break
      }
    }
  }

  if (settleDelayMs > 0) {
    await wait(settleDelayMs)
  }

  try {
    actualTrackIdSet = await readPlaylistTrackIdSet(service, playlistId, expectedCount, readOptions)
  } catch (verifyError) {
    await rollbackConfirmedMutation(service, operation, playlistId, trackIds, logger)
    throw lastError || verifyError
  }

  pendingTrackIds = getPendingTrackIds(operation, trackIds, actualTrackIdSet)
  if (!pendingTrackIds.length) {
    return trackIds
  }

  const pendingTrackIdSet = new Set(pendingTrackIds)
  const confirmedTrackIds = trackIds.filter((trackId) => !pendingTrackIdSet.has(trackId))
  await rollbackConfirmedMutation(service, operation, playlistId, confirmedTrackIds, logger)

  const error = lastError || new Error(operation === 'add' ? '部分歌曲加入歌单失败' : '部分歌曲移出歌单失败')
  error.pendingTrackIds = pendingTrackIds
  throw error
}

module.exports = {
  PLAYLIST_MUTATION_FALLBACK_DELAY_MS,
  PLAYLIST_MUTATION_SETTLE_DELAY_MS,
  mutatePlaylistTracksReliably,
}
