const test = require('node:test')
const assert = require('node:assert/strict')

const api = require('NeteaseCloudMusicApi')
const { NeteaseService, __testing } = require('../src/main/netease-service')

test('callApi times out hanging requests instead of waiting forever', async () => {
  const apiName = '__codex_timeout_once__'
  api[apiName] = () => new Promise(() => {})

  try {
    const startedAt = Date.now()
    await assert.rejects(
      __testing.callApi(apiName, {}, {
        fallbackMessage: 'request failed',
        timeoutMs: 25,
        maxAttempts: 1,
        retryDelayMs: 0,
      }),
      /\u8bf7\u6c42\u8d85\u65f6/
    )
    assert.ok(Date.now() - startedAt < 500)
  } finally {
    delete api[apiName]
  }
})

test('callApi treats timed out attempts as retryable', async () => {
  const apiName = '__codex_timeout_then_success__'
  let attempts = 0
  api[apiName] = () => {
    attempts += 1
    if (attempts === 1) {
      return new Promise(() => {})
    }
    return Promise.resolve({
      body: {
        code: 200,
      },
    })
  }

  try {
    const result = await __testing.callApi(apiName, {}, {
      fallbackMessage: 'request failed',
      timeoutMs: 25,
      maxAttempts: 2,
      retryDelayMs: 0,
    })

    assert.equal(attempts, 2)
    assert.equal(result.body.code, 200)
  } finally {
    delete api[apiName]
  }
})

test('callApi stops immediately when its request is superseded', async () => {
  const apiName = '__codex_abort_pending_request__'
  const controller = new AbortController()
  api[apiName] = () => new Promise(() => {})

  try {
    const startedAt = Date.now()
    const pending = __testing.callApi(apiName, {}, {
      timeoutMs: 1000,
      maxAttempts: 1,
      signal: controller.signal,
    })
    setTimeout(() => controller.abort(), 25)

    await assert.rejects(pending, (error) => error?.name === 'AbortError')
    assert.ok(Date.now() - startedAt < 500)
  } finally {
    delete api[apiName]
  }
})

test('buildSongUrlLevelCandidates prefers the highest available levels by default', () => {
  assert.deepEqual(
    __testing.buildSongUrlLevelCandidates(),
    ['jymaster', 'sky', 'jyeffect', 'hires', 'lossless', 'exhigh', 'standard']
  )
  assert.deepEqual(
    __testing.buildSongUrlLevelCandidates('lossless'),
    ['lossless', 'exhigh', 'standard']
  )
  assert.deepEqual(
    __testing.buildSongUrlLevelCandidates('standard'),
    ['standard']
  )
})

test('getSongUrl falls back through the configured quality ladder until a playable url is found', async () => {
  const original = api.song_url_v1
  const calls = []

  api.song_url_v1 = (params) => {
    calls.push({ ...params })
    const level = String(params.level || '')
    const url = level === 'exhigh' ? 'https://example.com/mock-exhigh.mp3' : null
    return Promise.resolve({
      body: {
        data: [
          {
            url,
            time: 180000,
          },
        ],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const result = await service.getSongUrl(123456)

    assert.deepEqual(
      calls.map((call) => call.level),
      ['jymaster', 'sky', 'jyeffect', 'hires', 'lossless', 'exhigh']
    )
    assert.equal(result.level, 'exhigh')
    assert.equal(result.url, 'https://example.com/mock-exhigh.mp3')
  } finally {
    api.song_url_v1 = original
  }
})

test('getSongUrl sends a desktop user agent and falls back to the web route when risk control rejects the primary route', async () => {
  const original = api.song_url_v1
  const calls = []

  api.song_url_v1 = (params) => {
    calls.push({ ...params })
    if (params.crypto !== 'weapi') {
      return Promise.reject({
        status: 400,
        body: { code: -460, message: '检测到您的网络环境存在风险，请稍后再试' },
      })
    }

    return Promise.resolve({
      body: {
        data: [
          {
            url: 'https://example.com/mock-risk-fallback.mp3',
            time: 180000,
          },
        ],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const result = await service.getSongUrl(123456)

    assert.equal(calls.length, 2)
    assert.match(calls[0].ua, /NeteaseMusicDesktop/)
    assert.equal(calls[1].crypto, 'weapi')
    assert.equal(result.url, 'https://example.com/mock-risk-fallback.mp3')
  } finally {
    api.song_url_v1 = original
  }
})

test('getSongUrl switches to the alternate playback route after a primary timeout', async () => {
  const original = api.song_url_v1
  const calls = []

  api.song_url_v1 = (params) => {
    calls.push({ ...params })
    if (params.crypto !== 'weapi') {
      return new Promise(() => {})
    }

    return Promise.resolve({
      body: {
        data: [
          {
            url: 'https://example.com/mock-fallback.mp3',
            time: 180000,
          },
        ],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const result = await service.getSongUrl(123456, { requestTimeoutMs: 50 })

    assert.equal(calls.length, 2)
    assert.equal(calls[0].crypto, undefined)
    assert.equal(calls[1].crypto, 'weapi')
    assert.equal(result.url, 'https://example.com/mock-fallback.mp3')
  } finally {
    api.song_url_v1 = original
  }
})

test('song comments are normalized and support replies, likes, and publishing', async () => {
  const originals = {
    comment_new: api.comment_new,
    comment_floor: api.comment_floor,
    comment_like: api.comment_like,
    comment: api.comment,
  }
  const calls = []

  api.comment_new = async (params) => {
    calls.push(['list', { ...params }])
    return {
      body: {
        code: 200,
        data: {
          totalCount: 23,
          hasMore: true,
          cursor: 'next-cursor',
          comments: [{
            commentId: 11,
            content: '主评论',
            time: 1710000000000,
            timeStr: '昨天',
            liked: true,
            likedCount: 8,
            user: { userId: 7, nickname: '测试用户', avatarUrl: 'https://example.com/avatar.png' },
            showFloorComment: { replyCount: 2 },
            ipLocation: { location: { province: '上海', city: '上海' } },
          }],
        },
      },
    }
  }
  api.comment_floor = async (params) => {
    calls.push(['floor', { ...params }])
    return {
      body: {
        code: 200,
        data: {
          totalCount: 1,
          hasMore: false,
          time: 1700000000000,
          comments: [{
            commentId: 12,
            content: '一条回复',
            user: { userId: 8, nickname: '回复用户' },
          }],
        },
      },
    }
  }
  api.comment_like = async (params) => {
    calls.push(['like', { ...params }])
    return { body: { code: 200 } }
  }
  api.comment = async (params) => {
    calls.push(['send', { ...params }])
    return {
      body: {
        code: 200,
        comment: {
          commentId: 13,
          content: params.content,
          user: { userId: 1, nickname: '我' },
        },
      },
    }
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const page = await service.getSongComments(123, { pageNo: 2, pageSize: 10, sortType: 3, cursor: 'cursor-1' })
    const replies = await service.getSongCommentReplies(123, 11, { limit: 10 })
    await service.setSongCommentLiked(123, 11, true)
    const comment = await service.sendSongComment(123, '你好', { replyToCommentId: 11 })

    assert.equal(page.totalCount, 23)
    assert.equal(page.comments[0].commentId, 11)
    assert.equal(page.comments[0].user.nickname, '测试用户')
    assert.equal(page.comments[0].replyCount, 2)
    assert.equal(page.comments[0].ipLocation, '上海')
    assert.equal(replies.comments[0].content, '一条回复')
    assert.equal(comment.content, '你好')
    assert.equal(calls[0][1].type, 0)
    assert.equal(calls[0][1].sortType, 3)
    assert.equal(calls[1][1].parentCommentId, 11)
    assert.equal(calls[2][1].t, 1)
    assert.equal(calls[3][1].t, 2)
    assert.equal(calls[3][1].commentId, 11)
  } finally {
    api.comment_new = originals.comment_new
    api.comment_floor = originals.comment_floor
    api.comment_like = originals.comment_like
    api.comment = originals.comment
  }
})

test('callApi does not retry 405 rate-limit responses', async () => {
  const apiName = '__codex_405_no_retry__'
  let attempts = 0
  api[apiName] = () => {
    attempts += 1
    return Promise.reject({
      status: 405,
      body: {
        code: 405,
        msg: '操作过于频繁，请稍后再试',
      },
    })
  }

  try {
    await assert.rejects(
      __testing.callApi(apiName, {}, {
        fallbackMessage: 'request failed',
        retryDelayMs: 0,
      }),
      /操作过于频繁/
    )
    assert.equal(attempts, 1)
  } finally {
    delete api[apiName]
  }
})

test('playlist track mutations batch multiple song ids into one request', async () => {
  const original = api.playlist_tracks
  const calls = []

  api.playlist_tracks = (params) => {
    calls.push({ ...params })
    return Promise.resolve({ body: { code: 200 } })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    await service.addTrackToPlaylist(3001, [101, 102, 101])
    await service.removeTrackFromPlaylist(3002, [201, 202])

    assert.equal(calls.length, 2)
    assert.deepEqual(calls.map((call) => ({
      op: call.op,
      pid: call.pid,
      tracks: call.tracks,
    })), [
      { op: 'add', pid: 3001, tracks: '101,102' },
      { op: 'del', pid: 3002, tracks: '201,202' },
    ])
  } finally {
    api.playlist_tracks = original
  }
})

test('getArtistSongs paginates hot songs and keeps artist ids', async () => {
  const original = api.artist_songs
  const calls = []

  api.artist_songs = (params) => {
    calls.push({ ...params })
    const offset = Number(params.offset || 0)
    const limit = Number(params.limit || 0)
    const remaining = Math.max(0, 105 - offset)
    const count = Math.min(limit, remaining)
    const songs = Array.from({ length: count }, (_, index) => {
      const id = offset + index + 1
      return {
        id,
        name: `Song ${id}`,
        ar: [{ id: 6452, name: 'Artist 6452' }],
        al: { id: 200 + id, name: `Album ${id}`, picUrl: `cover-${id}` },
        dt: 180000,
      }
    })

    return Promise.resolve({
      body: {
        code: 200,
        songs,
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const tracks = await service.getArtistSongs(6452, 105)

    assert.equal(calls.length, 2)
    assert.deepEqual(calls.map((call) => call.order), ['hot', 'hot'])
    assert.deepEqual(calls.map((call) => Number(call.offset || 0)), [0, 100])
    assert.equal(tracks.length, 105)
    assert.deepEqual(tracks[0].artistEntries, [{ id: 6452, name: 'Artist 6452' }])
    assert.equal(tracks[104].position, 105)
  } finally {
    api.artist_songs = original
  }
})

test('getArtistSongs fetches all pages when maxCount is not positive', async () => {
  const original = api.artist_songs
  const calls = []

  api.artist_songs = (params) => {
    calls.push({ ...params })
    const offset = Number(params.offset || 0)
    const limit = Number(params.limit || 0)
    const remaining = Math.max(0, 205 - offset)
    const count = Math.min(limit, remaining)
    const songs = Array.from({ length: count }, (_, index) => {
      const id = offset + index + 1
      return {
        id,
        name: `Song ${id}`,
        ar: [{ id: 6452, name: 'Artist 6452' }],
        al: { id: 200 + id, name: `Album ${id}`, picUrl: `cover-${id}` },
        dt: 180000,
      }
    })

    return Promise.resolve({
      body: {
        code: 200,
        songs,
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const tracks = await service.getArtistSongs(6452, 0)

    assert.equal(calls.length, 3)
    assert.deepEqual(calls.map((call) => Number(call.limit || 0)), [100, 100, 100])
    assert.deepEqual(calls.map((call) => Number(call.offset || 0)), [0, 100, 200])
    assert.equal(tracks.length, 205)
    assert.equal(tracks[204].position, 205)
  } finally {
    api.artist_songs = original
  }
})

test('getArtistSongs resolves artist ids from artist names when ids are missing', async () => {
  const originalSearch = api.search
  const originalArtistSongs = api.artist_songs
  const searchCalls = []
  const songCalls = []

  api.search = (params) => {
    searchCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        result: {
          artists: [
            { id: 11, name: 'Lovi Band' },
            { id: 6452, name: 'Lovi' },
          ],
        },
      },
    })
  }

  api.artist_songs = (params) => {
    songCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        songs: [
          {
            id: 9001,
            name: 'will we be okay?',
            ar: [{ id: 6452, name: 'Lovi' }],
            al: { id: 321, name: 'Mock Album', picUrl: 'cover-9001' },
            dt: 180000,
          },
        ],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const tracks = await service.getArtistSongs('Lovi', 20)

    assert.equal(searchCalls.length, 1)
    assert.equal(searchCalls[0].type, 100)
    assert.equal(searchCalls[0].keywords, 'Lovi')
    assert.equal(songCalls.length, 1)
    assert.equal(Number(songCalls[0].id || 0), 6452)
    assert.equal(tracks.length, 1)
    assert.deepEqual(tracks[0].artistEntries, [{ id: 6452, name: 'Lovi' }])
  } finally {
    api.search = originalSearch
    api.artist_songs = originalArtistSongs
  }
})

test('getArtistSongs uses local track hints to disambiguate same-name artists', async () => {
  const originalSearch = api.search
  const originalArtistSongs = api.artist_songs
  const artistSongCalls = []
  const songSearchCalls = []

  api.search = (params) => {
    if (Number(params?.type || 0) === 100) {
      return Promise.resolve({
        body: {
          code: 200,
          result: {
            artists: [
              { id: 60037798, name: 'Winnie' },
              { id: 22348, name: 'winnie', alias: ['ウィニー'], alia: ['ウィニー'] },
            ],
          },
        },
      })
    }

    songSearchCalls.push({ ...params })
    if (String(params?.keywords || '').includes('forget me not')) {
      return Promise.resolve({
        body: {
          code: 200,
          result: {
            songs: [
              {
                id: 26297030,
                name: 'forget me not',
                ar: [{ id: 22348, name: 'winnie' }],
                al: { id: 2446366, name: 'Forget me not', picUrl: 'cover-26297030' },
                dt: 213920,
              },
              {
                id: 2644631582,
                name: '心中的另一个自己纯音乐',
                ar: [{ id: 60037798, name: 'Winnie' }],
                al: { id: 1, name: '心中的另一个自己', picUrl: 'cover-2644631582' },
                dt: 180000,
              },
            ],
          },
        },
      })
    }

    return Promise.resolve({
      body: {
        code: 200,
        result: {
          songs: [
            {
              id: 22745863,
              name: 'suck my brain',
              ar: [{ id: 22348, name: 'winnie' }],
              al: { id: 2088856, name: 'The Darkest Eternal Lights', picUrl: 'cover-22745863' },
              dt: 155000,
            },
          ],
        },
      },
    })
  }

  api.artist_songs = (params) => {
    artistSongCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        songs: [
          {
            id: 26297030,
            name: 'forget me not',
            ar: [{ id: 22348, name: 'winnie' }],
            al: { id: 2446366, name: 'Forget me not', picUrl: 'cover-26297030' },
            dt: 213920,
          },
        ],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const tracks = await service.getArtistSongs('winnie', 20, {
      resolveContext: {
        trackNames: ['forget me not', 'suck my brain'],
        albumNames: ['Forget me not', 'The Darkest Eternal Lights'],
      },
    })

    assert.equal(songSearchCalls.length, 3)
    assert.equal(Number(artistSongCalls[0]?.id || 0), 22348)
    assert.equal(tracks.length, 1)
    assert.deepEqual(tracks[0].artistEntries, [{ id: 22348, name: 'winnie' }])
  } finally {
    api.search = originalSearch
    api.artist_songs = originalArtistSongs
  }
})

test('playlist management methods create refresh and mutate owned playlists', async () => {
  const originals = {
    playlist_create: api.playlist_create,
    playlist_detail: api.playlist_detail,
    playlist_name_update: api.playlist_name_update,
    playlist_desc_update: api.playlist_desc_update,
    playlist_cover_update: api.playlist_cover_update,
    playlist_delete: api.playlist_delete,
  }
  const calls = []

  api.playlist_create = (params) => {
    calls.push({ type: 'create', params: { ...params } })
    return Promise.resolve({
      body: {
        code: 200,
        id: 777,
      },
    })
  }

  api.playlist_detail = (params) => {
    calls.push({ type: 'detail', params: { ...params } })
    return Promise.resolve({
      body: {
        code: 200,
        playlist: {
          id: 777,
          name: 'Night Shift',
          description: 'Late commute',
          trackCount: 0,
          coverImgUrl: 'https://example.com/cover.jpg',
          creator: {
            userId: 1,
            nickname: 'Mock User',
          },
          subscribed: false,
        },
      },
    })
  }

  api.playlist_name_update = (params) => {
    calls.push({ type: 'rename', params: { ...params } })
    return Promise.resolve({ body: { code: 200 } })
  }

  api.playlist_desc_update = (params) => {
    calls.push({ type: 'desc', params: { ...params } })
    return Promise.resolve({ body: { code: 200 } })
  }

  api.playlist_cover_update = (params) => {
    calls.push({
      type: 'cover',
      params: {
        ...params,
        imgFile: {
          name: params?.imgFile?.name,
          size: Number(params?.imgFile?.data?.length || 0),
        },
      },
    })
    return Promise.resolve({ body: { code: 200, data: { url_pre: 'https://example.com/cover.jpg' } } })
  }

  api.playlist_delete = (params) => {
    calls.push({ type: 'delete', params: { ...params } })
    return Promise.resolve({ body: { code: 200 } })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const created = await service.createPlaylist('Night Shift')
    await service.renamePlaylist(777, 'Night Shift Updated')
    await service.updatePlaylistDescription(777, 'Late commute updated')
    await service.updatePlaylistCover(777, {
      name: 'cover.jpg',
      data: Buffer.from([1, 2, 3, 4]),
    })
    await service.deletePlaylist(777)

    assert.equal(created.id, 777)
    assert.equal(created.name, 'Night Shift')
    assert.equal(created.description, 'Late commute')
    assert.equal(created.creatorId, 1)
    assert.equal(created.coverUrl, 'https://example.com/cover.jpg')
    assert.deepEqual(
      calls.map((entry) => entry.type),
      ['create', 'detail', 'rename', 'desc', 'cover', 'delete']
    )
    assert.equal(calls.find((entry) => entry.type === 'rename')?.params?.name, 'Night Shift Updated')
    assert.equal(calls.find((entry) => entry.type === 'desc')?.params?.desc, 'Late commute updated')
    assert.equal(calls.find((entry) => entry.type === 'cover')?.params?.imgFile?.name, 'cover.jpg')
    assert.equal(calls.find((entry) => entry.type === 'cover')?.params?.imgFile?.size, 4)
    assert.equal(calls.find((entry) => entry.type === 'delete')?.params?.id, 777)
  } finally {
    api.playlist_create = originals.playlist_create
    api.playlist_detail = originals.playlist_detail
    api.playlist_name_update = originals.playlist_name_update
    api.playlist_desc_update = originals.playlist_desc_update
    api.playlist_cover_update = originals.playlist_cover_update
    api.playlist_delete = originals.playlist_delete
  }
})

test('getExplorePlaylists aggregates selected track and artist hot songs through simi playlists', async () => {
  const originals = {
    artist_songs: api.artist_songs,
    search: api.search,
    simi_playlist: api.simi_playlist,
    playlist_detail: api.playlist_detail,
    playlist_track_all: api.playlist_track_all,
  }
  const artistSongCalls = []
  const searchCalls = []
  const simiPlaylistCalls = []
  const detailCalls = []
  const trackAllCalls = []
  const buildSong = (id, artistId, artistName = `Artist ${artistId}`) => ({
    id,
    name: `Song ${id}`,
    ar: [{ id: artistId, name: artistName }],
    al: { id: 1000 + id, name: `Album ${id}`, picUrl: `cover-${id}` },
    dt: 180000,
  })
  const playlistSummaries = {
    11: { id: 11, name: '午夜流动', trackCount: 12, playCount: 320000, creator: { userId: 1, nickname: 'Night Shift' } },
    12: { id: 12, name: '城市回声', trackCount: 16, playCount: 880000, creator: { userId: 2, nickname: 'Echo FM' } },
    13: { id: 13, name: '长夜车窗', trackCount: 10, playCount: 510000, creator: { userId: 3, nickname: 'Late FM' } },
  }
  const previewTracks = {
    11: [buildSong(1101, 1)],
    12: [buildSong(1201, 2)],
    13: [buildSong(1301, 3)],
  }
  const fullTracks = {
    11: [buildSong(5003, 5, 'Artist 5'), buildSong(1112, 2)],
    12: [buildSong(5001, 5, 'Artist 5'), buildSong(5002, 5, 'Artist 5'), buildSong(1213, 4)],
    13: [buildSong(5002, 5, 'Artist 5'), buildSong(1312, 1)],
  }

  api.artist_songs = (params) => {
    artistSongCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        songs: [
          buildSong(5002, 5, 'Artist 5'),
          buildSong(5003, 5, 'Artist 5'),
        ],
      },
    })
  }

  api.search = (params) => {
    searchCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        result: {
          playlists: [],
        },
      },
    })
  }

  api.simi_playlist = (params) => {
    simiPlaylistCalls.push({ ...params })
    const seedTrackId = Number(params.id || 0)
    const playlists = seedTrackId === 5001
      ? [playlistSummaries[11], playlistSummaries[12]]
      : seedTrackId === 5002
        ? [playlistSummaries[12], playlistSummaries[13]]
        : seedTrackId === 5003
          ? [playlistSummaries[11]]
          : []

    return Promise.resolve({
      body: {
        code: 200,
        playlists,
      },
    })
  }

  api.playlist_detail = (params) => {
    detailCalls.push({ ...params })
    const playlistId = Number(params.id || 0)
    const summary = playlistSummaries[playlistId]
    return Promise.resolve({
      body: {
        code: 200,
        playlist: {
          ...summary,
          coverImgUrl: `cover-${playlistId}`,
          tracks: previewTracks[playlistId] || [],
        },
      },
    })
  }

  api.playlist_track_all = (params) => {
    trackAllCalls.push({ ...params })
    const playlistId = Number(params.id || 0)
    return Promise.resolve({
      body: {
        code: 200,
        songs: fullTracks[playlistId] || [],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const playlists = await service.getExplorePlaylists('Artist 5', {
      limit: 2,
      artistRef: 5,
      artistName: 'Artist 5',
      seedTrackId: 5001,
    })

    assert.equal(artistSongCalls.length, 1)
    assert.equal(Number(artistSongCalls[0].id || 0), 5)
    assert.equal(searchCalls.length, 1)
    assert.equal(String(searchCalls[0].keywords || ''), 'Artist 5')
    assert.deepEqual(simiPlaylistCalls.map((call) => Number(call.id || 0)), [5001, 5002, 5003])
    assert.deepEqual(simiPlaylistCalls.map((call) => Number(call.limit || 0)), [10, 10, 10])
    assert.deepEqual(
      [...new Set(detailCalls.map((call) => Number(call.id || 0)))].sort((left, right) => left - right),
      [11, 12, 13]
    )
    assert.deepEqual(
      [...new Set(trackAllCalls.map((call) => Number(call.id || 0)))].sort((left, right) => left - right),
      [11, 12, 13]
    )
    assert.deepEqual(playlists.map((playlist) => playlist.id), [12, 13])
    assert.equal(playlists[0].tracks.length, 1)
    assert.equal(playlists[1].tracks.length, 1)
  } finally {
    api.artist_songs = originals.artist_songs
    api.search = originals.search
    api.simi_playlist = originals.simi_playlist
    api.playlist_detail = originals.playlist_detail
    api.playlist_track_all = originals.playlist_track_all
  }
})

test('getExplorePlaylists falls back to artist search results and validates playlists by artist tracks', async () => {
  const originals = {
    artist_songs: api.artist_songs,
    search: api.search,
    simi_playlist: api.simi_playlist,
    playlist_detail: api.playlist_detail,
    playlist_track_all: api.playlist_track_all,
  }
  const artistSongCalls = []
  const searchCalls = []
  const simiPlaylistCalls = []
  const detailCalls = []
  const trackAllCalls = []
  const buildSong = (id, artistId, artistName = `Artist ${artistId}`) => ({
    id,
    name: `Song ${id}`,
    ar: [{ id: artistId, name: artistName }],
    al: { id: 2000 + id, name: `Album ${id}`, picUrl: `cover-${id}` },
    dt: 180000,
  })
  const playlistSummaries = {
    21: { id: 21, name: 'Artist 5 Live Picks', trackCount: 14, playCount: 910000, creator: { userId: 11, nickname: 'Live FM' } },
    22: { id: 22, name: 'Artist 5 Moodboard', trackCount: 11, playCount: 530000, creator: { userId: 12, nickname: 'Mood FM' } },
  }
  const previewTracks = {
    21: [buildSong(2101, 2, 'Artist 2')],
    22: [buildSong(2201, 3, 'Artist 3')],
  }
  const fullTracks = {
    21: [buildSong(2101, 2, 'Artist 2'), buildSong(2102, 5, 'Artist 5')],
    22: [buildSong(2201, 3, 'Artist 3'), buildSong(2202, 4, 'Artist 4')],
  }

  api.artist_songs = (params) => {
    artistSongCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        songs: [],
      },
    })
  }

  api.search = (params) => {
    searchCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        result: {
          playlists: [playlistSummaries[21], playlistSummaries[22]],
        },
      },
    })
  }

  api.simi_playlist = (params) => {
    simiPlaylistCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        playlists: [],
      },
    })
  }

  api.playlist_detail = (params) => {
    detailCalls.push({ ...params })
    const playlistId = Number(params.id || 0)
    const summary = playlistSummaries[playlistId]
    return Promise.resolve({
      body: {
        code: 200,
        playlist: {
          ...summary,
          coverImgUrl: `cover-${playlistId}`,
          tracks: previewTracks[playlistId] || [],
        },
      },
    })
  }

  api.playlist_track_all = (params) => {
    trackAllCalls.push({ ...params })
    const playlistId = Number(params.id || 0)
    return Promise.resolve({
      body: {
        code: 200,
        songs: fullTracks[playlistId] || [],
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const playlists = await service.getExplorePlaylists('Artist 5', {
      limit: 3,
      artistRef: 5,
      artistName: 'Artist 5',
    })

    assert.equal(artistSongCalls.length, 1)
    assert.equal(searchCalls.length, 1)
    assert.deepEqual(simiPlaylistCalls, [])
    assert.deepEqual(
      [...new Set(detailCalls.map((call) => Number(call.id || 0)))].sort((left, right) => left - right),
      [21, 22]
    )
    assert.deepEqual(
      [...new Set(trackAllCalls.map((call) => Number(call.id || 0)))].sort((left, right) => left - right),
      [21, 22]
    )
    assert.deepEqual(playlists.map((playlist) => playlist.id), [21])
    assert.equal(playlists[0].artistId, 5)
    assert.equal(playlists[0].artistName, 'Artist 5')
  } finally {
    api.artist_songs = originals.artist_songs
    api.search = originals.search
    api.simi_playlist = originals.simi_playlist
    api.playlist_detail = originals.playlist_detail
    api.playlist_track_all = originals.playlist_track_all
  }
})

test('subscribePlaylist retries timed out requests before failing', async () => {
  const original = api.playlist_subscribe
  const calls = []
  let attempts = 0

  api.playlist_subscribe = (params) => {
    calls.push({ ...params })
    attempts += 1

    if (attempts === 1) {
      const error = new Error('request timeout')
      error.code = 'ETIMEDOUT'
      error.status = 408
      return Promise.reject(error)
    }

    return Promise.resolve({
      body: {
        code: 200,
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    await assert.doesNotReject(() => service.subscribePlaylist(123456))
    assert.equal(attempts, 2)
    assert.deepEqual(calls.map((call) => Number(call.t || 0)), [1, 1])
    assert.deepEqual(calls.map((call) => Number(call.id || 0)), [123456, 123456])
  } finally {
    api.playlist_subscribe = original
  }
})

test('scrobbleTrackPlay reports listened tracks to NetEase with source and time', async () => {
  const original = api.scrobble
  const calls = []

  api.scrobble = (params) => {
    calls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    await service.scrobbleTrackPlay(123.8, {
      sourceId: 456.2,
      listenedSeconds: 29.6,
    })

    assert.equal(calls.length, 1)
    assert.equal(calls[0].cookie, 'mock-cookie')
    assert.equal(calls[0].id, 123)
    assert.equal(calls[0].sourceid, 456)
    assert.equal(calls[0].time, 30)
    assert.ok(Number(calls[0].timestamp) > 0)
  } finally {
    api.scrobble = original
  }
})


test('normalizeConcertEvents extracts and sorts concert calendar entries', () => {
  const events = __testing.normalizeConcertEvents({
    data: {
      calendarEvents: [
        {
          id: 12,
          title: '??????',
          startTime: 1700000000000,
        },
        {
          eventId: 'tour-2',
          title: 'Artist B Tour',
          startTime: 1700200000000,
          cityName: 'Beijing',
          venueName: 'Live House',
          artists: [{ id: 2, name: 'Artist B' }],
          picUrl: 'cover-b',
        },
        {
          id: 'concertEvent_12345_1700100000000',
          resourceType: 'CONCERT',
          resourceId: '12345',
          title: 'Artist A ???',
          onlineTime: 1700100000000,
          city: 'Shanghai',
          venue: 'Arena',
          artists: ['Artist A'],
          targetUrl: 'orpheus://openurl?url=https%3A%2F%2Fexample.com%2Fa%3FconcertId%3D12345',
        },
      ],
    },
  }, {
    startTime: 1700000000000,
    endTime: 1700300000000,
  })

  assert.deepEqual(events.map((event) => event.eventId), ['concertEvent_12345_1700100000000', 'tour-2'])
  assert.equal(events[0].title, 'Artist A ???')
  assert.equal(events[0].city, 'Shanghai')
  assert.equal(events[0].venue, 'Arena')
  assert.deepEqual(events[0].artists, ['Artist A'])
  assert.equal(events[0].externalUrl, 'https://example.com/a?concertId=12345')
  assert.equal(events[0].concertId, 12345)
  assert.equal(events[1].coverUrl, 'cover-b')
})

test('normalizeConcertEvents keeps concert resource entries without keyword in title and nested venue objects', () => {
  const events = __testing.normalizeConcertEvents({
    data: {
      result: {
        modules: [
          {
            resources: [
              {
                id: 'calendar-plain-title',
                resourceType: 'CONCERT',
                resourceId: 7788,
                resource: {
                  title: 'Artist C 2026',
                  showStartTime: 1700700000000,
                  cityName: 'Shenzhen',
                  venue: { name: 'Bay Arena' },
                  artistInfoList: [{ artistId: 7, name: 'Artist C' }],
                  posterUrl: 'poster-c',
                },
              },
            ],
          },
        ],
      },
    },
  }, {
    startTime: 1700600000000,
    endTime: 1700800000000,
  })

  assert.equal(events.length, 1)
  assert.equal(events[0].concertId, 7788)
  assert.equal(events[0].title, 'Artist C 2026')
  assert.equal(events[0].city, 'Shenzhen')
  assert.equal(events[0].venue, 'Bay Arena')
  assert.deepEqual(events[0].artists, ['Artist C'])
  assert.equal(events[0].coverUrl, 'poster-c')
})

test('adds external ticket source search links to concert events', () => {
  const events = __testing.addTicketSourcesToConcertEvents([
    {
      eventId: 'one',
      title: 'Artist C 2026',
      city: 'Shenzhen',
      venue: 'Bay Arena',
      artists: ['Artist C'],
      startTime: 1700700000000,
    },
  ])

  assert.equal(events.length, 1)
  assert.ok(events[0].ticketSources.length >= 4)
  assert.ok(events[0].ticketSources.some((source) => source.id === 'damai' && source.url.includes('search.damai.cn')))
  assert.ok(events[0].ticketSources.some((source) => source.id === 'showstart' && source.url.includes('showstart.com')))
  assert.equal(events[0].ticketSourceCount, events[0].ticketSources.length)
})

test('filters concert events to library artists before display', () => {
  const events = [
    {
      eventId: 'favorite-id',
      title: '乱写标题',
      artists: [{ id: 5, name: '收藏歌手' }],
      startTime: 1700100000000,
    },
    {
      eventId: 'favorite-title',
      title: '收藏歌手 2026 巡演',
      artists: [],
      startTime: 1700200000000,
    },
    {
      eventId: 'noise',
      title: '完全不相关音乐节',
      artists: [{ id: 99, name: '路人歌手' }],
      startTime: 1700300000000,
    },
  ]

  const filtered = __testing.filterConcertEventsByArtists(events, {
    artistEntries: [{ id: 5, name: '收藏歌手' }],
  })

  assert.deepEqual(filtered.map((event) => event.eventId), ['favorite-id', 'favorite-title'])
})

test('placeholder artists like V.A. never match concert events and short latin names need exact match', () => {
  const events = [
    { eventId: 'festival', title: 'Nova Festival 2026', artists: [{ id: 0, name: 'Nova Twins' }] },
    { eventId: 'va-show', title: 'V.A. 群星演唱会', artists: [{ id: 0, name: '群星' }] },
    { eventId: 'eli', title: "Eli's Ladder 2026 中国巡演", artists: [{ id: 0, name: "Eli's Ladder" }] },
  ]

  assert.deepEqual(__testing.normalizeConcertFilterArtistEntries({ artists: ['V.A.', 'Various Artists', '群星'] }), [])
  assert.deepEqual(
    __testing.filterConcertEventsByArtists(events, { artists: ['V.A.', "eli's ladder", 'Eli'] }).map((event) => event.eventId),
    ['eli']
  )
  assert.deepEqual(__testing.filterConcertEventsByArtists(events, { artists: ['Eli'] }), [])
})

test('extracts showstart list data from minified nuxt payload with variable references', () => {
  const html = '<script>window.__NUXT__=(function(a,b,c,Y,Z){return {layout:"default",data:[{listData:[{id:308312,title:"椅子乐团 十周年巡演",isExclusive:c,performers:"椅子乐团\\u002FEli\'s Ladder",showTime:"2026\\u002F10\\u002F16 20:00",siteName:Z,cityName:Y}],timeOption:[{id:a,name:"今天"}]}]}}(1,2,false,"深圳","CH8-LIVEHOUSE"));</script>'

  const items = __testing.extractShowstartNuxtListData(html)

  assert.equal(items.length, 1)
  assert.equal(items[0].cityName, '深圳')
  assert.equal(items[0].siteName, 'CH8-LIVEHOUSE')
  const events = __testing.normalizeExternalTicketEvents(items, { id: 'showstart', name: '秀动', baseUrl: 'https://www.showstart.com' })
  assert.deepEqual(events[0].artists, ['椅子乐团', "Eli's Ladder"])
  assert.equal(__testing.filterConcertEventsByArtists(events, { artists: ["eli's ladder"] }).length, 1)
})

test('normalizes external ticket events and merges duplicates by event identity', () => {
  const ticketSource = {
    id: 'showstart',
    name: '秀动',
    baseUrl: 'https://www.showstart.com',
    keyword: '王子乐队',
  }
  const externalEvents = __testing.normalizeExternalTicketEvents([
    {
      activityId: 290154,
      title: '王子乐队“焕然亦新”演唱会',
      poster: 'poster-url',
      performers: '王子乐队',
      showTime: '2026/03/07 20:00',
      siteName: '亦花园剧场',
      cityName: '北京',
    },
  ], ticketSource)

  assert.equal(externalEvents.length, 1)
  assert.equal(externalEvents[0].source, 'showstart')
  assert.equal(externalEvents[0].city, '北京')
  assert.equal(externalEvents[0].venue, '亦花园剧场')
  assert.deepEqual(externalEvents[0].artists, ['王子乐队'])
  assert.equal(externalEvents[0].externalUrl, 'https://www.showstart.com/event/290154')

  const merged = __testing.mergeConcertEventLists([
    { ...externalEvents[0], externalUrl: 'https://www.showstart.com/event/290154' },
  ], [
    {
      ...externalEvents[0],
      eventId: 'duplicate',
      externalUrl: '',
      ticketSources: [{ id: 'damai', name: '大麦', url: 'https://search.damai.cn/search.html?keyword=x' }],
    },
  ])

  assert.equal(merged.length, 1)
  assert.equal(merged[0].ticketSources.length, 2)
})

test('getConcertEvents calls calendar and detail APIs then returns hydrated concert results', async () => {
  const originals = {
    calendar: api.calendar,
    api: api.api,
  }
  const calendarCalls = []
  const detailCalls = []

  api.calendar = (params) => {
    calendarCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        data: {
          calendarEvents: [
            {
              id: 'concertEvent_901_1700500000000',
              resourceType: 'CONCERT',
              resourceId: '901',
              title: 'Mock Livehouse Show?????',
              onlineTime: 1700500000000,
              tag: '??',
              imgUrl: 'calendar-cover',
              targetUrl: 'orpheus://openurl?url=https%3A%2F%2Fmusic.163.com%2Fstore%2Fconcert%2Fdetail%3FconcertId%3D901',
            },
          ],
        },
      },
    })
  }

  api.api = (params) => {
    detailCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        data: {
          id: 901,
          title: 'Mock Livehouse Show',
          startTime: 1700500000000,
          endTime: 1700507200000,
          city: 'Hangzhou',
          venue: 'MAO Livehouse',
          address: 'Mock Address',
          cover: 'detail-cover',
          artistInfoList: [{ artistId: 9, name: 'Mock Artist' }],
        },
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const events = await service.getConcertEvents({
      startTime: 1700400000000,
      endTime: 1700600000000,
    })

    assert.equal(calendarCalls.length, 1)
    assert.equal(calendarCalls[0].cookie, 'mock-cookie')
    assert.equal(calendarCalls[0].startTime, 1700400000000)
    assert.equal(calendarCalls[0].endTime, 1700600000000)
    assert.equal(detailCalls.length, 1)
    assert.equal(detailCalls[0].uri, '/api/concert/detail/v3')
    assert.deepEqual(detailCalls[0].data, { concertId: 901 })
    assert.equal(events.length, 1)
    assert.equal(events[0].concertId, 901)
    assert.equal(events[0].title, 'Mock Livehouse Show')
    assert.equal(events[0].city, 'Hangzhou')
    assert.equal(events[0].venue, 'MAO Livehouse')
    assert.equal(events[0].startTime, 1700500000000)
    assert.deepEqual(events[0].artists, ['Mock Artist'])
    assert.equal(events[0].coverUrl, 'detail-cover')
    assert.equal(events[0].externalUrl, 'https://music.163.com/store/concert/detail?concertId=901')
  } finally {
    api.calendar = originals.calendar
    api.api = originals.api
  }
})

test('searchExplorePlaylists treats empty search result object as no playlists', async () => {
  const originalSearch = api.search
  const calls = []

  api.search = (params) => {
    calls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        result: {},
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const playlists = await service.getExplorePlaylists('Jay concert', {
      limit: 10,
    })

    assert.equal(calls.length, 1)
    assert.equal(calls[0].type, 1000)
    assert.deepEqual(playlists, [])
  } finally {
    api.search = originalSearch
  }
})

test('artist explore search ignores non-array query payloads from search and simi playlist APIs', async () => {
  const originals = {
    artist_songs: api.artist_songs,
    search: api.search,
    simi_playlist: api.simi_playlist,
  }
  const searchCalls = []
  const simiPlaylistCalls = []

  api.artist_songs = () => Promise.resolve({
    body: {
      code: 200,
      songs: [
        {
          id: 9002,
          name: 'Song 9002',
          ar: [{ id: 9, name: 'Artist 9' }],
          al: { id: 99002, name: 'Album 9002', picUrl: 'cover-9002' },
          dt: 180000,
        },
      ],
    },
  })

  api.simi_playlist = (params) => {
    simiPlaylistCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        playlists: {},
      },
    })
  }

  api.search = (params) => {
    searchCalls.push({ ...params })
    return Promise.resolve({
      body: {
        code: 200,
        result: {},
      },
    })
  }

  try {
    const service = new NeteaseService('mock-cookie')
    const playlists = await service.getExplorePlaylists('Artist 9', {
      artistRef: 9,
      artistName: 'Artist 9',
      seedTrackId: 9001,
      limit: 10,
    })

    assert.deepEqual(simiPlaylistCalls.map((call) => Number(call.id || 0)), [9001, 9002])
    assert.equal(searchCalls.length, 1)
    assert.deepEqual(playlists, [])
  } finally {
    api.artist_songs = originals.artist_songs
    api.search = originals.search
    api.simi_playlist = originals.simi_playlist
  }
})
