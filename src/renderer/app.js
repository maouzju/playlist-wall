const WALL_MIN_CARD_WIDTH = 188
const WALL_MAX_COLUMNS = 7
const WALL_GAP = 6
const WALL_ROW_HEIGHT = 22
const WALL_ROW_OVERSCAN = 12
const WALL_ROW_WINDOW_STEP = 6
const LIKED_PLAYLIST_LAYOUT_TRACK_ESTIMATE_LIMIT = 48
const PLAYLIST_HEADER_HEIGHT = 40
const PLAYLIST_FOOTER_HEIGHT = 0
const PLAYLIST_PLACEHOLDER_HEIGHT = 34
const PLAYLIST_RECOMMENDATION_HEIGHT = 114
const WALL_OVERSCAN_PX = 480
const SEARCH_DEBOUNCE_MS = 120
const PREVIEW_DURATION_GAP_MS = 4000
const ALBUM_HOVER_DELAY_MS = 200
const ALBUM_HOVER_ROW_GAP = 8
const ALBUM_HOVER_PADDING = 8
const THEME_STORAGE_KEY = 'playlist-wall-theme'
const SETTINGS_STORAGE_KEY = 'playlist-wall-settings'
const SESSION_LAYOUT_STORAGE_KEY = 'playlist-wall-session-layout'
const GALAXY_STORAGE_KEY = 'playlist-wall-galaxy-layout'
const GALAXY_PREFS_KEY = 'playlist-wall-galaxy-prefs'
const GALAXY_SOURCE_KEYS = ['owned', 'subscribed', 'spotify', 'guests']

// 星图显示哪些来源的歌单、要不要随机漫游：记在本机，下次打开还是这样
function loadGalaxyPrefs() {
  const sources = Object.fromEntries(GALAXY_SOURCE_KEYS.map((key) => [key, true]))
  const roam = false
  try {
    const stored = JSON.parse(window.localStorage.getItem(GALAXY_PREFS_KEY) || 'null')
    if (stored && typeof stored === 'object') {
      for (const key of GALAXY_SOURCE_KEYS) {
        if (stored.sources && stored.sources[key] === false) sources[key] = false
      }
      // 漫游不记：每次启动都是关的，免得忘了开着、歌莫名其妙跳歌单
    }
  } catch {}
  return { sources, roam }
}
const GALAXY_REFRESH_DELAY_MS = 400
const GALAXY_ROUTE_STOPS = 6
// 星图上最多放几颗未知星球（推荐来的、还没收藏的歌单）
const GALAXY_GUEST_LIMIT = 12
// 一颗星球上最多几首歌长成地貌；至少听过这么多遍才算常听
const GALAXY_LANDMARK_LIMIT = 5
const GALAXY_LANDMARK_MIN_PLAYS = 3
const GALAXY_GUEST_RETRY_MS = 60000
// 卫星（相似推荐）一张一张慢慢要，不一口气把所有歌单都请求一遍
const GALAXY_MOON_PUMP_MS = 1500
const PATCH_COALESCE_MS = 300
const PATCH_PLAYBACK_DEFER_MS = 1200
const RECOMMENDATION_COUNT = 4
const RECOMMENDATION_FETCH_COUNT = Math.max(RECOMMENDATION_COUNT * 3, 12)
const RECOMMENDATION_CONCURRENCY = 2
const QR_LOGIN_POLL_MS = 1400
// 多实例/多窗口场景下，另一处创建歌单后需要尽快反映到当前窗口。
// 原先 90 秒轮询会让用户误以为歌单没有同步；将轮询缩短到 15 秒，
// 同时把最小间隔降到 5 秒，避免后台刷新请求堆积。
const LIBRARY_AUTO_REFRESH_INTERVAL_MS = 15 * 1000
const LIBRARY_AUTO_REFRESH_MIN_INTERVAL_MS = 5 * 1000
const LIBRARY_AUTO_REFRESH_FORCE_REASONS = new Set(['manual', 'queued'])
const PLAYLIST_UNDO_NOTICE_MS = 20000
const PLAYLIST_DRAG_CLICK_SUPPRESS_MS = 280
const TRACK_POINTER_DRAG_THRESHOLD_PX = 8
const TRACK_POINTER_DRAG_CLICK_SUPPRESS_MS = 280
const CONTEXT_MENU_SCROLL_GUARD_MS = 150
const TRACK_FOCUS_FLASH_MS = 1800
const PLAYLIST_FOCUS_FLASH_MS = 2400
const UI_SCALE_MIN = 80
const UI_SCALE_MAX = 125
const UI_SCALE_STEP = 5
const UI_SCALE_DEFAULT = 100
const LIKED_PLAYLIST_DISPLAY_MODE_ALL = 'all'
const LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED = 'uncollected'
const LIKED_PLAYLIST_DISPLAY_MODE_HIDDEN = 'hidden'
const AUDIO_QUALITY_BEST = 'best'
const AUDIO_QUALITY_LOSSLESS = 'lossless'
const AUDIO_QUALITY_EXHIGH = 'exhigh'
const AUDIO_QUALITY_STANDARD = 'standard'
const ARTIST_TRACK_DISPLAY_LIMIT_MIN = 20
const ARTIST_TRACK_DISPLAY_LIMIT_MAX = 1000
const ARTIST_TRACK_DISPLAY_LIMIT_DEFAULT = 100
const ARTIST_TRACK_HYDRATION_CONCURRENCY = 2
const ARTIST_SILENT_PRELOAD_LIMIT = 12
const ARTIST_PLAYLIST_ID_OFFSET = 1000000000000
const ARTIST_SUMMARY_TRACK_COUNT_MIN = 3
const ARTIST_SUMMARY_TRACK_COUNT_MAX = 20
const AUDIO_SOURCE_WAIT_TIMEOUT_MS = 4000
const PLAYBACK_RESOLVE_TIMEOUT_MS = 10000
const AUDIO_QUALITY_SWITCH_DEBOUNCE_MS = 180
const PLAY_RECORD_MIN_SECONDS = 30
const PLAY_RECORD_MIN_PROGRESS_RATIO = 0.5
const PLAY_RECORD_PAUSE_DEFER_MS = 250
const PLAYBACK_STATS_UI_REFRESH_DEFER_MS = 800
const ARTIST_PRELOAD_IDLE_DELAY_MS = 350
const ARTIST_PRELOAD_PLAYING_DELAY_MS = 1600
const BACKGROUND_UI_DEFER_MS = 1200
const BACKGROUND_UI_RESUME_FLUSH_MS = 120
const LYRICS_TIME_PUSH_INTERVAL_MS = 250
const WINDOW_RESUME_INTERACTION_GRACE_MS = 3000
const WINDOW_FOCUS_REFRESH_DELAY_MS = 4500
const USER_INTERACTION_BACKGROUND_GRACE_MS = 900
const AUDIO_QUALITY_REFRESH_REASON_SETTINGS = 'settings'
const AUDIO_QUALITY_REFRESH_REASON_NETWORK = 'network'
const VOLUME_ASSIST_TARGET_APP = 'app'
const VOLUME_ASSIST_TARGET_SYSTEM = 'system'
const VOLUME_ASSIST_DEFAULT_HOTKEY = 'Alt'
const VOLUME_ASSIST_STEP = 0.2
const VOLUME_ASSIST_SYSTEM_THROTTLE_MS = 80
const CONCERT_ARTIST_TITLE_MATCH_MIN_LENGTH = 2
const CONCERT_ARTIST_FILTER_LIMIT = 80
const QUICK_ADD_SEARCH_LIMIT = 10
const COMMENTS_PAGE_SIZE = 20
const REMOTE_LIBRARY_PUBLISH_DELAY_MS = 500
// 远控只需要近实时进度；过短的间隔会在大歌单上频繁序列化队列，拖慢主界面。
const REMOTE_PLAYBACK_PUBLISH_INTERVAL_MS = 750

function optimizeCoverUrl(value, size = 240) {
  const raw = String(value || '').trim()
  if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return raw
  try {
    const url = new URL(raw)
    if (/\.music\.126\.net$/i.test(url.hostname)) {
      const edge = Math.max(48, Math.min(1024, Math.round(Number(size) || 240)))
      url.searchParams.set('param', `${edge}y${edge}`)
      return url.toString()
    }
  } catch {}
  return raw
}

const TEXT = {
  tabOwned: '\u81ea\u5df1\u521b\u5efa',
  tabSpotify: 'Spotify 歌单',
  tabSubscribed: '\u6536\u85cf\u8ba2\u9605',
  tabExplore: '\u63a2\u7d22\u6b4c\u5355',
  tabArtists: '\u827a\u4eba\u6b4c\u5355',
  tabConcerts: '\u6f14\u51fa',
  loadingFailed: '\u52a0\u8f7d\u5931\u8d25\uff1a',
  initFailed: '\u521d\u59cb\u5316\u5931\u8d25',
  loadingDefault: '\u6b63\u5728\u521d\u59cb\u5316...',
  noPlaylists: '\u6ca1\u6709\u52a0\u8f7d\u5230\u6b4c\u5355\uff0c\u8bf7\u68c0\u67e5\u767b\u5f55\u6001\u6216\u7f13\u5b58\u3002',
  noMatch: '\u5f53\u524d\u641c\u7d22\u6ca1\u6709\u547d\u4e2d\u4efb\u4f55\u6b4c\u5355',
  emptyTab: '\u5f53\u524d\u5206\u533a\u8fd8\u6ca1\u6709\u6b4c\u5355',
  emptySpotify: '还没有读取到 Spotify 歌单',
  emptyExplore: '\u8fd8\u6ca1\u52a0\u8f7d\u5230\u53ef\u63a2\u7d22\u7684\u6b4c\u5355',
  emptyArtists: '\u8fd8\u6ca1\u751f\u6210\u827a\u4eba\u6b4c\u5355',
  emptyConcerts: '\u8fd8\u6ca1\u6709\u8bfb\u5230\u6f14\u51fa\u4fe1\u606f',
  loadingConcerts: '\u6b63\u5728\u52a0\u8f7d\u6f14\u51fa\u65e5\u5386...',
  concertsFailed: '\u52a0\u8f7d\u6f14\u51fa\u65e5\u5386\u5931\u8d25',
  openConcertDetail: '\u6253\u5f00\u6f14\u51fa\u8be6\u60c5',
  openConcertDetailFailed: '\u6253\u5f00\u6f14\u51fa\u8be6\u60c5\u5931\u8d25',
  concertTicketSourcesLabel: '\u7968\u52a1\u6765\u6e90',
  concertSourceFallback: '\u6f14\u51fa\u6765\u6e90',
  searchConcertsPlaceholder: '\u641c\u7d22\u6f14\u51fa\u3001\u827a\u4eba\u3001\u57ce\u5e02\u6216\u573a\u9986',
  concertsFeatureDisabled: '\u6f14\u51fa\u529f\u80fd\u9ed8\u8ba4\u5173\u95ed\uff0c\u8bf7\u5728\u8bbe\u7f6e\u91cc\u5f00\u542f\u3002',
  concertRelatedSongsLabel: '\u76f8\u5173\u6b4c\u66f2',
  loadingExplore: '\u6b63\u5728\u52a0\u8f7d\u63a2\u7d22\u6b4c\u5355...',
  loadingExploreSearch: '\u6b63\u5728\u641c\u7d22\u793e\u533a\u6b4c\u5355...',
  exploreFailed: '\u52a0\u8f7d\u63a2\u7d22\u6b4c\u5355\u5931\u8d25',
  subscribePlaylist: '\u6536\u85cf\u6b4c\u5355',
  subscribedPlaylist: '\u5df2\u6536\u85cf',
  subscribePlaylistDone: '\u5df2\u6536\u85cf\u6b4c\u5355',
  subscribePlaylistFailed: '\u6536\u85cf\u6b4c\u5355\u5931\u8d25',
  searchExplorePlaceholder: '\u641c\u7d22\u793e\u533a\u6b4c\u5355',
  searchSpotifyPlaceholder: '搜索 Spotify 歌单、歌曲、专辑、歌手',
  searchArtistsPlaceholder: '\u641c\u7d22\u827a\u4eba\u6216\u6b4c\u66f2',
  searchLibraryPlaceholder: '\u641c\u7d22\u6b4c\u5355\u3001\u6b4c\u66f2\u3001\u4e13\u8f91\u3001\u6b4c\u624b',
  collapsePlaylist: '\u538b\u7f29\u6b4c\u5355',
  expandPlaylist: '\u5c55\u5f00\u6b4c\u5355',
  expandArtistTracks: '\u6269\u5927',
  shrinkArtistTracks: '\u7f29\u5c0f',
  emptyPlaylist: '\u8fd9\u5f20\u6b4c\u5355\u6682\u65f6\u6ca1\u6709\u53ef\u5c55\u5f00\u7684\u66f2\u76ee\u3002',
  hydratingPlaylist: '\u6b63\u5728\u7ee7\u7eed\u5c55\u5f00\u8fd9\u5f20\u6b4c\u5355...',
  unavailableTrack: '\u8fd9\u9996\u6b4c\u73b0\u5728\u64ad\u4e0d\u4e86\uff0c\u8bd5\u8bd5\u4e0b\u4e00\u9996\u3002',
  noPlayableUrl: '\u8fd9\u9996\u6b4c\u6ca1\u6709\u53ef\u64ad\u653e\u94fe\u63a5\u3002',
  playbackFailed: '\u64ad\u653e\u5931\u8d25',
  playbackResolveTimeout: '\u89e3\u6790\u8d85\u65f6\uff0c\u8bf7\u91cd\u8bd5',
  notPlaying: '\u8fd8\u6ca1\u5f00\u59cb\u64ad\u653e',
  pickTrack: '\u70b9\u4efb\u610f\u4e00\u9996\u6b4c\u5f00\u59cb',
  resolving: '\u6b63\u5728\u89e3\u6790\uff1a',
  previewTrack: '\u5f53\u524d\u662f\u8bd5\u542c\u7248',
  noCurrentTrack: '\u8fd8\u6ca1\u6709\u6b63\u5728\u64ad\u653e\u7684\u6b4c',
  locateFailed: '\u6ca1\u627e\u5230\u5f53\u524d\u64ad\u653e\u4f4d\u7f6e',
  switchedDark: '\u5df2\u5207\u6362\u5230\u9ed1\u5e95',
  switchedLight: '\u5df2\u5207\u6362\u5230\u767d\u5e95',
  locatedCurrent: '\u5df2\u5b9a\u4f4d\u5230\u5f53\u524d\u64ad\u653e',
  settings: '\u8bbe\u7f6e',
  settingsTitle: '\u754c\u9762\u8bbe\u7f6e',
  playlistRecommendations: '\u6b4c\u5355\u63a8\u8350\u97f3\u4e50',
  playlistRecommendationsHint: '\u6253\u5f00\u540e\uff0c\u6bcf\u5f20\u6b4c\u5355\u5e95\u90e8\u4f1a\u6309\u8fd9\u5f20\u6b4c\u5355\u7684\u98ce\u683c\u8865\u4e00\u7ec4\u76f8\u4f3c\u6b4c\u66f2\u3002',
  recommendationsTitle: '\u76f8\u4f3c\u63a8\u8350',
  recommendationsLoading: '\u6b63\u5728\u52a0\u8f7d\u63a8\u8350...',
  recommendationsEmpty: '\u6682\u65f6\u6ca1\u6709\u63a8\u8350',
  recommendationsFailed: '\u63a8\u8350\u52a0\u8f7d\u5931\u8d25',
  addToPlaylist: '\u52a0\u5165',
  addedToPlaylist: '\u5df2\u6536',
  addToPlaylistDone: '\u5df2\u52a0\u5165\u6b4c\u5355',
  addToPlaylistFailed: '\u52a0\u5165\u6b4c\u5355\u5931\u8d25',
  quickAddEmptyClipboard: '\u526a\u5207\u677f\u91cc\u6ca1\u6709\u53ef\u641c\u7d22\u7684\u6587\u5b57',
  quickAddClipboardReadFailed: '\u8bfb\u53d6\u526a\u5207\u677f\u5931\u8d25',
  quickAddSearchLoading: '\u6b63\u5728\u641c\u7d22...',
  quickAddSearchEmpty: '\u6ca1\u641c\u5230\u76f8\u8fd1\u7684\u6b4c',
  quickAddSearchFailed: '\u641c\u7d22\u6b4c\u66f2\u5931\u8d25',
  quickAddNoTargetPlaylist: '\u6682\u65f6\u6ca1\u6709\u53ef\u6dfb\u52a0\u7684\u81ea\u5efa\u6b4c\u5355',
  removeFromPlaylist: '\u79fb\u51fa\u6b4c\u5355',
  removeFromPlaylistDone: '\u5df2\u4ece\u6b4c\u5355\u79fb\u51fa',
  removeFromPlaylistFailed: '\u79fb\u51fa\u6b4c\u5355\u5931\u8d25',
  createOwnedPlaylist: '\u65b0\u5efa\u6b4c\u5355',
  createOwnedPlaylistDone: '\u5df2\u65b0\u5efa\u6b4c\u5355',
  createOwnedPlaylistFailed: '\u65b0\u5efa\u6b4c\u5355\u5931\u8d25',
  editOwnedPlaylist: '\u7f16\u8f91\u6b4c\u5355',
  updateOwnedPlaylistDone: '\u5df2\u66f4\u65b0\u6b4c\u5355',
  updateOwnedPlaylistFailed: '\u7f16\u8f91\u6b4c\u5355\u5931\u8d25',
  deleteOwnedPlaylist: '\u5220\u9664\u81ea\u5efa\u6b4c\u5355',
  deleteOwnedPlaylistDone: '\u5df2\u5220\u9664\u6b4c\u5355',
  deleteOwnedPlaylistFailed: '\u5220\u9664\u81ea\u5efa\u6b4c\u5355\u5931\u8d25',
  playlistEditorCreateTitle: '\u65b0\u5efa\u6b4c\u5355',
  playlistEditorEditTitle: '\u7f16\u8f91\u6b4c\u5355',
  playlistEditorName: '\u6b4c\u5355\u540d',
  playlistEditorNamePlaceholder: '\u7ed9\u8fd9\u5f20\u6b4c\u5355\u8d77\u4e2a\u540d\u5b57',
  playlistEditorDescription: '\u7b80\u4ecb',
  playlistEditorDescriptionPlaceholder: '\u53ef\u4ee5\u5199\u8fd9\u5f20\u6b4c\u5355\u7684\u6c14\u8d28\u3001\u573a\u666f\u6216\u5907\u6ce8',
  playlistEditorCover: '\u5c01\u9762',
  playlistEditorChooseCover: '\u9009\u62e9\u56fe\u7247',
  playlistEditorResetCover: '\u6062\u590d\u5f53\u524d',
  playlistEditorNoCover: '\u672a\u9009\u62e9',
  playlistEditorCancel: '\u53d6\u6d88',
  playlistEditorSaveCreate: '\u521b\u5efa',
  playlistEditorSaveUpdate: '\u4fdd\u5b58',
  playlistEditorDeleteConfirm: '\u786e\u5b9a\u5220\u9664\u8fd9\u5f20\u81ea\u5efa\u6b4c\u5355\uff1f',
  playlistEditorPickCoverFailed: '\u8fd9\u5f20\u56fe\u7247\u6682\u65f6\u7528\u4e0d\u4e86\uff0c\u8bf7\u6362\u4e00\u5f20\u8bd5\u8bd5',
  playlistEditorNameRequired: '\u8bf7\u5148\u8f93\u5165\u6b4c\u5355\u540d',
  removeSubscribedPlaylist: '\u5220\u9664\u6b4c\u5355',
  removeSubscribedPlaylistFailed: '\u5220\u9664\u6536\u85cf\u6b4c\u5355\u5931\u8d25',
  restoreSubscribedPlaylist: '\u64a4\u9500',
  restoreSubscribedPlaylistBusy: '\u64a4\u9500\u4e2d...',
  restoreSubscribedPlaylistFailed: '\u64a4\u9500\u5220\u9664\u6b4c\u5355\u5931\u8d25',
  playlistUndoPrompt: '\u662f\u5426\u64a4\u9500\uff1f',
  playlistUndoPending: '\u8bf7\u5148\u5904\u7406\u5f53\u524d\u7684\u64a4\u9500\u63d0\u793a',
  close: '\u5173\u95ed',
  clearSearch: '\u6e05\u7a7a\u641c\u7d22',
  moveToPlaylistDone: '\u5df2\u79fb\u52a8\u5230\u6b4c\u5355',
  copyToPlaylistDone: '\u5df2\u52a0\u5165\u5230\u6b4c\u5355',
  moveToPlaylistFailed: '\u79fb\u52a8\u5230\u6b4c\u5355\u5931\u8d25',
  pinToTop: '\u7f6e\u9876',
  goToArtistPlaylist: '\u8f6c\u5230\u827a\u4eba\u6b4c\u5355',
  goToArtistPlaylistDone: '\u5df2\u8df3\u8f6c\u5230\u827a\u4eba\u6b4c\u5355',
  goToArtistPlaylistFailed: '\u6ca1\u627e\u5230\u5bf9\u5e94\u7684\u827a\u4eba\u6b4c\u5355',
  searchArtistCommunityPlaylists: '\u641c\u7d22\u5305\u542b\u672c\u827a\u4eba\u6b4c\u66f2\u7684\u6b4c\u5355',
  searchArtistCommunityPlaylistsFailed: '\u672a\u627e\u5230\u53ef\u7528\u4e8e\u641c\u7d22\u7684\u827a\u4eba',
  sendToAiSimilarSongs: '\u53d1\u9001\u7ed9 AI \u63a8\u8350\u76f8\u4f3c\u6b4c\u66f2',
  sendToAiSimilarSongsFailed: '\u53d1\u9001\u7ed9 AI \u5931\u8d25',
  reorderPlaylistDone: '\u5df2\u540c\u6b65\u6b4c\u5355\u987a\u5e8f',
  reorderPlaylistFailed: '\u8c03\u6574\u6b4c\u5355\u987a\u5e8f\u5931\u8d25',
  noMoveTarget: '\u6682\u65f6\u6ca1\u6709\u66f4\u5408\u9002\u7684\u6b4c\u5355',
  play: '\u64ad\u653e',
  pause: '\u6682\u505c',
  prev: '\u4e0a\u4e00\u9996',
  next: '\u4e0b\u4e00\u9996',
  shuffleOn: '\u968f\u673a \u5f00',
  shuffleOff: '\u968f\u673a \u5173',
  repeatAll: '\u5faa\u73af \u5168\u90e8',
  repeatOne: '\u5faa\u73af \u5355\u66f2',
  repeatOff: '\u5faa\u73af \u5173\u95ed',
  lyricsButton: '\u684c\u9762\u6b4c\u8bcd',
  lyricsButtonMore: '\u684c\u9762\u6b4c\u8bcd\uff08\u53f3\u952e\u66f4\u591a\u9009\u9879\uff09',
  nowPlaying: '\u5728\u64ad',
  authLoadingQr: '\u6b63\u5728\u751f\u6210\u767b\u5f55\u4e8c\u7ef4\u7801...',
  authWaiting: '\u8bf7\u4f7f\u7528\u7f51\u6613\u4e91\u97f3\u4e50\u626b\u7801\u767b\u5f55\u3002',
  authConfirm: '\u5df2\u626b\u7801\uff0c\u8bf7\u5728\u624b\u673a\u4e0a\u786e\u8ba4\u767b\u5f55\u3002',
  authExpired: '\u4e8c\u7ef4\u7801\u5df2\u8fc7\u671f\uff0c\u8bf7\u5237\u65b0\u540e\u91cd\u8bd5\u3002',
  authLoggedIn: '\u767b\u5f55\u6210\u529f\uff0c\u6b63\u5728\u8f7d\u5165\u6b4c\u5355...',
  authFailed: '\u4e8c\u7ef4\u7801\u767b\u5f55\u5931\u8d25\uff1a',
  loginSuccess: '\u767b\u5f55\u6210\u529f',
  plaintextSessionWarning: '\u5f53\u524d\u7cfb\u7edf\u4e0d\u652f\u6301\u5b89\u5168\u5b58\u50a8\uff0c\u767b\u5f55\u6001 cookie \u4f1a\u4ee5\u660e\u6587\u4fdd\u5b58\u5728 userData/session.json \u3002',
  logout: '\u9000\u51fa\u767b\u5f55',
  logoutDone: '\u5df2\u9000\u51fa\u5f53\u524d\u8d26\u53f7',
  logoutFailed: '\u9000\u51fa\u767b\u5f55\u5931\u8d25',
  spotifyImportConnectFailed: 'Spotify 导入失败：',
  spotifyImportConnected: '已接入 Spotify 歌单',
  spotifyImportLoginWindowOpened: '请在弹出的 Spotify 窗口里完成登录',
  spotifyImportCleared: '已清除 Spotify 导入',
  spotifyImportReadonlyTrack: '这批 Spotify 歌单当前只做整理，不在这里站内播放',
  spotifyPlaybackResolving: '正在匹配网易云音源...',
  spotifyPlaybackUnmatched: '这首歌还没匹配到网易云可播放版本',
  spotifyOpenPlaylist: '\u5728 Spotify \u4e2d\u6253\u5f00\u6b4c\u5355',
  spotifyOpenTrack: '\u5728 Spotify \u4e2d\u6253\u5f00\u6b4c\u66f2',
  spotifyOpenFailed: '\u6253\u5f00 Spotify \u94fe\u63a5\u5931\u8d25',
  spotifyImportStatusDisconnected: '未连接',
  spotifyImportStatusConnected: '已连接 Spotify：',
  spotifyImportLoading: '正在读取 Spotify 歌单...',
  spotifyImportPlaintextWarning: '当前系统不支持安全存储，Spotify sp_dc 会以明文保存在 userData/spotify-session.json 。',
  spotifySyncToNeteaseDone: '已把 Spotify 歌单增量合并进网易云',
  spotifySyncToSpotifyDone: '已把网易云歌单增量合并进 Spotify',
  spotifySyncFailed: 'Spotify 双向同步失败',
  exploreRequiresNetease: '探索和站内播放仍需要网易云登录',
  appUpdateChecking: '正在检查 GitHub 新版本...',
  appUpdateLatest: '当前已经是最新版本',
  appUpdateAvailable: '发现新版本',
  appUpdateCheckFailed: '检查更新失败',
  appUpdateCheckButton: '检查更新',
  appUpdateCheckBusy: '检查中...',
  appUpdateInstallButton: '一键更新',
  appUpdateDownloadButton: '前往下载',
  appUpdateInstallBusy: '下载并更新中...',
  appUpdateRestarting: '更新包已准备完成，应用即将重启',
  appUpdateInstallFailed: '启动更新失败',
  appUpdateOpenFailed: '打开更新链接失败',
  volumeAssistRecording: '请按下要设置的热键',
  volumeAssistShortcutSuffix: ' + 鼠标滚轮',
  volumeAssistAppAdjusted: '本软件音量',
  volumeAssistSystemUnsupported: '系统音量调节当前只支持桌面版 Windows。',
  volumeAssistSystemFailed: '系统音量调节失败',
}

TEXT.spotifyImportLoginWindowOpened = '已打开 Spotify 登录窗口，请在窗口里完成登录'
TEXT.spotifyImportPlaintextWarning = '当前系统不支持安全存储，Spotify 登录凭据会以明文保存在 userData/spotify-session.json 。'

TEXT.playlistSnapshotInfoFailed = '\u8bfb\u53d6\u6b4c\u5355\u5feb\u7167\u4fe1\u606f\u5931\u8d25'
TEXT.playlistSnapshotOpenFailed = '\u6253\u5f00\u6b4c\u5355\u5feb\u7167\u76ee\u5f55\u5931\u8d25'
TEXT.playlistSnapshotRestoreFailed = '\u6062\u590d\u6b4c\u5355\u5feb\u7167\u5931\u8d25'
TEXT.playlistSnapshotRestoreBusy = '\u6b63\u5728\u6062\u590d\uff0c\u8bf7\u4e0d\u8981\u5173\u95ed\u8f6f\u4ef6...'
TEXT.playlistSnapshotRestoreDone = '\u6b4c\u5355\u5feb\u7167\u6062\u590d\u5b8c\u6210'
TEXT.playlistSnapshotRestorePartial = '\u5feb\u7167\u5df2\u90e8\u5206\u6062\u590d'

const state = {
  account: null,
  playlists: [],
  spotifyPlaylists: [],
  explorePlaylists: [],
  artistPlaylists: [],
  concertEvents: [],
  concertPlaylists: [],
  playlistMap: new Map(),
  recommendations: new Map(),
  activeTab: 'owned',
  visiblePlaylists: [],
  search: '',
  directSongSearch: {
    open: false,
    query: '',
    tracks: [],
    status: 'idle',
    message: '输入关键词后点击“直接查找歌曲”',
  },
  ai: {
    enabled: false,
    provider: 'claude',
    cliPath: '',
    model: '',
    ollamaModel: 'qwen2.5:7b',
    playlistCount: 30,
    permissions: { generate: true, modify: false, delete: false },
    playlistAssignments: {},
    playlistAssignmentsAnalyzedAt: 0,
  },
  aiAssignment: {
    busy: false,
    sessionId: '',
    batches: [],
    batchIndex: 0,
    assignments: {},
    totalTracks: 0,
  },
  aiChat: {
    open: false,
    busy: false,
    sessionId: '',
    messages: [],
    streamingId: 0,
    runningSince: 0,
    lastActivityAt: 0,
    phaseText: '',
    tickTimer: null,
  },
  exploreLoaded: false,
  exploreLoading: false,
  exploreQuery: '',
  exploreArtistSearchRef: '',
  exploreArtistFilterKey: '',
  exploreError: '',
  concertsLoaded: false,
  concertsLoading: false,
  concertsError: '',
  concertCityFilter: '',
  queue: [],
  queueMode: '',
  queuePlaylistId: null,
  queueContextLabel: '',
  queueIndex: -1,
  currentTrackId: null,
  isPlaying: false,
  isResolving: false,
  isPreview: false,
  shuffle: false,
  shuffleOrder: [],
  shufflePos: -1,
  shuffleOrderQueue: null,
  repeat: 'all',
  playToken: 0,
  playIntentToken: 0,
  playRecord: null,
  lyrics: {
    windowOpen: false,
    lastPushedTrackId: null,
    fetchToken: 0,
  },
  comments: {
    open: false,
    trackId: 0,
    sortType: 99,
    pageNo: 1,
    cursor: '',
    comments: [],
    totalCount: 0,
    hasMore: false,
    loading: false,
    loadingMore: false,
    sending: false,
    error: '',
    requestToken: 0,
    countRequestToken: 0,
    countTrackId: 0,
    countByTrackId: new Map(),
    replyingTo: null,
    pendingLikes: new Set(),
    repliesByCommentId: new Map(),
  },
  theme: loadStoredTheme(),
  settings: loadStoredSettings(),
  uiSession: loadUiSessionState(),
  layout: { columns: 1 },
  galaxy: { open: false, guestPlaylists: [], ...loadGalaxyPrefs() },
  localPlayCounts: new Map(),
  cloudPlayCounts: new Map(),
  combinedPlayCounts: new Map(),
  trackPlayTiers: new Map(),
  artistPlaylistSets: new Map(),
  artistPlaylistEntriesByKey: new Map(),
  artistPlaylistIdByKey: new Map(),
  artistRemoteTracksByKey: new Map(),
  totalOwnedPlaylistCount: 0,
  currentPlaybackRequestedQuality: '',
  currentPlaybackResolvedLevel: '',
  tabScrollPositions: {
    owned: 0,
    spotify: 0,
    subscribed: 0,
    explore: 0,
    artists: 0,
    concerts: 0,
  },
  neteaseAuthenticated: false,
  spotifyImport: {
    connected: false,
    account: null,
    storageMode: '',
    updatedAt: '',
    busy: false,
  },
  spotifySync: {
    busy: false,
  },
  cacheDirectory: {
    cacheDirectory: '',
    customCacheDirectory: '',
    defaultCacheDirectory: '',
    usesDefault: true,
    busy: false,
    error: '',
  },
  playlistSnapshot: {
    directory: '',
    count: 0,
    latestFilePath: '',
    latestFileName: '',
    latestModifiedAt: '',
    busy: false,
    error: '',
    status: '',
  },
  appUpdate: {
    busy: false,
    action: '',
    checked: false,
    currentVersion: '',
    latestVersion: '',
    releaseName: '',
    releaseUrl: '',
    assetName: '',
    downloadUrl: '',
    publishedAt: '',
    updateAvailable: false,
    installSupported: false,
    installMessage: '',
    error: '',
    errorStage: '',
  },
  remoteControl: {
    running: false,
    busy: false,
    action: '',
    clientCount: 0,
    lanAvailable: true,
    url: '',
    qrImage: '',
    error: '',
  },
  volumeAssist: {
    recording: false,
    lastSystemAdjustAt: 0,
    pressedKeys: new Set(),
  },
}

const refs = {}
const appBridge = resolveBridge()
const renderRuntime = {
  wallRenderToken: 0,
  wallRenderFrame: 0,
  wallViewportFrame: 0,
  searchTimer: 0,
  directSongSearchToken: 0,
  directSongDragState: null,
  patchFlushTimer: 0,
  patchDeferredForPlayback: false,
  wallColumns: [],
  wallNodeMaps: [],
  wallPlacementsByColumn: [],
  wallTrackAnchors: new Map(),
  wallRenderedKeys: [],
  concertRequestToken: 0,
  concertRequestPromise: null,
  renderedPlaylistIds: new Set(),
  pendingTabScrollRestore: null,
  pendingPlaylistPatches: [],
  pendingPatchDone: false,
  recommendationSessionId: 0,
  recommendationGlobalError: '',
  recommendationQueue: [],
  recommendationInFlight: 0,
  recommendationPrimePending: false,
  expandedArtistTrackKeys: new Set(),
  artistHydrationSessionId: 0,
  artistHydrationQueue: [],
  artistHydrationInFlight: 0,
  artistHydrationRerenderPending: false,
  artistSilentPreloadTimer: 0,
  renderedTrackKey: '',
  renderedRecommendationKey: '',
  renderedPlaylistId: null,
  progressUiFrame: 0,
  progressUiLastSecond: -1,
  progressUiLastTotalSecond: -1,
  progressUserSeeking: false,
  pendingSeekSeconds: null,
  playRecordPauseTimer: 0,
  playbackStatsUiRefreshTimer: 0,
  backgroundUiDirty: false,
  backgroundUiResumeTimer: 0,
  foregroundedAt: 0,
  focusRefreshTimer: 0,
  windowWasBackgrounded: false,
  lastUserInteractionAt: 0,
  lyricsLastTimePushAt: 0,
  lyricsLastTimePushTrackId: null,
  lyricsLastTimePushPlaying: false,
  playerCoverUrl: '',
  authPollTimer: 0,
  authLoginKey: '',
  contextMenuTrack: null,
  contextMenuOpenedAt: 0,
  selectedTrackKeys: new Set(),
  selectedTrackAnchorKey: '',
  trackRangeAnchorKey: '',
  selectedPlaylistId: 0,
  albumHoverTimer: 0,
  albumHoverPendingKey: '',
  albumHoverTrackKey: '',
  exploreRequestToken: 0,
  exploreRequestKey: '',
  exploreRequestPromise: null,
  subscribingPlaylistIds: new Set(),
  dragCleanupTimer: 0,
  dragState: null,
  dragSourceRow: null,
  dragIndicator: null,
  trackPointerDragState: null,
  trackPointerDragSuppressedKey: '',
  trackPointerDragSuppressUntil: 0,
  playlistDragState: null,
  playlistDragSourceCard: null,
  playlistDragIndicator: null,
  playlistDragSuppressedId: 0,
  playlistDragSuppressUntil: 0,
  trackMoveCommitQueue: Promise.resolve(),
  playlistRemovalPendingIds: new Set(),
  playlistUndoNotice: null,
  playlistUndoTimer: 0,
  focusFlashTrackKey: '',
  focusFlashTimer: 0,
  focusFlashPlaylistId: 0,
  playlistFocusFlashTimer: 0,
  libraryRefreshTimer: 0,
  libraryRefreshInFlight: false,
  libraryRefreshQueued: false,
  libraryRefreshLastAt: 0,
  audioQualityRefreshTimer: 0,
  pendingAudioQualityRefreshReason: '',
  playlistEditorState: null,
  quickAddState: null,
  quickAddSearchToken: 0,
  remoteLibraryPublishTimer: 0,
  remotePlaybackPublishTimer: 0,
  remotePlaybackPublishLastAt: 0,
  remotePlaybackPublishForce: false,
  remoteQueuePublishPending: false,
  remoteQueueSource: null,
  remoteQueueSnapshot: null,
  remoteQueueIndex: -2,
  remoteQueueContextKey: '',
  remoteInitialPublishTimer: 0,
  remotePublishedSignatures: Object.create(null),
}

document.addEventListener('DOMContentLoaded', () => {
  void bootstrapApp().catch((error) => {
    console.error('bootstrap error:', error)
    renderFatalBootstrapError(error)
  })
})

window.addEventListener('error', (event) => {
  console.error('window error:', event.error || event.message || 'unknown error')
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('window unhandledrejection:', event.reason)
})

async function bootstrapApp() {
  cacheRefs()
  await hydrateStoredPreferences()
  applyUiScale(state.settings.uiScale)
  applyTheme(state.theme, { silent: true, persistLocal: false })
  renderSettings()
  void refreshAppUpdateStatus({ silent: true })
  void fetchSpotifyImportState()
  bindEvents()
  wireBridge()
  silentlyPreloadExplorePlaylists()
  await init()
}

function renderFatalBootstrapError(error) {
  const message = String(error?.message || error || TEXT.initFailed)

  try {
    const loading = document.getElementById('loading')
    const loadingStage = document.getElementById('loading-stage')
    const progressBar = document.getElementById('progress-bar')
    const authScreen = document.getElementById('auth-screen')
    const app = document.getElementById('app')

    if (loadingStage) {
      loadingStage.textContent = `${TEXT.loadingFailed}${message}`
    }

    if (progressBar) {
      progressBar.style.background = '#111111'
      progressBar.style.width = '100%'
    }

    loading?.classList.remove('hidden')
    authScreen?.classList.add('hidden')
    app?.classList.add('hidden')
  } catch {}
}

function resolveBridge() {
  const useMock = new URLSearchParams(window.location.search).get('mock') === '1'
  if (!useMock && window.bridge && typeof window.bridge.init === 'function') {
    return window.bridge
  }
  return createMockBridge()
}

function createMockBridge() {
  const params = new URLSearchParams(window.location.search)
  const progressive = params.get('progressive') === '1'
  const huge = params.get('huge') === '1'
  const galaxyDemo = params.get('galaxy') === '1'
  const mockSpotifyConnected = params.get('spotify') === '1'
  const authRequired = params.get('auth') === '1'
  const authAuto = params.get('authAuto') !== '0'
  const initDelay = Math.max(0, Number(params.get('initDelay') || 0) || 0)
  const exploreDelay = Math.max(0, Number(params.get('exploreDelay') || 0) || 0)
  const mockAppVersion = String(params.get('appVersion') || '0.21.0').trim().replace(/^[vV]/, '')
  const mockAppUpdateMode = String(params.get('appUpdate') || 'latest').trim().toLowerCase()
  const mockLatestVersion = String(params.get('appUpdateVersion') || '0.22.0').trim().replace(/^[vV]/, '')
  const progressListeners = new Set()
  const patchListeners = new Set()
  const subscribedPlaylistRemovalFailureListeners = new Set()
  const volumeAssistWheelListeners = new Set()
  const lyricsWindowStateListeners = new Set()
  const aiChatEventListeners = new Set()
  const remoteControlStatusListeners = new Set()
  const remoteControlCommandListeners = new Set()
  const account = { userId: 1, nickname: '\u793a\u4f8b\u8d26\u53f7' }
  let loggedIn = !authRequired
  let mockRemoteControlRunning = false
  let qrChecks = 0
  let exploreRequestCount = 0
  let artistRequestCount = 0
  let mockLyricsWindowOpen = params.get('lyricsOpen') === '1'
  const pendingRemovedSubscribedPlaylists = new Map()
  const localPlayCounts = {
    101001: 6,
    101002: 3,
  }
  const cloudPlayCounts = {
    101001: 42,
    101002: 18,
    101003: 8,
    102001: 14,
  }
  let storedSettings = {}
  try {
    storedSettings = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}')
  } catch {}
  let storedPreferences = {
    theme: window.localStorage.getItem(THEME_STORAGE_KEY) || 'light',
    showPlaylistRecommendations: Boolean(storedSettings.showPlaylistRecommendations),
    likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(storedSettings.likedPlaylistDisplayMode),
    defaultAudioQuality: normalizeAudioQualityPreference(storedSettings.defaultAudioQuality),
    autoAdjustAudioQuality: storedSettings.autoAdjustAudioQuality !== false,
    cacheDirectory: typeof storedSettings.cacheDirectory === 'string' ? storedSettings.cacheDirectory.trim() : '',
    volumeAssist: normalizeVolumeAssistSettings(storedSettings.volumeAssist),
    showLyricsButton: Object.prototype.hasOwnProperty.call(storedSettings, 'showLyricsButton')
      ? storedSettings.showLyricsButton !== false
      : true,
    showCommentsButton: Boolean(storedSettings.showCommentsButton),
    artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(storedSettings.artistTrackDisplayLimit),
    collapsedPlaylistIds: normalizeCollapsedPlaylistIds(storedSettings.collapsedPlaylistIds),
    ownedPlaylistOrderIds: normalizePlaylistOrderIds(storedSettings.ownedPlaylistOrderIds),
    uiScale: normalizeUiScale(storedSettings.uiScale),
    concertsEnabled: Boolean(storedSettings.concertsEnabled),
    aiAssistant: storedSettings.aiAssistant && typeof storedSettings.aiAssistant === 'object'
      ? storedSettings.aiAssistant
      : {},
  }
  const basePlaylists = huge
    ? buildHugeMockPlaylists()
    : galaxyDemo ? buildGalaxyMockPlaylists() : [
      buildMockPlaylist(101, '\u6211\u559c\u6b22\u7684\u97f3\u4e50', 64, 1, false, '', { hydrating: progressive, hydrated: !progressive, tracks: progressive ? [] : null, specialType: 5 }),
      buildMockPlaylist(102, '\u81ea\u5efa\u7535\u5b50', 42, 1, false),
      buildMockPlaylist(103, '\u81ea\u5efa\u7eaf\u97f3', 28, 1, false),
      buildMockPlaylist(201, '\u6536\u85cf\u7235\u58eb', 35, 2, true),
      buildMockPlaylist(202, '\u6536\u85cf\u6c1b\u56f4', 52, 3, true),
      buildMockPlaylist(203, '\u79c1\u5bc6\u6b4c\u5355', 18, 4, true, '\u8be5\u6b4c\u5355\u662f\u79c1\u5bc6\u7684\uff0c\u65e0\u6cd5\u5c55\u5f00\u3002'),
    ]
  seedMockLikedPlaylistOverlap(basePlaylists)
  const defaultExplorePlaylists = galaxyDemo ? buildGalaxyMockExplorePlaylists() : buildMockExplorePlaylists()
  const artistTrackStore = buildMockArtistSongStore(basePlaylists)
  const recommendationStore = new Map()
  let nextMockPlaylistId = Math.max(0, ...basePlaylists.map((playlist) => Number(playlist.id || 0))) + 1
  let mockAppUpdateCheckCount = 0
  let mockAppUpdateInstallCount = 0
  let mockRefreshLibraryCount = 0
  window.__mockAppUpdateCheckCount = 0
  window.__mockAppUpdateInstallCount = 0
  window.__mockRefreshLibraryCount = 0
  window.__mockRefreshLibraryReasons = []
  const emitProgress = (payload) => progressListeners.forEach((listener) => listener(payload))
  const emitPatch = (payload) => patchListeners.forEach((listener) => listener(payload))
  window.__mockEmitVolumeAssistWheel = (payload) => {
    for (const listener of volumeAssistWheelListeners) {
      listener(payload)
    }
  }
  const clearPendingMockSubscribedPlaylistRemoval = (entry) => {
    if (entry?.timer) {
      window.clearTimeout(entry.timer)
      entry.timer = 0
    }
  }
  const takePendingMockSubscribedPlaylistRemoval = (playlistId) => {
    const normalizedPlaylistId = Number(playlistId || 0)
    if (normalizedPlaylistId <= 0) {
      return null
    }

    const entry = pendingRemovedSubscribedPlaylists.get(normalizedPlaylistId) || null
    if (!entry) {
      return null
    }

    clearPendingMockSubscribedPlaylistRemoval(entry)
    pendingRemovedSubscribedPlaylists.delete(normalizedPlaylistId)
    return entry
  }
  const updateMockStats = () => {
    window.__mockStats = {
      playlistCount: basePlaylists.length,
      trackCount: basePlaylists.reduce((sum, playlist) => sum + playlist.tracks.length, 0),
      exploreRequestCount,
      artistRequestCount,
    }
  }
  let nextMockCommentId = 9000
  const mockCommentsBySong = new Map()
  const mockRepliesByCommentId = new Map()
  const getMockSongComments = (songId) => {
    const normalizedSongId = Number(songId || 0)
    if (!mockCommentsBySong.has(normalizedSongId)) {
      const comments = [
        {
          commentId: nextMockCommentId++,
          content: '第一次听到这里就记住了。',
          time: Date.now() - 3600000,
          timeStr: '1小时前',
          liked: false,
          likedCount: 28,
          user: { userId: 201, nickname: '云村听众', avatarUrl: '' },
          beReplied: [],
          replyCount: 2,
          ipLocation: '上海',
        },
        {
          commentId: nextMockCommentId++,
          content: '适合戴着耳机慢慢听。',
          time: Date.now() - 7200000,
          timeStr: '2小时前',
          liked: true,
          likedCount: 12,
          user: { userId: 202, nickname: '晚风', avatarUrl: '' },
          beReplied: [],
          replyCount: 0,
          ipLocation: '浙江',
        },
      ]
      mockCommentsBySong.set(normalizedSongId, comments)
      mockRepliesByCommentId.set(comments[0].commentId, [
        {
          commentId: nextMockCommentId++,
          content: '同感，前奏一出来就很有画面。',
          time: Date.now() - 1800000,
          timeStr: '30分钟前',
          liked: false,
          likedCount: 3,
          user: { userId: 203, nickname: '纸飞机', avatarUrl: '' },
          beReplied: [],
          replyCount: 0,
          ipLocation: '北京',
        },
        {
          commentId: nextMockCommentId++,
          content: '已经加入循环列表了。',
          time: Date.now() - 900000,
          timeStr: '15分钟前',
          liked: false,
          likedCount: 1,
          user: { userId: 204, nickname: '循环播放', avatarUrl: '' },
          beReplied: [],
          replyCount: 0,
          ipLocation: '广东',
        },
      ])
    }
    return mockCommentsBySong.get(normalizedSongId)
  }
  const buildMockPlaylistSummary = (playlist) => ({
    id: Number(playlist?.id || 0),
    sourcePlaylistId: Number(playlist?.sourcePlaylistId || playlist?.id || 0),
    sourcePlatform: playlist?.sourcePlatform || '',
    platformPlaylistId: String(playlist?.platformPlaylistId || '').trim(),
    platformOwnerId: String(playlist?.platformOwnerId || '').trim(),
    name: playlist?.name || '',
    trackCount: Number(playlist?.trackCount || 0),
    coverUrl: playlist?.coverUrl || '',
    specialType: Number(playlist?.specialType || 0),
    trackUpdateTime: Number(playlist?.trackUpdateTime || 0),
    updateTime: Number(playlist?.updateTime || 0),
    subscribed: Boolean(playlist?.subscribed),
    creatorId: Number(playlist?.creatorId || 0),
    creatorName: playlist?.creatorName || '',
    description: String(playlist?.description || ''),
    playCount: Number(playlist?.playCount || 0),
    copywriter: playlist?.copywriter || '',
    exploreSourceLabel: playlist?.exploreSourceLabel || '',
    externalUrl: String(playlist?.externalUrl || '').trim(),
    importReadOnly: Boolean(playlist?.importReadOnly),
    isExplore: Boolean(playlist?.isExplore),
  })
  const buildMockAppUpdateResult = () => {
    if (mockAppUpdateMode === 'error') {
      return {
        ok: false,
        error: 'mock update check failed',
        currentVersion: mockAppVersion,
        latestVersion: '',
        releaseName: '',
        releaseUrl: 'https://github.com/maouzju/playlist-wall/releases/latest',
        publishedAt: '',
        updateAvailable: false,
        assetName: '',
        downloadUrl: '',
        installSupported: false,
        installMessage: '',
      }
    }

    const updateAvailable = mockAppUpdateMode === 'available' || mockAppUpdateMode === 'unsupported'
    const installSupported = mockAppUpdateMode === 'available'
    const latestVersion = updateAvailable ? mockLatestVersion : mockAppVersion

    return {
      ok: true,
      currentVersion: mockAppVersion,
      latestVersion,
      releaseName: `v${latestVersion}`,
      releaseUrl: `https://github.com/maouzju/playlist-wall/releases/tag/v${latestVersion}`,
      publishedAt: '2026-04-04T12:00:00.000Z',
      updateAvailable,
      assetName: updateAvailable ? `playlist-wall-${latestVersion}-windows-x64.zip` : '',
      downloadUrl: updateAvailable ? 'https://example.com/playlist-wall.zip' : '',
      installSupported,
      installMessage: updateAvailable && !installSupported
        ? '当前是开发模式，一键更新仅支持 GitHub Releases 解压版。'
        : '',
    }
  }

  const bridge = {
    getSpotifyImportState: async () => ({
      ok: true,
      connected: mockSpotifyConnected,
      storageMode: mockSpotifyConnected ? 'mock' : '',
      updatedAt: mockSpotifyConnected ? new Date().toISOString() : '',
      account: mockSpotifyConnected ? { id: 'mock-spotify', nickname: 'Mock Spotify' } : null,
    }),
    startSpotifyImportLogin: async () => ({
      ok: false,
      error: 'mock bridge does not implement Spotify import',
      cancelled: false,
      account: null,
      playlists: [],
      storageMode: '',
    }),
    refreshSpotifyImport: async () => {
      if (!mockSpotifyConnected) {
        return {
          ok: false,
          error: 'mock bridge does not implement Spotify import',
          account: null,
          playlists: [],
          storageMode: '',
        }
      }

      return {
        ok: true,
        account: { userId: 0, nickname: 'Mock Spotify', sourcePlatform: 'spotify', spotifyUserId: 'mock-spotify' },
        playlists: [
          buildMockPlaylist(7001, 'Spotify Mock Mix', 6, 0, false, '', {
            sourcePlatform: 'spotify',
            platformPlaylistId: 'spotify-mock-mix',
            platformOwnerId: 'mock-spotify',
            creatorName: 'Mock Spotify',
            importReadOnly: true,
            externalUrl: 'https://open.spotify.com/playlist/mock',
            tracks: Array.from({ length: 6 }, (_, index) => buildMockTrackFromSeed(
              7001001 + index,
              `Spotify Mock Mix ${index + 1}`,
              {
                position: index + 1,
                sourcePlatform: 'spotify',
                externalUrl: `https://open.spotify.com/track/mock-${index + 1}`,
              }
            )),
          }),
        ],
        storageMode: 'mock',
      }
    },
    clearSpotifyImport: async () => ({
      ok: true,
    }),
    resolveSpotifyPlayback: async () => ({
      ok: false,
      error: TEXT.spotifyImportReadonlyTrack,
      resolvedTracks: [],
      unresolvedTrackIds: [],
    }),
    syncSpotifyLibraryToNetease: async () => {
      const now = Date.now()
      const nextPlaylist = buildMockPlaylist(8101, 'Spotify 合并歌单', 3, account.userId, false, '', {
        tracks: [
          buildMockTrackFromSeed(8101001, 'Spotify 合并歌单 1', { position: 1 }),
          buildMockTrackFromSeed(8101002, 'Spotify 合并歌单 2', { position: 2 }),
          buildMockTrackFromSeed(8101003, 'Spotify 合并歌单 3', { position: 3 }),
        ],
        trackUpdateTime: now,
        updateTime: now,
      })
      if (!basePlaylists.some((playlist) => Number(playlist.id || 0) === nextPlaylist.id)) {
        basePlaylists.unshift(nextPlaylist)
      }
      updateMockStats()
      return {
        ok: true,
        playlists: [nextPlaylist],
        summary: {
          processedCount: 1,
          createdCount: 1,
          addedTrackCount: nextPlaylist.tracks.length,
          resolvedTrackCount: nextPlaylist.tracks.length,
          unresolvedTrackCount: 0,
        },
      }
    },
    syncNeteaseLibraryToSpotify: async () => ({
      ok: true,
      summary: {
        processedCount: 0,
        createdCount: 0,
        addedTrackCount: 0,
        resolvedTrackCount: 0,
        unresolvedTrackCount: 0,
      },
    }),
    openExternalUrl: async (url) => {
      const normalizedUrl = String(url || '').trim()
      if (!normalizedUrl) {
        return { ok: false, error: TEXT.spotifyOpenFailed }
      }

      window.__mockLastOpenedExternalUrl = normalizedUrl
      window.__mockOpenedExternalUrls = Array.isArray(window.__mockOpenedExternalUrls)
        ? [...window.__mockOpenedExternalUrls, normalizedUrl]
        : [normalizedUrl]

      try {
        window.open(normalizedUrl, '_blank', 'noopener,noreferrer')
      } catch {}

      return { ok: true }
    },
    readClipboardText: async () => ({
      ok: true,
      text: String(window.__mockClipboardText || '').trim(),
    }),
    checkAppUpdate: async () => {
      mockAppUpdateCheckCount += 1
      window.__mockAppUpdateCheckCount = mockAppUpdateCheckCount
      return buildMockAppUpdateResult()
    },
    installAppUpdate: async () => {
      mockAppUpdateInstallCount += 1
      window.__mockAppUpdateInstallCount = mockAppUpdateInstallCount
      const result = buildMockAppUpdateResult()
      if (!result?.ok) {
        return { ok: false, error: result?.error || TEXT.appUpdateInstallFailed }
      }
      if (!result.updateAvailable) {
        return { ok: false, error: TEXT.appUpdateLatest }
      }
      if (!result.installSupported) {
        return { ok: false, error: result.installMessage || TEXT.appUpdateInstallFailed }
      }
      return {
        ok: true,
        scheduled: true,
        currentVersion: mockAppVersion,
        latestVersion: mockLatestVersion,
      }
    },
    adjustSystemVolume: async (payload = {}) => {
      const direction = Number(payload?.direction || 0)
      window.__mockSystemVolumeAdjustments = Array.isArray(window.__mockSystemVolumeAdjustments)
        ? [...window.__mockSystemVolumeAdjustments, direction]
        : [direction]
      return !Number.isFinite(direction) || direction === 0
        ? { ok: false, error: 'Invalid volume direction' }
        : { ok: true }
    },
    getCacheDirectoryInfo: async () => ({
      ok: true,
      cacheDirectory: storedPreferences.cacheDirectory || 'C:\\Playlist Wall Cache',
      customCacheDirectory: storedPreferences.cacheDirectory || '',
      defaultCacheDirectory: 'C:\\Playlist Wall Cache',
      usesDefault: !storedPreferences.cacheDirectory,
    }),
    selectCacheDirectory: async () => {
      storedPreferences.cacheDirectory = 'D:\\Playlist Wall Cache'
      return {
        ok: true,
        cacheDirectory: storedPreferences.cacheDirectory,
        customCacheDirectory: storedPreferences.cacheDirectory,
        defaultCacheDirectory: 'C:\\Playlist Wall Cache',
        usesDefault: false,
      }
    },
    resetCacheDirectory: async () => {
      storedPreferences.cacheDirectory = ''
      return {
        ok: true,
        cacheDirectory: 'C:\\Playlist Wall Cache',
        customCacheDirectory: '',
        defaultCacheDirectory: 'C:\\Playlist Wall Cache',
        usesDefault: true,
      }
    },
    getPlaylistSnapshotInfo: async () => ({
      ok: true,
      directory: `${storedPreferences.cacheDirectory || 'C:\\Playlist Wall Cache'}\\playlist-snapshots`,
      count: 1,
      latestFilePath: 'C:\\Playlist Wall Cache\\playlist-snapshots\\netease-1-mock.json',
      latestFileName: 'netease-1-mock.json',
      latestModifiedAt: new Date().toISOString(),
    }),
    openPlaylistSnapshotDirectory: async () => ({ ok: true }),
    restorePlaylistSnapshot: async () => ({
      ok: true,
      partial: false,
      summary: {
        createdPlaylistCount: 1,
        subscribedPlaylistCount: 1,
        restoredTrackCount: 12,
        failureCount: 0,
      },
    }),
    getPreferences: async () => ({
      ok: true,
      cacheDirectoryInfo: {
        cacheDirectory: storedPreferences.cacheDirectory || 'C:\\Playlist Wall Cache',
        customCacheDirectory: storedPreferences.cacheDirectory || '',
        defaultCacheDirectory: 'C:\\Playlist Wall Cache',
        usesDefault: !storedPreferences.cacheDirectory,
      },
      preferences: {
        theme: storedPreferences.theme === 'dark' ? 'dark' : 'light',
        showPlaylistRecommendations: Boolean(storedPreferences.showPlaylistRecommendations),
        likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(storedPreferences.likedPlaylistDisplayMode),
        defaultAudioQuality: normalizeAudioQualityPreference(storedPreferences.defaultAudioQuality),
        autoAdjustAudioQuality: storedPreferences.autoAdjustAudioQuality !== false,
        cacheDirectory: typeof storedPreferences.cacheDirectory === 'string' ? storedPreferences.cacheDirectory : '',
        volumeAssist: normalizeVolumeAssistSettings(storedPreferences.volumeAssist),
        showLyricsButton: storedPreferences.showLyricsButton !== false,
        showCommentsButton: Boolean(storedPreferences.showCommentsButton),
        artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(storedPreferences.artistTrackDisplayLimit),
        collapsedPlaylistIds: normalizeCollapsedPlaylistIds(storedPreferences.collapsedPlaylistIds),
        ownedPlaylistOrderIds: normalizePlaylistOrderIds(storedPreferences.ownedPlaylistOrderIds),
        uiScale: normalizeUiScale(storedPreferences.uiScale),
        concertsEnabled: Boolean(storedPreferences.concertsEnabled),
        aiAssistant: storedPreferences.aiAssistant || {},
      },
    }),
    savePreferences: async (preferences) => {
      storedPreferences = {
        ...storedPreferences,
        ...preferences,
        likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(
          preferences?.likedPlaylistDisplayMode ?? storedPreferences.likedPlaylistDisplayMode
        ),
        defaultAudioQuality: normalizeAudioQualityPreference(
          preferences?.defaultAudioQuality ?? storedPreferences.defaultAudioQuality
        ),
        autoAdjustAudioQuality: preferences?.autoAdjustAudioQuality !== undefined
          ? preferences.autoAdjustAudioQuality !== false
          : storedPreferences.autoAdjustAudioQuality !== false,
        cacheDirectory: preferences?.cacheDirectory !== undefined
          ? String(preferences.cacheDirectory || '').trim()
          : String(storedPreferences.cacheDirectory || '').trim(),
        volumeAssist: normalizeVolumeAssistSettings(
          preferences?.volumeAssist ?? storedPreferences.volumeAssist
        ),
        showLyricsButton: preferences?.showLyricsButton !== undefined
          ? preferences.showLyricsButton !== false
          : storedPreferences.showLyricsButton !== false,
        showCommentsButton: preferences?.showCommentsButton !== undefined
          ? Boolean(preferences.showCommentsButton)
          : Boolean(storedPreferences.showCommentsButton),
        artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(
          preferences?.artistTrackDisplayLimit ?? storedPreferences.artistTrackDisplayLimit
        ),
        collapsedPlaylistIds: normalizeCollapsedPlaylistIds(
          preferences?.collapsedPlaylistIds ?? storedPreferences.collapsedPlaylistIds
        ),
        ownedPlaylistOrderIds: normalizePlaylistOrderIds(
          preferences?.ownedPlaylistOrderIds ?? storedPreferences.ownedPlaylistOrderIds
        ),
        uiScale: normalizeUiScale(preferences?.uiScale ?? storedPreferences.uiScale),
        concertsEnabled: preferences?.concertsEnabled !== undefined
          ? Boolean(preferences.concertsEnabled)
          : Boolean(storedPreferences.concertsEnabled),
      }
      return {
        ok: true,
        preferences: {
          theme: storedPreferences.theme === 'dark' ? 'dark' : 'light',
          showPlaylistRecommendations: Boolean(storedPreferences.showPlaylistRecommendations),
          likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(storedPreferences.likedPlaylistDisplayMode),
          defaultAudioQuality: normalizeAudioQualityPreference(storedPreferences.defaultAudioQuality),
          autoAdjustAudioQuality: storedPreferences.autoAdjustAudioQuality !== false,
          cacheDirectory: typeof storedPreferences.cacheDirectory === 'string' ? storedPreferences.cacheDirectory : '',
          volumeAssist: normalizeVolumeAssistSettings(storedPreferences.volumeAssist),
          showLyricsButton: storedPreferences.showLyricsButton !== false,
          showCommentsButton: Boolean(storedPreferences.showCommentsButton),
          artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(storedPreferences.artistTrackDisplayLimit),
          collapsedPlaylistIds: normalizeCollapsedPlaylistIds(storedPreferences.collapsedPlaylistIds),
          ownedPlaylistOrderIds: normalizePlaylistOrderIds(storedPreferences.ownedPlaylistOrderIds),
          uiScale: normalizeUiScale(storedPreferences.uiScale),
          concertsEnabled: Boolean(storedPreferences.concertsEnabled),
          aiAssistant: storedPreferences.aiAssistant || {},
        },
      }
    },
    init: async () => {
      if (!loggedIn) {
        return {
          ok: true,
          needsLogin: true,
        }
      }

      if (initDelay > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, initDelay))
      }

      if (progressive) {
        window.setTimeout(() => {
          emitPatch({
            playlists: [buildMockPlaylist(101, '\u6211\u559c\u6b22\u7684\u97f3\u4e50', 64, 1, false, '', { hydrated: true, hydrating: false, specialType: 5 })],
            done: true,
          })
        }, 260)
      }
      updateMockStats()
      return {
        ok: true,
        account,
        playlists: basePlaylists,
        playback: {
          localPlayCounts,
          cloudPlayCounts,
        },
      }
    },
    refreshLibrary: async (options = {}) => {
      mockRefreshLibraryCount += 1
      window.__mockRefreshLibraryCount = mockRefreshLibraryCount
      window.__mockRefreshLibraryReasons = Array.isArray(window.__mockRefreshLibraryReasons)
        ? [...window.__mockRefreshLibraryReasons, String(options?.reason || '')]
        : [String(options?.reason || '')]

      if (!loggedIn) {
        return {
          ok: true,
          needsLogin: true,
        }
      }

      if (window.__mockRefreshLibraryResult) {
        return typeof window.__mockRefreshLibraryResult === 'function'
          ? window.__mockRefreshLibraryResult(options)
          : window.__mockRefreshLibraryResult
      }

      const nextPlaylist = window.__mockNextLibraryPlaylist || null
      if (nextPlaylist) {
        const normalizedNextPlaylist = {
          ...nextPlaylist,
          id: Number(nextPlaylist.id || nextPlaylist.sourcePlaylistId || 0),
          sourcePlaylistId: Number(nextPlaylist.sourcePlaylistId || nextPlaylist.id || 0),
          subscribed: nextPlaylist.subscribed !== false,
          isExplore: false,
        }
        if (normalizedNextPlaylist.id > 0 && !basePlaylists.some((playlist) => Number(playlist.id || 0) === normalizedNextPlaylist.id)) {
          basePlaylists.push(normalizedNextPlaylist)
        }
        window.__mockNextLibraryPlaylist = null
      }

      updateMockStats()
      return {
        ok: true,
        account,
        playlists: basePlaylists,
        playback: {
          localPlayCounts,
          cloudPlayCounts,
        },
        stats: {
          playlistCount: basePlaylists.length,
          trackCount: basePlaylists.reduce((sum, playlist) => sum + Math.max(Number(playlist.trackCount || 0), playlist.tracks?.length || 0), 0),
          expandedTrackCount: basePlaylists.reduce((sum, playlist) => sum + (playlist.tracks?.length || 0), 0),
          hydratedPlaylistCount: basePlaylists.filter((playlist) => !playlist.hydrating).length,
          hydratingPlaylistCount: basePlaylists.filter((playlist) => playlist.hydrating).length,
        },
      }
    },
    startQrLogin: async () => {
      qrChecks = 0
      return {
        ok: true,
        key: 'mock-login-key',
        qrUrl: 'https://music.163.com/mock-login',
        qrImage: buildMockQrImage(),
      }
    },
    checkQrLogin: async () => {
      qrChecks += 1

      if (!authAuto) {
        return {
          ok: true,
          status: qrChecks > 1 ? 'confirm' : 'waiting',
          message: qrChecks > 1 ? TEXT.authConfirm : TEXT.authWaiting,
        }
      }

      if (qrChecks < 2) {
        return {
          ok: true,
          status: 'waiting',
          message: TEXT.authWaiting,
        }
      }

      loggedIn = true
      return {
        ok: true,
        status: 'authorized',
        message: TEXT.loginSuccess,
      }
    },
    logout: async () => {
      loggedIn = false
      qrChecks = 0
      return { ok: true }
    },
    getSongUrl: async (songId, options = {}) => {
      window.__mockLastSongUrlRequest = {
        songId: Number(songId || 0),
        options: {
          preferredQuality: normalizeAudioQualityPreference(options?.preferredQuality),
        },
      }
      const mockDelay = Math.max(0, Number(window.__mockSongUrlDelayMs || 0) || 0)
      if (mockDelay > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, mockDelay))
      }
      if (window.__mockSongUrlResult) {
        return typeof window.__mockSongUrlResult === 'function'
          ? window.__mockSongUrlResult(songId, options)
          : window.__mockSongUrlResult
      }
      return { ok: false, error: '\u6a21\u62df\u6a21\u5f0f\u4e0d\u63d0\u4f9b\u97f3\u9891\u94fe\u63a5' }
    },
    getArtistSongs: async (artistId, maxCount) => {
      artistRequestCount += 1
      updateMockStats()
      const normalizedArtistId = Number(artistId || 0)
      const normalizedArtistName = normalizeQuery(
        normalizedArtistId > 0 ? '' : String(artistId || '')
      )
      const resolvedArtistId = normalizedArtistId > 0
        ? normalizedArtistId
        : Number(artistTrackStore.byName.get(normalizedArtistName) || 0)
      const numericMaxCount = Number(maxCount)
      const normalizedLimit = Number.isFinite(numericMaxCount) && numericMaxCount > 0
        ? Math.max(1, Math.round(numericMaxCount))
        : 0
      const sourceTracks = artistTrackStore.byId.get(resolvedArtistId) || []
      return {
        ok: true,
        artistId: resolvedArtistId,
        tracks: normalizedLimit > 0 ? sourceTracks.slice(0, normalizedLimit) : sourceTracks.slice(),
      }
    },
    searchSongs: async (query, options = {}) => {
      if (window.__mockSearchSongsResult) {
        return typeof window.__mockSearchSongsResult === 'function'
          ? window.__mockSearchSongsResult(query, options)
          : window.__mockSearchSongsResult
      }
      const normalizedQuery = normalizeQuery(query)
      const limit = Math.max(1, Math.min(50, Number(options?.limit || QUICK_ADD_SEARCH_LIMIT) || QUICK_ADD_SEARCH_LIMIT))
      const tracks = basePlaylists
        .flatMap((playlist) => playlist.tracks || [])
        .filter((track) => !normalizedQuery || normalizeQuery([
          track?.name || '',
          track?.album || '',
          (track?.artists || []).join(' '),
        ].join(' ')).includes(normalizedQuery))
      const seen = new Set()
      const uniqueTracks = []
      for (const track of tracks) {
        const trackId = Number(track?.id || 0)
        if (trackId <= 0 || seen.has(trackId)) {
          continue
        }
        seen.add(trackId)
        uniqueTracks.push(track)
      }
      return { ok: true, tracks: uniqueTracks.slice(0, limit) }
    },
    getSongComments: async (songId, options = {}) => {
      const pageSize = Math.max(1, Number(options?.pageSize || COMMENTS_PAGE_SIZE))
      const pageNo = Math.max(1, Number(options?.pageNo || 1))
      const sortType = Number(options?.sortType || 99)
      const source = getMockSongComments(songId).slice()
      if (sortType === 2) {
        source.sort((left, right) => Number(right.likedCount || 0) - Number(left.likedCount || 0))
      } else if (sortType === 3) {
        source.sort((left, right) => Number(right.time || 0) - Number(left.time || 0))
      }
      const offset = (pageNo - 1) * pageSize
      return {
        ok: true,
        comments: source.slice(offset, offset + pageSize),
        totalCount: source.length,
        hasMore: offset + pageSize < source.length,
        cursor: String(offset + pageSize),
        sortType,
      }
    },
    getSongCommentReplies: async (_songId, commentId, options = {}) => {
      const replies = (mockRepliesByCommentId.get(Number(commentId || 0)) || []).slice()
      const limit = Math.max(1, Number(options?.limit || COMMENTS_PAGE_SIZE))
      return {
        ok: true,
        comments: replies.slice(0, limit),
        totalCount: replies.length,
        hasMore: replies.length > limit,
        time: replies.at(-1)?.time || -1,
      }
    },
    likeSongComment: async (songId, commentId, liked) => {
      const normalizedCommentId = Number(commentId || 0)
      const allComments = [
        ...getMockSongComments(songId),
        ...[...mockRepliesByCommentId.values()].flat(),
      ]
      const comment = allComments.find((item) => Number(item.commentId || 0) === normalizedCommentId)
      if (!comment) {
        return { ok: false, error: '评论不存在' }
      }
      if (comment.liked !== Boolean(liked)) {
        comment.liked = Boolean(liked)
        comment.likedCount = Math.max(0, Number(comment.likedCount || 0) + (liked ? 1 : -1))
      }
      return { ok: true, liked: Boolean(liked) }
    },
    sendSongComment: async (songId, content, options = {}) => {
      const normalizedContent = String(content || '').trim()
      if (!normalizedContent) {
        return { ok: false, error: '请先输入评论内容' }
      }
      const replyToCommentId = Number(options?.replyToCommentId || 0)
      const comment = {
        commentId: nextMockCommentId++,
        content: normalizedContent,
        time: Date.now(),
        timeStr: '刚刚',
        liked: false,
        likedCount: 0,
        user: { userId: account.userId, nickname: account.nickname, avatarUrl: '' },
        beReplied: [],
        replyCount: 0,
        ipLocation: '本地',
      }
      if (replyToCommentId > 0) {
        const replies = mockRepliesByCommentId.get(replyToCommentId) || []
        replies.unshift(comment)
        mockRepliesByCommentId.set(replyToCommentId, replies)
        const parent = getMockSongComments(songId).find((item) => Number(item.commentId || 0) === replyToCommentId)
        if (parent) {
          parent.replyCount = Number(parent.replyCount || 0) + 1
        }
      } else {
        getMockSongComments(songId).unshift(comment)
      }
      return { ok: true, comment }
    },
    getOwnedPlaylistSummary: async (playlistId) => {
      const normalizedPlaylistId = Number(playlistId || 0)
      const playlist = basePlaylists.find((item) => Number(item.id || 0) === normalizedPlaylistId) || null
      if (!playlist) {
        return { ok: false, error: TEXT.updateOwnedPlaylistFailed }
      }

      return { ok: true, playlist: buildMockPlaylistSummary(playlist) }
    },
    recordTrackPlay: async (_userId, payload) => {
      const input = payload && typeof payload === 'object' ? payload : { trackId: payload }
      const key = String(Number(input.trackId || 0))
      window.__mockRecordTrackPlayCalls = Array.isArray(window.__mockRecordTrackPlayCalls)
        ? window.__mockRecordTrackPlayCalls
        : []
      window.__mockRecordTrackPlayCalls.push({ userId: _userId, payload: { ...input } })
      localPlayCounts[key] = Number(localPlayCounts[key] || 0) + 1
      return {
        ok: true,
        localPlayCount: localPlayCounts[key],
        cloudScrobbled: input.syncCloud !== false,
      }
    },
    getPlaylistRecommendations: async (playlistId) => {
      if (!recommendationStore.has(playlistId)) {
        recommendationStore.set(playlistId, buildMockRecommendations(playlistId))
      }
      return { ok: true, tracks: recommendationStore.get(playlistId) }
    },
    getExplorePlaylists: async (options = {}) => {
      exploreRequestCount += 1
      updateMockStats()
      const query = normalizeQuery(options?.query || '')
      const resolvedArtistId = Number(options?.artistRef || 0) > 0
        ? Number(options.artistRef || 0)
        : Number(artistTrackStore.byName.get(normalizeQuery(options?.artistName || options?.artistRef || '')) || 0)
      const seedTrackIds = new Set()
      if (Number(options?.seedTrackId || 0) > 0) {
        seedTrackIds.add(Number(options.seedTrackId || 0))
      }
      if (resolvedArtistId > 0) {
        for (const track of (artistTrackStore.byId.get(resolvedArtistId) || []).slice(0, 10)) {
          if (Number(track?.id || 0) > 0) {
            seedTrackIds.add(Number(track.id || 0))
          }
        }
      }
      const source = seedTrackIds.size
        ? defaultExplorePlaylists.filter((playlist) =>
          (playlist.tracks || []).some((track) => seedTrackIds.has(Number(track?.id || 0)))
        )
        : (query
          ? defaultExplorePlaylists.filter((playlist) => normalizeQuery([
            playlist.name,
            playlist.creatorName,
            playlist.exploreSourceLabel,
            playlist.description,
          ].join(' ')).includes(query))
          : defaultExplorePlaylists)

      if (exploreDelay > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, exploreDelay))
      }

      return { ok: true, playlists: source }
    },
    getConcertEvents: async (options = {}) => {
      if (window.__mockConcertEventsResult) {
        return typeof window.__mockConcertEventsResult === 'function'
          ? window.__mockConcertEventsResult(options)
          : window.__mockConcertEventsResult
      }

      return {
        ok: true,
        events: [
          {
            id: 801001,
            eventId: 'mock-concert-1',
            title: '\u827a\u672f\u5bb6 1 \u4e16\u754c\u5de1\u6f14',
            name: '\u827a\u672f\u5bb6 1 \u4e16\u754c\u5de1\u6f14',
            artists: ['\u827a\u672f\u5bb6 1'],
            artistEntries: [{ id: 1, name: '\u827a\u672f\u5bb6 1' }],
            city: '\u4e0a\u6d77',
            venue: '\u6885\u5954\u4e2d\u5fc3-\u4e3b\u573a\u9986',
            startTime: Date.now() + 14 * 24 * 60 * 60 * 1000,
            endTime: Date.now() + 14 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000,
            coverUrl: buildMockCover(801001),
            externalUrl: 'https://music.163.com/',
            source: 'netease-calendar',
            sourceLabel: '\u7f51\u6613\u4e91',
            ticketSources: [
              { id: 'damai', name: '\u5927\u9ea6', url: 'https://search.damai.cn/search.html?keyword=%E8%89%BA%E6%9C%AF%E5%AE%B6%201%20%E4%B8%8A%E6%B5%B7' },
              { id: 'showstart', name: '\u79c0\u52a8', url: 'https://www.showstart.com/event/list?keyword=%E8%89%BA%E6%9C%AF%E5%AE%B6%201' },
            ],
          },
          {
            id: 801002,
            eventId: 'mock-concert-2',
            title: '\u590f\u65e5\u97f3\u4e50\u8282',
            name: '\u590f\u65e5\u97f3\u4e50\u8282',
            artists: ['\u827a\u672f\u5bb6 2', '\u827a\u672f\u5bb6 5'],
            artistEntries: [{ id: 2, name: '\u827a\u672f\u5bb6 2' }, { id: 5, name: '\u827a\u672f\u5bb6 5' }],
            city: '\u5317\u4eac',
            venue: '\u51ef\u8fea\u62c9\u514b\u4e2d\u5fc3',
            startTime: Date.now() + 46 * 24 * 60 * 60 * 1000,
            coverUrl: buildMockCover(801002),
            externalUrl: 'https://music.163.com/',
            source: 'showstart',
            sourceLabel: '\u79c0\u52a8',
            ticketSources: [
              { id: 'showstart', name: '\u79c0\u52a8', url: 'https://www.showstart.com/event/list?keyword=%E5%A4%8F%E6%97%A5%E9%9F%B3%E4%B9%90%E8%8A%82' },
            ],
          },
        ],
      }
    },
    subscribePlaylist: async (playlist) => {
      const sourcePlaylistId = Number(playlist?.sourcePlaylistId || playlist?.id || 0)
      if (sourcePlaylistId <= 0) {
        return { ok: false, error: TEXT.subscribePlaylistFailed }
      }

      const pendingEntry = takePendingMockSubscribedPlaylistRemoval(sourcePlaylistId)
      const nextPlaylist = {
        ...(pendingEntry?.playlist || {}),
        ...playlist,
        id: sourcePlaylistId,
        sourcePlaylistId,
        isExplore: false,
        subscribed: true,
      }
      const existingIndex = basePlaylists.findIndex((item) => Number(item?.id || 0) === sourcePlaylistId)
      if (existingIndex >= 0) {
        basePlaylists[existingIndex] = nextPlaylist
      } else {
        basePlaylists.push(nextPlaylist)
      }

      updateMockStats()
      return { ok: true, playlist: nextPlaylist }
    },
    createOwnedPlaylist: async (payload = {}) => {
      const normalizedName = String(payload?.name || '').trim()
      if (!normalizedName) {
        return { ok: false, error: TEXT.createOwnedPlaylistFailed }
      }

      const nextPlaylist = buildMockPlaylist(
        nextMockPlaylistId,
        normalizedName,
        0,
        account.userId,
        false,
        '',
        {
          tracks: [],
          description: String(payload?.description || ''),
          coverUrl: payload?.coverFile?.previewUrl || buildMockCover(nextMockPlaylistId),
        }
      )
      nextMockPlaylistId += 1
      basePlaylists.unshift(nextPlaylist)
      updateMockStats()
      return { ok: true, playlist: nextPlaylist }
    },
    updateOwnedPlaylist: async (payload = {}) => {
      const playlistId = Number(payload?.playlist?.id || payload?.id || 0)
      const existingIndex = basePlaylists.findIndex((item) => Number(item.id || 0) === playlistId)
      if (existingIndex < 0) {
        return { ok: false, error: TEXT.updateOwnedPlaylistFailed }
      }

      const existingPlaylist = basePlaylists[existingIndex]
      const nextName = String(payload?.name || existingPlaylist.name || '').trim()
      if (!nextName) {
        return { ok: false, error: TEXT.updateOwnedPlaylistFailed }
      }

      const nextPlaylist = {
        ...existingPlaylist,
        name: nextName,
        description: String(payload?.description ?? existingPlaylist.description ?? ''),
        coverUrl: payload?.coverFile?.previewUrl || existingPlaylist.coverUrl,
      }
      basePlaylists[existingIndex] = nextPlaylist
      updateMockStats()
      return { ok: true, playlist: buildMockPlaylistSummary(nextPlaylist) }
    },
    deleteOwnedPlaylist: async (payload = {}) => {
      const playlistId = Number(payload?.playlist?.id || payload?.id || 0)
      const existingIndex = basePlaylists.findIndex((item) => Number(item.id || 0) === playlistId)
      if (existingIndex < 0) {
        return { ok: false, error: TEXT.deleteOwnedPlaylistFailed }
      }

      basePlaylists.splice(existingIndex, 1)
      updateMockStats()
      return { ok: true, playlistId }
    },
    addTrackToPlaylist: async () => ({ ok: true }),
    removeTrackFromPlaylist: async () => ({ ok: true }),
    commitPlaylistTrackMove: async (payload = {}) => {
      window.__mockTrackMovePayloads = window.__mockTrackMovePayloads || []
      window.__mockTrackMovePayloads.push({
        sourcePlaylistId: Number(payload?.sourcePlaylistId || 0),
        targetPlaylistId: Number(payload?.targetPlaylistId || 0),
        trackIds: (payload?.trackIds || []).map((trackId) => Number(trackId)),
        sourceTrackIds: (payload?.sourceTracks || []).map((track) => Number(track?.id || 0)),
        targetTrackIds: (payload?.targetTracks || []).map((track) => Number(track?.id || 0)),
      })
      const delay = Math.max(0, Number(params.get('trackMoveDelay') || 0) || 0)
      if (delay > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, delay))
      }
      if (params.get('trackMoveFail') === '1' || window.__mockFailNextTrackMove) {
        window.__mockFailNextTrackMove = false
        return { ok: false, error: TEXT.moveToPlaylistFailed }
      }
      return { ok: true }
    },
    removeSubscribedPlaylist: async (playlist) => {
      const normalizedPlaylistId = Number(playlist?.sourcePlaylistId || playlist?.id || 0)
      const index = basePlaylists.findIndex((playlist) => playlist.id === normalizedPlaylistId)
      if (index < 0) {
        return { ok: false, error: TEXT.removeSubscribedPlaylistFailed }
      }

      const [removedPlaylist] = basePlaylists.splice(index, 1)
      if (removedPlaylist) {
        const entry = takePendingMockSubscribedPlaylistRemoval(normalizedPlaylistId) || {
          playlist: removedPlaylist,
          timer: 0,
        }
        entry.playlist = {
          ...removedPlaylist,
          ...playlist,
          id: normalizedPlaylistId,
          sourcePlaylistId: normalizedPlaylistId,
          subscribed: true,
          isExplore: false,
        }
        entry.timer = window.setTimeout(() => {
          takePendingMockSubscribedPlaylistRemoval(normalizedPlaylistId)
        }, PLAYLIST_UNDO_NOTICE_MS)
        pendingRemovedSubscribedPlaylists.set(normalizedPlaylistId, entry)
      }
      updateMockStats()
      return { ok: true }
    },
    restoreSubscribedPlaylist: async (playlist) => {
      const normalizedPlaylistId = Number(playlist?.id || 0)
      if (normalizedPlaylistId <= 0) {
        return { ok: false, error: TEXT.restoreSubscribedPlaylistFailed }
      }

      const pendingEntry = takePendingMockSubscribedPlaylistRemoval(normalizedPlaylistId)
      if (!basePlaylists.some((item) => item.id === normalizedPlaylistId)) {
        const restoredPlaylist = pendingEntry?.playlist || {
          ...playlist,
          id: normalizedPlaylistId,
          sourcePlaylistId: normalizedPlaylistId,
          subscribed: true,
          isExplore: false,
        }
        basePlaylists.push(restoredPlaylist)
      }

      updateMockStats()
      return { ok: true }
    },
    onProgress: (callback) => {
      progressListeners.add(callback)
      callback({ message: progressive ? '\u6b4c\u5355\u5899\u5df2\u6253\u5f00\uff0c\u6b63\u5728\u7ee7\u7eed\u5c55\u5f00...' : '\u6a21\u62df\u6570\u636e\u5df2\u5c31\u7eea', pct: 100 })
      return () => progressListeners.delete(callback)
    },
    onPlaylistPatch: (callback) => {
      patchListeners.add(callback)
      return () => patchListeners.delete(callback)
    },
    onSubscribedPlaylistRemovalFailed: (callback) => {
      subscribedPlaylistRemovalFailureListeners.add(callback)
      return () => subscribedPlaylistRemovalFailureListeners.delete(callback)
    },
    onVolumeAssistWheel: (callback) => {
      volumeAssistWheelListeners.add(callback)
      return () => volumeAssistWheelListeners.delete(callback)
    },
    getRemoteControlInfo: async () => {
      mockRemoteControlRunning = true
      const result = {
        ok: true,
        running: true,
        port: 45678,
        clientCount: 0,
        lanAvailable: true,
        addresses: ['192.168.1.20'],
        url: 'http://192.168.1.20:45678/?token=mock-pairing-token',
        qrImage: buildMockQrImage('mock-pairing-token'),
      }
      remoteControlStatusListeners.forEach((listener) => listener(result))
      return result
    },
    rotateRemoteControlToken: async () => {
      mockRemoteControlRunning = true
      const token = `mock-pairing-token-${Date.now()}`
      const result = {
        ok: true,
        running: true,
        port: 45678,
        clientCount: 0,
        lanAvailable: true,
        addresses: ['192.168.1.20'],
        url: `http://192.168.1.20:45678/?token=${token}`,
        qrImage: buildMockQrImage(token),
      }
      remoteControlStatusListeners.forEach((listener) => listener(result))
      return result
    },
    stopRemoteControl: async () => {
      mockRemoteControlRunning = false
      const result = { ok: true, running: false, clientCount: 0, lanAvailable: true }
      remoteControlStatusListeners.forEach((listener) => listener(result))
      return result
    },
    publishRemoteControlState: (payload) => {
      window.__mockRemoteControlStates = Array.isArray(window.__mockRemoteControlStates)
        ? [...window.__mockRemoteControlStates, payload]
        : [payload]
    },
    onRemoteControlCommand: (callback) => {
      remoteControlCommandListeners.add(callback)
      return () => remoteControlCommandListeners.delete(callback)
    },
    onRemoteControlStatus: (callback) => {
      remoteControlStatusListeners.add(callback)
      return () => remoteControlStatusListeners.delete(callback)
    },
    getLyricsPrefs: async () => ({
      ok: true,
      lyrics: { enabled: mockLyricsWindowOpen },
      locked: false,
      enabled: mockLyricsWindowOpen,
    }),
    toggleLyricsWindow: async (payload = {}) => {
      mockLyricsWindowOpen = typeof payload?.enabled === 'boolean'
        ? payload.enabled
        : !mockLyricsWindowOpen
      window.__mockLyricsToggleCalls = Array.isArray(window.__mockLyricsToggleCalls)
        ? [...window.__mockLyricsToggleCalls, mockLyricsWindowOpen]
        : [mockLyricsWindowOpen]
      for (const listener of lyricsWindowStateListeners) {
        listener({ enabled: mockLyricsWindowOpen })
      }
      return { ok: true, enabled: mockLyricsWindowOpen }
    },
    onLyricsWindowState: (callback) => {
      lyricsWindowStateListeners.add(callback)
      return () => lyricsWindowStateListeners.delete(callback)
    },
    detectAiCli: async (provider, cliPath = '') => {
      window.__mockDetectAiCliCalls = Array.isArray(window.__mockDetectAiCliCalls)
        ? window.__mockDetectAiCliCalls
        : []
      window.__mockDetectAiCliCalls.push({ provider, cliPath })
      if (window.__mockDetectAiCliResult) {
        return typeof window.__mockDetectAiCliResult === 'function'
          ? window.__mockDetectAiCliResult(provider, cliPath)
          : window.__mockDetectAiCliResult
      }
      return { ok: true, available: false, error: '模拟环境无 CLI', version: '', provider }
    },
    listOllamaModels: async () => ({ ok: true, models: [] }),
    aiChatStart: async (payload = {}) => {
      // 记下最近一次会话 id，供测试钩子派发事件时回填。
      window.__mockAiChatSessionId = payload.sessionId || ''
      window.__mockAiChatStartCalls = Array.isArray(window.__mockAiChatStartCalls)
        ? [...window.__mockAiChatStartCalls, payload]
        : [payload]
      return { ok: true }
    },
    aiChatCancel: async () => ({ ok: true, cancelled: false }),
    onAiChatEvent: (callback) => {
      aiChatEventListeners.add(callback)
      return () => aiChatEventListeners.delete(callback)
    },
  }
  // 测试钩子：向所有监听器派发一条 AI 聊天事件（自动回填当前 sessionId）。
  window.__emitAiChatEvent = (payload = {}) => {
    const event = { sessionId: window.__mockAiChatSessionId || '', ...payload }
    for (const cb of aiChatEventListeners) {
      cb(event)
    }
  }
  window.__mockEmitRemoteControlCommand = (payload = {}) => {
    if (!mockRemoteControlRunning) return
    for (const callback of remoteControlCommandListeners) {
      callback(payload)
    }
  }
  window.__mockEmitRemoteControlStatus = (payload = {}) => {
    if (Object.prototype.hasOwnProperty.call(payload, 'running')) {
      mockRemoteControlRunning = Boolean(payload.running)
    }
    const status = {
      ok: true,
      running: mockRemoteControlRunning,
      clientCount: 0,
      lanAvailable: true,
      ...payload,
    }
    for (const callback of remoteControlStatusListeners) {
      callback(status)
    }
    return status
  }
  return bridge
}

function buildMockQrImage(marker = '') {
  const image = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
      <rect width="320" height="320" fill="#ffffff"/>
      <rect x="18" y="18" width="284" height="284" rx="18" fill="#ffffff" stroke="#111111" stroke-width="10"/>
      <rect x="42" y="42" width="68" height="68" fill="#111111"/>
      <rect x="54" y="54" width="44" height="44" fill="#ffffff"/>
      <rect x="66" y="66" width="20" height="20" fill="#111111"/>
      <rect x="210" y="42" width="68" height="68" fill="#111111"/>
      <rect x="222" y="54" width="44" height="44" fill="#ffffff"/>
      <rect x="234" y="66" width="20" height="20" fill="#111111"/>
      <rect x="42" y="210" width="68" height="68" fill="#111111"/>
      <rect x="54" y="222" width="44" height="44" fill="#ffffff"/>
      <rect x="66" y="234" width="20" height="20" fill="#111111"/>
      <rect x="146" y="42" width="20" height="20" fill="#111111"/>
      <rect x="146" y="74" width="20" height="20" fill="#111111"/>
      <rect x="134" y="118" width="32" height="32" fill="#111111"/>
      <rect x="190" y="134" width="20" height="20" fill="#111111"/>
      <rect x="150" y="166" width="24" height="24" fill="#111111"/>
      <rect x="182" y="182" width="44" height="20" fill="#111111"/>
      <rect x="146" y="214" width="20" height="20" fill="#111111"/>
      <rect x="178" y="230" width="20" height="20" fill="#111111"/>
      <text x="160" y="298" font-size="20" font-family="sans-serif" text-anchor="middle" fill="#111111">\u6b4c\u5355\u5899</text>
    </svg>
  `)}`
  return marker ? `${image}#${encodeURIComponent(marker)}` : image
}

function buildHugeMockPlaylists() {
  const playlists = []

  for (let index = 0; index < 36; index += 1) {
    const owned = index < 18
    playlists.push(buildMockPlaylist(
      1000 + index,
      owned && index === 0 ? '\u6211\u559c\u6b22\u7684\u97f3\u4e50' : `${owned ? '\u81ea\u5efa' : '\u6536\u85cf'}\u5927\u6b4c\u5355 ${index + 1}`,
      180 + ((index % 6) * 24),
      owned ? 1 : 200 + index,
      !owned,
      '',
      { specialType: owned && index === 0 ? 5 : 0 }
    ))
  }

  return playlists
}

function buildMockExplorePlaylists() {
  const buildExplicitMockTrack = (id, name, artistId, artistName, albumId = 1) => ({
    artistEntries: [{ id: artistId, name: artistName }],
    albumId,
    albumCoverUrl: buildMockCover(albumId),
    id,
    name,
    artists: [artistName],
    album: `\u4e13\u8f91 ${albumId}`,
    durationMs: 180000,
  })

  return [
    buildMockPlaylist(901, '\u6bcf\u65e5\u63a8\u9001 \u665a\u95f4\u653e\u677e', 32, 3001, true, '', {
      creatorName: '\u4e91\u97f3\u4e50\u65e5\u63a8',
      exploreSourceLabel: '\u6bcf\u65e5\u63a8\u9001',
      isExplore: true,
      playCount: 320000,
    }),
    buildMockPlaylist(902, '\u6bcf\u65e5\u63a8\u9001 \u96e8\u591c\u57ce\u5e02', 28, 3002, true, '', {
      creatorName: '\u4e91\u97f3\u4e50\u65e5\u63a8',
      exploreSourceLabel: '\u6bcf\u65e5\u63a8\u9001',
      isExplore: true,
      playCount: 285000,
    }),
    buildMockPlaylist(903, '\u793e\u533a\u7cbe\u9009 \u827a\u672f\u5bb6 5 \u591c\u822a\u7cbe\u9009', 12, 4001, true, '', {
      creatorName: '\u6a59\u5b50\u7535\u53f0',
      exploreSourceLabel: '\u793e\u533a\u7cbe\u9009',
      isExplore: true,
      playCount: 810000,
      tracks: [
        buildExplicitMockTrack(101005, '\u6211\u559c\u6b22\u7684\u97f3\u4e50 5', 5, '\u827a\u672f\u5bb6 5', 5),
        buildExplicitMockTrack(903002, '\u591c\u822a\u7cbe\u9009 2', 2, '\u827a\u672f\u5bb6 2', 2),
        buildExplicitMockTrack(903003, '\u591c\u822a\u7cbe\u9009 3', 5, '\u827a\u672f\u5bb6 5', 6),
        buildExplicitMockTrack(903004, '\u591c\u822a\u7cbe\u9009 4', 1, '\u827a\u672f\u5bb6 1', 3),
      ],
    }),
    buildMockPlaylist(904, '\u793e\u533a\u7cbe\u9009 \u827a\u672f\u5bb6 5 \u6807\u9898\u515a', 4, 4002, true, '', {
      creatorName: '\u591c\u884c\u7535\u53f0',
      exploreSourceLabel: '\u793e\u533a\u7cbe\u9009',
      isExplore: true,
      playCount: 670000,
      tracks: [
        buildExplicitMockTrack(904001, '\u5047\u547d\u4e2d 1', 1, '\u827a\u672f\u5bb6 1', 1),
        buildExplicitMockTrack(904002, '\u5047\u547d\u4e2d 2', 2, '\u827a\u672f\u5bb6 2', 2),
        buildExplicitMockTrack(904003, '\u5047\u547d\u4e2d 3', 1, '\u827a\u672f\u5bb6 1', 3),
        buildExplicitMockTrack(904004, '\u5047\u547d\u4e2d 4', 2, '\u827a\u672f\u5bb6 2', 4),
      ],
    }),
    buildMockPlaylist(905, '\u793e\u533a\u7cbe\u9009 \u706f\u4e0b Jazz', 25, 4003, true, '', {
      creatorName: '\u9ed1\u80f6\u4ff1\u4e50\u90e8',
      exploreSourceLabel: '\u793e\u533a\u7cbe\u9009',
      isExplore: true,
      playCount: 510000,
    }),
    buildMockPlaylist(906, '\u641c\u7d22\u70ed\u95e8 \u827a\u672f\u5bb6 5 \u57ce\u5e02\u56de\u58f0', 4, 4004, true, '', {
      creatorName: '\u7535\u53f0 FM',
      exploreSourceLabel: '\u793e\u533a\u7cbe\u9009',
      isExplore: true,
      playCount: 430000,
      tracks: [
        buildExplicitMockTrack(102005, '\u81ea\u5efa\u7535\u5b50 5', 5, '\u827a\u672f\u5bb6 5', 5),
        buildExplicitMockTrack(906002, '\u57ce\u5e02\u56de\u58f0 2', 3, '\u827a\u672f\u5bb6 3', 6),
        buildExplicitMockTrack(906003, '\u57ce\u5e02\u56de\u58f0 3', 5, '\u827a\u672f\u5bb6 5', 7),
        buildExplicitMockTrack(906004, '\u57ce\u5e02\u56de\u58f0 4', 4, '\u827a\u672f\u5bb6 4', 8),
      ],
    }),
  ]
}

function buildMockPlaylist(id, name, trackCount, creatorId, subscribed, trackError = '', options = {}) {
  const explicitTracks = Array.isArray(options.tracks) ? options.tracks : null
  const tracks = explicitTracks || (trackError ? [] : Array.from({ length: trackCount }, (_, index) => ({
    artistEntries: [{
      id: (index % 5) + 1,
      name: `\u827a\u672f\u5bb6 ${((index % 5) + 1)}`,
    }],
    albumId: (index % 9) + 1,
    albumCoverUrl: buildMockCover((index % 9) + 1),
    id: id * 1000 + index + 1,
    position: index + 1,
    name: `${name} ${index + 1}`,
    artists: [`\u827a\u672f\u5bb6 ${((index % 5) + 1)}`],
    album: `\u4e13\u8f91 ${((index % 9) + 1)}`,
    durationMs: 160000 + ((index % 6) * 10000),
  })))

  return {
    id,
    sourcePlaylistId: Number(options.sourcePlaylistId || id),
    name,
    trackCount,
    coverUrl: options.coverUrl || buildMockCover(id),
    specialType: Number(options.specialType || 0),
    trackUpdateTime: Number(options.trackUpdateTime || 0),
    updateTime: Number(options.updateTime || 0),
    subscribed,
    creatorId,
    creatorName: options.creatorName || '',
    description: options.description || '',
    playCount: Number(options.playCount || 0),
    copywriter: options.copywriter || '',
    exploreSourceLabel: options.exploreSourceLabel || '',
    sourcePlatform: options.sourcePlatform || '',
    platformPlaylistId: String(options.platformPlaylistId || '').trim(),
    platformOwnerId: String(options.platformOwnerId || '').trim(),
    externalUrl: String(options.externalUrl || '').trim(),
    importReadOnly: Boolean(options.importReadOnly),
    isExplore: Boolean(options.isExplore),
    tracks,
    tracksError: trackError,
    hydrated: options.hydrated !== undefined ? Boolean(options.hydrated) : !options.hydrating,
    hydrating: Boolean(options.hydrating),
  }
}

function buildGalaxyMockPlaylists() {
  const groups = ['爵士', '古典', '后摇', '电子', '民谣', '动画']
  const playlists = []
  groups.forEach((group, groupIndex) => {
    for (let slot = 0; slot < 5; slot += 1) {
      const id = 300 + groupIndex * 10 + slot
      const trackCount = 10 + ((groupIndex * 7 + slot * 13) % 5) * 12
      const tracks = Array.from({ length: trackCount }, (_, index) => {
        // 大部分歌手来自本组，每七首混进一位隔壁组的，组和组之间才连得上
        const borrowed = index % 7 === 6
        const artistGroup = borrowed ? (groupIndex + 1) % groups.length : groupIndex
        const artistSlot = (index * 3 + slot * 2) % 8
        const artistId = artistGroup * 100 + artistSlot + 1
        const artistName = `${groups[artistGroup]}乐手 ${artistSlot + 1}`
        return {
          id: id * 1000 + index + 1,
          position: index + 1,
          name: `${group}小品 ${slot + 1}-${index + 1}`,
          artists: [artistName],
          artistEntries: [{ id: artistId, name: artistName }],
          album: `${group}专辑 ${(index % 4) + 1}`,
          albumId: artistId * 10 + (index % 4) + 1,
          albumCoverUrl: buildMockCover(artistId),
          durationMs: 170000 + ((index % 5) * 9000),
        }
      })
      playlists.push(buildMockPlaylist(id, `${group} ${slot + 1}`, trackCount, slot < 3 ? 1 : 2, slot >= 3, '', { tracks }))
    }
  })
  return playlists
}

// 星图演示用的推荐歌单：四张各贴一种风格，一张两种风格掺半，一张跟谁都不沾边
function buildGalaxyMockExplorePlaylists() {
  const groups = ['爵士', '古典', '后摇', '电子', '民谣', '动画']
  const specs = [
    { id: 951, name: '深夜小号', mix: [0], label: '根据你常听的爵士推荐' },
    { id: 952, name: '羽管键琴与赋格', mix: [1], label: '每日推荐' },
    { id: 953, name: '合成器公路', mix: [3], label: '每日推荐' },
    { id: 954, name: '篝火边的吉他', mix: [4], label: '社区精选' },
    { id: 955, name: '失真与弦乐', mix: [2, 1], label: '社区精选' },
    { id: 956, name: '海风电台', mix: [], label: '社区精选' },
  ]
  return specs.map((spec, specIndex) => {
    const trackCount = 14 + specIndex * 5
    const tracks = Array.from({ length: trackCount }, (_, index) => {
      const groupIndex = spec.mix.length ? spec.mix[index % spec.mix.length] : -1
      // 每三首里有一首是星图里没出现过的新歌手
      const stranger = groupIndex < 0 || index % 3 === 2
      const artistSlot = (index * 5 + specIndex) % 8
      const artistId = stranger ? 9000 + specIndex * 10 + (index % 6) : groupIndex * 100 + artistSlot + 1
      const artistName = stranger ? `新面孔 ${specIndex + 1}-${(index % 6) + 1}` : `${groups[groupIndex]}乐手 ${artistSlot + 1}`
      return {
        id: spec.id * 1000 + index + 1,
        position: index + 1,
        name: `${spec.name} ${index + 1}`,
        artists: [artistName],
        artistEntries: [{ id: artistId, name: artistName }],
        album: `${spec.name}专辑 ${(index % 3) + 1}`,
        albumId: spec.id * 10 + (index % 3) + 1,
        albumCoverUrl: buildMockCover(artistId),
        durationMs: 175000 + ((index % 5) * 8000),
      }
    })
    return buildMockPlaylist(spec.id, spec.name, trackCount, 5000 + specIndex, true, '', {
      creatorName: '云音乐推荐',
      exploreSourceLabel: spec.label,
      isExplore: true,
      playCount: 120000 + specIndex * 31000,
      tracks,
    })
  })
}

function buildMockTrackFromSeed(id, name, options = {}) {
  const normalizedId = Number(id || 0)
  const artistId = Number(options.artistId || ((Math.abs(normalizedId) % 5) + 1))
  const albumId = Number(options.albumId || ((Math.abs(normalizedId) % 9) + 1))
  const artistName = options.artistName || `艺术家 ${artistId}`

  return {
    id: normalizedId,
    position: Number(options.position || 1),
    name: String(name || `歌曲 ${normalizedId}`),
    artists: [artistName],
    artistEntries: [{ id: artistId, name: artistName }],
    album: options.album || `专辑 ${albumId}`,
    albumId,
    albumCoverUrl: options.albumCoverUrl || buildMockCover(albumId),
    durationMs: Number(options.durationMs || 180000),
    sourcePlatform: String(options.sourcePlatform || '').trim(),
    externalUrl: String(options.externalUrl || '').trim(),
  }
}

function seedMockLikedPlaylistOverlap(playlists) {
  const likedPlaylist = (playlists || []).find((playlist) => Number(playlist?.specialType || 0) === 5)
  const ownedPlaylist = (playlists || []).find((playlist) =>
    Number(playlist?.creatorId || 0) === 1
    && Number(playlist?.specialType || 0) !== 5
    && Array.isArray(playlist?.tracks)
    && playlist.tracks.length >= 6
  )

  if (!likedPlaylist || !Array.isArray(likedPlaylist.tracks) || likedPlaylist.tracks.length < 2 || !ownedPlaylist) {
    return playlists
  }

  const existingTrack = ownedPlaylist.tracks[5]
  if (!existingTrack) {
    return playlists
  }

  ownedPlaylist.tracks[5] = {
    ...likedPlaylist.tracks[1],
    position: existingTrack.position,
  }

  return playlists
}

function buildMockArtistSongStore(playlists) {
  const grouped = new Map()

  for (const playlist of playlists || []) {
    for (const track of playlist.tracks || []) {
      const artistEntries = Array.isArray(track.artistEntries) && track.artistEntries.length
        ? track.artistEntries
        : (track.artists || []).map((artist) => ({
          id: 0,
          name: String(artist || '').trim(),
        })).filter((artist) => artist.name)

      for (const artist of artistEntries) {
        const artistId = Number(artist?.id || 0)
        if (artistId <= 0) {
          continue
        }

        if (!grouped.has(artistId)) {
          grouped.set(artistId, new Map())
        }

        const bucket = grouped.get(artistId)
        if (!bucket.has(track.id)) {
          bucket.set(track.id, {
            ...track,
            artistEntries: artistEntries.map((entry) => ({
              id: Number(entry?.id || 0),
              name: String(entry?.name || '').trim(),
            })).filter((entry) => entry.name),
            artists: Array.isArray(track.artists) ? track.artists.slice() : [],
          })
        }
      }
    }
  }

  const store = {
    byId: new Map(),
    byName: new Map(),
  }
  for (const [artistId, trackMap] of grouped.entries()) {
    const artistName = trackMap.values().next().value?.artistEntries?.find((artist) => Number(artist.id || 0) === artistId)?.name
      || `\u827a\u672f\u5bb6 ${artistId}`
    const localTracks = [...trackMap.values()].sort((left, right) => left.id - right.id)
    const fillerCount = Math.max(0, 160 - localTracks.length)
    const fillerTracks = Array.from({ length: fillerCount }, (_, index) => ({
      id: artistId * 1000000 + index + 1,
      position: localTracks.length + index + 1,
      name: `${artistName} \u70ed\u95e8\u5355\u66f2 ${index + 1}`,
      artists: [artistName],
      artistEntries: [{ id: artistId, name: artistName }],
      album: `\u70ed\u95e8\u4e13\u8f91 ${Math.floor(index / 10) + 1}`,
      albumId: artistId * 10000 + index + 1,
      albumCoverUrl: buildMockCover(artistId * 10 + index + 1),
      durationMs: 180000 + ((index % 7) * 8000),
    }))
    store.byId.set(artistId, [...localTracks, ...fillerTracks])
    store.byName.set(normalizeQuery(artistName), artistId)
  }

  return store
}

function buildMockCover(seed) {
  const digit = String(seed).slice(-2)
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="#f5f5f5"/>
      <rect x="6" y="6" width="52" height="52" rx="8" fill="#111111"/>
      <text x="32" y="38" font-size="18" font-family="sans-serif" text-anchor="middle" fill="#ffffff">${digit}</text>
    </svg>
  `)}`
}

function buildMockRecommendations(seed, count = RECOMMENDATION_FETCH_COUNT) {
  return Array.from({ length: count }, (_, index) => ({
    id: seed * 100000 + index + 1,
    position: index + 1,
    name: `\u63a8\u8350 ${index + 1}`,
    artists: [`\u63a8\u8350\u827a\u4eba ${index + 1}`],
    album: `\u63a8\u8350\u4e13\u8f91 ${index + 1}`,
    albumId: seed * 10 + index + 1,
    albumCoverUrl: buildMockCover(seed + index + 1),
    durationMs: 185000 + index * 9000,
  }))
}

function toCountMap(counts) {
  const map = new Map()
  for (const [trackId, count] of Object.entries(counts || {})) {
    const normalizedTrackId = Number(trackId)
    const normalizedCount = Number(count || 0)
    if (normalizedTrackId > 0 && normalizedCount > 0) {
      map.set(normalizedTrackId, normalizedCount)
    }
  }
  return map
}

function hydratePlaybackStats(playback = {}) {
  state.localPlayCounts = toCountMap(playback.localPlayCounts)
  state.cloudPlayCounts = toCountMap(playback.cloudPlayCounts)
  rebuildTrackPlayTiers()
}

function rebuildTrackPlayTiers() {
  const combined = new Map()
  const uniqueTrackIds = new Set()

  for (const playlist of state.playlists) {
    for (const track of playlist.tracks || []) {
      uniqueTrackIds.add(track.id)
    }
  }

  for (const trackId of uniqueTrackIds) {
    const total = Number(state.localPlayCounts.get(trackId) || 0) + Number(state.cloudPlayCounts.get(trackId) || 0)
    if (total > 0) {
      combined.set(trackId, total)
    }
  }

  state.combinedPlayCounts = combined
  state.trackPlayTiers = buildTrackPlayTierMap(combined)
  // 星图上常听的歌长成的地貌跟着变
  scheduleGalaxyRefresh()
}

function buildTrackPlayTierMap(playCounts) {
  const sorted = [...playCounts.entries()]
    .filter(([, count]) => Number(count || 0) > 0)
    .sort((left, right) => right[1] - left[1] || left[0] - right[0])

  const tierMap = new Map()
  if (!sorted.length) {
    return tierMap
  }

  const goldCount = Math.max(1, Math.ceil(sorted.length * 0.01))
  const starCount = Math.max(goldCount, Math.ceil(sorted.length * 0.1))

  for (let index = 0; index < sorted.length; index += 1) {
    const [trackId] = sorted[index]
    if (index < goldCount) {
      tierMap.set(trackId, 'gold')
    } else if (index < starCount) {
      tierMap.set(trackId, 'star')
    }
  }

  return tierMap
}

function getTrackPlayTier(trackId) {
  return state.trackPlayTiers.get(Number(trackId)) || ''
}

function normalizeUiScale(input) {
  const numeric = Number(input)
  if (!Number.isFinite(numeric)) {
    return UI_SCALE_DEFAULT
  }

  return clamp(
    Math.round(numeric / UI_SCALE_STEP) * UI_SCALE_STEP,
    UI_SCALE_MIN,
    UI_SCALE_MAX
  )
}

function normalizeLikedPlaylistDisplayMode(input) {
  if (input === LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED) {
    return LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED
  }

  if (input === LIKED_PLAYLIST_DISPLAY_MODE_HIDDEN) {
    return LIKED_PLAYLIST_DISPLAY_MODE_HIDDEN
  }

  return LIKED_PLAYLIST_DISPLAY_MODE_ALL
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

function normalizeVolumeAssistTarget(input) {
  return input === VOLUME_ASSIST_TARGET_SYSTEM
    ? VOLUME_ASSIST_TARGET_SYSTEM
    : VOLUME_ASSIST_TARGET_APP
}

function normalizeVolumeAssistHotkey(input) {
  const tokens = String(input || '')
    .split('+')
    .map((token) => token.trim())
    .filter(Boolean)

  const modifierMap = new Map([
    ['control', 'Ctrl'],
    ['ctrl', 'Ctrl'],
    ['shift', 'Shift'],
    ['alt', 'Alt'],
    ['option', 'Alt'],
    ['meta', 'Meta'],
    ['cmd', 'Meta'],
    ['command', 'Meta'],
    ['super', 'Meta'],
    ['win', 'Meta'],
    ['windows', 'Meta'],
  ])
  const modifierOrder = ['Ctrl', 'Shift', 'Alt', 'Meta']
  const modifiers = new Set()
  let mainKey = ''

  for (const token of tokens) {
    const mappedModifier = modifierMap.get(token.toLowerCase())
    if (mappedModifier) {
      modifiers.add(mappedModifier)
      continue
    }

    if (!mainKey) {
      mainKey = token.length === 1 ? token.toUpperCase() : token
    }
  }

  const parts = modifierOrder.filter((modifier) => modifiers.has(modifier))
  if (mainKey) {
    parts.push(mainKey)
  }

  return parts.length ? parts.join('+') : VOLUME_ASSIST_DEFAULT_HOTKEY
}

function normalizeVolumeAssistSettings(input = {}) {
  const raw = input && typeof input === 'object' ? input : {}
  return {
    enabled: Boolean(raw.enabled),
    target: normalizeVolumeAssistTarget(raw.target),
    hotkey: normalizeVolumeAssistHotkey(raw.hotkey),
  }
}

function formatHotkeyFromKeyboardEvent(event) {
  const modifiers = []
  if (event.ctrlKey) modifiers.push('Ctrl')
  if (event.shiftKey) modifiers.push('Shift')
  if (event.altKey) modifiers.push('Alt')
  if (event.metaKey) modifiers.push('Meta')

  const rawKey = String(event.key || '').trim()
  const modifierKeyMap = {
    Control: 'Ctrl',
    Shift: 'Shift',
    Alt: 'Alt',
    Meta: 'Meta',
    OS: 'Meta',
  }
  const mainKey = modifierKeyMap[rawKey]
    ? ''
    : normalizeKeyboardMainKey(rawKey, event.code)
  const hotkey = [...modifiers, mainKey].filter(Boolean).join('+')
  return normalizeVolumeAssistHotkey(hotkey)
}

function normalizeKeyboardMainKey(key, code) {
  if (!key) {
    return ''
  }

  if (key === ' ') {
    return 'Space'
  }

  if (key.length === 1) {
    return key.toUpperCase()
  }

  if (/^Arrow/.test(key)) {
    return key.replace(/^Arrow/, '')
  }

  if (key === 'Esc') {
    return 'Escape'
  }

  const normalizedCode = String(code || '')
  if (/^Digit\d$/.test(normalizedCode)) {
    return normalizedCode.replace('Digit', '')
  }

  return key
}

function getPressedKeySetValue(event) {
  const normalizedKey = normalizeKeyboardMainKey(event.key, event.code)
  return normalizedKey ? normalizedKey.toLowerCase() : ''
}

function isVolumeAssistHotkeyPressed(event, hotkey, pressedKeys = state.volumeAssist.pressedKeys) {
  const tokens = normalizeVolumeAssistHotkey(hotkey).split('+').filter(Boolean)
  const modifiers = new Set(tokens.filter((token) => ['Ctrl', 'Shift', 'Alt', 'Meta'].includes(token)))
  const mainKey = tokens.find((token) => !modifiers.has(token)) || ''

  if (modifiers.has('Ctrl') && !event.ctrlKey) return false
  if (modifiers.has('Shift') && !event.shiftKey) return false
  if (modifiers.has('Alt') && !event.altKey) return false
  if (modifiers.has('Meta') && !event.metaKey) return false

  if (!mainKey) {
    return modifiers.size > 0
  }

  return pressedKeys?.has(mainKey.toLowerCase())
}

function normalizeArtistTrackDisplayLimit(input) {
  const numeric = Number(input)
  if (!Number.isFinite(numeric)) {
    return ARTIST_TRACK_DISPLAY_LIMIT_DEFAULT
  }

  return clamp(
    Math.round(numeric),
    ARTIST_TRACK_DISPLAY_LIMIT_MIN,
    ARTIST_TRACK_DISPLAY_LIMIT_MAX
  )
}

function normalizeCollapsedPlaylistIds(input) {
  if (!Array.isArray(input)) {
    return []
  }

  const seen = new Set()
  const ids = []

  for (const value of input) {
    const normalizedId = Math.trunc(Number(value || 0))
    if (!Number.isSafeInteger(normalizedId) || normalizedId === 0 || seen.has(normalizedId)) {
      continue
    }

    seen.add(normalizedId)
    ids.push(normalizedId)
  }

  return ids.sort((left, right) => left - right)
}

function normalizePlaylistOrderIds(input) {
  if (!Array.isArray(input)) {
    return []
  }

  const seen = new Set()
  const ids = []

  for (const value of input) {
    const normalizedId = Math.trunc(Number(value || 0))
    if (!Number.isSafeInteger(normalizedId) || normalizedId === 0 || seen.has(normalizedId)) {
      continue
    }

    seen.add(normalizedId)
    ids.push(normalizedId)
  }

  return ids
}

function normalizePlaylistOrderByTab(input = {}) {
  return {
    owned: normalizePlaylistOrderIds(input?.owned),
    spotify: normalizePlaylistOrderIds(input?.spotify),
    subscribed: normalizePlaylistOrderIds(input?.subscribed),
    explore: normalizePlaylistOrderIds(input?.explore),
    artists: normalizePlaylistOrderIds(input?.artists),
    concerts: normalizePlaylistOrderIds(input?.concerts),
  }
}

function normalizePlaylistWallLayout(input = {}) {
  const rawColumns = Math.trunc(Number(input?.columns || 0))
  const rawColumnPlaylistIds = Array.isArray(input?.columnPlaylistIds)
    ? input.columnPlaylistIds
    : []
  const normalizedColumnPlaylistIds = rawColumnPlaylistIds
    .map((columnPlaylistIds) => normalizePlaylistOrderIds(columnPlaylistIds))
    .slice(0, WALL_MAX_COLUMNS)
  const columns = clamp(
    rawColumns > 0 ? rawColumns : normalizedColumnPlaylistIds.length,
    0,
    WALL_MAX_COLUMNS
  )

  return {
    columns,
    columnPlaylistIds: Array.from({ length: columns }, (_, index) => normalizedColumnPlaylistIds[index] || []),
  }
}

function normalizePlaylistWallLayoutByTab(input = {}) {
  return {
    owned: normalizePlaylistWallLayout(input?.owned),
    spotify: normalizePlaylistWallLayout(input?.spotify),
    subscribed: normalizePlaylistWallLayout(input?.subscribed),
    explore: normalizePlaylistWallLayout(input?.explore),
    artists: normalizePlaylistWallLayout(input?.artists),
    concerts: normalizePlaylistWallLayout(input?.concerts),
  }
}

function normalizeUiSessionState(input = {}) {
  return {
    playlistOrderByTab: normalizePlaylistOrderByTab(input?.playlistOrderByTab),
    playlistWallLayoutByTab: normalizePlaylistWallLayoutByTab(input?.playlistWallLayoutByTab),
    collapsedPlaylistIds: normalizeCollapsedPlaylistIds(input?.collapsedPlaylistIds),
  }
}

function arraysEqual(left, right) {
  if (left === right) {
    return true
  }

  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
    return false
  }

  return left.every((value, index) => value === right[index])
}

function getAudioQualityRank(quality) {
  switch (normalizeAudioQualityPreference(quality)) {
    case AUDIO_QUALITY_STANDARD:
      return 0
    case AUDIO_QUALITY_EXHIGH:
      return 1
    case AUDIO_QUALITY_LOSSLESS:
      return 2
    default:
      return 3
  }
}

function capAudioQualityPreference(preferredQuality, capQuality) {
  const preferred = normalizeAudioQualityPreference(preferredQuality)
  const cap = normalizeAudioQualityPreference(capQuality)
  return getAudioQualityRank(preferred) <= getAudioQualityRank(cap)
    ? preferred
    : cap
}

function getNavigatorConnection() {
  return window.__mockConnection
    || navigator.connection
    || navigator.mozConnection
    || navigator.webkitConnection
    || null
}

function getNetworkAudioQualityCap() {
  if (navigator.onLine === false) {
    return AUDIO_QUALITY_STANDARD
  }

  const connection = getNavigatorConnection()
  if (!connection) {
    return AUDIO_QUALITY_BEST
  }

  if (connection.saveData) {
    return AUDIO_QUALITY_STANDARD
  }

  const effectiveType = String(connection.effectiveType || '').toLowerCase()
  const downlink = Number(connection.downlink || 0)

  if (effectiveType === 'slow-2g' || effectiveType === '2g') {
    return AUDIO_QUALITY_STANDARD
  }

  if (effectiveType === '3g') {
    return AUDIO_QUALITY_EXHIGH
  }

  if (Number.isFinite(downlink) && downlink > 0) {
    if (downlink < 1) {
      return AUDIO_QUALITY_STANDARD
    }

    if (downlink < 2.5) {
      return AUDIO_QUALITY_EXHIGH
    }
  }

  return AUDIO_QUALITY_BEST
}

function getRequestedAudioQualityPreference(preferredQuality = state.settings.defaultAudioQuality) {
  const normalizedPreferredQuality = normalizeAudioQualityPreference(preferredQuality)
  if (!state.settings.autoAdjustAudioQuality) {
    return normalizedPreferredQuality
  }

  return capAudioQualityPreference(normalizedPreferredQuality, getNetworkAudioQualityCap())
}

function getUiScaleFactor() {
  return normalizeUiScale(state.settings.uiScale) / 100
}

function getPlaylistCollapseId(playlistOrId) {
  if (playlistOrId && typeof playlistOrId === 'object') {
    return Math.trunc(Number(playlistOrId.id || 0))
  }

  return Math.trunc(Number(playlistOrId || 0))
}

function isPlaylistCollapsed(playlistOrId) {
  const playlistId = getPlaylistCollapseId(playlistOrId)
  if (!Number.isSafeInteger(playlistId) || playlistId === 0) {
    return false
  }

  const tab = getPlaylistTab(playlistOrId)
  if (!tab) {
    return false
  }

  return getCollapsedPlaylistIdsForTab(tab).includes(playlistId)
}

function getRenderablePlaylistTracks(playlist) {
  if (isPlaylistCollapsed(playlist)) {
    return []
  }

  return playlist.wallTracks || []
}

function getLayoutMetrics() {
  const scale = getUiScaleFactor()
  return {
    cardWidth: Math.max(144, Math.round(WALL_MIN_CARD_WIDTH * scale)),
    gap: Math.max(4, Math.round(WALL_GAP * scale)),
    rowHeight: Math.max(18, Math.round(WALL_ROW_HEIGHT * scale)),
    headerHeight: Math.max(30, Math.round(PLAYLIST_HEADER_HEIGHT * scale)),
    footerHeight: Math.max(0, Math.round(PLAYLIST_FOOTER_HEIGHT * scale)),
    placeholderHeight: Math.max(24, Math.round(PLAYLIST_PLACEHOLDER_HEIGHT * scale)),
    recommendationHeight: Math.max(90, Math.round(PLAYLIST_RECOMMENDATION_HEIGHT * scale)),
    overscanPx: Math.max(WALL_OVERSCAN_PX, Math.round(WALL_OVERSCAN_PX * scale)),
    albumHoverGap: Math.max(4, Math.round(ALBUM_HOVER_ROW_GAP * scale)),
    albumHoverPadding: Math.max(6, Math.round(ALBUM_HOVER_PADDING * scale)),
    wallPaddingX: Math.max(8, Math.round(10 * scale)),
  }
}

function cacheRefs() {
  refs.loading = document.getElementById('loading')
  refs.loadingStage = document.getElementById('loading-stage')
  refs.progressBar = document.getElementById('progress-bar')
  refs.authScreen = document.getElementById('auth-screen')
  refs.authQrImage = document.getElementById('auth-qr-image')
  refs.authStage = document.getElementById('auth-stage')
  refs.authRefreshBtn = document.getElementById('auth-refresh-btn')
  refs.authSpotifyAutoLoginBtn = document.getElementById('auth-spotify-auto-login-btn')
  refs.app = document.getElementById('app')
  refs.accountLine = document.getElementById('account-line')
  refs.tabOwned = document.getElementById('tab-owned')
  refs.tabSpotify = document.getElementById('tab-spotify')
  refs.tabSubscribed = document.getElementById('tab-subscribed')
  refs.tabExplore = document.getElementById('tab-explore')
  refs.tabArtists = document.getElementById('tab-artists')
  refs.tabConcerts = document.getElementById('tab-concerts')
  refs.tabOwnedCount = document.getElementById('tab-owned-count')
  refs.tabSpotifyCount = document.getElementById('tab-spotify-count')
  refs.tabSubscribedCount = document.getElementById('tab-subscribed-count')
  refs.tabExploreCount = document.getElementById('tab-explore-count')
  refs.tabArtistsCount = document.getElementById('tab-artists-count')
  refs.tabConcertsCount = document.getElementById('tab-concerts-count')
  refs.searchInput = document.getElementById('search-input')
  refs.searchDirectBtn = document.getElementById('search-direct-btn')
  refs.searchClearBtn = document.getElementById('search-clear-btn')
  refs.directSongPanel = document.getElementById('direct-song-panel')
  refs.directSongDragHandle = document.getElementById('direct-song-drag-handle')
  refs.directSongCloseBtn = document.getElementById('direct-song-close-btn')
  refs.directSongTitle = document.getElementById('direct-song-title')
  refs.directSongMeta = document.getElementById('direct-song-meta')
  refs.directSongBody = document.getElementById('direct-song-body')
  refs.directSongStatus = document.getElementById('direct-song-status')
  refs.directSongList = document.getElementById('direct-song-list')
  refs.concertLocationFilter = document.getElementById('concert-location-filter')
  refs.createOwnedPlaylistBtn = document.getElementById('create-owned-playlist-btn')
  refs.themeToggleBtn = document.getElementById('theme-toggle-btn')
  refs.locateCurrentBtn = document.getElementById('locate-current-btn')
  refs.galaxyBtn = document.getElementById('galaxy-btn')
  refs.galaxyView = document.getElementById('galaxy-view')
  refs.galaxyCanvas = document.getElementById('galaxy-canvas')
  refs.galaxyOverlay = document.getElementById('galaxy-overlay')
  refs.galaxyEmptyTitle = document.getElementById('galaxy-empty-title')
  refs.galaxyEmptyCopy = document.getElementById('galaxy-empty-copy')
  refs.galaxyTooltip = document.getElementById('galaxy-tooltip')
  refs.galaxyEmpty = document.getElementById('galaxy-empty')
  refs.galaxyHint = document.getElementById('galaxy-hint')
  refs.galaxyPlanetBar = document.getElementById('galaxy-planet-bar')
  refs.galaxyPlanetName = document.getElementById('galaxy-planet-name')
  refs.galaxyPlanetMeta = document.getElementById('galaxy-planet-meta')
  refs.galaxyBackBtn = document.getElementById('galaxy-back-btn')
  refs.galaxyFilterBar = document.getElementById('galaxy-filter-bar')
  refs.galaxyRoamBtn = document.getElementById('galaxy-roam-btn')
  refs.galaxyOpenWallBtn = document.getElementById('galaxy-open-wall-btn')
  refs.galaxyMoonBar = document.getElementById('galaxy-moon-bar')
  refs.galaxyMoonText = document.getElementById('galaxy-moon-text')
  refs.galaxyMoonAddBtn = document.getElementById('galaxy-moon-add-btn')
  refs.settingsBtn = document.getElementById('settings-btn')
  refs.settingsPanel = document.getElementById('settings-panel')
  refs.settingsCloseBtn = document.getElementById('settings-close-btn')
  refs.settingsBackdrop = document.getElementById('settings-backdrop')
  refs.remoteControlPairing = document.getElementById('remote-control-pairing')
  refs.remoteControlQr = document.getElementById('remote-control-qr')
  refs.remoteControlAddress = document.getElementById('remote-control-address')
  refs.remoteControlStartBtn = document.getElementById('remote-control-start-btn')
  refs.remoteControlRefreshBtn = document.getElementById('remote-control-refresh-btn')
  refs.remoteControlStopBtn = document.getElementById('remote-control-stop-btn')
  refs.remoteControlStatus = document.getElementById('remote-control-status')
  refs.playlistEditorBackdrop = document.getElementById('playlist-editor-backdrop')
  refs.playlistEditor = document.getElementById('playlist-editor')
  refs.playlistEditorForm = document.getElementById('playlist-editor-form')
  refs.playlistEditorKicker = document.getElementById('playlist-editor-kicker')
  refs.playlistEditorTitle = document.getElementById('playlist-editor-title')
  refs.playlistEditorCloseBtn = document.getElementById('playlist-editor-close-btn')
  refs.playlistEditorName = document.getElementById('playlist-editor-name')
  refs.playlistEditorDescription = document.getElementById('playlist-editor-description')
  refs.playlistEditorCoverInput = document.getElementById('playlist-editor-cover-input')
  refs.playlistEditorCoverPreview = document.getElementById('playlist-editor-cover-preview')
  refs.playlistEditorCoverEmpty = document.getElementById('playlist-editor-cover-empty')
  refs.playlistEditorCoverResetBtn = document.getElementById('playlist-editor-cover-reset-btn')
  refs.playlistEditorDeleteBtn = document.getElementById('playlist-editor-delete-btn')
  refs.playlistEditorCancelBtn = document.getElementById('playlist-editor-cancel-btn')
  refs.playlistEditorSaveBtn = document.getElementById('playlist-editor-save-btn')
  refs.quickAddBackdrop = document.getElementById('quick-add-backdrop')
  refs.quickAddModal = document.getElementById('quick-add-modal')
  refs.quickAddCloseBtn = document.getElementById('quick-add-close-btn')
  refs.quickAddQuery = document.getElementById('quick-add-query')
  refs.quickAddStatus = document.getElementById('quick-add-status')
  refs.quickAddTrackList = document.getElementById('quick-add-track-list')
  refs.quickAddTargetList = document.getElementById('quick-add-target-list')
  refs.uiScaleRange = document.getElementById('ui-scale-range')
  refs.uiScaleValue = document.getElementById('ui-scale-value')
  refs.playlistRecommendationsToggle = document.getElementById('playlist-recommendations-toggle')
  refs.likedPlaylistDisplayModeSelect = document.getElementById('liked-playlist-display-mode-select')
  refs.defaultAudioQualitySelect = document.getElementById('default-audio-quality-select')
  refs.autoAdjustAudioQualityToggle = document.getElementById('auto-adjust-audio-quality-toggle')
  refs.concertsEnabledToggle = document.getElementById('concerts-enabled-toggle')
  refs.volumeAssistToggle = document.getElementById('volume-assist-toggle')
  refs.volumeAssistHotkeyBtn = document.getElementById('volume-assist-hotkey-btn')
  refs.volumeAssistTargetSelect = document.getElementById('volume-assist-target-select')
  refs.volumeAssistStatus = document.getElementById('volume-assist-status')
  refs.lyricsButtonToggle = document.getElementById('lyrics-button-toggle')
  refs.commentsButtonToggle = document.getElementById('comments-button-toggle')
  refs.settingsCacheDirectoryValue = document.getElementById('settings-cache-directory-value')
  refs.settingsCacheDirectoryStatus = document.getElementById('settings-cache-directory-status')
  refs.settingsCacheDirectoryChooseBtn = document.getElementById('settings-cache-directory-choose-btn')
  refs.settingsCacheDirectoryResetBtn = document.getElementById('settings-cache-directory-reset-btn')
  refs.settingsPlaylistSnapshotDirectoryValue = document.getElementById('settings-playlist-snapshot-directory-value')
  refs.settingsPlaylistSnapshotStatus = document.getElementById('settings-playlist-snapshot-status')
  refs.settingsPlaylistSnapshotOpenBtn = document.getElementById('settings-playlist-snapshot-open-btn')
  refs.settingsPlaylistSnapshotRestoreBtn = document.getElementById('settings-playlist-snapshot-restore-btn')
  refs.settingsUpdateHint = document.getElementById('settings-update-hint')
  refs.settingsUpdateStatus = document.getElementById('settings-update-status')
  refs.settingsUpdateCheckBtn = document.getElementById('settings-update-check-btn')
  refs.settingsUpdateInstallBtn = document.getElementById('settings-update-install-btn')
  refs.settingsLogoutBtn = document.getElementById('settings-logout-btn')
  refs.settingsSpotifyAutoLoginBtn = document.getElementById('settings-spotify-auto-login-btn')
  refs.settingsSpotifyRefreshBtn = document.getElementById('settings-spotify-refresh-btn')
  refs.settingsSpotifyClearBtn = document.getElementById('settings-spotify-clear-btn')
  refs.settingsSpotifyStatus = document.getElementById('settings-spotify-status')
  refs.settingsSpotifySyncToNeteaseBtn = document.getElementById('settings-spotify-sync-to-netease-btn')
  refs.settingsSpotifySyncToSpotifyBtn = document.getElementById('settings-spotify-sync-to-spotify-btn')
  refs.contextMenu = document.getElementById('context-menu')
  refs.contextRemoveTrackBtn = document.getElementById('context-remove-track-btn')
  refs.albumHoverPreview = document.getElementById('album-hover-preview')
  refs.albumHoverPreviewImage = document.getElementById('album-hover-preview-image')
  refs.playlistUndoLayer = document.getElementById('playlist-undo-layer')
  refs.wallView = document.getElementById('wall-view')
  refs.wallScroll = document.getElementById('wall-scroll')
  refs.wallColumns = document.getElementById('wall-columns')
  refs.wallEmpty = document.getElementById('wall-empty')
  refs.exploreLoadingIndicator = document.getElementById('explore-loading-indicator')
  refs.exploreLoadingText = document.getElementById('explore-loading-text')
  refs.audio = document.getElementById('audio')
  refs.playerCover = document.getElementById('player-cover')
  refs.playerCoverImage = document.getElementById('player-cover-image')
  refs.playerTitle = document.getElementById('player-title')
  refs.playerMeta = document.getElementById('player-meta')
  refs.playBtn = document.getElementById('play-btn')
  refs.prevBtn = document.getElementById('prev-btn')
  refs.nextBtn = document.getElementById('next-btn')
  refs.shuffleBtn = document.getElementById('shuffle-btn')
  refs.repeatBtn = document.getElementById('repeat-btn')
  refs.commentsBtn = document.getElementById('comments-btn')
  refs.playerCommentsCount = document.getElementById('player-comments-count')
  refs.lyricsBtn = document.getElementById('lyrics-btn')
  refs.lyricsMenu = document.getElementById('lyrics-menu')
  refs.lyricsMenuToggleLock = document.getElementById('lyrics-menu-toggle-lock')
  refs.lyricsMenuResetBounds = document.getElementById('lyrics-menu-reset-bounds')
  refs.lyricsMenuClose = document.getElementById('lyrics-menu-close')
  refs.progressRange = document.getElementById('progress-range')
  refs.currentTime = document.getElementById('player-time-current')
  refs.totalTime = document.getElementById('player-time-total')
  refs.volumeRange = document.getElementById('volume-range')
  refs.toastWrap = document.getElementById('toast-wrap')
  refs.commentsBackdrop = document.getElementById('comments-backdrop')
  refs.commentsPanel = document.getElementById('comments-panel')
  refs.commentsCloseBtn = document.getElementById('comments-close-btn')
  refs.commentsTrackCover = document.getElementById('comments-track-cover')
  refs.commentsTitle = document.getElementById('comments-title')
  refs.commentsTrackMeta = document.getElementById('comments-track-meta')
  refs.commentsSort = document.getElementById('comments-sort')
  refs.commentsTotal = document.getElementById('comments-total')
  refs.commentsBody = document.getElementById('comments-body')
  refs.commentsStatus = document.getElementById('comments-status')
  refs.commentsList = document.getElementById('comments-list')
  refs.commentsLoadMoreBtn = document.getElementById('comments-load-more-btn')
  refs.commentsComposer = document.getElementById('comments-composer')
  refs.commentsReplying = document.getElementById('comments-replying')
  refs.commentsReplyingLabel = document.getElementById('comments-replying-label')
  refs.commentsReplyingCancel = document.getElementById('comments-replying-cancel')
  refs.commentsInput = document.getElementById('comments-input')
  refs.commentsInputCount = document.getElementById('comments-input-count')
  refs.commentsSendBtn = document.getElementById('comments-send-btn')
  // AI 助手：设置区控件
  refs.aiEnabledToggle = document.getElementById('ai-enabled-toggle')
  refs.aiSettingsBlock = document.getElementById('ai-settings-block')
  refs.aiProviderSelect = document.getElementById('ai-provider-select')
  refs.aiDetectBtn = document.getElementById('ai-detect-btn')
  refs.aiDetectStatus = document.getElementById('ai-detect-status')
  refs.aiCliPathInput = document.getElementById('ai-cli-path-input')
  refs.aiModelField = document.getElementById('ai-model-field')
  refs.aiModelInput = document.getElementById('ai-model-input')
  refs.aiOllamaModelSelect = document.getElementById('ai-ollama-model-select')
  refs.aiPlaylistCountRange = document.getElementById('ai-playlist-count-range')
  refs.aiPlaylistCountValue = document.getElementById('ai-playlist-count-value')
  refs.aiAnalyzeAssignmentsBtn = document.getElementById('ai-analyze-assignments-btn')
  refs.aiAnalyzeAssignmentsStatus = document.getElementById('ai-analyze-assignments-status')
  refs.aiPermGenerate = document.getElementById('ai-perm-generate')
  refs.aiPermModify = document.getElementById('ai-perm-modify')
  refs.aiPermDelete = document.getElementById('ai-perm-delete')
  // AI 助手：主页聊天面板
  refs.aiChatBtn = document.getElementById('ai-chat-btn')
  refs.aiChatPanel = document.getElementById('ai-chat-panel')
  refs.aiChatDragHandle = document.getElementById('ai-chat-drag-handle')
  refs.aiChatCloseBtn = document.getElementById('ai-chat-close-btn')
  refs.aiChatMessages = document.getElementById('ai-chat-messages')
  refs.aiChatQuick = document.getElementById('ai-chat-quick')
  refs.aiChatInput = document.getElementById('ai-chat-input')
  refs.aiChatSendBtn = document.getElementById('ai-chat-send-btn')
  refs.aiChatStopBtn = document.getElementById('ai-chat-stop-btn')
  syncSpotifyImportActionLabels()
}

function syncSpotifyImportActionLabels() {
  if (refs.authSpotifyAutoLoginBtn) {
    refs.authSpotifyAutoLoginBtn.textContent = '登录 Spotify（应用内登录）'
  }

  if (refs.settingsSpotifyAutoLoginBtn) {
    refs.settingsSpotifyAutoLoginBtn.textContent = '登录 Spotify（应用内登录）'
  }
}

function bindEvents() {
  refs.authRefreshBtn.addEventListener('click', () => {
    void startQrLoginFlow()
  })
  refs.authSpotifyAutoLoginBtn.addEventListener('click', () => {
    void handleAuthSpotifyAutoLogin()
  })
  refs.tabOwned.addEventListener('click', () => {
    void setActiveTab('owned')
  })
  refs.tabSpotify.addEventListener('click', () => {
    void setActiveTab('spotify')
  })
  refs.tabSubscribed.addEventListener('click', () => {
    void setActiveTab('subscribed')
  })
  refs.tabExplore.addEventListener('click', () => {
    void setActiveTab('explore')
  })
  refs.tabArtists.addEventListener('click', () => {
    void setActiveTab('artists')
  })
  refs.tabConcerts.addEventListener('click', () => {
    void setActiveTab('concerts')
  })
  refs.createOwnedPlaylistBtn.addEventListener('click', () => {
    openPlaylistEditorForCreate()
  })
  refs.themeToggleBtn.addEventListener('click', toggleTheme)
  refs.locateCurrentBtn.addEventListener('click', locateCurrentTrack)
  refs.settingsBtn.addEventListener('click', toggleSettingsPanel)
  refs.settingsBackdrop.addEventListener('click', closeSettingsPanel)
  refs.settingsCloseBtn.addEventListener('click', closeSettingsPanel)
  refs.remoteControlStartBtn.addEventListener('click', () => {
    void startRemoteControlPairing()
  })
  refs.remoteControlRefreshBtn.addEventListener('click', () => {
    void refreshRemoteControlPairing()
  })
  refs.remoteControlStopBtn.addEventListener('click', () => {
    void stopRemoteControlPairing()
  })
  refs.playlistEditorBackdrop.addEventListener('click', closePlaylistEditor)
  refs.playlistEditorCloseBtn.addEventListener('click', closePlaylistEditor)
  refs.playlistEditorCancelBtn.addEventListener('click', closePlaylistEditor)
  refs.playlistEditorForm.addEventListener('submit', (event) => {
    event.preventDefault()
    void submitPlaylistEditor()
  })
  refs.playlistEditorCoverInput.addEventListener('change', () => {
    void handlePlaylistEditorCoverChange()
  })
  refs.playlistEditorCoverResetBtn.addEventListener('click', resetPlaylistEditorCoverSelection)
  refs.playlistEditorDeleteBtn.addEventListener('click', () => {
    void deleteOwnedPlaylistFromEditor()
  })
  refs.quickAddBackdrop.addEventListener('click', closeQuickAddModal)
  refs.quickAddCloseBtn.addEventListener('click', closeQuickAddModal)
  refs.quickAddTrackList.addEventListener('click', handleQuickAddTrackListClick)
  refs.quickAddTargetList.addEventListener('click', (event) => {
    void handleQuickAddTargetListClick(event)
  })
  refs.uiScaleRange.addEventListener('input', handleUiScaleInput)
  refs.uiScaleRange.addEventListener('change', handleUiScaleCommit)
  refs.playlistRecommendationsToggle.addEventListener('change', handleSettingsChange)
  refs.likedPlaylistDisplayModeSelect.addEventListener('change', handleSettingsChange)
  refs.defaultAudioQualitySelect.addEventListener('change', handleSettingsChange)
  refs.autoAdjustAudioQualityToggle.addEventListener('change', handleSettingsChange)
  refs.concertsEnabledToggle.addEventListener('change', handleSettingsChange)
  refs.volumeAssistToggle.addEventListener('change', handleSettingsChange)
  refs.volumeAssistTargetSelect.addEventListener('change', handleSettingsChange)
  refs.volumeAssistHotkeyBtn.addEventListener('click', startVolumeAssistHotkeyRecording)
  refs.lyricsButtonToggle.addEventListener('change', handleSettingsChange)
  refs.commentsButtonToggle.addEventListener('change', handleSettingsChange)
  refs.settingsCacheDirectoryChooseBtn.addEventListener('click', () => {
    void chooseCacheDirectory()
  })
  refs.settingsCacheDirectoryResetBtn.addEventListener('click', () => {
    void resetCacheDirectory()
  })
  refs.settingsPlaylistSnapshotOpenBtn.addEventListener('click', () => {
    void openPlaylistSnapshotDirectory()
  })
  refs.settingsPlaylistSnapshotRestoreBtn.addEventListener('click', () => {
    void restorePlaylistSnapshotFromFile()
  })
  refs.settingsUpdateCheckBtn.addEventListener('click', () => {
    void refreshAppUpdateStatus({ force: true })
  })
  refs.settingsUpdateInstallBtn.addEventListener('click', () => {
    void handleAppUpdateAction()
  })
  refs.settingsLogoutBtn.addEventListener('click', () => {
    void handleLogout()
  })
  refs.settingsSpotifyAutoLoginBtn.addEventListener('click', () => {
    void handleSettingsSpotifyAutoLogin()
  })
  refs.settingsSpotifyRefreshBtn.addEventListener('click', () => {
    void refreshSpotifyImportLibrary()
  })
  refs.settingsSpotifyClearBtn.addEventListener('click', () => {
    void clearSpotifyImportConnection()
  })
  refs.settingsSpotifySyncToNeteaseBtn.addEventListener('click', () => {
    void handleSpotifySyncToNetease()
  })
  refs.settingsSpotifySyncToSpotifyBtn.addEventListener('click', () => {
    void handleNeteaseSyncToSpotify()
  })
  refs.searchClearBtn.addEventListener('mousedown', (event) => {
    event.preventDefault()
  })
  refs.searchClearBtn.addEventListener('click', () => {
    void clearSearch({ focus: true })
  })
  refs.searchDirectBtn.addEventListener('click', () => {
    void openDirectSongSearchFromInput()
  })
  refs.directSongCloseBtn.addEventListener('click', closeDirectSongSearchPanel)
  refs.directSongList.addEventListener('click', handleDirectSongListClick)
  refs.directSongList.addEventListener('contextmenu', handleDirectSongContextMenu)
  refs.directSongDragHandle.addEventListener('pointerdown', handleDirectSongPanelPointerDown)
  window.addEventListener('pointermove', handleDirectSongPanelPointerMove)
  window.addEventListener('pointerup', handleDirectSongPanelPointerUp)
  if (refs.concertLocationFilter) {
    refs.concertLocationFilter.addEventListener('click', (event) => {
      const button = event.target ? event.target.closest('[data-concert-city-filter]') : null
      if (!button) {
        return
      }
      setConcertCityFilter(button.getAttribute('data-concert-city-filter') || '')
    })
  }
  refs.searchInput.addEventListener('input', (event) => {
    if (state.exploreArtistFilterKey) {
      state.exploreArtistFilterKey = ''
    }
    setSearchState(event.target.value)
    scheduleSearchRefresh()
  })
  refs.wallScroll.addEventListener('scroll', () => {
    if (!shouldKeepContextMenuOpenOnScroll()) {
      closeContextMenu()
    }
    hideAlbumHoverPreview()
    handleWallScroll()
  }, { passive: true })
  refs.wallColumns.addEventListener('click', handleWallClick)
  refs.wallColumns.addEventListener('contextmenu', handleWallContextMenu)
  refs.wallColumns.addEventListener('dragstart', handleWallDragStart)
  refs.wallColumns.addEventListener('dragover', handleWallDragOver)
  refs.wallColumns.addEventListener('drop', handleWallDrop)
  refs.wallColumns.addEventListener('dragend', handleWallDragEnd)
  refs.wallColumns.addEventListener('pointerdown', handleTrackPointerDragStart)
  refs.wallColumns.addEventListener('pointerover', handleWallPointerOver)
  refs.wallColumns.addEventListener('pointerout', handleWallPointerOut)
  window.addEventListener('pointermove', handleTrackPointerDragMove)
  window.addEventListener('pointerup', handleTrackPointerDragEnd)
  window.addEventListener('pointercancel', cancelTrackPointerDrag)
  refs.playlistUndoLayer.addEventListener('click', handlePlaylistUndoLayerClick)
  refs.contextMenu.addEventListener('click', handleContextMenuClick)
  refs.playBtn.addEventListener('click', togglePlayback)
  refs.prevBtn.addEventListener('click', previousTrack)
  refs.nextBtn.addEventListener('click', () => nextTrack({ fromEnded: false }))
  refs.shuffleBtn.addEventListener('click', () => {
    state.shuffle = !state.shuffle
    if (state.shuffle) {
      regenerateShuffleOrder()
    }
    renderPlayer()
  })
  refs.repeatBtn.addEventListener('click', cycleRepeatMode)
  refs.commentsBtn.addEventListener('click', () => {
    void openCommentsPanel()
  })
  refs.commentsBackdrop.addEventListener('click', closeCommentsPanel)
  refs.commentsCloseBtn.addEventListener('click', closeCommentsPanel)
  refs.commentsSort.addEventListener('click', handleCommentsSortClick)
  refs.commentsList.addEventListener('click', handleCommentsListClick)
  refs.commentsLoadMoreBtn.addEventListener('click', () => {
    void loadSongComments({ append: true })
  })
  refs.commentsComposer.addEventListener('submit', (event) => {
    event.preventDefault()
    void submitSongComment()
  })
  refs.commentsInput.addEventListener('input', renderCommentsComposer)
  refs.commentsReplyingCancel.addEventListener('click', clearCommentReplyTarget)
  if (refs.lyricsBtn) {
    refs.lyricsBtn.addEventListener('click', handleLyricsButtonClick)
    refs.lyricsBtn.addEventListener('contextmenu', handleLyricsButtonContextMenu)
  }
  if (refs.lyricsMenuToggleLock) {
    refs.lyricsMenuToggleLock.addEventListener('click', handleLyricsMenuToggleLock)
  }
  if (refs.lyricsMenuResetBounds) {
    refs.lyricsMenuResetBounds.addEventListener('click', handleLyricsMenuResetBounds)
  }
  if (refs.lyricsMenuClose) {
    refs.lyricsMenuClose.addEventListener('click', handleLyricsMenuClose)
  }
  document.addEventListener('click', handleLyricsMenuOutsideClick, true)
  document.addEventListener('pointerdown', markUserInteraction, true)
  document.addEventListener('input', markUserInteraction, true)
  document.addEventListener('keydown', handleLyricsMenuEsc)
  document.addEventListener('keydown', markUserInteraction, true)
  refs.progressRange.addEventListener('input', () => {
    renderRuntime.progressUserSeeking = true
    const duration = getProgressDurationSeconds()
    if (duration <= 0) return
    refs.currentTime.textContent = formatTime((Number(refs.progressRange.value) / 1000) * duration)
  })
  refs.progressRange.addEventListener('change', () => {
    renderRuntime.progressUserSeeking = false
    const duration = getProgressDurationSeconds()
    if (duration <= 0) {
      updateProgressUI({ force: true })
      return
    }
    const nextTime = (Number(refs.progressRange.value) / 1000) * duration
    if (Number.isFinite(refs.audio.duration) && refs.audio.duration > 0 && refs.audio.readyState >= 1) {
      refs.audio.currentTime = Math.min(nextTime, Math.max(0, refs.audio.duration - 0.05))
    } else {
      renderRuntime.pendingSeekSeconds = nextTime
    }
    updateProgressUI({ force: true })
    pushLyricsPlaybackTime({ force: true })
    scheduleRemotePlaybackPublish()
  })
  refs.volumeRange.addEventListener('input', () => {
    refs.audio.volume = Number(refs.volumeRange.value) / 100
    scheduleRemotePlaybackPublish()
  })
  refs.audio.addEventListener('play', () => {
    state.isPlaying = true
    cancelDeferredPauseRecord()
    syncPlayerButtonState(Boolean(getCurrentTrack()))
    updateProgressUI({ force: true })
    pushLyricsPlaybackTime({ force: true })
    scheduleRemotePlaybackPublish({ immediate: true })
  })
  refs.audio.addEventListener('pause', () => {
    state.isPlaying = false
    syncPlayerButtonState(Boolean(getCurrentTrack()))
    updateProgressUI({ force: true })
    pushLyricsPlaybackTime({ force: true })
    schedulePausePlayRecord()
    scheduleRemotePlaybackPublish({ immediate: true })
  })
  refs.audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(renderRuntime.pendingSeekSeconds)) {
      refs.audio.currentTime = Math.min(
        renderRuntime.pendingSeekSeconds,
        Math.max(0, Number(refs.audio.duration || 0) - 0.05)
      )
      renderRuntime.pendingSeekSeconds = null
    }
    updatePreviewState()
    updateProgressUI({ force: true })
    renderPlayer()
  })
  refs.audio.addEventListener('timeupdate', () => {
    scheduleProgressUIUpdate()
    pushLyricsPlaybackTime()
    maybeRecordCurrentTrackPlay()
    scheduleRemotePlaybackPublish()
  })
  refs.audio.addEventListener('seeked', () => {
    scheduleRemotePlaybackPublish({ immediate: true })
  })
  refs.audio.addEventListener('volumechange', () => {
    // 保留音量辅助调节的 0.2 步进，不能用 Math.round 把 50.2 强制显示成 50。
    refs.volumeRange.value = String(clamp(refs.audio.volume, 0, 1) * 100)
    scheduleRemotePlaybackPublish()
  })
  refs.audio.addEventListener('ended', () => {
    maybeRecordCurrentTrackPlay({ force: true })
    if (state.repeat === 'one') return playQueueIndex(state.queueIndex)
    if (state.galaxy.roam && state.queueMode === 'playlist' && playGalaxyRoamTrack()) return
    nextTrack({ fromEnded: true })
  })
  refs.audio.addEventListener('error', () => {
    state.isResolving = false
    showToast(TEXT.unavailableTrack, 'error')
    renderPlayer()
  })
  window.addEventListener('resize', () => {
    hideAlbumHoverPreview()
    scheduleWallRender()
    renderPlaylistUndoNotice()
  })
  window.addEventListener('online', () => scheduleAudioQualityRefresh(AUDIO_QUALITY_REFRESH_REASON_NETWORK))
  window.addEventListener('offline', () => scheduleAudioQualityRefresh(AUDIO_QUALITY_REFRESH_REASON_NETWORK))
  const connection = getNavigatorConnection()
  if (connection && typeof connection.addEventListener === 'function') {
    connection.addEventListener('change', () => scheduleAudioQualityRefresh(AUDIO_QUALITY_REFRESH_REASON_NETWORK))
  }
  window.addEventListener('blur', closeContextMenu)
  window.addEventListener('blur', hideAlbumHoverPreview)
  window.addEventListener('blur', clearPlaylistDragState)
  window.addEventListener('blur', clearTrackDragState)
  window.addEventListener('blur', cancelTrackPointerDrag)
  window.addEventListener('blur', clearVolumeAssistPressedKeys)
  window.addEventListener('blur', cancelFocusRefresh)
  window.addEventListener('blur', markWindowBackgrounded)
  window.addEventListener('focus', handleWindowForegrounded)
  document.addEventListener('keydown', handleKeydown)
  document.addEventListener('keydown', handleVolumeAssistKeydown, true)
  document.addEventListener('keyup', handleVolumeAssistKeyup, true)
  document.addEventListener('wheel', handleVolumeAssistWheel, { capture: true, passive: false })
  document.addEventListener('mousedown', handleDocumentPointerDown, true)
  document.addEventListener('mouseup', scheduleTrackDragStateRecovery, true)
  document.addEventListener('pointerup', scheduleTrackDragStateRecovery, true)
  document.addEventListener('dragend', clearPlaylistDragState, true)
  document.addEventListener('dragend', scheduleTrackDragStateCleanup, true)
  document.addEventListener('drop', scheduleTrackDragStateCleanup)
  document.addEventListener('visibilitychange', handleDocumentVisibilityChange)
  refs.audio.volume = Number(refs.volumeRange.value) / 100
  bindAiEvents()
  bindGalaxyEvents()
}

function wireBridge() {
  if (appBridge && typeof appBridge.onProgress === 'function') {
    appBridge.onProgress((payload) => {
      refs.loadingStage.textContent = payload?.message || ''
      refs.progressBar.style.width = `${payload?.pct || 0}%`
    })
  }
  if (appBridge && typeof appBridge.onPlaylistPatch === 'function') {
    appBridge.onPlaylistPatch((payload) => mergePlaylistPatch(payload?.playlists || [], { done: Boolean(payload?.done) }))
  }
  if (appBridge && typeof appBridge.onSubscribedPlaylistRemovalFailed === 'function') {
    appBridge.onSubscribedPlaylistRemovalFailed((payload) => handleSubscribedPlaylistRemovalFailed(payload))
  }
  if (appBridge && typeof appBridge.onVolumeAssistWheel === 'function') {
    appBridge.onVolumeAssistWheel((payload) => handleGlobalVolumeAssistWheel(payload))
  }
  if (appBridge && typeof appBridge.onLyricsWindowState === 'function') {
    appBridge.onLyricsWindowState(applyLyricsWindowState)
    void syncLyricsWindowState()
  }
  if (appBridge && typeof appBridge.onAiChatEvent === 'function') {
    appBridge.onAiChatEvent((payload) => handleAiChatEvent(payload))
  }
  if (appBridge && typeof appBridge.onRemoteControlCommand === 'function') {
    appBridge.onRemoteControlCommand((payload) => {
      void handleRemoteControlCommand(payload)
    })
  }
  if (appBridge && typeof appBridge.onRemoteControlStatus === 'function') {
    appBridge.onRemoteControlStatus((payload) => {
      applyRemoteControlStatus(payload)
    })
  }
}

function getRemoteControlDisplayAddress(rawUrl) {
  const value = String(rawUrl || '').trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    return `${url.protocol}//${url.host}`
  } catch {
    return value.split('?', 1)[0]
  }
}

function getRemoteControlStatusText() {
  const remote = state.remoteControl
  if (remote.busy) {
    if (remote.action === 'stop') return '\u6b63\u5728\u505c\u6b62\u624b\u673a\u9065\u63a7...'
    if (remote.action === 'refresh') return '\u6b63\u5728\u5237\u65b0\u914d\u5bf9\u7801...'
    return '\u6b63\u5728\u542f\u52a8\u624b\u673a\u9065\u63a7...'
  }
  if (remote.error) return remote.error
  if (!remote.running) return '\u5c1a\u672a\u542f\u52a8'
  if (!remote.lanAvailable) {
    return '\u5df2\u542f\u52a8\uff0c\u4f46\u672a\u68c0\u6d4b\u5230\u53ef\u7528\u7684\u5c40\u57df\u7f51\u5730\u5740'
  }
  if (remote.clientCount > 0) {
    return `\u5df2\u8fde\u63a5 ${remote.clientCount} \u53f0\u624b\u673a`
  }
  return '\u7b49\u5f85\u624b\u673a\u626b\u7801\u8fde\u63a5'
}

function renderRemoteControlSettings() {
  if (!refs.remoteControlStatus) return
  const remote = state.remoteControl
  const showPairing = Boolean(remote.running && remote.lanAvailable && remote.qrImage)

  refs.remoteControlPairing?.classList.toggle('hidden', !showPairing)
  if (refs.remoteControlQr) {
    if (showPairing) {
      refs.remoteControlQr.src = remote.qrImage
    } else {
      refs.remoteControlQr.removeAttribute('src')
    }
  }
  if (refs.remoteControlAddress) {
    const address = getRemoteControlDisplayAddress(remote.url)
    refs.remoteControlAddress.textContent = address ? `\u5c40\u57df\u7f51\u5730\u5740\uff1a${address}` : ''
  }

  refs.remoteControlStartBtn?.classList.toggle('hidden', remote.running)
  refs.remoteControlRefreshBtn?.classList.toggle('hidden', !remote.running)
  refs.remoteControlStopBtn?.classList.toggle('hidden', !remote.running)
  if (refs.remoteControlStartBtn) refs.remoteControlStartBtn.disabled = remote.busy
  if (refs.remoteControlRefreshBtn) refs.remoteControlRefreshBtn.disabled = remote.busy
  if (refs.remoteControlStopBtn) refs.remoteControlStopBtn.disabled = remote.busy
  refs.remoteControlStatus.textContent = getRemoteControlStatusText()
  refs.remoteControlStatus.classList.toggle('is-error', Boolean(remote.error) || (remote.running && !remote.lanAvailable))
}

function clearRemoteControlPublishTimers({ clearSignatures = false } = {}) {
  if (renderRuntime.remoteInitialPublishTimer && typeof window.cancelIdleCallback === 'function') {
    window.cancelIdleCallback(renderRuntime.remoteInitialPublishTimer)
  }
  window.clearTimeout(renderRuntime.remoteInitialPublishTimer)
  renderRuntime.remoteInitialPublishTimer = 0
  window.clearTimeout(renderRuntime.remoteLibraryPublishTimer)
  window.clearTimeout(renderRuntime.remotePlaybackPublishTimer)
  renderRuntime.remoteLibraryPublishTimer = 0
  renderRuntime.remotePlaybackPublishTimer = 0
  renderRuntime.remotePlaybackPublishLastAt = 0
  renderRuntime.remotePlaybackPublishForce = false
  renderRuntime.remoteQueuePublishPending = false
  renderRuntime.remoteQueueSource = null
  renderRuntime.remoteQueueSnapshot = null
  renderRuntime.remoteQueueIndex = -2
  renderRuntime.remoteQueueContextKey = ''
  if (clearSignatures) {
    renderRuntime.remotePublishedSignatures = Object.create(null)
  }
}

function applyRemoteControlStatus(payload = {}) {
  if (!payload || typeof payload !== 'object') return
  const remote = state.remoteControl
  const wasRunning = remote.running

  if (Object.prototype.hasOwnProperty.call(payload, 'running')) {
    remote.running = Boolean(payload.running)
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'clientCount')) {
    remote.clientCount = Math.max(0, Math.trunc(Number(payload.clientCount || 0) || 0))
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'lanAvailable')) {
    remote.lanAvailable = payload.lanAvailable !== false
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'url')) {
    remote.url = String(payload.url || '')
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'qrImage')) {
    remote.qrImage = String(payload.qrImage || '')
  }

  remote.error = payload.ok === false ? String(payload.error || '\u542f\u52a8\u624b\u673a\u9065\u63a7\u5931\u8d25') : ''
  if (!remote.running) {
    remote.clientCount = 0
    remote.url = ''
    remote.qrImage = ''
  }
  renderRemoteControlSettings()

  if (!wasRunning && remote.running) {
    publishAllRemoteControlState({ force: true })
  } else if (wasRunning && !remote.running) {
    clearRemoteControlPublishTimers({ clearSignatures: true })
  }
}

async function runRemoteControlPairingAction(action, invoke) {
  if (state.remoteControl.busy || typeof invoke !== 'function') return false
  state.remoteControl.busy = true
  state.remoteControl.action = action
  state.remoteControl.error = ''
  renderRemoteControlSettings()

  try {
    const result = await invoke()
    applyRemoteControlStatus(result || { ok: false, error: '\u624b\u673a\u9065\u63a7\u670d\u52a1\u672a\u8fd4\u56de\u72b6\u6001' })
    if (!result?.ok) {
      return false
    }
    if (result.running) {
      publishAllRemoteControlState({ force: action === 'refresh' })
    }
    return true
  } catch (error) {
    applyRemoteControlStatus({ ok: false, error: error?.message || String(error) })
    return false
  } finally {
    state.remoteControl.busy = false
    state.remoteControl.action = ''
    renderRemoteControlSettings()
  }
}

function startRemoteControlPairing() {
  return runRemoteControlPairingAction('start', appBridge && typeof appBridge.getRemoteControlInfo === 'function'
    ? () => appBridge.getRemoteControlInfo()
    : null)
}

function refreshRemoteControlPairing() {
  return runRemoteControlPairingAction('refresh', appBridge && typeof appBridge.rotateRemoteControlToken === 'function'
    ? () => appBridge.rotateRemoteControlToken()
    : null)
}

function stopRemoteControlPairing() {
  return runRemoteControlPairingAction('stop', appBridge && typeof appBridge.stopRemoteControl === 'function'
    ? () => appBridge.stopRemoteControl()
    : null)
}

function buildRemoteTrack(track) {
  if (!track || typeof track !== 'object') return null
  return {
    id: Number(track.id || 0),
    name: String(track.name || ''),
    artists: Array.isArray(track.artists) ? track.artists.map((artist) => String(artist || '')).filter(Boolean) : [],
    album: String(track.album || ''),
    albumCoverUrl: String(track.albumCoverUrl || ''),
    durationMs: Math.max(0, Math.round(Number(track.durationMs || 0) || 0)),
    sourcePlatform: getTrackSourcePlatform(track),
  }
}

function buildRemotePlaylist(playlist, category) {
  const id = Number(playlist?.id || 0)
  const tracks = (playlist?.tracks || []).map(buildRemoteTrack).filter((track) => track && track.id > 0)
  return {
    id,
    key: `${category}:${id}`,
    name: String(playlist?.name || ''),
    coverUrl: String(playlist?.coverUrl || playlist?.dominantAlbumCoverUrl || ''),
    category,
    creatorName: String(playlist?.creatorName || ''),
    sourcePlatform: getPlaylistSourcePlatform(playlist),
    trackCount: Math.max(0, Number(playlist?.trackCount || tracks.length || 0) || 0),
    hydrating: Boolean(playlist?.hydrating),
    tracksError: String(playlist?.tracksError || ''),
    tracks,
  }
}

function buildRemoteLibraryState() {
  const groups = [
    ['owned', getOwnedPlaylists()],
    ['spotify', getSpotifyPlaylists()],
    ['subscribed', getSubscribedPlaylists()],
    ['explore', getExplorePlaylists()],
    ['artists', getArtistPlaylists()],
    ['concerts', getConcertPlaylists()],
  ]
  const playlists = []
  const seenKeys = new Set()
  for (const [category, items] of groups) {
    for (const playlist of items || []) {
      const remotePlaylist = buildRemotePlaylist(playlist, category)
      if (!Number.isSafeInteger(remotePlaylist.id) || remotePlaylist.id === 0 || seenKeys.has(remotePlaylist.key)) continue
      seenKeys.add(remotePlaylist.key)
      playlists.push(remotePlaylist)
    }
  }

  const account = state.account
    ? {
      userId: Number(state.account.userId || 0),
      nickname: String(state.account.nickname || ''),
      avatarUrl: String(state.account.avatarUrl || ''),
      sourcePlatform: String(state.account.sourcePlatform || (state.neteaseAuthenticated ? 'netease' : '')),
    }
    : null
  return { ready: Boolean(account), account, playlists }
}

function getRemotePlaybackContextLabel() {
  const playlist = state.queuePlaylistId === null ? null : getPlaylistById(state.queuePlaylistId)
  return String(state.queueContextLabel || playlist?.name || '')
}

function getRemotePlaybackDurationSeconds(track = getCurrentTrack()) {
  const mediaDuration = Number(refs.audio?.duration || 0)
  if (Number.isFinite(mediaDuration) && mediaDuration > 0) return mediaDuration
  const trackDuration = Number(track?.durationMs || 0) / 1000
  return Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0
}

function buildRemotePlaybackState() {
  const track = getCurrentTrack()
  const positionSeconds = Number(refs.audio?.currentTime || 0)
  return {
    track: buildRemoteTrack(track),
    isPlaying: Boolean(state.isPlaying),
    isResolving: Boolean(state.isResolving),
    positionSeconds: Number.isFinite(positionSeconds) ? Math.max(0, positionSeconds) : 0,
    durationSeconds: getRemotePlaybackDurationSeconds(track),
    volume: Number.isFinite(refs.audio?.volume) ? clamp(refs.audio.volume, 0, 1) : 0,
    shuffle: Boolean(state.shuffle),
    repeat: ['all', 'one', 'off'].includes(state.repeat) ? state.repeat : 'all',
    queueIndex: Number.isSafeInteger(state.queueIndex) ? state.queueIndex : -1,
    contextLabel: getRemotePlaybackContextLabel(),
  }
}

function buildRemoteQueueState() {
  const queue = state.queue || []
  const contextKey = `${state.queuePlaylistId ?? ''}|${state.queueContextLabel || ''}`
  if (
    renderRuntime.remoteQueueSource === queue
    && renderRuntime.remoteQueueIndex === state.queueIndex
    && renderRuntime.remoteQueueContextKey === contextKey
    && renderRuntime.remoteQueueSnapshot
  ) {
    return renderRuntime.remoteQueueSnapshot
  }

  const snapshot = {
    items: queue.map(buildRemoteTrack).filter((track) => track && track.id > 0),
    index: Number.isSafeInteger(state.queueIndex) ? state.queueIndex : -1,
    contextLabel: getRemotePlaybackContextLabel(),
    playlistId: Number.isSafeInteger(Number(state.queuePlaylistId)) && Number(state.queuePlaylistId) !== 0
      ? Number(state.queuePlaylistId)
      : null,
  }
  renderRuntime.remoteQueueSource = queue
  renderRuntime.remoteQueueSnapshot = snapshot
  renderRuntime.remoteQueueIndex = state.queueIndex
  renderRuntime.remoteQueueContextKey = contextKey
  return snapshot
}

function publishRemoteControlChannel(channel, channelState, { force = false } = {}) {
  if (!state.remoteControl.running || !appBridge || typeof appBridge.publishRemoteControlState !== 'function') {
    return false
  }

  let signature = ''
  try {
    signature = JSON.stringify(channelState)
  } catch (error) {
    console.warn('failed to serialize remote control state', error)
    return false
  }
  if (!force && renderRuntime.remotePublishedSignatures[channel] === signature) {
    return false
  }

  try {
    appBridge.publishRemoteControlState({ channel, state: channelState })
    renderRuntime.remotePublishedSignatures[channel] = signature
    return true
  } catch (error) {
    console.warn('failed to publish remote control state', error)
    return false
  }
}

function publishAllRemoteControlState({ force = false } = {}) {
  if (!state.remoteControl.running) return
  window.clearTimeout(renderRuntime.remoteInitialPublishTimer)
  window.clearTimeout(renderRuntime.remoteLibraryPublishTimer)
  window.clearTimeout(renderRuntime.remotePlaybackPublishTimer)
  renderRuntime.remoteLibraryPublishTimer = 0
  renderRuntime.remotePlaybackPublishTimer = 0
  renderRuntime.remotePlaybackPublishForce = false
  renderRuntime.remoteQueuePublishPending = false
  const publish = () => {
    renderRuntime.remoteInitialPublishTimer = 0
    if (!state.remoteControl.running) return
    publishRemoteControlChannel('library', buildRemoteLibraryState(), { force })
    publishRemoteControlChannel('playback', buildRemotePlaybackState(), { force })
    publishRemoteControlChannel('queue', buildRemoteQueueState(), { force })
    renderRuntime.remotePlaybackPublishLastAt = Date.now()
  }
  // 让切换设置/启动遥控先完成当前界面绘制，再在空闲任务中序列化完整歌单。
  if (typeof window.requestIdleCallback === 'function') {
    renderRuntime.remoteInitialPublishTimer = window.requestIdleCallback(publish, { timeout: 400 })
  } else {
    renderRuntime.remoteInitialPublishTimer = window.setTimeout(publish, 0)
  }
}

function scheduleRemoteLibraryPublish({ immediate = false, force = false } = {}) {
  if (!state.remoteControl.running) return
  window.clearTimeout(renderRuntime.remoteLibraryPublishTimer)
  renderRuntime.remoteLibraryPublishTimer = 0
  const publish = () => {
    renderRuntime.remoteLibraryPublishTimer = 0
    publishRemoteControlChannel('library', buildRemoteLibraryState(), { force })
  }
  if (immediate) {
    publish()
  } else {
    renderRuntime.remoteLibraryPublishTimer = window.setTimeout(publish, REMOTE_LIBRARY_PUBLISH_DELAY_MS)
  }
}

function flushRemotePlaybackPublish() {
  window.clearTimeout(renderRuntime.remotePlaybackPublishTimer)
  renderRuntime.remotePlaybackPublishTimer = 0
  if (!state.remoteControl.running) {
    renderRuntime.remotePlaybackPublishForce = false
    renderRuntime.remoteQueuePublishPending = false
    return
  }

  const force = renderRuntime.remotePlaybackPublishForce
  const includeQueue = renderRuntime.remoteQueuePublishPending
  renderRuntime.remotePlaybackPublishForce = false
  renderRuntime.remoteQueuePublishPending = false
  publishRemoteControlChannel('playback', buildRemotePlaybackState(), { force })
  if (includeQueue) {
    publishRemoteControlChannel('queue', buildRemoteQueueState(), { force })
  }
  renderRuntime.remotePlaybackPublishLastAt = Date.now()
}

function scheduleRemotePlaybackPublish({ includeQueue = false, immediate = false, force = false } = {}) {
  if (!state.remoteControl.running) return
  renderRuntime.remoteQueuePublishPending = renderRuntime.remoteQueuePublishPending || includeQueue
  renderRuntime.remotePlaybackPublishForce = renderRuntime.remotePlaybackPublishForce || force

  if (force && immediate) {
    flushRemotePlaybackPublish()
    return
  }
  if (renderRuntime.remotePlaybackPublishTimer) return

  const elapsed = Date.now() - renderRuntime.remotePlaybackPublishLastAt
  const delay = Math.max(0, REMOTE_PLAYBACK_PUBLISH_INTERVAL_MS - elapsed)
  if (immediate && delay === 0) {
    flushRemotePlaybackPublish()
    return
  }
  renderRuntime.remotePlaybackPublishTimer = window.setTimeout(flushRemotePlaybackPublish, delay)
}

async function handleRemoteControlCommand(command = {}) {
  const action = String(command?.action || '')
  const payload = command?.payload && typeof command.payload === 'object' ? command.payload : {}
  try {
    if (action === 'toggle-playback') {
      togglePlayback()
    } else if (action === 'play') {
      if (!state.isPlaying || refs.audio.paused) togglePlayback()
    } else if (action === 'pause') {
      if (!refs.audio.paused) refs.audio.pause()
    } else if (action === 'previous') {
      previousTrack()
    } else if (action === 'next') {
      nextTrack({ fromEnded: false })
    } else if (action === 'play-track') {
      await playFromPlaylist(Number(payload.playlistId), Number(payload.trackId))
    } else if (action === 'play-queue-index') {
      await playQueueIndex(Math.trunc(Number(payload.index)))
    } else if (action === 'seek') {
      const track = getCurrentTrack()
      const requestedPosition = Number(payload.positionSeconds)
      if (track && Number.isFinite(requestedPosition)) {
        const duration = getRemotePlaybackDurationSeconds(track)
        refs.audio.currentTime = clamp(requestedPosition, 0, duration > 0 ? duration : 24 * 60 * 60)
        updateProgressUI({ force: true })
        pushLyricsPlaybackTime({ force: true })
      }
    } else if (action === 'set-volume') {
      const volume = Number(payload.volume)
      if (Number.isFinite(volume)) {
        refs.audio.volume = clamp(volume, 0, 1)
        refs.volumeRange.value = String(Math.round(refs.audio.volume * 100))
      }
    } else if (action === 'set-shuffle' && typeof payload.enabled === 'boolean') {
      if (state.shuffle !== payload.enabled) {
        state.shuffle = payload.enabled
        if (state.shuffle) regenerateShuffleOrder()
        renderPlayer()
      }
    } else if (action === 'set-repeat' && ['all', 'one', 'off'].includes(payload.mode)) {
      if (state.repeat !== payload.mode) {
        state.repeat = payload.mode
        renderPlayer()
      }
    } else {
      return
    }
  } catch (error) {
    console.warn('failed to handle remote control command', error)
  }
  scheduleRemotePlaybackPublish({
    includeQueue: ['previous', 'next', 'play-track', 'play-queue-index'].includes(action),
    immediate: true,
  })
}

function hasExternalLibraryRefreshSupport() {
  return Boolean(appBridge && typeof appBridge.refreshLibrary === 'function')
}

function clearLibraryRefreshTimer() {
  if (renderRuntime.libraryRefreshTimer) {
    window.clearTimeout(renderRuntime.libraryRefreshTimer)
    renderRuntime.libraryRefreshTimer = 0
  }
}

function startLibraryAutoRefresh() {
  if (!canUseNeteaseFeatures() || !hasExternalLibraryRefreshSupport() || document.hidden) {
    clearLibraryRefreshTimer()
    return
  }

  clearLibraryRefreshTimer()
  renderRuntime.libraryRefreshTimer = window.setTimeout(() => {
    renderRuntime.libraryRefreshTimer = 0
    void refreshLibraryFromServer({ reason: 'interval', silent: true })
  }, LIBRARY_AUTO_REFRESH_INTERVAL_MS)
}

function stopLibraryAutoRefresh() {
  clearLibraryRefreshTimer()
  renderRuntime.libraryRefreshQueued = false
}

async function handleLyricsButtonClick() {
  if (!shouldShowLyricsButton()) return
  closeLyricsMenu()
  if (!appBridge || typeof appBridge.toggleLyricsWindow !== 'function') return
  const nextEnabled = !state.lyrics.windowOpen
  try {
    await appBridge.toggleLyricsWindow({ enabled: nextEnabled })
  } catch (error) {
    console.warn('toggle lyrics window failed', error)
  }
}

async function handleLyricsButtonContextMenu(event) {
  if (!shouldShowLyricsButton()) return
  event.preventDefault()
  if (!refs.lyricsMenu) return
  let locked = false
  try {
    if (appBridge && typeof appBridge.getLyricsPrefs === 'function') {
      const result = await appBridge.getLyricsPrefs()
      if (result && result.ok) {
        locked = Boolean(result.locked)
      }
    }
  } catch (error) {
    console.warn('get lyrics prefs failed', error)
  }
  if (refs.lyricsMenuToggleLock) {
    refs.lyricsMenuToggleLock.textContent = locked ? '解锁位置' : '锁定位置'
    refs.lyricsMenuToggleLock.dataset.locked = locked ? 'true' : 'false'
  }
  if (refs.lyricsMenuClose) {
    refs.lyricsMenuClose.disabled = !state.lyrics.windowOpen
  }
  refs.lyricsMenu.classList.remove('hidden')
  const menuRect = refs.lyricsMenu.getBoundingClientRect()
  const viewportPadding = 8
  const left = Math.min(
    Math.max(viewportPadding, event.clientX),
    Math.max(viewportPadding, window.innerWidth - menuRect.width - viewportPadding)
  )
  const top = Math.min(
    Math.max(viewportPadding, event.clientY),
    Math.max(viewportPadding, window.innerHeight - menuRect.height - viewportPadding)
  )
  refs.lyricsMenu.style.left = `${left}px`
  refs.lyricsMenu.style.top = `${top}px`
}

function closeLyricsMenu() {
  if (refs.lyricsMenu && !refs.lyricsMenu.classList.contains('hidden')) {
    refs.lyricsMenu.classList.add('hidden')
    scheduleDeferredPlaybackWorkFlush()
  }
}

function handleLyricsMenuOutsideClick(event) {
  if (!refs.lyricsMenu || refs.lyricsMenu.classList.contains('hidden')) return
  if (refs.lyricsMenu.contains(event.target) || (refs.lyricsBtn && refs.lyricsBtn.contains(event.target))) return
  closeLyricsMenu()
}

function handleLyricsMenuEsc(event) {
  if (event.key === 'Escape') closeLyricsMenu()
}

async function handleLyricsMenuToggleLock() {
  closeLyricsMenu()
  if (!appBridge || typeof appBridge.saveLyricsPrefs !== 'function') return
  const currentLocked = refs.lyricsMenuToggleLock?.dataset.locked === 'true'
  try {
    await appBridge.saveLyricsPrefs({ locked: !currentLocked })
  } catch (error) {
    console.warn('toggle lyrics lock failed', error)
  }
}

async function handleLyricsMenuResetBounds() {
  closeLyricsMenu()
  if (!appBridge || typeof appBridge.saveLyricsPrefs !== 'function') return
  try {
    await appBridge.saveLyricsPrefs({ bounds: { x: null, y: null, width: 820, height: 160 } })
  } catch (error) {
    console.warn('reset lyrics bounds failed', error)
  }
}

async function handleLyricsMenuClose() {
  closeLyricsMenu()
  if (!appBridge || typeof appBridge.toggleLyricsWindow !== 'function') return
  try {
    await appBridge.toggleLyricsWindow({ enabled: false })
  } catch (error) {
    console.warn('close lyrics window failed', error)
  }
}

function pushLyricsPlaybackTime({ force = false } = {}) {
  if (!state.lyrics.windowOpen) return
  if (!appBridge || typeof appBridge.pushLyricsPlaybackTime !== 'function') return
  const now = window.performance?.now ? window.performance.now() : Date.now()
  const trackId = state.currentTrackId
  const isPlaying = Boolean(state.isPlaying)
  if (
    !force
    && now - renderRuntime.lyricsLastTimePushAt < LYRICS_TIME_PUSH_INTERVAL_MS
    && renderRuntime.lyricsLastTimePushTrackId === trackId
    && renderRuntime.lyricsLastTimePushPlaying === isPlaying
  ) {
    return
  }

  renderRuntime.lyricsLastTimePushAt = now
  renderRuntime.lyricsLastTimePushTrackId = trackId
  renderRuntime.lyricsLastTimePushPlaying = isPlaying
  const currentTime = Number(refs.audio?.currentTime) || 0
  appBridge.pushLyricsPlaybackTime({
    currentTime,
    trackId,
    isPlaying,
  })
}

function isPlaybackActiveForBackgroundWork() {
  return Boolean(state.isResolving || state.isPlaying || (refs.audio && !refs.audio.paused))
}

function getRuntimeNow() {
  return window.performance?.now ? window.performance.now() : Date.now()
}

function markUserInteraction() {
  renderRuntime.lastUserInteractionAt = getRuntimeNow()
}

function isWindowResumeGraceActive(now = getRuntimeNow()) {
  return renderRuntime.foregroundedAt > 0
    && now - renderRuntime.foregroundedAt < WINDOW_RESUME_INTERACTION_GRACE_MS
}

function isRecentUserInteractionActive(now = getRuntimeNow()) {
  return renderRuntime.lastUserInteractionAt > 0
    && now - renderRuntime.lastUserInteractionAt < USER_INTERACTION_BACKGROUND_GRACE_MS
}

function isInteractiveOverlayOpen() {
  return Boolean(
    renderRuntime.playlistEditorState
    || (refs.settingsPanel && refs.settingsPanel.classList.contains('is-open'))
    || (refs.quickAddModal && !refs.quickAddModal.classList.contains('hidden'))
    || (refs.directSongPanel && !refs.directSongPanel.classList.contains('hidden'))
    || (refs.contextMenu && !refs.contextMenu.classList.contains('hidden'))
    || (refs.lyricsMenu && !refs.lyricsMenu.classList.contains('hidden'))
    || Boolean(state.comments.open)
  )
}

function shouldDeferBackgroundWorkForInteraction() {
  const now = getRuntimeNow()
  return document.hidden
    || isPlaybackActiveForBackgroundWork()
    || isWindowResumeGraceActive(now)
    || isRecentUserInteractionActive(now)
    || isInteractiveOverlayOpen()
}

function markBackgroundUiDirty() {
  if (!shouldDeferBackgroundWorkForInteraction()) {
    return false
  }

  renderRuntime.backgroundUiDirty = true
  if (!renderRuntime.backgroundUiResumeTimer) {
    renderRuntime.backgroundUiResumeTimer = window.setTimeout(() => {
      renderRuntime.backgroundUiResumeTimer = 0
      flushDeferredPlaybackWork({ force: false })
    }, BACKGROUND_UI_DEFER_MS)
  }
  return true
}

function flushDeferredBackgroundUi({ force = false } = {}) {
  if (!renderRuntime.backgroundUiDirty) {
    return false
  }

  if (!force && shouldDeferBackgroundWorkForInteraction()) {
    if (!renderRuntime.backgroundUiResumeTimer) {
      renderRuntime.backgroundUiResumeTimer = window.setTimeout(() => {
        renderRuntime.backgroundUiResumeTimer = 0
        flushDeferredPlaybackWork({ force: false })
      }, BACKGROUND_UI_DEFER_MS)
    }
    return false
  }

  if (renderRuntime.backgroundUiResumeTimer) {
    window.clearTimeout(renderRuntime.backgroundUiResumeTimer)
    renderRuntime.backgroundUiResumeTimer = 0
  }

  renderRuntime.backgroundUiDirty = false
  rebuildTrackPlayTiers()
  renderWallViewport({ force: true })
  updatePlaylistRecommendationNodesForVisible()
  return true
}

function hasDeferredPlaybackWork() {
  return Boolean(
    renderRuntime.backgroundUiDirty
    || renderRuntime.patchDeferredForPlayback
    || renderRuntime.pendingPlaylistPatches.length
    || renderRuntime.libraryRefreshQueued
    || renderRuntime.recommendationPrimePending
  )
}

function flushDeferredPlaybackWork({ force = false } = {}) {
  if (!force && shouldDeferBackgroundWorkForInteraction()) {
    if (!renderRuntime.backgroundUiResumeTimer) {
      renderRuntime.backgroundUiResumeTimer = window.setTimeout(() => {
        renderRuntime.backgroundUiResumeTimer = 0
        flushDeferredPlaybackWork({ force: false })
      }, BACKGROUND_UI_DEFER_MS)
    }
    return false
  }

  let flushed = false
  if (renderRuntime.patchDeferredForPlayback || renderRuntime.pendingPlaylistPatches.length) {
    flushPlaylistPatches()
    flushed = true
  }
  if (renderRuntime.backgroundUiDirty) {
    flushed = flushDeferredBackgroundUi({ force: true }) || flushed
  }
  if (renderRuntime.libraryRefreshQueued) {
    renderRuntime.libraryRefreshQueued = false
    void refreshLibraryFromServer({ reason: 'queued', silent: true })
    flushed = true
  }
  if (renderRuntime.recommendationPrimePending) {
    renderRuntime.recommendationPrimePending = false
    primeVisibleRecommendations()
    flushed = true
  }
  return flushed
}

function scheduleDeferredPlaybackWorkFlush(delayMs = BACKGROUND_UI_RESUME_FLUSH_MS) {
  if (!hasDeferredPlaybackWork()) {
    return
  }

  if (renderRuntime.backgroundUiResumeTimer) {
    window.clearTimeout(renderRuntime.backgroundUiResumeTimer)
    renderRuntime.backgroundUiResumeTimer = 0
  }

  renderRuntime.backgroundUiResumeTimer = window.setTimeout(() => {
    renderRuntime.backgroundUiResumeTimer = 0
    flushDeferredPlaybackWork({ force: false })
  }, Math.max(0, delayMs))
}

async function pushLyricsForCurrentTrack() {
  if (!state.lyrics.windowOpen) return
  if (!appBridge || typeof appBridge.getLyrics !== 'function' || typeof appBridge.pushLyricsData !== 'function') return
  const track = getCurrentTrack()
  if (!track) {
    appBridge.pushLyricsData({ trackId: null, title: '', artist: '', lrc: '', tlrc: '', noLyric: false })
    state.lyrics.lastPushedTrackId = null
    return
  }
  const trackId = Number(track.id)
  if (!Number.isSafeInteger(trackId) || trackId <= 0) return
  if (state.lyrics.lastPushedTrackId === trackId) return
  const token = ++state.lyrics.fetchToken
  state.lyrics.lastPushedTrackId = trackId
  const title = track.name || ''
  const artist = Array.isArray(track.artists) ? track.artists.join('、') : ''
  try {
    const result = await appBridge.getLyrics(trackId)
    if (token !== state.lyrics.fetchToken) return
    if (!state.lyrics.windowOpen) return
    appBridge.pushLyricsData({
      trackId,
      title,
      artist,
      lrc: result?.lrc || '',
      tlrc: result?.tlrc || '',
      noLyric: Boolean(result?.noLyric),
      errorMessage: result?.ok === false ? (result?.error || '') : '',
    })
  } catch (error) {
    if (token !== state.lyrics.fetchToken) return
    appBridge.pushLyricsData({
      trackId,
      title,
      artist,
      lrc: '',
      tlrc: '',
      noLyric: false,
      errorMessage: error?.message || String(error),
    })
  }
}

function setSpotifyImportBusy(busy) {
  state.spotifyImport.busy = Boolean(busy)
  if (refs.authSpotifyAutoLoginBtn) {
    refs.authSpotifyAutoLoginBtn.disabled = Boolean(busy)
  }
  if (refs.settingsSpotifyAutoLoginBtn) {
    refs.settingsSpotifyAutoLoginBtn.disabled = Boolean(busy)
  }
  renderSettings()
}

function setSpotifySyncBusy(busy) {
  state.spotifySync.busy = Boolean(busy)
  renderSettings()
}

async function fetchSpotifyImportState() {
  if (!appBridge || typeof appBridge.getSpotifyImportState !== 'function') {
    state.spotifyImport = {
      ...state.spotifyImport,
      connected: false,
      account: null,
      storageMode: '',
      updatedAt: '',
      busy: false,
    }
    renderSettings()
    return state.spotifyImport
  }

  const result = await appBridge.getSpotifyImportState()
  if (!result?.ok) {
    return state.spotifyImport
  }

  state.spotifyImport = {
    ...state.spotifyImport,
    connected: Boolean(result.connected),
    account: result.account || null,
    storageMode: result.storageMode || '',
    updatedAt: result.updatedAt || '',
    busy: state.spotifyImport.busy,
  }
  renderSettings()
  return state.spotifyImport
}

function formatAppVersion(version) {
  const normalized = String(version || '').trim().replace(/^[vV]/, '')
  return normalized ? `v${normalized}` : '未知版本'
}

function formatAppUpdateDate(value) {
  if (!value) {
    return ''
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }

  return parsed.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  })
}

function setAppUpdateBusy(busy, action = '') {
  state.appUpdate.busy = Boolean(busy)
  state.appUpdate.action = busy ? action : ''
  renderSettings()
}

function applyAppUpdateResult(result, errorStage = '') {
  state.appUpdate.checked = true
  state.appUpdate.currentVersion = String(
    result?.currentVersion || state.appUpdate.currentVersion || ''
  ).trim()
  state.appUpdate.latestVersion = String(result?.latestVersion || '').trim()
  state.appUpdate.releaseName = String(result?.releaseName || '').trim()
  state.appUpdate.releaseUrl = String(result?.releaseUrl || '').trim()
  state.appUpdate.assetName = String(result?.assetName || '').trim()
  state.appUpdate.downloadUrl = String(result?.downloadUrl || '').trim()
  state.appUpdate.publishedAt = String(result?.publishedAt || '').trim()
  state.appUpdate.updateAvailable = Boolean(result?.updateAvailable)
  state.appUpdate.installSupported = Boolean(result?.installSupported)
  state.appUpdate.installMessage = String(result?.installMessage || '').trim()
  state.appUpdate.error = result?.ok ? '' : String(result?.error || '').trim()
  state.appUpdate.errorStage = state.appUpdate.error ? errorStage : ''
  state.appUpdate.busy = false
  state.appUpdate.action = ''
  renderSettings()
}

function getAppUpdateStatusText() {
  if (state.appUpdate.busy && state.appUpdate.action === 'restart') {
    return TEXT.appUpdateRestarting
  }

  if (state.appUpdate.busy && state.appUpdate.action === 'install') {
    const targetVersion = state.appUpdate.latestVersion
      ? ` ${formatAppVersion(state.appUpdate.latestVersion)}`
      : ''
    return `正在下载${targetVersion} 更新包...`
  }

  if (state.appUpdate.busy) {
    return TEXT.appUpdateChecking
  }

  if (state.appUpdate.error) {
    const prefix = state.appUpdate.errorStage === 'install'
      ? TEXT.appUpdateInstallFailed
      : TEXT.appUpdateCheckFailed
    return `${prefix}：${state.appUpdate.error}`
  }

  if (state.appUpdate.updateAvailable) {
    const dateLabel = formatAppUpdateDate(state.appUpdate.publishedAt)
    return dateLabel
      ? `${TEXT.appUpdateAvailable} ${formatAppVersion(state.appUpdate.latestVersion)} · 发布于 ${dateLabel}`
      : `${TEXT.appUpdateAvailable} ${formatAppVersion(state.appUpdate.latestVersion)}`
  }

  if (state.appUpdate.checked) {
    return `${TEXT.appUpdateLatest} · 当前 ${formatAppVersion(state.appUpdate.currentVersion)}`
  }

  return `当前版本 ${formatAppVersion(state.appUpdate.currentVersion)}`
}

function getAppUpdateHintText() {
  if (state.appUpdate.busy && state.appUpdate.action === 'restart') {
    return '更新包已经准备好，正在关闭当前应用并启动新版。'
  }

  if (state.appUpdate.busy && state.appUpdate.action === 'install') {
    return '更新包下载完成后，会自动关闭应用、替换当前目录并重新打开。'
  }

  if (state.appUpdate.busy) {
    return '正在访问 GitHub Releases 检查最新发布。'
  }

  if (state.appUpdate.updateAvailable && state.appUpdate.installMessage) {
    return getAppUpdateActionUrl()
      ? `${state.appUpdate.installMessage} 点击下方按钮可前往下载更新包。`
      : state.appUpdate.installMessage
  }

  if (state.appUpdate.updateAvailable) {
    return '一键更新会覆盖当前便携版目录，登录状态和偏好设置仍保存在 Electron 的 userData 目录。'
  }

  if (state.appUpdate.installMessage) {
    return state.appUpdate.installMessage
  }

  if (state.appUpdate.error) {
    return '这不会影响当前使用，可以稍后重试。'
  }

  return '启动后会自动检查 GitHub Releases；发现新版本后，可以直接一键下载并重启更新。'
}

function getAppUpdateActionUrl() {
  if (!state.appUpdate.updateAvailable) {
    return ''
  }

  return String(state.appUpdate.downloadUrl || state.appUpdate.releaseUrl || '').trim()
}

function getAppUpdateActionLabel() {
  if (state.appUpdate.busy && state.appUpdate.action === 'install') {
    return TEXT.appUpdateInstallBusy
  }

  if (state.appUpdate.latestVersion) {
    const versionLabel = formatAppVersion(state.appUpdate.latestVersion)
    if (state.appUpdate.installSupported) {
      return `一键更新到 ${versionLabel}`
    }
    return `${TEXT.appUpdateDownloadButton} ${versionLabel}`
  }

  return state.appUpdate.installSupported
    ? TEXT.appUpdateInstallButton
    : TEXT.appUpdateDownloadButton
}

async function refreshAppUpdateStatus({ force = false, silent = false } = {}) {
  if (state.appUpdate.busy) {
    return false
  }

  if (!appBridge || typeof appBridge.checkAppUpdate !== 'function') {
    applyAppUpdateResult({
      ok: false,
      error: '当前环境不支持更新检查。',
      currentVersion: state.appUpdate.currentVersion,
      latestVersion: '',
      releaseName: '',
      releaseUrl: '',
      publishedAt: '',
      updateAvailable: false,
      installSupported: false,
      installMessage: '',
    }, 'check')
    if (!silent) {
      showToast('当前环境不支持更新检查。', 'error')
    }
    return false
  }

  setAppUpdateBusy(true, 'check')

  let result = null
  try {
    result = await appBridge.checkAppUpdate({ force })
  } catch (error) {
    result = {
      ok: false,
      error: error?.message || String(error),
      currentVersion: state.appUpdate.currentVersion,
      latestVersion: '',
      releaseName: '',
      releaseUrl: '',
      publishedAt: '',
      updateAvailable: false,
      installSupported: false,
      installMessage: '',
    }
  }

  applyAppUpdateResult(result, 'check')

  if (!silent) {
    if (!result?.ok) {
      showToast(result?.error || TEXT.appUpdateCheckFailed, 'error')
    } else if (result.updateAvailable) {
      showToast(`${TEXT.appUpdateAvailable} ${formatAppVersion(result.latestVersion)}`)
    } else {
      showToast(`${TEXT.appUpdateLatest}（${formatAppVersion(result.currentVersion)}）`)
    }
  }

  return Boolean(result?.ok)
}

async function installLatestAppUpdate() {
  if (state.appUpdate.busy) {
    return false
  }

  if (!state.appUpdate.updateAvailable) {
    const checked = await refreshAppUpdateStatus({ force: true, silent: true })
    if (!checked || !state.appUpdate.updateAvailable) {
      showToast(TEXT.appUpdateLatest)
      return false
    }
  }

  if (!appBridge || typeof appBridge.installAppUpdate !== 'function') {
    showToast(TEXT.appUpdateInstallFailed, 'error')
    return false
  }

  setAppUpdateBusy(true, 'install')

  let result = null
  try {
    result = await appBridge.installAppUpdate()
  } catch (error) {
    result = {
      ok: false,
      error: error?.message || String(error),
    }
  }

  if (!result?.ok) {
    state.appUpdate.busy = false
    state.appUpdate.action = ''
    state.appUpdate.error = String(result?.error || TEXT.appUpdateInstallFailed)
    state.appUpdate.errorStage = 'install'
    renderSettings()
    showToast(state.appUpdate.error, 'error')
    return false
  }

  state.appUpdate.busy = true
  state.appUpdate.action = 'restart'
  renderSettings()
  showToast(TEXT.appUpdateRestarting)
  return true
}

async function handleAppUpdateAction() {
  if (state.appUpdate.installSupported) {
    return installLatestAppUpdate()
  }

  if (!state.appUpdate.updateAvailable) {
    const checked = await refreshAppUpdateStatus({ force: true, silent: true })
    if (!checked || !state.appUpdate.updateAvailable) {
      showToast(TEXT.appUpdateLatest)
      return false
    }
  }

  const targetUrl = getAppUpdateActionUrl()
  if (!targetUrl) {
    showToast(state.appUpdate.installMessage || TEXT.appUpdateOpenFailed, 'error')
    return false
  }

  return openExternalUrl(targetUrl, TEXT.appUpdateOpenFailed)
}

function replaceImportedPlatformPlaylists(sourcePlatform, playlists) {
  const normalizedSourcePlatform = String(sourcePlatform || '').trim()
  const nextImportedPlaylists = (playlists || []).map(normalizePlaylist)
  if (normalizedSourcePlatform === 'spotify') {
    setSpotifyPlaylists(sortWallPlaylists(nextImportedPlaylists))
  } else {
    const nextPlaylists = [
      ...state.playlists.filter((playlist) => getPlaylistSourcePlatform(playlist) !== normalizedSourcePlatform),
      ...nextImportedPlaylists,
    ]
    setPlaylists(sortWallPlaylists(nextPlaylists))
  }

  if (
    state.activeTab === 'owned'
    && !getOwnedPlaylists().length
    && !getSubscribedPlaylists().length
    && getSpotifyPlaylists().length
  ) {
    state.activeTab = 'spotify'
  } else if (state.activeTab === 'owned' && !getOwnedPlaylists().length && getSubscribedPlaylists().length) {
    state.activeTab = 'subscribed'
  }
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

async function applySpotifyImportResult(result, { replaceApp = false } = {}) {
  if (!result?.ok) {
    return false
  }

  if (replaceApp) {
    resetAppState()
    state.neteaseAuthenticated = false
  }

  await fetchSpotifyImportState()

  if (!state.account || !state.neteaseAuthenticated) {
    state.account = result.account || {
      userId: 0,
      nickname: 'Spotify 导入',
      avatarUrl: '',
      sourcePlatform: 'spotify',
      spotifyUserId: '',
    }
  }

  replaceImportedPlatformPlaylists('spotify', result.playlists || [])

  if (refs.app.classList.contains('hidden')) {
    await revealApp()
  }

  if (result.storageMode === 'plain-text-fallback') {
    showToast(TEXT.spotifyImportPlaintextWarning, 'error')
  }

  return true
}

async function startSpotifyImportLogin({ replaceApp = false, silent = false } = {}) {
  if (!appBridge || typeof appBridge.startSpotifyImportLogin !== 'function') {
    showToast(TEXT.spotifyImportConnectFailed, 'error')
    return false
  }

  setSpotifyImportBusy(true)
  if (!silent) {
    showToast(TEXT.spotifyImportLoginWindowOpened)
  }

  const result = await appBridge.startSpotifyImportLogin()
  setSpotifyImportBusy(false)

  if (!result?.ok) {
    if (result?.cancelled) {
      return false
    }

    if (replaceApp) {
      showAuthScreen(`${TEXT.spotifyImportConnectFailed}${result?.error || TEXT.initFailed}`)
    }
    showToast(`${TEXT.spotifyImportConnectFailed}${result?.error || TEXT.initFailed}`, 'error')
    return false
  }

  const applied = await applySpotifyImportResult(result, { replaceApp })
  if (applied && !silent) {
    showToast(TEXT.spotifyImportConnected)
  }

  return applied
}

async function refreshSpotifyImportLibrary({ replaceApp = false, silent = false } = {}) {
  const spotifyImportState = await fetchSpotifyImportState()
  if (!spotifyImportState.connected) {
    return false
  }

  if (!appBridge || typeof appBridge.refreshSpotifyImport !== 'function') {
    return false
  }

  setSpotifyImportBusy(true)
  if (replaceApp) {
    showLoadingScreen(TEXT.spotifyImportLoading)
  }

  const result = await appBridge.refreshSpotifyImport()
  setSpotifyImportBusy(false)

  if (!result?.ok) {
    if (!silent) {
      showToast(`${TEXT.spotifyImportConnectFailed}${result?.error || TEXT.initFailed}`, 'error')
    }
    return false
  }

  const applied = await applySpotifyImportResult(result, { replaceApp })
  if (applied && !silent) {
    showToast(TEXT.spotifyImportConnected)
  }

  return applied
}

async function clearSpotifyImportConnection({ silent = false } = {}) {
  if (!appBridge || typeof appBridge.clearSpotifyImport !== 'function') {
    return
  }

  setSpotifyImportBusy(true)
  const result = await appBridge.clearSpotifyImport()
  setSpotifyImportBusy(false)

  if (!result?.ok) {
    showToast(result?.error || TEXT.spotifyImportConnectFailed, 'error')
    return
  }

  state.spotifyImport = {
    ...state.spotifyImport,
    connected: false,
    account: null,
    storageMode: '',
    updatedAt: '',
    busy: false,
  }

  setSpotifyPlaylists([])
  if (state.activeTab === 'spotify') {
    state.activeTab = getOwnedPlaylists().length
      ? 'owned'
      : getSubscribedPlaylists().length
        ? 'subscribed'
        : 'owned'
  }
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  renderSettings()

  if (!state.neteaseAuthenticated && !state.playlists.length && !state.spotifyPlaylists.length) {
    resetAppState()
    showAuthScreen()
    await startQrLoginFlow()
    return
  }

  if (!silent) {
    showToast(TEXT.spotifyImportCleared)
  }
}

async function handleAuthSpotifyAutoLogin() {
  await startSpotifyImportLogin({
    replaceApp: true,
  })
}

async function handleSettingsSpotifyAutoLogin() {
  await startSpotifyImportLogin()
}

function applySyncedNeteasePlaylists(playlists) {
  let nextPlaylists = state.playlists.slice()

  for (const playlist of (playlists || []).map(normalizePlaylist)) {
    nextPlaylists = upsertPlaylistIntoLibrary(nextPlaylists, playlist)
  }

  setPlaylists(sortWallPlaylists(nextPlaylists))
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

function countNewLibraryPlaylists(currentPlaylists, nextPlaylists) {
  const currentIds = new Set((currentPlaylists || [])
    .map((playlist) => Number(playlist?.id || 0))
    .filter((playlistId) => playlistId > 0))
  return (nextPlaylists || []).filter((playlist) => {
    const playlistId = Number(playlist?.id || 0)
    return playlistId > 0 && !currentIds.has(playlistId)
  }).length
}

function countRemovedLibraryPlaylists(currentPlaylists, nextPlaylists) {
  const nextIds = new Set((nextPlaylists || [])
    .map((playlist) => Number(playlist?.id || 0))
    .filter((playlistId) => playlistId > 0))
  return (currentPlaylists || []).filter((playlist) => {
    const playlistId = Number(playlist?.id || 0)
    return playlistId > 0 && !nextIds.has(playlistId)
  }).length
}

function applyLibraryRefreshResult(result, { silent = true } = {}) {
  if (!result?.ok) {
    return false
  }

  if (result.needsLogin) {
    stopLibraryAutoRefresh()
    resetAppState()
    state.neteaseAuthenticated = false
    showAuthScreen()
    void startQrLoginFlow()
    return false
  }

  const refreshedPlaylists = Array.isArray(result.playlists)
    ? result.playlists.map(normalizePlaylist)
    : []
  let nextPlaylists = state.playlists.slice()
  for (const playlist of refreshedPlaylists) {
    nextPlaylists = upsertPlaylistIntoLibrary(nextPlaylists, playlist)
  }

  if (Array.isArray(result.playlists)) {
    const refreshedIds = new Set(refreshedPlaylists
      .map((playlist) => Number(playlist?.id || 0))
      .filter((playlistId) => playlistId > 0))
    nextPlaylists = nextPlaylists.filter((playlist) => refreshedIds.has(Number(playlist.id || 0)))
  }
  nextPlaylists = sortWallPlaylists(nextPlaylists)
  const addedCount = countNewLibraryPlaylists(state.playlists, nextPlaylists)
  const removedCount = countRemovedLibraryPlaylists(state.playlists, nextPlaylists)

  if (result.account) {
    state.account = result.account
  }
  if (result.playback) {
    hydratePlaybackStats(result.playback)
  }

  const focusedElementId = document.activeElement instanceof HTMLElement
    ? document.activeElement.id
    : ''
  setPlaylists(nextPlaylists)
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: addedCount > 0 || removedCount > 0 })
  restoreStableFocusById(focusedElementId)

  if (!silent && addedCount > 0) {
    showToast(`\u5df2\u540c\u6b65 ${addedCount} \u5f20\u65b0\u6536\u85cf\u6b4c\u5355`)
  }

  return true
}

async function refreshLibraryFromServer({ reason = 'manual', silent = true, force = false } = {}) {
  if (!canUseNeteaseFeatures() || !hasExternalLibraryRefreshSupport()) {
    return false
  }

  if (reason !== 'manual' && shouldDeferBackgroundWorkForInteraction()) {
    renderRuntime.libraryRefreshQueued = true
    scheduleDeferredPlaybackWorkFlush(WINDOW_RESUME_INTERACTION_GRACE_MS + BACKGROUND_UI_RESUME_FLUSH_MS)
    startLibraryAutoRefresh()
    return false
  }

  const now = Date.now()
  if (
    !force
    && renderRuntime.libraryRefreshLastAt > 0
    && now - renderRuntime.libraryRefreshLastAt < LIBRARY_AUTO_REFRESH_MIN_INTERVAL_MS
  ) {
    if (!LIBRARY_AUTO_REFRESH_FORCE_REASONS.has(reason)) {
      startLibraryAutoRefresh()
      return false
    }
  }

  if (renderRuntime.libraryRefreshInFlight) {
    renderRuntime.libraryRefreshQueued = true
    return false
  }

  renderRuntime.libraryRefreshInFlight = true
  renderRuntime.libraryRefreshLastAt = now

  let result = null
  try {
    result = await appBridge.refreshLibrary({ reason })
  } catch (error) {
    result = {
      ok: false,
      error: error?.message || String(error),
    }
  } finally {
    renderRuntime.libraryRefreshInFlight = false
  }

  if (result?.ok && reason !== 'manual' && shouldDeferBackgroundWorkForInteraction()) {
    renderRuntime.libraryRefreshQueued = true
    scheduleDeferredPlaybackWorkFlush(WINDOW_RESUME_INTERACTION_GRACE_MS + BACKGROUND_UI_RESUME_FLUSH_MS)
    startLibraryAutoRefresh()
    return false
  }

  if (result?.ok) {
    applyLibraryRefreshResult(result, { silent })
  } else if (!silent) {
    showToast(result?.error || TEXT.initFailed, 'error')
  }

  if (renderRuntime.libraryRefreshQueued) {
    renderRuntime.libraryRefreshQueued = false
    void refreshLibraryFromServer({ reason: 'queued', silent: true })
  } else {
    startLibraryAutoRefresh()
  }

  return Boolean(result?.ok)
}

async function handleSpotifySyncToNetease() {
  if (!canUseNeteaseFeatures() || !appBridge || typeof appBridge.syncSpotifyLibraryToNetease !== 'function') {
    showToast(TEXT.exploreRequiresNetease, 'error')
    return
  }

  setSpotifySyncBusy(true)
  let result = null

  try {
    result = await appBridge.syncSpotifyLibraryToNetease(state.spotifyPlaylists)
  } finally {
    setSpotifySyncBusy(false)
  }

  if (!result?.ok) {
    showToast(result?.error || TEXT.spotifySyncFailed, 'error')
    return
  }

  applySyncedNeteasePlaylists(result.playlists || [])
  const summary = result.summary || {}
  const summaryText = [
    summary.createdCount ? `新建 ${summary.createdCount} 张` : '',
    summary.addedTrackCount ? `新增 ${summary.addedTrackCount} 首` : '',
    summary.unresolvedTrackCount ? `未匹配 ${summary.unresolvedTrackCount} 首` : '',
  ].filter(Boolean).join('，')
  showToast(summaryText ? `${TEXT.spotifySyncToNeteaseDone} · ${summaryText}` : TEXT.spotifySyncToNeteaseDone)
}

async function handleNeteaseSyncToSpotify() {
  if (!canUseNeteaseFeatures() || !appBridge || typeof appBridge.syncNeteaseLibraryToSpotify !== 'function') {
    showToast(TEXT.exploreRequiresNetease, 'error')
    return
  }

  setSpotifySyncBusy(true)
  let result = null

  try {
    result = await appBridge.syncNeteaseLibraryToSpotify(state.playlists)
  } finally {
    setSpotifySyncBusy(false)
  }

  if (!result?.ok) {
    showToast(result?.error || TEXT.spotifySyncFailed, 'error')
    return
  }

  await refreshSpotifyImportLibrary({ silent: true })
  const summary = result.summary || {}
  const summaryText = [
    summary.createdCount ? `新建 ${summary.createdCount} 张` : '',
    summary.addedTrackCount ? `新增 ${summary.addedTrackCount} 首` : '',
    summary.unresolvedTrackCount ? `未匹配 ${summary.unresolvedTrackCount} 首` : '',
  ].filter(Boolean).join('，')
  showToast(summaryText ? `${TEXT.spotifySyncToSpotifyDone} · ${summaryText}` : TEXT.spotifySyncToSpotifyDone)
}

async function init() {
  showLoadingScreen()
  const result = await appBridge.init()
  if (!result.ok) {
    refs.loadingStage.textContent = `${TEXT.loadingFailed}${result.error}`
    refs.progressBar.style.background = '#111111'
    showToast(result.error || TEXT.initFailed, 'error')
    return
  }

  if (result.needsLogin) {
    resetAppState()
    state.neteaseAuthenticated = false
    stopLibraryAutoRefresh()
    const restoredSpotify = await refreshSpotifyImportLibrary({ replaceApp: true, silent: true })
    if (restoredSpotify) {
      return
    }
    showAuthScreen()
    await startQrLoginFlow()
    return
  }

  state.neteaseAuthenticated = true
  state.account = result.account || null
  hydratePlaybackStats(result.playback)
  setPlaylists(sortWallPlaylists((result.playlists || []).map(normalizePlaylist)))
  await revealApp()
  renderTabs()
  renderHeader()
  syncAiEntryVisibility()
  renderPlayer()
  applyFilters()

  if (result.fromCache) {
    // 主进程返回的是本地缓存秒开数据，立即在后台做一次静默全量刷新，
    // 补齐账号校验、歌单变更和云端播放数（登录态失效会自动跳回扫码页）。
    void refreshLibraryFromServer({ reason: 'bootstrap', silent: true, force: true })
  }

  silentlyPreloadExplorePlaylists()
  silentlyPreloadConcertPlaylists()

  if (result.sessionStorageMode === 'plain-text-fallback') {
    showToast(TEXT.plaintextSessionWarning, 'error')
  }

  if (!state.playlists.length) {
    showToast(TEXT.noPlaylists, 'error')
  }

  await refreshSpotifyImportLibrary({ silent: true })
  startLibraryAutoRefresh()
}

function renderExploreLoadingState() {
  if (state.activeTab !== 'explore') {
    return
  }

  renderEmptyState(getSourcePlaylists())
  scheduleWallRenderWithOptions({ immediate: true, syncAll: true })
}

function silentlyPreloadExplorePlaylists() {
  if (!canUseNeteaseFeatures()) {
    return
  }

  if (state.activeTab === 'explore') {
    return
  }

  const normalizedQuery = normalizeQuery(state.search)
  const requestKey = buildExploreRequestKey(normalizedQuery)
  if (normalizedQuery) {
    return
  }

  if (
    state.exploreLoaded
    && state.exploreQuery === normalizedQuery
    && !state.exploreArtistSearchRef
    && !state.exploreError
  ) {
    return
  }

  if (state.exploreLoading && renderRuntime.exploreRequestKey === requestKey) {
    return
  }

  void loadExplorePlaylists(normalizedQuery)
}

function silentlyPreloadArtistPlaylists() {
  if (!canUseNeteaseFeatures()) {
    return
  }

  if (!appBridge || typeof appBridge.getArtistSongs !== 'function') {
    return
  }

  if (renderRuntime.artistSilentPreloadTimer) {
    window.clearTimeout(renderRuntime.artistSilentPreloadTimer)
  }

  const delay = shouldDeferBackgroundWorkForInteraction()
    ? ARTIST_PRELOAD_PLAYING_DELAY_MS
    : ARTIST_PRELOAD_IDLE_DELAY_MS

  renderRuntime.artistSilentPreloadTimer = window.setTimeout(() => {
    renderRuntime.artistSilentPreloadTimer = 0

    if (!canUseNeteaseFeatures() || state.activeTab === 'artists') {
      return
    }

    const preloaded = state.artistPlaylists
      .slice(0, ARTIST_SILENT_PRELOAD_LIMIT)
      .filter((playlist) => {
        const remoteState = state.artistRemoteTracksByKey.get(playlist.artistKey || '')
        return !remoteState?.loading
          && !remoteState?.error
          && !(Array.isArray(remoteState?.tracks) && remoteState.tracks.length)
      })

    for (const playlist of preloaded) {
      queueArtistPlaylistHydration(playlist.id, { includeCollapsed: true, silent: true })
    }
  }, delay)
}


function hashStringToInt(input, offset = 0) {
  const text = String(input || '')
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return Math.trunc(Number(offset || 0)) + (hash >>> 0)
}

function formatConcertDateTime(timestamp) {
  const value = Number(timestamp || 0)
  if (!Number.isFinite(value) || value <= 0) {
    return ''
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildExploreArtistSearchRef(artistRef = '', artistName = '', seedTrackId = 0) {
  const normalizedArtistId = Number(artistRef || 0)
  const normalizedSeedTrackId = Number(seedTrackId || 0)
  const refParts = []
  if (normalizedSeedTrackId > 0) {
    refParts.push(`track:${normalizedSeedTrackId}`)
  }
  if (normalizedArtistId > 0) {
    refParts.push(`id:${normalizedArtistId}`)
  }

  const normalizedArtistName = normalizeQuery(artistName || artistRef || '')
  if (normalizedArtistName) {
    refParts.push(`name:${normalizedArtistName}`)
  }

  return refParts.join('|')
}

function buildExploreRequestKey(query = '', artistRef = '', artistName = '', seedTrackId = 0) {
  return `${normalizeQuery(query)}::${buildExploreArtistSearchRef(artistRef, artistName, seedTrackId)}`
}

function renderConcertLoadingState() {
  if (state.activeTab !== 'concerts') {
    return
  }

  renderEmptyState(getSourcePlaylists())
  scheduleWallRenderWithOptions({ immediate: true, syncAll: true })
}

function isConcertsFeatureEnabled() {
  return Boolean(state.settings.concertsEnabled)
}

function silentlyPreloadConcertPlaylists() {
  if (!isConcertsFeatureEnabled() || !canUseNeteaseFeatures() || state.activeTab === 'concerts' || state.concertsLoaded || state.concertsLoading) {
    return
  }

  void loadConcertPlaylists()
}


function handleConcertsEnabledChange() {
  if (!isConcertsFeatureEnabled()) {
    state.concertCityFilter = ''
    if (state.activeTab === 'concerts') {
      void setActiveTab(getOwnedPlaylists().length ? 'owned' : 'subscribed')
      return
    }
    renderTabs()
    renderHeader()
    applyFilters({ syncAll: true })
    return
  }

  if (state.activeTab === 'concerts') {
    void loadConcertPlaylists({ force: true })
    return
  }

  silentlyPreloadConcertPlaylists()
  renderTabs()
  renderHeader()
  applyFilters({ syncAll: true })
}

function normalizeConcertArtistEntries(event) {
  const entries = []
  const pushArtist = (artist) => {
    if (!artist) {
      return
    }
    if (typeof artist === 'string') {
      const name = artist.trim()
      if (name) entries.push({ id: 0, name })
      return
    }
    const name = String(artist.name || '').trim()
    if (name) {
      entries.push({
        id: Number(artist.id || artist.artistId || 0),
        name,
      })
    }
  }

  ;(event?.artistEntries || []).forEach(pushArtist)
  ;(event?.artists || []).forEach(pushArtist)

  const seen = new Set()
  return entries.filter((artist) => {
    const key = artist.id > 0 ? `id:${artist.id}` : `name:${normalizeQuery(artist.name)}`
    if (!artist.name || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function normalizeConcertTicketSources(event) {
  const sources = Array.isArray(event?.ticketSources || event?.concertTicketSources)
    ? (event.ticketSources || event.concertTicketSources)
    : []
  const seen = new Set()
  return sources.map((source) => ({
    id: String(source?.id || source?.name || '').trim(),
    name: String(source?.name || source?.id || TEXT.concertSourceFallback).trim(),
    url: String(source?.url || '').trim(),
    keyword: String(source?.keyword || '').trim(),
  })).filter((source) => {
    const key = source.id || source.url
    if (!source.url || seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}


function normalizeArtistNameForConcertMatch(name = '') {
  return normalizeQuery(name)
    .replace(/[\s\u3000"'\u201c\u201d\u2018\u2019\u00b7\u30fb\u2022._\-\u2014\u2013:\uff1a,\uff0c;\uff1b/\\|\u3001!?\uff01\uff1f()[\]\uff08\uff09\u3010\u3011{}\u300a\u300b<>]+/g, '')
}

// V.A. / 群星 这类合辑占位名不是真实歌手，缩写后只剩 "va" 之类，会子串命中大量演出标题。
const CONCERT_PLACEHOLDER_ARTIST_NAMES = new Set([
  'va', 'vas', 'various', 'variousartist', 'variousartists', 'unknown', 'unknownartist', 'anonymous',
  '\u7fa4\u661f', '\u534e\u8bed\u7fa4\u661f', '\u6b27\u7f8e\u7fa4\u661f', '\u65e5\u97e9\u7fa4\u661f',
  '\u672a\u77e5', '\u672a\u77e5\u6b4c\u624b', '\u672a\u77e5\u827a\u4eba', '\u4f5a\u540d',
])

function isConcertPlaceholderArtistName(normalizedName = '') {
  return CONCERT_PLACEHOLDER_ARTIST_NAMES.has(normalizedName)
}

// 纯英文短名（如 "eli"、"mew"）子串匹配很容易误伤，要求至少 4 个字符才允许包含匹配。
function canConcertArtistNameSubstringMatch(normalizedName = '') {
  return /^[\x00-\x7f]+$/.test(normalizedName)
    ? normalizedName.length >= 4
    : normalizedName.length >= CONCERT_ARTIST_TITLE_MATCH_MIN_LENGTH
}

function concertArtistNamesMatch(left = '', right = '') {
  if (!left || !right || isConcertPlaceholderArtistName(left) || isConcertPlaceholderArtistName(right)) {
    return false
  }
  if (left === right) {
    return true
  }
  return (canConcertArtistNameSubstringMatch(right) && left.includes(right))
    || (canConcertArtistNameSubstringMatch(left) && right.includes(left))
}

function getConcertArtistKeys(event) {
  return normalizeConcertArtistEntries(event)
    .map((artist) => buildArtistKey(artist.id, artist.name))
    .filter(Boolean)
}

function getConcertArtistNameTokens(event) {
  return normalizeConcertArtistEntries(event)
    .map((artist) => normalizeArtistNameForConcertMatch(artist.name))
    .filter((name) => name.length >= CONCERT_ARTIST_TITLE_MATCH_MIN_LENGTH)
}

function eventTitleMatchesConcertArtist(event, entry) {
  const titleText = normalizeArtistNameForConcertMatch([
    event?.title || '',
    event?.name || '',
  ].join(' '))
  const artistName = normalizeArtistNameForConcertMatch(entry?.name || '')
  return Boolean(
    titleText
    && !isConcertPlaceholderArtistName(artistName)
    && canConcertArtistNameSubstringMatch(artistName)
    && titleText.includes(artistName)
  )
}

function getConcertArtistMatchEntries(event) {
  const artistKeys = new Set(getConcertArtistKeys(event))
  const artistNameTokens = getConcertArtistNameTokens(event)
  const matched = []
  const seen = new Set()

  for (const entry of state.artistPlaylistEntriesByKey.values()) {
    if (!entry?.trackMap?.size) {
      continue
    }

    const entryKey = String(entry.key || '').trim()
    const entryName = normalizeArtistNameForConcertMatch(entry.name || '')
    const keyMatched = entryKey && artistKeys.has(entryKey)
    const nameMatched = entryName
      && artistNameTokens.some((name) => concertArtistNamesMatch(name, entryName))
    const titleMatched = eventTitleMatchesConcertArtist(event, entry)

    if (!keyMatched && !nameMatched && !titleMatched) {
      continue
    }

    if (seen.has(entry.key)) {
      continue
    }

    seen.add(entry.key)
    matched.push(entry)
  }

  return matched
}

function getConcertFavoriteArtistEntries() {
  return [...state.artistPlaylistEntriesByKey.values()]
    .filter((entry) => entry?.trackMap?.size
      && !isConcertPlaceholderArtistName(normalizeArtistNameForConcertMatch(entry.name || '')))
    .map((entry) => {
      const trackStats = getArtistTrackStats(entry)
      const artistStats = computeArtistImportance(entry, trackStats)
      return {
        id: Number(entry.artistId || 0),
        name: entry.name || '',
        importance: Number(artistStats.importance || 0),
        likedTrackCount: Number(artistStats.likedTrackCount || 0),
        ownedTrackCount: Number(artistStats.ownedTrackCount || 0),
        playScore: Number(artistStats.playScore || 0),
        trackCount: Number(entry.trackMap?.size || 0),
      }
    })
    .filter((artist) => artist.name)
    .sort((left, right) =>
      Number(right.importance || 0) - Number(left.importance || 0)
      || Number(right.likedTrackCount || 0) - Number(left.likedTrackCount || 0)
      || Number(right.ownedTrackCount || 0) - Number(left.ownedTrackCount || 0)
      || String(left.name || '').localeCompare(String(right.name || ''), 'zh-CN')
    )
    .slice(0, CONCERT_ARTIST_FILTER_LIMIT)
    .map(({ id, name }) => ({ id, name }))
}

function buildConcertRelatedTracks(event) {
  const seenTrackIds = new Set()
  return getConcertArtistMatchEntries(event)
    .flatMap((entry) => getArtistTrackStats(entry)
      .sort(compareArtistTracks)
      .map((track) => ({ track, entry })))
    .filter(({ track }) => {
      const trackId = Number(track?.id || 0)
      if (trackId <= 0 || seenTrackIds.has(trackId)) {
        return false
      }
      seenTrackIds.add(trackId)
      return true
    })
    .map(({ track, entry }, index) => normalizePlaylistTrack({
      ...toArtistTrackOutput(track, index + 1),
      concertMatchedArtistName: entry.name || '',
    }, index))
}

function rebuildConcertPlaylists() {
  const events = Array.isArray(state.concertEvents) ? state.concertEvents : []
  if (!events.length) {
    state.concertPlaylists = []
    refreshPlaylistMap()
    return
  }

  state.concertPlaylists = events
    .map((event, index) => buildConcertPlaylistFromEvent(event, index))
  refreshPlaylistMap()
}

function buildConcertPlaylistFromEvent(event, index = 0) {
  const rawId = String(event?.eventId || event?.id || `${event?.title || event?.name || 'concert'}:${event?.startTime || index}`)
  const numericEventId = Number(event?.id || event?.eventId || 0)
  const stableId = Number.isFinite(numericEventId) && numericEventId > 0
    ? Math.trunc(numericEventId)
    : Math.abs(hashStringToInt(rawId, 810000000 + index))
  const artistEntries = normalizeConcertArtistEntries(event)
  const artistNames = artistEntries.map((artist) => artist.name)
  const city = String(event?.city || '').trim()
  const venue = String(event?.venue || '').trim()
  const ticketSources = normalizeConcertTicketSources(event)
  const sourceLabel = String(event?.sourceLabel || event?.concertSourceLabel || '').trim()
  const startTime = Number(event?.startTime || 0)
  const endTime = Number(event?.endTime || 0)
  const title = String(event?.title || event?.name || TEXT.tabConcerts).trim()
    || TEXT.tabConcerts
  const relatedTracks = buildConcertRelatedTracks(event)
  const metaText = [
    formatConcertDateTime(startTime),
    city,
    venue,
    artistNames.join(' '),
  ].filter(Boolean).join(' \u00b7 ')

  return normalizePlaylist({
    id: -Math.abs(stableId),
    sourcePlaylistId: stableId,
    name: title,
    trackCount: relatedTracks.length,
    coverUrl: event?.coverUrl || '',
    creatorName: city || TEXT.tabConcerts,
    description: metaText,
    exploreSourceLabel: TEXT.tabConcerts,
    externalUrl: String(event?.externalUrl || '').trim(),
    isConcert: true,
    concertSource: String(event?.source || event?.concertSource || '').trim(),
    concertSourceLabel: sourceLabel,
    concertTicketSources: ticketSources,
    concertTicketSourceCount: Number(event?.ticketSourceCount || ticketSources.length || 0),
    concertEventId: rawId,
    concertCity: city,
    concertVenue: venue,
    concertStartTime: startTime,
    concertEndTime: endTime,
    concertArtists: artistNames,
    concertArtistEntries: artistEntries,
    tracks: relatedTracks,
    hydrated: true,
  })
}

function setConcertEvents(events) {
  state.concertEvents = Array.isArray(events) ? events : []
  rebuildConcertPlaylists()
  state.concertsLoaded = true
  scheduleRemoteLibraryPublish()
}

function setConcertPlaylists(playlists) {
  state.concertPlaylists = Array.isArray(playlists) ? playlists : []
  state.concertsLoaded = true
  refreshPlaylistMap()
  scheduleRemoteLibraryPublish()
}

async function loadConcertPlaylists({ force = false } = {}) {
  if (state.concertsLoading && renderRuntime.concertRequestPromise) {
    renderConcertLoadingState()
    await renderRuntime.concertRequestPromise
    return
  }

  if (!isConcertsFeatureEnabled()) {
    state.concertsLoading = false
    state.concertsError = ''
    setConcertEvents([])
    if (state.activeTab === 'concerts') {
      applyFilters({ syncAll: true })
    }
    return
  }

  if (!force && state.concertsLoaded && !state.concertsError) {
    if (state.activeTab === 'concerts') {
      applyFilters({ syncAll: true })
    }
    return
  }

  const requestToken = ++renderRuntime.concertRequestToken
  state.concertsLoading = true
  state.concertsError = ''
  renderConcertLoadingState()

  const requestPromise = (async () => {
    let result
    try {
      if (!appBridge || typeof appBridge.getConcertEvents !== 'function') {
        throw new Error(TEXT.concertsFailed)
      }
      const favoriteArtistEntries = getConcertFavoriteArtistEntries()
      result = await appBridge.getConcertEvents({
        artistEntries: favoriteArtistEntries,
        keywords: favoriteArtistEntries.map((artist) => artist.name).filter(Boolean),
      })
    } catch (error) {
      result = { ok: false, error: error?.message || String(error), events: [] }
    }

    if (requestToken !== renderRuntime.concertRequestToken) {
      return
    }

    state.concertsLoading = false
    if (!result?.ok) {
      state.concertsError = result?.error || TEXT.concertsFailed
      setConcertEvents([])
      renderTabs()
      if (state.activeTab === 'concerts') {
        showToast(state.concertsError, 'error')
        applyFilters({ syncAll: true })
      }
      return
    }

    state.concertsError = ''
    const events = Array.isArray(result?.events) ? result.events : []
    setConcertEvents(events)
    renderTabs()
    if (state.activeTab === 'concerts') {
      applyFilters({ syncAll: true })
    }
  })()

  renderRuntime.concertRequestPromise = requestPromise
  try {
    await requestPromise
  } finally {
    if (requestToken === renderRuntime.concertRequestToken) {
      renderRuntime.concertRequestPromise = null
    }
  }
}

async function loadExplorePlaylists(query = '', {
  force = false,
  limit = 0,
  artistRef = '',
  artistName = '',
  seedTrackId = 0,
} = {}) {
  const normalizedQuery = normalizeQuery(query)
  const artistSearchRef = buildExploreArtistSearchRef(artistRef, artistName, seedTrackId)
  const requestKey = buildExploreRequestKey(query, artistRef, artistName, seedTrackId)
  if (
    !force
    && state.exploreLoaded
    && state.exploreQuery === normalizedQuery
    && state.exploreArtistSearchRef === artistSearchRef
    && !state.exploreError
  ) {
    if (state.activeTab === 'explore') {
      applyFilters()
    }
    return
  }

  if (
    !force
    && state.exploreLoading
    && renderRuntime.exploreRequestKey === requestKey
    && renderRuntime.exploreRequestPromise
  ) {
    renderExploreLoadingState()
    await renderRuntime.exploreRequestPromise
    return
  }

  const requestToken = ++renderRuntime.exploreRequestToken
  state.exploreLoading = true
  state.exploreError = ''
  renderRuntime.exploreRequestKey = requestKey

  renderExploreLoadingState()

  const requestPromise = (async () => {
    let result
    try {
      const requestOptions = { query }
      const requestArtistRef = Number(artistRef || 0) > 0
        ? Number(artistRef || 0)
        : String(artistRef || artistName || query || '').trim()
      const numericLimit = Number(limit)
      if (Number.isFinite(numericLimit) && numericLimit > 0) {
        requestOptions.limit = Math.max(1, Math.round(numericLimit))
      }
      if (artistSearchRef && requestArtistRef) {
        requestOptions.artistRef = requestArtistRef
        requestOptions.artistName = String(artistName || query || '').trim()
      }
      if (Number(seedTrackId || 0) > 0) {
        requestOptions.seedTrackId = Number(seedTrackId || 0)
      }
      result = await appBridge.getExplorePlaylists(requestOptions)
    } catch (error) {
      result = {
        ok: false,
        error: error?.message || String(error),
        playlists: [],
      }
    }

    if (requestToken !== renderRuntime.exploreRequestToken) {
      return
    }

    state.exploreLoading = false
    if (!result?.ok) {
      state.exploreError = result?.error || TEXT.exploreFailed
      setExplorePlaylists([], query, { artistSearchRef })
      renderTabs()
      if (state.activeTab === 'explore') {
        showToast(state.exploreError, 'error')
        applyFilters({ syncAll: true })
      }
      return
    }

    state.exploreError = ''
    const remotePlaylists = Array.isArray(result?.playlists) ? result.playlists : []
    setExplorePlaylists(remotePlaylists.map(normalizePlaylist), query, { artistSearchRef })
    renderTabs()

    if (state.activeTab === 'explore') {
      applyFilters({ syncAll: true })
    }
  })()

  renderRuntime.exploreRequestPromise = requestPromise

  try {
    await requestPromise
  } finally {
    if (requestToken === renderRuntime.exploreRequestToken) {
      renderRuntime.exploreRequestKey = ''
      renderRuntime.exploreRequestPromise = null
    }
  }
}

async function revealApp() {
  stopAuthPolling()
  refs.authScreen.classList.add('hidden')
  refs.loading.classList.add('hidden')
  refs.app.classList.remove('hidden')
  await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))
}

function showLoadingScreen(message = TEXT.loadingDefault) {
  refs.loading.classList.remove('hidden')
  refs.authScreen.classList.add('hidden')
  refs.app.classList.add('hidden')
  refs.loadingStage.textContent = message
  refs.progressBar.style.width = '0%'
  refs.progressBar.style.background = '#111111'
}

function showAuthScreen(message = TEXT.authLoadingQr) {
  refs.loading.classList.add('hidden')
  refs.app.classList.add('hidden')
  refs.authScreen.classList.remove('hidden')
  refs.authStage.textContent = message
}

function stopAuthPolling() {
  window.clearTimeout(renderRuntime.authPollTimer)
  renderRuntime.authPollTimer = 0
}

async function startQrLoginFlow() {
  stopAuthPolling()
  renderRuntime.authLoginKey = ''
  refs.authRefreshBtn.disabled = true
  refs.authStage.textContent = TEXT.authLoadingQr

  const result = await appBridge.startQrLogin()
  refs.authRefreshBtn.disabled = false

  if (!result.ok) {
    refs.authStage.textContent = `${TEXT.authFailed}${result.error || TEXT.initFailed}`
    showToast(result.error || TEXT.initFailed, 'error')
    return
  }

  renderRuntime.authLoginKey = result.key || ''
  if (result.qrImage) {
    refs.authQrImage.src = result.qrImage
  }
  refs.authStage.textContent = TEXT.authWaiting
  scheduleQrLoginCheck()
}

function scheduleQrLoginCheck() {
  stopAuthPolling()
  renderRuntime.authPollTimer = window.setTimeout(() => {
    void checkQrLoginStatus()
  }, QR_LOGIN_POLL_MS)
}

async function checkQrLoginStatus() {
  if (!renderRuntime.authLoginKey) {
    return
  }

  const result = await appBridge.checkQrLogin(renderRuntime.authLoginKey)
  if (!result.ok) {
    refs.authStage.textContent = `${TEXT.authFailed}${result.error || TEXT.initFailed}`
    showToast(result.error || TEXT.initFailed, 'error')
    return
  }

  if (result.status === 'waiting') {
    refs.authStage.textContent = result.message || TEXT.authWaiting
    scheduleQrLoginCheck()
    return
  }

  if (result.status === 'confirm') {
    refs.authStage.textContent = result.message || TEXT.authConfirm
    scheduleQrLoginCheck()
    return
  }

  if (result.status === 'expired') {
    refs.authStage.textContent = result.message || TEXT.authExpired
    return
  }

  if (result.status === 'authorized') {
    refs.authStage.textContent = result.message || TEXT.authLoggedIn
    showLoadingScreen(TEXT.authLoggedIn)
    showToast(TEXT.loginSuccess)
    await init()
  }
}

function resetAppState() {
  state.playIntentToken += 1
  state.playToken += 1
  refs.audio.pause()
  refs.audio.removeAttribute('src')
  refs.audio.load()
  stopLibraryAutoRefresh()
  stopAuthPolling()
  closeContextMenu()
  hideAlbumHoverPreview()
  closePlaylistEditor()
  closeCommentsPanel()
  dismissPlaylistUndoNotice()
  cancelWallRenderWork()
  state.account = null
  state.playlists = []
  state.spotifyPlaylists = []
  state.explorePlaylists = []
  state.galaxy.guestPlaylists = []
  state.artistPlaylists = []
  state.concertEvents = []
  state.concertPlaylists = []
  state.playlistMap = new Map()
  state.recommendations = new Map()
  state.activeTab = 'owned'
  state.visiblePlaylists = []
  closeDirectSongSearchPanel({ reset: true })
  setSearchState('')
  state.exploreLoaded = false
  state.exploreLoading = false
  state.exploreQuery = ''
  state.exploreArtistSearchRef = ''
  state.exploreArtistFilterKey = ''
  state.exploreError = ''
  state.concertsLoaded = false
  state.concertsLoading = false
  state.concertsError = ''
  state.concertCityFilter = ''
  state.queue = []
  state.queueMode = ''
  state.queuePlaylistId = null
  state.queueContextLabel = ''
  state.queueIndex = -1
  state.currentTrackId = null
  state.isPlaying = false
  state.isResolving = false
  state.isPreview = false
  state.playRecord = null
  cancelDeferredPauseRecord()
  window.clearTimeout(renderRuntime.patchFlushTimer)
  renderRuntime.patchFlushTimer = 0
  renderRuntime.patchDeferredForPlayback = false
  renderRuntime.pendingPlaylistPatches = []
  renderRuntime.pendingPatchDone = false
  state.localPlayCounts = new Map()
  state.cloudPlayCounts = new Map()
  state.combinedPlayCounts = new Map()
  state.trackPlayTiers = new Map()
  state.artistPlaylistSets = new Map()
  state.artistPlaylistEntriesByKey = new Map()
  state.artistPlaylistIdByKey = new Map()
  state.artistRemoteTracksByKey = new Map()
  state.totalOwnedPlaylistCount = 0
  renderRuntime.expandedArtistTrackKeys = new Set()
  renderRuntime.artistHydrationSessionId += 1
  renderRuntime.artistHydrationQueue = []
  renderRuntime.artistHydrationInFlight = 0
  renderRuntime.artistHydrationRerenderPending = false
  renderRuntime.recommendationPrimePending = false
  if (renderRuntime.artistSilentPreloadTimer) {
    window.clearTimeout(renderRuntime.artistSilentPreloadTimer)
    renderRuntime.artistSilentPreloadTimer = 0
  }
  if (renderRuntime.progressUiFrame) {
    window.cancelAnimationFrame(renderRuntime.progressUiFrame)
    renderRuntime.progressUiFrame = 0
  }
  renderRuntime.progressUiLastSecond = -1
  renderRuntime.progressUiLastTotalSecond = -1
  renderRuntime.progressUserSeeking = false
  renderRuntime.pendingSeekSeconds = null
  renderRuntime.lyricsLastTimePushAt = 0
  renderRuntime.lyricsLastTimePushTrackId = null
  renderRuntime.lyricsLastTimePushPlaying = false
  if (renderRuntime.playbackStatsUiRefreshTimer) {
    window.clearTimeout(renderRuntime.playbackStatsUiRefreshTimer)
    renderRuntime.playbackStatsUiRefreshTimer = 0
  }
  if (renderRuntime.backgroundUiResumeTimer) {
    window.clearTimeout(renderRuntime.backgroundUiResumeTimer)
    renderRuntime.backgroundUiResumeTimer = 0
  }
  cancelFocusRefresh()
  renderRuntime.foregroundedAt = 0
  renderRuntime.windowWasBackgrounded = false
  renderRuntime.lastUserInteractionAt = 0
  renderRuntime.backgroundUiDirty = false
  renderRuntime.wallColumns = []
  renderRuntime.wallNodeMaps = []
  renderRuntime.wallPlacementsByColumn = []
  renderRuntime.wallTrackAnchors = new Map()
  renderRuntime.wallRenderedKeys = []
  renderRuntime.renderedPlaylistIds = new Set()
  renderRuntime.renderedTrackKey = ''
  renderRuntime.renderedRecommendationKey = ''
  renderRuntime.renderedPlaylistId = null
  renderRuntime.trackRangeAnchorKey = ''
  renderRuntime.exploreRequestToken = 0
  renderRuntime.exploreRequestKey = ''
  renderRuntime.exploreRequestPromise = null
  renderRuntime.concertRequestToken += 1
  renderRuntime.concertRequestPromise = null
  renderRuntime.subscribingPlaylistIds = new Set()
  renderRuntime.playlistRemovalPendingIds = new Set()
  renderRuntime.playlistUndoNotice = null
  renderRuntime.libraryRefreshInFlight = false
  renderRuntime.libraryRefreshQueued = false
  renderRuntime.libraryRefreshLastAt = 0
  renderRuntime.playlistDragState = null
  renderRuntime.playlistDragSourceCard = null
  renderRuntime.playlistDragIndicator = null
  renderRuntime.playlistEditorState = null
  refs.playlistEditorForm.reset()
  refs.playlistEditorBackdrop.classList.add('hidden')
  refs.playlistEditor.classList.add('hidden')
  refs.playlistUndoLayer.replaceChildren()
  refs.wallColumns.replaceChildren()
  refs.wallEmpty.classList.add('hidden')
  closeGalaxyView()
  galaxyRuntime.signature = ''
  galaxyRuntime.guestsRequested = false
  galaxyRuntime.guestRetryAt = 0
  refs.audio.pause()
  refs.audio.removeAttribute('src')
  refs.audio.load()
  state.currentPlaybackRequestedQuality = ''
  state.currentPlaybackResolvedLevel = ''
  state.spotifySync.busy = false
  scheduleRemoteLibraryPublish({ immediate: true })
  renderPlayer()
}

async function handleLogout() {
  closeSettingsPanel()
  const result = await appBridge.logout()

  if (!result.ok) {
    showToast(result.error || TEXT.logoutFailed, 'error')
    return
  }

  resetAppState()
  state.neteaseAuthenticated = false
  showToast(TEXT.logoutDone)
  const restoredSpotify = await refreshSpotifyImportLibrary({ replaceApp: true, silent: true })
  if (restoredSpotify) {
    return
  }
  showAuthScreen()
  await startQrLoginFlow()
}

function buildPlaylistProfile(playlistName, tracks) {
  const artistCounts = {}
  const albumCounts = {}

  for (const track of tracks) {
    for (const artistKey of getTrackArtistKeys(track)) {
      artistCounts[artistKey] = Number(artistCounts[artistKey] || 0) + 1
    }

    const albumKey = getAlbumKey(track)
    if (albumKey) {
      albumCounts[albumKey] = Number(albumCounts[albumKey] || 0) + 1
    }
  }

  return {
    artistCounts,
    albumCounts,
    searchText: normalizeQuery(playlistName || ''),
  }
}

function buildArtistKey(artistId, artistName) {
  const normalizedArtistId = Number(artistId || 0)
  if (normalizedArtistId > 0) {
    return `id:${normalizedArtistId}`
  }

  const normalizedArtistName = normalizeQuery(artistName)
  return normalizedArtistName ? `name:${normalizedArtistName}` : ''
}

function getTrackArtistEntries(track) {
  const seen = new Set()
  const rawEntries = Array.isArray(track?.artistEntries) && track.artistEntries.length
    ? track.artistEntries
    : (track?.artists || []).map((artist) => ({
      id: 0,
      name: typeof artist === 'string' ? artist : artist?.name,
    }))

  return rawEntries.flatMap((artist) => {
    const name = String(artist?.name || artist || '').trim()
    const id = Number(artist?.id || artist?.artistId || 0)
    const key = buildArtistKey(id, name)
    if (!key || seen.has(key)) {
      return []
    }

    seen.add(key)
    return [{ key, id, name }]
  })
}

function getTrackArtistKeys(track) {
  return getTrackArtistEntries(track).map((artist) => artist.key)
}

function playlistContainsArtistKey(playlist, artistKey = '') {
  const normalizedArtistKey = String(artistKey || '').trim()
  if (!normalizedArtistKey) {
    return true
  }

  return (playlist?.tracks || []).some((track) => getTrackArtistKeys(track).includes(normalizedArtistKey))
}

function getAlbumKey(track) {
  const albumId = Number(track?.albumId || 0)
  if (albumId > 0) {
    return `id:${albumId}`
  }

  const albumName = normalizeQuery(track?.album || '')
  return albumName ? `name:${albumName}` : ''
}

function rebuildArtistIndex() {
  const sets = new Map()
  const owned = getOwnedPlaylists()
  state.totalOwnedPlaylistCount = owned.length

  for (const playlist of owned) {
    const seen = new Set()
    for (const track of playlist.tracks) {
      for (const artistKey of getTrackArtistKeys(track)) {
        if (seen.has(artistKey)) continue
        seen.add(artistKey)
        let s = sets.get(artistKey)
        if (!s) {
          s = new Set()
          sets.set(artistKey, s)
        }
        s.add(playlist.id)
      }
    }
  }

  state.artistPlaylistSets = sets
}

function hashArtistKey(artistKey) {
  let hash = 2166136261

  for (let index = 0; index < artistKey.length; index += 1) {
    hash ^= artistKey.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}

function buildArtistPlaylistId(artistKey) {
  return -(ARTIST_PLAYLIST_ID_OFFSET + hashArtistKey(artistKey))
}

function compareArtistPlaylists(left, right) {
  return Number(right.artistImportance || 0) - Number(left.artistImportance || 0)
    || Number(right.artistPlayScore || 0) - Number(left.artistPlayScore || 0)
    || Number(right.artistLikedTrackCount || 0) - Number(left.artistLikedTrackCount || 0)
    || Number(right.artistOwnedTrackCount || 0) - Number(left.artistOwnedTrackCount || 0)
    || Number(right.artistSourcePlaylistCount || 0) - Number(left.artistSourcePlaylistCount || 0)
    || Number(right.artistOccurrenceCount || 0) - Number(left.artistOccurrenceCount || 0)
    || String(left.name || '').localeCompare(String(right.name || ''), 'zh-CN')
    || left.id - right.id
}

function computeTrackCareScore(track) {
  const playCount = Number(track?._artistPlayCount || 0)
  const likedBoost = Number(track?._artistLikedPlaylistCount || 0) * 260
  const ownedBoost = Number(track?._artistOwnedPlaylistCount || 0) * 90
  const subscribedBoost = Number(track?._artistSubscribedPlaylistCount || 0) * 11
  const spreadBoost = Number(track?._artistSourcePlaylistIds?.size || 0) * 18
  const occurrenceBoost = Number(track?._artistOccurrenceCount || 0) * 12
  const playScore = (Math.sqrt(playCount) * 110) + (Math.log2(playCount + 1) * 60)

  return playScore + likedBoost + ownedBoost + subscribedBoost + spreadBoost + occurrenceBoost
}

function computeArtistImportance(entry, tracks) {
  const likedTrackCount = tracks.filter((track) => Number(track?._artistLikedPlaylistCount || 0) > 0).length
  const ownedTrackCount = tracks.filter((track) => Number(track?._artistOwnedPlaylistCount || 0) > 0).length
  const subscribedTrackCount = tracks.filter((track) => Number(track?._artistSubscribedPlaylistCount || 0) > 0).length
  const playScore = tracks.reduce((sum, track) => sum + Number(track?._artistCareScore || 0), 0)
  const totalPlayCount = tracks.reduce((sum, track) => sum + Number(track?._artistPlayCount || 0), 0)
  const topTrackPlayCount = tracks.reduce((max, track) => Math.max(max, Number(track?._artistPlayCount || 0)), 0)
  const ownedPlaylistCount = Number(entry?.ownedPlaylistIds?.size || 0)
  const subscribedPlaylistCount = Number(entry?.subscribedPlaylistIds?.size || 0)
  const cappedSubscribedPlaylistCount = Math.min(subscribedPlaylistCount, 50)
  const sourcePlaylistCount = Number(entry?.sourcePlaylistIds?.size || 0)
  const occurrenceCount = Number(entry?.occurrenceCount || 0)
  const trackCount = tracks.length

  const importance = playScore
    + (likedTrackCount * 280)
    + (ownedTrackCount * 96)
    + (subscribedTrackCount * 18)
    + (ownedPlaylistCount * 60)
    + (cappedSubscribedPlaylistCount * 5)
    + (sourcePlaylistCount * 18)
    + (trackCount * 24)
    + (occurrenceCount * 12)
    + (topTrackPlayCount * 8)

  return {
    importance,
    likedTrackCount,
    ownedTrackCount,
    playScore,
    sourcePlaylistCount,
    subscribedTrackCount,
    totalPlayCount,
    topTrackPlayCount,
  }
}

function compareArtistTracks(left, right) {
  return Number(right._artistCareScore || 0) - Number(left._artistCareScore || 0)
    || Number(right._artistPlayCount || 0) - Number(left._artistPlayCount || 0)
    || Number(right._artistLikedPlaylistCount || 0) - Number(left._artistLikedPlaylistCount || 0)
    || Number(right._artistOwnedPlaylistCount || 0) - Number(left._artistOwnedPlaylistCount || 0)
    || Number(right._artistSourcePlaylistIds?.size || 0) - Number(left._artistSourcePlaylistIds?.size || 0)
    || Number(right._artistOccurrenceCount || 0) - Number(left._artistOccurrenceCount || 0)
    || Number(left._artistFirstSeenOrder || 0) - Number(right._artistFirstSeenOrder || 0)
    || Number(left.position || 0) - Number(right.position || 0)
    || Number(left.id || 0) - Number(right.id || 0)
}

function isArtistPlaylistExpanded(artistKey) {
  return Boolean(artistKey && renderRuntime.expandedArtistTrackKeys.has(String(artistKey)))
}

function toArtistTrackOutput(track, position = 0) {
  const artistEntries = normalizeTrackArtistEntries(track?.artistEntries, track?.artists || [])
  return {
    id: Number(track?.id || 0),
    position: Number(position || track?.position || 0),
    name: track?.name || '\u672a\u547d\u540d',
    artists: artistEntries.map((artist) => artist.name),
    artistEntries,
    album: track?.album || '',
    albumId: Number(track?.albumId || 0),
    albumCoverUrl: track?.albumCoverUrl || '',
    durationMs: Number(track?.durationMs || 0),
  }
}

function getArtistTrackStats(entry) {
  return [...entry.trackMap.values()]
    .map((track) => ({
      ...track,
      _artistLikedPlaylistCount: Number(track._artistLikedPlaylistIds?.size || 0),
      _artistOwnedPlaylistCount: Number(track._artistOwnedPlaylistIds?.size || 0),
      _artistSubscribedPlaylistCount: Number(track._artistSubscribedPlaylistIds?.size || 0),
    }))
    .map((track) => ({
      ...track,
      _artistCareScore: computeTrackCareScore(track),
    }))
}

function buildArtistTrackPool(entry, trackStats) {
  const remoteState = state.artistRemoteTracksByKey.get(entry.key)
  const localTracks = trackStats.slice().sort(compareArtistTracks)

  if (!Array.isArray(remoteState?.tracks) || remoteState.tracks.length === 0) {
    return localTracks
      .map((track, index) => toArtistTrackOutput(track, index + 1))
  }

  const localTracksById = new Map(localTracks.map((track) => [track.id, track]))
  const seen = new Set()
  const remoteTracks = remoteState.tracks.flatMap((track, index) => {
    const normalizedTrackId = Number(track?.id || 0)
    if (normalizedTrackId <= 0 || seen.has(normalizedTrackId)) {
      return []
    }

    seen.add(normalizedTrackId)
    const localTrack = localTracksById.get(normalizedTrackId)
    return [toArtistTrackOutput({
      ...localTrack,
      ...track,
      artists: Array.isArray(track?.artists) && track.artists.length ? track.artists : (localTrack?.artists || []),
      artistEntries: Array.isArray(track?.artistEntries) && track.artistEntries.length
        ? track.artistEntries
        : (localTrack?.artistEntries || []),
    }, index + 1)]
  })

  const localOnlyTracks = localTracks
    .filter((track) => !seen.has(track.id))
    .map((track) => toArtistTrackOutput(track))

  return [...remoteTracks, ...localOnlyTracks]
    .map((track, index) => ({
      ...track,
      position: index + 1,
    }))
}

function computeArtistSummaryTrackCount(entry, artistStats, allTracks) {
  const knownTrackCount = Math.max(
    0,
    Number(allTracks?.length || 0),
    Number(entry?.trackMap?.size || 0)
  )
  if (knownTrackCount <= 0) {
    return 0
  }

  const hardCap = Math.min(ARTIST_SUMMARY_TRACK_COUNT_MAX, knownTrackCount)
  if (hardCap <= ARTIST_SUMMARY_TRACK_COUNT_MIN) {
    return hardCap
  }

  const rawScore = (
    (Math.log10(Number(artistStats?.importance || 0) + 10) * 1.35)
    + (Math.log10(Number(artistStats?.totalPlayCount || 0) + 1) * 1.6)
    + (Math.log10(Number(artistStats?.topTrackPlayCount || 0) + 1) * 0.9)
    + (Math.min(Number(artistStats?.likedTrackCount || 0), 6) * 1.45)
    + (Math.min(Number(artistStats?.ownedTrackCount || 0), 10) * 0.45)
    + (Math.min(Number(artistStats?.sourcePlaylistCount || 0), 8) * 0.5)
    + (Math.min(Number(entry?.occurrenceCount || 0), 18) * 0.2)
  )

  const computedCount = ARTIST_SUMMARY_TRACK_COUNT_MIN + Math.round(rawScore)
  return clamp(computedCount, Math.min(ARTIST_SUMMARY_TRACK_COUNT_MIN, hardCap), hardCap)
}

function buildArtistPlaylistFromEntry(entry) {
  const trackStats = getArtistTrackStats(entry)
  const artistStats = computeArtistImportance(entry, trackStats)
  const allTracks = buildArtistTrackPool(entry, trackStats)
  const remoteState = state.artistRemoteTracksByKey.get(entry.key)
  const artistId = Number(entry.artistId || remoteState?.artistId || 0)
  const summaryTrackCount = computeArtistSummaryTrackCount(entry, artistStats, allTracks)
  const expanded = isArtistPlaylistExpanded(entry.key)
  const tracks = expanded ? allTracks.slice() : allTracks.slice(0, summaryTrackCount)
  const knownTrackCount = allTracks.length

  return normalizePlaylist({
    id: buildArtistPlaylistId(entry.key),
    sourcePlaylistId: 0,
    name: entry.name,
    creatorId: 0,
    creatorName: '',
    subscribed: false,
    isArtist: true,
    artistKey: entry.key,
    artistId,
    artistName: entry.name,
    artistImportance: artistStats.importance,
    artistPlayScore: artistStats.playScore,
    artistPlayCount: artistStats.totalPlayCount,
    artistTopTrackPlayCount: artistStats.topTrackPlayCount,
    artistLikedTrackCount: artistStats.likedTrackCount,
    artistOwnedTrackCount: artistStats.ownedTrackCount,
    artistSubscribedTrackCount: artistStats.subscribedTrackCount,
    artistSourcePlaylistCount: artistStats.sourcePlaylistCount,
    artistOccurrenceCount: entry.occurrenceCount,
    artistHydrating: Boolean(remoteState?.loading),
    artistTracksSource: Array.isArray(remoteState?.tracks) && remoteState.tracks.length ? 'remote' : 'library',
    artistExpanded: expanded,
    artistSummaryTrackCount: summaryTrackCount,
    artistDisplayedTrackCount: tracks.length,
    artistTotalTrackCount: knownTrackCount,
    artistAllTracksComplete: Boolean(remoteState?.complete),
    artistAllTracks: allTracks,
    trackCount: knownTrackCount,
    coverUrl: resolveDominantAlbumCover(allTracks, allTracks[0]?.albumCoverUrl || ''),
    tracks,
    hydrated: true,
    hydrating: false,
  })
}

function pruneArtistRemoteTracksByKey(validArtistKeys) {
  const validKeys = new Set(validArtistKeys || [])
  state.artistRemoteTracksByKey = new Map(
    [...state.artistRemoteTracksByKey.entries()].filter(([artistKey]) => validKeys.has(artistKey))
  )
  renderRuntime.artistHydrationQueue = renderRuntime.artistHydrationQueue.filter((artistKey) => validKeys.has(artistKey))
}

function rebuildArtistPlaylists() {
  const artists = new Map()
  let artistOrder = 0
  let trackOrder = 0

  for (const playlist of state.playlists) {
    if (playlist.tracksError) {
      continue
    }

    for (const track of playlist.tracks || []) {
      const trackArtists = getTrackArtistEntries(track)
      if (!trackArtists.length) {
        continue
      }

      for (const artist of trackArtists) {
        let entry = artists.get(artist.key)
        if (!entry) {
          entry = {
            key: artist.key,
            artistId: Number(artist.id || 0),
            name: artist.name || '\u672a\u77e5\u827a\u4eba',
            firstSeenOrder: artistOrder,
            occurrenceCount: 0,
            sourcePlaylistIds: new Set(),
            ownedPlaylistIds: new Set(),
            subscribedPlaylistIds: new Set(),
            trackMap: new Map(),
          }
          artists.set(artist.key, entry)
          artistOrder += 1
        } else if (!entry.artistId && Number(artist.id || 0) > 0) {
          entry.artistId = Number(artist.id || 0)
        }

        entry.occurrenceCount += 1
        entry.sourcePlaylistIds.add(playlist.id)
        if (isOwnedPlaylist(playlist) && !isLikedPlaylist(playlist)) {
          entry.ownedPlaylistIds.add(playlist.id)
        } else if (!isLikedPlaylist(playlist)) {
          entry.subscribedPlaylistIds.add(playlist.id)
        }

        let trackEntry = entry.trackMap.get(track.id)
        if (!trackEntry) {
          trackEntry = {
            ...track,
            _artistOccurrenceCount: 0,
            _artistSourcePlaylistIds: new Set(),
            _artistOwnedPlaylistIds: new Set(),
            _artistSubscribedPlaylistIds: new Set(),
            _artistLikedPlaylistIds: new Set(),
            _artistPlayCount: Number(state.combinedPlayCounts.get(track.id) || 0),
            _artistFirstSeenOrder: trackOrder,
          }
          entry.trackMap.set(track.id, trackEntry)
          trackOrder += 1
        }

        trackEntry._artistOccurrenceCount += 1
        trackEntry._artistSourcePlaylistIds.add(playlist.id)
        if (isLikedPlaylist(playlist)) {
          trackEntry._artistLikedPlaylistIds.add(playlist.id)
        } else if (isOwnedPlaylist(playlist)) {
          trackEntry._artistOwnedPlaylistIds.add(playlist.id)
        } else {
          trackEntry._artistSubscribedPlaylistIds.add(playlist.id)
        }
      }
    }
  }

  state.artistPlaylistEntriesByKey = artists
  pruneArtistRemoteTracksByKey(artists.keys())

  const artistPlaylists = [...artists.values()]
    .map((entry) => buildArtistPlaylistFromEntry(entry))
    .sort(compareArtistPlaylists)

  state.artistPlaylists = artistPlaylists
  state.artistPlaylistIdByKey = new Map(artistPlaylists.map((playlist) => [playlist.artistKey, playlist.id]))
}

function normalizeTrackArtistEntries(artistEntries, fallbackArtists = []) {
  const rawEntries = Array.isArray(artistEntries) && artistEntries.length
    ? artistEntries
    : (fallbackArtists || []).map((artist) => ({
      id: 0,
      name: typeof artist === 'string' ? artist : artist?.name,
    }))

  const seen = new Set()
  const normalized = []
  for (const artist of rawEntries) {
    const name = String(artist?.name || artist || '').trim()
    const id = Number(artist?.id || artist?.artistId || 0)
    const key = buildArtistKey(id, name)
    if (!key || seen.has(key)) {
      continue
    }

    seen.add(key)
    normalized.push({ id, key, name })
  }

  return normalized
}

function normalizePlaylistTrack(track, index = 0) {
  const artistEntries = normalizeTrackArtistEntries(track?.artistEntries, track?.artists || [])
  const artists = artistEntries.map((artist) => artist.name)

  return {
    id: Number(track?.id || 0),
    sourceTrackId: String(track?.sourceTrackId || '').trim(),
    sourcePlatform: String(track?.sourcePlatform || '').trim(),
    platformTrackUri: String(track?.platformTrackUri || '').trim(),
    playbackTrackId: Number(track?.playbackTrackId || 0),
    playbackSourcePlatform: String(track?.playbackSourcePlatform || '').trim(),
    resolvedTrackId: Number(track?.resolvedTrackId || 0),
    position: Number(track?.position || index + 1),
    name: track?.name || '\u672a\u547d\u540d',
    artists,
    artistEntries,
    album: track?.album || '',
    albumId: Number(track?.albumId || 0),
    albumCoverUrl: track?.albumCoverUrl || '',
    durationMs: Number(track?.durationMs || 0),
    externalUrl: String(track?.externalUrl || '').trim(),
    searchText: normalizeQuery([
      track?.name || '',
      track?.album || '',
      artists.join(' '),
    ].join(' ')),
  }
}

function normalizePlaylist(playlist) {
  if (playlist?._normalized) {
    return playlist
  }

  const sourcePlaylistId = Number(playlist.sourcePlaylistId || playlist.id || 0)
  const isExplore = Boolean(playlist.isExplore)
  const isArtist = Boolean(playlist.isArtist)
  const normalizedArtistAllTracks = isArtist
    ? (playlist.artistAllTracks || playlist.tracks || []).map((track, index) => normalizePlaylistTrack(track, index))
      .filter((track) => track.id > 0)
    : []
  const tracks = (playlist.tracks || []).map((track, index) => normalizePlaylistTrack(track, index))
    .filter((track) => track.id > 0)

  return {
    id: isExplore ? -Math.abs(sourcePlaylistId) : Number(playlist.id),
    sourcePlaylistId,
    sourcePlatform: String(playlist.sourcePlatform || '').trim(),
    platformPlaylistId: String(playlist.platformPlaylistId || '').trim(),
    platformOwnerId: String(playlist.platformOwnerId || '').trim(),
    name: playlist.name || '\u672a\u547d\u540d\u6b4c\u5355',
    trackCount: Number(playlist.trackCount || tracks.length || 0),
    coverUrl: playlist.coverUrl || '',
    dominantAlbumCoverUrl: resolveDominantAlbumCover(tracks, playlist.coverUrl || ''),
    specialType: Number(playlist.specialType || 0),
    trackUpdateTime: Number(playlist.trackUpdateTime || 0),
    updateTime: Number(playlist.updateTime || 0),
    creatorId: Number(playlist.creatorId || 0),
    creatorName: playlist.creatorName || '',
    description: String(playlist.description || ''),
    subscribed: Boolean(playlist.subscribed),
    playCount: Number(playlist.playCount || 0),
    copywriter: playlist.copywriter || '',
    exploreSourceLabel: playlist.exploreSourceLabel || '',
    externalUrl: String(playlist.externalUrl || '').trim(),
    importReadOnly: Boolean(playlist.importReadOnly),
    isExplore,
    isArtist,
    isConcert: Boolean(playlist.isConcert),
    concertSource: String(playlist.concertSource || playlist.source || '').trim(),
    concertSourceLabel: String(playlist.concertSourceLabel || playlist.sourceLabel || '').trim(),
    concertTicketSourceCount: Number(playlist.concertTicketSourceCount || playlist.ticketSourceCount || 0),
    concertTicketSources: normalizeConcertTicketSources(playlist),
    concertEventId: String(playlist.concertEventId || playlist.eventId || '').trim(),
    concertCity: String(playlist.concertCity || playlist.city || '').trim(),
    concertVenue: String(playlist.concertVenue || playlist.venue || '').trim(),
    concertStartTime: Number(playlist.concertStartTime || playlist.startTime || 0),
    concertEndTime: Number(playlist.concertEndTime || playlist.endTime || 0),
    concertArtists: Array.isArray(playlist.concertArtists || playlist.artists)
      ? (playlist.concertArtists || playlist.artists).map((artist) => String(artist || '').trim()).filter(Boolean)
      : [],
    concertArtistEntries: Array.isArray(playlist.concertArtistEntries || playlist.artistEntries)
      ? (playlist.concertArtistEntries || playlist.artistEntries).map((artist) => ({
        id: Number(artist?.id || artist?.artistId || 0),
        name: String(artist?.name || '').trim(),
      })).filter((artist) => artist.name)
      : [],
    artistKey: playlist.artistKey || '',
    artistId: Number(playlist.artistId || 0),
    artistName: playlist.artistName || playlist.name || '',
    artistImportance: Number(playlist.artistImportance || 0),
    artistPlayScore: Number(playlist.artistPlayScore || 0),
    artistPlayCount: Number(playlist.artistPlayCount || 0),
    artistTopTrackPlayCount: Number(playlist.artistTopTrackPlayCount || 0),
    artistLikedTrackCount: Number(playlist.artistLikedTrackCount || 0),
    artistOwnedTrackCount: Number(playlist.artistOwnedTrackCount || 0),
    artistSubscribedTrackCount: Number(playlist.artistSubscribedTrackCount || 0),
    artistSourcePlaylistCount: Number(playlist.artistSourcePlaylistCount || 0),
    artistOccurrenceCount: Number(playlist.artistOccurrenceCount || 0),
    artistHydrating: Boolean(playlist.artistHydrating),
    artistTracksSource: playlist.artistTracksSource || '',
    artistExpanded: Boolean(playlist.artistExpanded),
    artistSummaryTrackCount: Number(playlist.artistSummaryTrackCount || 0),
    artistDisplayedTrackCount: Number(playlist.artistDisplayedTrackCount || tracks.length || 0),
    artistTotalTrackCount: Number(
      playlist.artistTotalTrackCount
      || normalizedArtistAllTracks.length
      || playlist.trackCount
      || tracks.length
      || 0
    ),
    artistAllTracksComplete: Boolean(playlist.artistAllTracksComplete),
    artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(
      playlist.artistTrackDisplayLimit ?? state.settings.artistTrackDisplayLimit
    ),
    artistAllTracks: normalizedArtistAllTracks,
    tracks,
    profile: buildPlaylistProfile(playlist.name || '', tracks),
    tracksError: playlist.tracksError || '',
    hydrated: Boolean(playlist.hydrated),
    hydrating: Boolean(playlist.hydrating) && !playlist.hydrated,
    searchText: normalizeQuery([
      playlist.name || '',
      playlist.artistName || '',
      playlist.creatorName || '',
      playlist.exploreSourceLabel || '',
      playlist.description || '',
      playlist.concertCity || playlist.city || '',
      playlist.concertVenue || playlist.venue || '',
      (playlist.concertArtists || playlist.artists || []).join(' '),
    ].join(' ')),
    _normalized: true,
  }
}

function refreshPlaylistMap() {
  state.playlistMap = new Map([
    // 星图上的未知星球：排在最前，同一张歌单在别处也有的话以别处的为准
    ...state.galaxy.guestPlaylists.map((playlist) => [playlist.id, playlist]),
    ...state.playlists.map((playlist) => [playlist.id, playlist]),
    ...state.spotifyPlaylists.map((playlist) => [playlist.id, playlist]),
    ...state.explorePlaylists.map((playlist) => [playlist.id, playlist]),
    ...state.artistPlaylists.map((playlist) => [playlist.id, playlist]),
    ...state.concertPlaylists.map((playlist) => [playlist.id, playlist]),
  ])
  syncDirectSongPlaylistMap()
  scheduleGalaxyRefresh()
}

function replaceArtistPlaylistByKey(artistKey, nextPlaylist) {
  const currentIndex = state.artistPlaylists.findIndex((playlist) => playlist.artistKey === artistKey)
  if (currentIndex === -1) {
    return false
  }

  const nextArtistPlaylists = state.artistPlaylists.slice()
  nextArtistPlaylists[currentIndex] = nextPlaylist
  nextArtistPlaylists.sort(compareArtistPlaylists)
  state.artistPlaylists = nextArtistPlaylists
  state.artistPlaylistIdByKey = new Map(nextArtistPlaylists.map((playlist) => [playlist.artistKey, playlist.id]))
  refreshPlaylistMap()
  syncQueueWithPlaylists()
  scheduleRemoteLibraryPublish()
  return true
}

function refreshArtistPlaylistByKey(artistKey, { rerender = false } = {}) {
  const entry = state.artistPlaylistEntriesByKey.get(artistKey)
  if (!entry) {
    return false
  }

  const nextPlaylist = buildArtistPlaylistFromEntry(entry)
  const replaced = replaceArtistPlaylistByKey(artistKey, nextPlaylist)
  if (!replaced) {
    return false
  }

  if (rerender) {
    renderTabs()
    renderHeader()
    renderPlayer()
    applyFilters({ syncAll: true })
  }

  return true
}

function toggleArtistTrackExpansion(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!playlist?.isArtist || !playlist.artistKey) {
    return
  }

  if (isArtistPlaylistExpanded(playlist.artistKey)) {
    renderRuntime.expandedArtistTrackKeys.delete(playlist.artistKey)
    refreshArtistPlaylistByKey(playlist.artistKey, { rerender: state.activeTab === 'artists' })
    return
  }

  renderRuntime.expandedArtistTrackKeys.add(playlist.artistKey)
  refreshArtistPlaylistByKey(playlist.artistKey, { rerender: state.activeTab === 'artists' })
  queueArtistPlaylistHydration(playlist.id, { includeCollapsed: true, force: true })
}

function setPlaylists(playlists) {
  state.playlists = playlists
  rebuildTrackPlayTiers()
  rebuildArtistIndex()
  rebuildArtistPlaylists()
  rebuildConcertPlaylists()
  refreshPlaylistMap()
  silentlyPreloadArtistPlaylists()
  refreshAllRecommendationTracks()
  scheduleRemoteLibraryPublish()
}

function setSpotifyPlaylists(playlists) {
  state.spotifyPlaylists = playlists
  refreshPlaylistMap()
  refreshAllRecommendationTracks()
  scheduleRemoteLibraryPublish()
}

function setExplorePlaylists(playlists, query = '', options = {}) {
  state.explorePlaylists = playlists
  state.exploreLoaded = true
  state.exploreQuery = normalizeQuery(query)
  state.exploreArtistSearchRef = String(options.artistSearchRef || '').trim()
  refreshPlaylistMap()
  scheduleRemoteLibraryPublish()
}

function resolveDominantAlbumCover(tracks, fallbackCoverUrl) {
  const coverCount = new Map()
  let bestCoverUrl = fallbackCoverUrl || ''
  let bestCount = 0

  for (const track of tracks) {
    const coverUrl = track.albumCoverUrl || ''
    if (!coverUrl) {
      continue
    }

    const key = track.albumId > 0 ? `album:${track.albumId}` : `cover:${track.album}|${coverUrl}`
    const next = (coverCount.get(key)?.count || 0) + 1
    coverCount.set(key, { count: next, coverUrl })

    if (next > bestCount) {
      bestCount = next
      bestCoverUrl = coverUrl
    }
  }

  return bestCoverUrl
}

function sortWallPlaylists(playlists) {
  return [...playlists].sort((left, right) => {
    const diff = Math.max(right.trackCount, right.tracks.length) - Math.max(left.trackCount, left.tracks.length)
    return diff || left.id - right.id
  })
}

function mergePlaylistPatch(playlists, { done = false } = {}) {
  if (Array.isArray(playlists) && playlists.length) {
    renderRuntime.pendingPlaylistPatches.push(...playlists)
  }
  renderRuntime.pendingPatchDone = renderRuntime.pendingPatchDone || done

  window.clearTimeout(renderRuntime.patchFlushTimer)
  if (renderRuntime.pendingPatchDone) {
    if (shouldDeferBackgroundWorkForInteraction()) {
      renderRuntime.patchDeferredForPlayback = true
      renderRuntime.patchFlushTimer = window.setTimeout(() => {
        flushPlaylistPatches()
      }, PATCH_PLAYBACK_DEFER_MS)
      return
    }

    flushPlaylistPatches()
    return
  }

  renderRuntime.patchFlushTimer = window.setTimeout(() => {
    flushPlaylistPatches()
  }, PATCH_COALESCE_MS)
}

function flushPlaylistPatches() {
  if (shouldDeferBackgroundWorkForInteraction()) {
    renderRuntime.patchDeferredForPlayback = true
    window.clearTimeout(renderRuntime.patchFlushTimer)
    renderRuntime.patchFlushTimer = window.setTimeout(() => {
      flushPlaylistPatches()
    }, PATCH_PLAYBACK_DEFER_MS)
    return
  }

  window.clearTimeout(renderRuntime.patchFlushTimer)
  renderRuntime.patchFlushTimer = 0
  renderRuntime.patchDeferredForPlayback = false

  if (!renderRuntime.pendingPlaylistPatches.length) {
    renderRuntime.pendingPatchDone = false
    return
  }

  const patchesById = new Map()
  for (const playlist of renderRuntime.pendingPlaylistPatches) {
    const playlistId = Number(playlist?.id || 0)
    if (playlistId > 0) {
      patchesById.set(playlistId, playlist)
    }
  }

  renderRuntime.pendingPlaylistPatches = []
  renderRuntime.pendingPatchDone = false

  const nextPlaylists = state.playlists.slice()
  const indexById = new Map(nextPlaylists.map((playlist, index) => [playlist.id, index]))

  for (const patch of Array.from(patchesById.values(), normalizePlaylist)) {
    const index = indexById.get(patch.id)
    if (index === undefined) {
      nextPlaylists.push(patch)
    } else {
      nextPlaylists[index] = { ...nextPlaylists[index], ...patch }
    }
  }

  setPlaylists(sortWallPlaylists(nextPlaylists))
  syncQueueWithPlaylists()
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters()
}

function syncQueueWithPlaylists() {
  if (state.queueMode !== 'playlist' || !state.queuePlaylistId) return
  const playlist = getPlaylistById(state.queuePlaylistId)
  if (!playlist) {
    clearCurrentPlayback()
    renderPlayer()
    syncWallPlaybackState()
    return
  }
  if (getPlaylistSourcePlatform(playlist) === 'spotify') {
    return
  }
  if (!playlist.tracks.length) return
  const queueTracks = (playlist.tracks || []).map((track) => normalizePlaylistTrack(track))
  const currentTrackId = state.currentTrackId
  state.queue = queueTracks
  if (currentTrackId) {
    const nextIndex = queueTracks.findIndex((track) => track.id === currentTrackId)
    if (nextIndex >= 0) {
      state.queueIndex = nextIndex
      return
    }
  }
  if (state.queueIndex >= queueTracks.length) {
    state.queueIndex = queueTracks.length - 1
  }
}

function switchCurrentPlaybackQueueToPlaylist(playlistId) {
  if (state.queueMode !== 'playlist' || !state.currentTrackId) {
    syncQueueWithPlaylists()
    return false
  }

  const playlist = getPlaylistById(playlistId)
  if (!playlist || getPlaylistSourcePlatform(playlist) === 'spotify') {
    syncQueueWithPlaylists()
    return false
  }

  const queueTracks = (playlist.tracks || []).map((track) => normalizePlaylistTrack(track))
  const nextIndex = queueTracks.findIndex((track) => Number(track.id) === Number(state.currentTrackId))
  if (nextIndex < 0) {
    syncQueueWithPlaylists()
    return false
  }

  state.queue = queueTracks
  state.queuePlaylistId = playlist.id
  state.queueContextLabel = ''
  state.queueIndex = nextIndex
  return true
}

function getOwnedPlaylists() {
  const accountId = Number(state.account?.userId || 0)
  return applyStoredPlaylistOrder(
    state.playlists.filter((playlist) => Number(playlist.creatorId || 0) === accountId),
    'owned'
  )
}

function getSubscribedPlaylists() {
  const accountId = Number(state.account?.userId || 0)
  return applyStoredPlaylistOrder(
    state.playlists.filter((playlist) => Number(playlist.creatorId || 0) !== accountId),
    'subscribed'
  )
}

function getSpotifyPlaylists() {
  return applyStoredPlaylistOrder(state.spotifyPlaylists, 'spotify')
}

function getExplorePlaylists() {
  return applyStoredPlaylistOrder(state.explorePlaylists, 'explore')
}

function getArtistPlaylists() {
  return applyStoredPlaylistOrder(state.artistPlaylists, 'artists')
}

function getConcertPlaylists() {
  return applyStoredPlaylistOrder(state.concertPlaylists, 'concerts')
}

function getConcertCities(playlists = getConcertPlaylists()) {
  const counts = new Map()
  for (const playlist of playlists || []) {
    const city = String(playlist?.concertCity || '').trim()
    if (!city) {
      continue
    }
    counts.set(city, (counts.get(city) || 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
    .map(([city, count]) => ({ city, count }))
}

function isConcertCityFilterAvailable(city, playlists = getConcertPlaylists()) {
  const normalizedCity = String(city || '').trim()
  if (!normalizedCity) {
    return true
  }
  return (playlists || []).some((playlist) => String(playlist?.concertCity || '').trim() === normalizedCity)
}

function getConcertLocationFilterLabel() {
  return '\u6f14\u51fa\u5730\u70b9\u7b5b\u9009'
}

function getAllConcertCitiesLabel() {
  return '\u5168\u90e8\u5730\u70b9'
}

function getConcertCityButtonLabel(city, count) {
  return `${city} ${formatNumber(count)}`
}

function setConcertCityFilter(city = '', { syncAll = true } = {}) {
  const nextCity = String(city || '').trim()
  if (state.concertCityFilter === nextCity) {
    return
  }
  state.concertCityFilter = nextCity
  if (state.activeTab === 'concerts') {
    if (!isConcertsFeatureEnabled()) {
      state.visiblePlaylists = []
      renderConcertLocationFilter()
      pruneTrackSelection()
      renderEmptyState([])
      scheduleWallRenderWithOptions({ immediate: true, syncAll })
      return
    }
    renderConcertLocationFilter()
    applyFilters({ syncAll })
  }
}

function getLibraryPlaylistBySourceId(sourcePlaylistId) {
  const normalizedSourcePlaylistId = Number(sourcePlaylistId || 0)
  if (normalizedSourcePlaylistId <= 0) {
    return null
  }

  return state.playlists.find((playlist) =>
    Number(playlist.id || 0) === normalizedSourcePlaylistId
    || Number(playlist.sourcePlaylistId || 0) === normalizedSourcePlaylistId
  ) || null
}

function isExplorePlaylistSubscribed(playlist) {
  if (!playlist?.isExplore) {
    return false
  }
  return Boolean(getLibraryPlaylistBySourceId(playlist.sourcePlaylistId || playlist.id))
}

function isExplorePlaylistSubscribing(playlist) {
  return Boolean(playlist?.isExplore && renderRuntime.subscribingPlaylistIds.has(Number(playlist.id)))
}

function getPlaylistSourcePlatform(playlist) {
  return String(playlist?.sourcePlatform || '').trim() || 'netease'
}

function getTrackSourcePlatform(track) {
  return String(track?.sourcePlatform || '').trim() || 'netease'
}

function isImportedReadOnlyPlaylist(playlist) {
  return Boolean(playlist?.importReadOnly || getPlaylistSourcePlatform(playlist) !== 'netease')
}

function canOpenSpotifyPlaylist(playlist) {
  return getPlaylistSourcePlatform(playlist) === 'spotify'
    && Boolean(String(playlist?.externalUrl || '').trim())
}

function canOpenSpotifyTrack(track) {
  return getTrackSourcePlatform(track) === 'spotify'
    && Boolean(String(track?.externalUrl || '').trim())
}

function canUseNeteaseFeatures() {
  return Boolean(state.neteaseAuthenticated)
}

function canRemoveSubscribedPlaylist(playlist) {
  return Boolean(
    playlist
    && !playlist.isExplore
    && !playlist.isArtist
    && !playlist.isConcert
    && !isOwnedPlaylist(playlist)
    && !isImportedReadOnlyPlaylist(playlist)
  )
}

function canEditOwnedPlaylist(playlist) {
  return Boolean(
    playlist
    && !playlist.isExplore
    && !playlist.isArtist
    && !playlist.isConcert
    && isOwnedPlaylist(playlist)
    && !isLikedPlaylist(playlist)
  )
}

function isSubscribedPlaylistRemoving(playlist) {
  return Boolean(canRemoveSubscribedPlaylist(playlist) && renderRuntime.playlistRemovalPendingIds.has(Number(playlist.id)))
}

function buildLibraryPlaylistFromExplore(playlist, overrides = {}) {
  const sourcePlaylistId = Number(playlist?.sourcePlaylistId || playlist?.id || 0)
  return normalizePlaylist({
    ...playlist,
    ...overrides,
    _normalized: false,
    id: sourcePlaylistId,
    sourcePlaylistId,
    isExplore: false,
    subscribed: true,
  })
}

function shouldPreserveExistingPlaylistTracks(existingPlaylist, nextPlaylist) {
  if (!Array.isArray(existingPlaylist?.tracks) || !existingPlaylist.tracks.length) {
    return false
  }

  const nextTracks = Array.isArray(nextPlaylist?.tracks) ? nextPlaylist.tracks : []
  if (nextTracks.length) {
    return false
  }

  return Number(nextPlaylist?.trackCount || 0) > 0 || Boolean(nextPlaylist?.hydrating)
}

function upsertPlaylistIntoLibrary(playlists, playlist) {
  const nextPlaylist = normalizePlaylist({
    ...playlist,
    _normalized: false,
  })
  const existingIndex = playlists.findIndex((item) => Number(item.id || 0) === Number(nextPlaylist.id || 0))
  if (existingIndex === -1) {
    return [...playlists, nextPlaylist]
  }

  const existingPlaylist = playlists[existingIndex]
  const preserveExistingTracks = shouldPreserveExistingPlaylistTracks(existingPlaylist, playlist)
  const expectedTrackCount = Math.max(
    Number(playlist?.trackCount || 0),
    Number(existingPlaylist?.trackCount || 0),
    existingPlaylist.tracks.length
  )
  const preservedHydrated = existingPlaylist?.hydrated !== undefined
    ? Boolean(existingPlaylist.hydrated)
    : existingPlaylist.tracks.length >= expectedTrackCount
  const preservedHydrating = !preservedHydrated && (
    Boolean(existingPlaylist?.hydrating)
    || expectedTrackCount > existingPlaylist.tracks.length
  )
  const nextPlaylists = playlists.slice()
  nextPlaylists[existingIndex] = preserveExistingTracks
    ? normalizePlaylist({
      ...existingPlaylist,
      ...playlist,
      _normalized: false,
      tracks: existingPlaylist.tracks,
      tracksError: playlist?.tracksError || existingPlaylist.tracksError || '',
      hydrated: preservedHydrated,
      hydrating: preservedHydrating,
    })
    : nextPlaylist
  return nextPlaylists
}

function getSourcePlaylists() {
  if (state.activeTab === 'explore') {
    return getExplorePlaylists()
  }
  if (state.activeTab === 'concerts') {
    return getConcertPlaylists()
  }
  if (state.activeTab === 'spotify') {
    return getSpotifyPlaylists()
  }
  if (state.activeTab === 'artists') {
    return getArtistPlaylists()
  }
  return state.activeTab === 'owned' ? getOwnedPlaylists() : getSubscribedPlaylists()
}

function getPlaylistTab(playlistOrId) {
  const playlist = playlistOrId && typeof playlistOrId === 'object'
    ? playlistOrId
    : getPlaylistById(playlistOrId)

  if (!playlist) {
    return ''
  }

  if (playlist.isExplore) {
    return 'explore'
  }

  if (getPlaylistSourcePlatform(playlist) === 'spotify') {
    return 'spotify'
  }

  if (playlist.isArtist) {
    return 'artists'
  }

  if (playlist.isConcert) {
    return 'concerts'
  }

  return isOwnedPlaylist(playlist) ? 'owned' : 'subscribed'
}

function shouldPersistPlaylistOrderForTab(tab) {
  return tab === 'owned'
}

function shouldPersistCollapsedStateForTab(tab) {
  return tab === 'owned' || tab === 'spotify' || tab === 'subscribed'
}

function getPlaylistOrderIdsForTab(tab) {
  if (shouldPersistPlaylistOrderForTab(tab)) {
    return normalizePlaylistOrderIds(state.settings.ownedPlaylistOrderIds)
  }

  return normalizePlaylistOrderIds(state.uiSession?.playlistOrderByTab?.[tab])
}

function setPlaylistOrderIdsForTab(tab, orderIds, { persist = true } = {}) {
  const normalizedOrderIds = normalizePlaylistOrderIds(orderIds)
  if (shouldPersistPlaylistOrderForTab(tab)) {
    const currentOrderIds = normalizePlaylistOrderIds(state.settings.ownedPlaylistOrderIds)
    if (arraysEqual(currentOrderIds, normalizedOrderIds)) {
      return false
    }

    state.settings.ownedPlaylistOrderIds = normalizedOrderIds
    if (persist) {
      saveSettings()
    }
    return true
  }

  const currentOrderIds = normalizePlaylistOrderIds(state.uiSession?.playlistOrderByTab?.[tab])
  if (arraysEqual(currentOrderIds, normalizedOrderIds)) {
    return false
  }

  state.uiSession.playlistOrderByTab = {
    ...normalizePlaylistOrderByTab(state.uiSession.playlistOrderByTab),
    [tab]: normalizedOrderIds,
  }
  if (persist) {
    saveUiSessionState()
  }
  return true
}

function playlistWallLayoutsEqual(left, right) {
  const normalizedLeft = normalizePlaylistWallLayout(left)
  const normalizedRight = normalizePlaylistWallLayout(right)
  if (normalizedLeft.columns !== normalizedRight.columns) {
    return false
  }

  return normalizedLeft.columnPlaylistIds.every((columnPlaylistIds, columnIndex) => {
    return arraysEqual(columnPlaylistIds, normalizedRight.columnPlaylistIds[columnIndex] || [])
  })
}

function getPlaylistWallLayoutForTab(tab) {
  return normalizePlaylistWallLayout(state.uiSession?.playlistWallLayoutByTab?.[tab])
}

function setPlaylistWallLayoutForTab(tab, layout, { persist = true } = {}) {
  const normalizedLayout = normalizePlaylistWallLayout(layout)
  const currentLayout = getPlaylistWallLayoutForTab(tab)
  if (playlistWallLayoutsEqual(currentLayout, normalizedLayout)) {
    return false
  }

  state.uiSession.playlistWallLayoutByTab = {
    ...normalizePlaylistWallLayoutByTab(state.uiSession.playlistWallLayoutByTab),
    [tab]: normalizedLayout,
  }
  if (persist) {
    saveUiSessionState()
  }
  return true
}

function movePlaylistToFrontInWallLayoutForTab(tab, playlistId, { persist = true } = {}) {
  const normalizedPlaylistId = Number(playlistId || 0)
  const currentLayout = getPlaylistWallLayoutForTab(tab)
  if (normalizedPlaylistId <= 0 || !currentLayout.columns) {
    return false
  }

  const columnPlaylistIds = currentLayout.columnPlaylistIds.map((ids) => {
    return (ids || []).filter((id) => Number(id || 0) !== normalizedPlaylistId)
  })
  columnPlaylistIds[0] = [normalizedPlaylistId, ...(columnPlaylistIds[0] || [])]

  const nextLayout = normalizePlaylistWallLayout({
    columns: currentLayout.columns,
    columnPlaylistIds,
  })
  return setPlaylistWallLayoutForTab(tab, nextLayout, { persist })
}

function buildOwnedPlaylistOrderWithFirst(playlistId, playlists = state.playlists) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0) {
    return []
  }

  const ownedIds = applyStoredPlaylistOrder(
    (playlists || []).filter((playlist) => isOwnedPlaylist(playlist)),
    'owned'
  )
    .map((playlist) => Number(playlist.id || 0))
    .filter((id) => id > 0 && id !== normalizedPlaylistId)

  return normalizePlaylistOrderIds([normalizedPlaylistId, ...ownedIds])
}

function pinOwnedPlaylistToFront(playlistId, { playlists = state.playlists, persist = true, syncServer = true } = {}) {
  const normalizedPlaylistId = Number(playlistId || 0)
  const targetPlaylist = (playlists || []).find((playlist) => Number(playlist?.id || 0) === normalizedPlaylistId)
  if (!targetPlaylist || !isOwnedPlaylist(targetPlaylist) || isLikedPlaylist(targetPlaylist)) {
    return false
  }

  const nextOrderIds = buildOwnedPlaylistOrderWithFirst(normalizedPlaylistId, playlists)
  const orderChanged = setPlaylistOrderIdsForTab('owned', nextOrderIds, { persist })
  const layoutChanged = movePlaylistToFrontInWallLayoutForTab('owned', normalizedPlaylistId, { persist })

  if (orderChanged && syncServer) {
    void syncPlaylistOrderToServer(nextOrderIds)
  }

  return orderChanged || layoutChanged
}

function getCollapsedPlaylistIdsForTab(tab) {
  return shouldPersistCollapsedStateForTab(tab)
    ? normalizeCollapsedPlaylistIds(state.settings.collapsedPlaylistIds)
    : normalizeCollapsedPlaylistIds(state.uiSession.collapsedPlaylistIds)
}

function setCollapsedPlaylistIdsForTab(tab, collapsedPlaylistIds, { persist = true } = {}) {
  const normalizedIds = normalizeCollapsedPlaylistIds(collapsedPlaylistIds)
  if (shouldPersistCollapsedStateForTab(tab)) {
    const currentIds = normalizeCollapsedPlaylistIds(state.settings.collapsedPlaylistIds)
    if (arraysEqual(currentIds, normalizedIds)) {
      return false
    }

    state.settings.collapsedPlaylistIds = normalizedIds
    if (persist) {
      saveSettings()
    }
    return true
  }

  const currentIds = normalizeCollapsedPlaylistIds(state.uiSession.collapsedPlaylistIds)
  if (arraysEqual(currentIds, normalizedIds)) {
    return false
  }

  state.uiSession.collapsedPlaylistIds = normalizedIds
  if (persist) {
    saveUiSessionState()
  }
  return true
}

function applyStoredPlaylistOrder(playlists, tab) {
  const orderIds = getPlaylistOrderIdsForTab(tab)
  if (!orderIds.length) {
    return playlists.slice()
  }

  const indexById = new Map(orderIds.map((id, index) => [id, index]))
  return playlists
    .map((playlist, index) => ({ playlist, index }))
    .sort((left, right) => {
      const leftRank = indexById.has(left.playlist.id)
        ? indexById.get(left.playlist.id)
        : Number.MAX_SAFE_INTEGER
      const rightRank = indexById.has(right.playlist.id)
        ? indexById.get(right.playlist.id)
        : Number.MAX_SAFE_INTEGER
      return leftRank - rightRank || left.index - right.index
    })
    .map((entry) => entry.playlist)
}

function rememberTabScrollPosition(tab = state.activeTab) {
  if (!refs.wallScroll || !state.tabScrollPositions || !(tab in state.tabScrollPositions)) {
    return
  }

  state.tabScrollPositions[tab] = Math.max(0, Math.round(refs.wallScroll.scrollTop || 0))
}

function queueTabScrollRestore(tab) {
  if (!state.tabScrollPositions || !(tab in state.tabScrollPositions)) {
    renderRuntime.pendingTabScrollRestore = null
    return
  }

  renderRuntime.pendingTabScrollRestore = {
    tab,
    top: Math.max(0, Math.round(state.tabScrollPositions[tab] || 0)),
  }
}

function shouldDeferPendingTabScrollRestore(pendingRestore = renderRuntime.pendingTabScrollRestore) {
  if (!pendingRestore || pendingRestore.tab !== state.activeTab || !refs.wallScroll) {
    return false
  }

  const maxScrollTop = Math.max(0, refs.wallScroll.scrollHeight - refs.wallScroll.clientHeight)
  return pendingRestore.top > maxScrollTop
    && state.activeTab === 'explore'
    && state.exploreLoading
    && maxScrollTop <= 0
}

function restorePendingTabScrollPosition() {
  const pendingRestore = renderRuntime.pendingTabScrollRestore
  if (!pendingRestore || pendingRestore.tab !== state.activeTab || !refs.wallScroll) {
    return
  }

  const maxScrollTop = Math.max(0, refs.wallScroll.scrollHeight - refs.wallScroll.clientHeight)
  const targetTop = clamp(pendingRestore.top, 0, maxScrollTop)
  const scrollChanged = Math.abs(refs.wallScroll.scrollTop - targetTop) > 1
  refs.wallScroll.scrollTop = targetTop

  if (renderRuntime.wallColumns.length && scrollChanged) {
    renderWallViewport({ force: true })
  }

  if (shouldDeferPendingTabScrollRestore(pendingRestore)) {
    return
  }

  state.tabScrollPositions[pendingRestore.tab] = targetTop
  renderRuntime.pendingTabScrollRestore = null
}

function activateTab(tab, { restoreTargetScroll = true } = {}) {
  if (state.activeTab === tab) {
    return false
  }

  rememberTabScrollPosition()
  state.activeTab = tab
  renderRuntime.pendingTabScrollRestore = null
  if (restoreTargetScroll) {
    queueTabScrollRestore(tab)
  }
  renderTabs()
  renderHeader()
  return true
}

async function setActiveTab(tab) {
  if (state.galaxy.open) closeGalaxyView()
  if (state.activeTab === tab) return
  closeContextMenu()
  if (tab === 'concerts' && !isConcertsFeatureEnabled()) {
    showToast(TEXT.concertsFeatureDisabled)
    return
  }
  if ((tab === 'explore' || tab === 'concerts') && !canUseNeteaseFeatures()) {
    showToast(tab === 'concerts' ? TEXT.concertsFailed : TEXT.exploreRequiresNetease, 'error')
    return
  }
  activateTab(tab)
  if (tab === 'explore') {
    await loadExplorePlaylists(state.search)
    return
  }
  if (tab === 'concerts') {
    await loadConcertPlaylists()
    return
  }
  if (tab === 'artists') {
    for (const playlist of state.artistPlaylists) {
      queueArtistPlaylistHydration(playlist.id, { includeCollapsed: true, force: true })
    }
  }
  applyFilters()
}

function renderTabs() {
  const ownedCount = formatNumber(getOwnedPlaylists().length)
  const spotifyCount = formatNumber(getSpotifyPlaylists().length)
  const subscribedCount = formatNumber(getSubscribedPlaylists().length)
  const exploreCount = formatNumber(getExplorePlaylists().length)
  const artistsCount = formatNumber(getArtistPlaylists().length)
  refs.tabOwnedCount.textContent = ownedCount
  refs.tabSpotifyCount.textContent = spotifyCount
  refs.tabSubscribedCount.textContent = subscribedCount
  refs.tabExploreCount.textContent = exploreCount
  const concertsCount = formatNumber(isConcertsFeatureEnabled() ? getConcertPlaylists().length : 0)
  refs.tabArtistsCount.textContent = artistsCount
  refs.tabConcertsCount.textContent = concertsCount
  setButtonLabel(refs.tabOwned, `${TEXT.tabOwned} ${ownedCount}`)
  setButtonLabel(refs.tabSpotify, `${TEXT.tabSpotify} ${spotifyCount}`)
  setButtonLabel(refs.tabSubscribed, `${TEXT.tabSubscribed} ${subscribedCount}`)
  setButtonLabel(refs.tabExplore, `${TEXT.tabExplore} ${exploreCount}`)
  setButtonLabel(refs.tabArtists, `${TEXT.tabArtists} ${artistsCount}`)
  setButtonLabel(refs.tabConcerts, `${TEXT.tabConcerts} ${concertsCount}`)
  refs.tabOwned.classList.toggle('is-active', state.activeTab === 'owned')
  refs.tabSpotify.classList.toggle('is-active', state.activeTab === 'spotify')
  refs.tabSubscribed.classList.toggle('is-active', state.activeTab === 'subscribed')
  refs.tabExplore.classList.toggle('is-active', state.activeTab === 'explore')
  refs.tabArtists.classList.toggle('is-active', state.activeTab === 'artists')
  refs.tabConcerts.classList.toggle('is-active', state.activeTab === 'concerts')
  refs.tabOwned.setAttribute('aria-selected', String(state.activeTab === 'owned'))
  refs.tabSpotify.setAttribute('aria-selected', String(state.activeTab === 'spotify'))
  refs.tabSubscribed.setAttribute('aria-selected', String(state.activeTab === 'subscribed'))
  refs.tabExplore.setAttribute('aria-selected', String(state.activeTab === 'explore'))
  refs.tabArtists.setAttribute('aria-selected', String(state.activeTab === 'artists'))
  refs.tabConcerts.setAttribute('aria-selected', String(state.activeTab === 'concerts'))
  const concertsEnabled = isConcertsFeatureEnabled()
  refs.tabSpotify.classList.toggle('hidden', !state.spotifyImport.connected && !state.spotifyPlaylists.length)
  refs.tabConcerts.classList.toggle('hidden', !concertsEnabled)
  refs.tabExplore.disabled = !canUseNeteaseFeatures()
  refs.tabConcerts.disabled = !canUseNeteaseFeatures() || !concertsEnabled
}

function renderConcertLocationFilter() {
  if (!refs.concertLocationFilter) {
    return
  }

  const show = state.activeTab === 'concerts' && isConcertsFeatureEnabled()
  refs.concertLocationFilter.classList.toggle('hidden', !show)
  if (!show) {
    refs.concertLocationFilter.replaceChildren()
    return
  }

  const cities = getConcertCities()
  if (state.concertCityFilter && !isConcertCityFilterAvailable(state.concertCityFilter)) {
    state.concertCityFilter = ''
  }

  refs.concertLocationFilter.setAttribute('aria-label', getConcertLocationFilterLabel())
  const allButton = document.createElement('button')
  allButton.type = 'button'
  allButton.className = 'concert-location-chip'
  allButton.dataset.concertCityFilter = ''
  allButton.textContent = getAllConcertCitiesLabel()
  allButton.classList.toggle('is-active', !state.concertCityFilter)
  allButton.setAttribute('aria-pressed', String(!state.concertCityFilter))
  refs.concertLocationFilter.replaceChildren(allButton)

  for (const { city, count } of cities) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'concert-location-chip'
    button.dataset.concertCityFilter = city
    button.textContent = getConcertCityButtonLabel(city, count)
    const active = state.concertCityFilter === city
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
    refs.concertLocationFilter.appendChild(button)
  }
}

function renderSearchInput() {
  refs.searchInput.placeholder = state.activeTab === 'explore'
    ? TEXT.searchExplorePlaceholder
    : state.activeTab === 'spotify'
      ? TEXT.searchSpotifyPlaceholder
      : state.activeTab === 'artists'
        ? TEXT.searchArtistsPlaceholder
        : state.activeTab === 'concerts'
          ? TEXT.searchConcertsPlaceholder
          : TEXT.searchLibraryPlaceholder

  const hasSearchValue = Boolean(refs.searchInput.value || state.search)
  refs.searchDirectBtn.classList.toggle('hidden', !hasSearchValue)
  refs.searchDirectBtn.disabled = !hasSearchValue || state.directSongSearch.status === 'loading' || !canUseNeteaseFeatures()
  refs.searchDirectBtn.textContent = state.directSongSearch.status === 'loading' ? '查找中...' : '直接查找歌曲'
  refs.searchDirectBtn.title = canUseNeteaseFeatures() ? '通过网易云直接搜索歌曲' : '需要先登录网易云'
  refs.searchClearBtn.classList.toggle('hidden', !hasSearchValue)
  refs.searchClearBtn.disabled = !hasSearchValue
  refs.searchClearBtn.setAttribute('aria-label', TEXT.clearSearch)
  refs.searchClearBtn.title = TEXT.clearSearch
}

function setSearchState(value = '') {
  const nextValue = String(value || '')
  state.search = nextValue
  if (refs.searchInput.value !== nextValue) {
    refs.searchInput.value = nextValue
  }
  renderSearchInput()
}

function scheduleSearchRefresh() {
  window.clearTimeout(renderRuntime.searchTimer)
  renderRuntime.searchTimer = window.setTimeout(() => {
    if (state.activeTab === 'explore') {
      void loadExplorePlaylists(state.search)
      return
    }
    applyFilters()
  }, SEARCH_DEBOUNCE_MS)
}

async function clearSearch({ focus = false, syncAll = true } = {}) {
  window.clearTimeout(renderRuntime.searchTimer)
  setSearchState('')
  state.exploreArtistFilterKey = ''

  if (state.activeTab === 'explore') {
    await loadExplorePlaylists('')
  } else {
    applyFilters({ syncAll })
  }

  if (focus) {
    refs.searchInput.focus()
  }
}


function isDirectSongSearchPanelOpen() {
  return Boolean(refs.directSongPanel && !refs.directSongPanel.classList.contains('hidden'))
}

function getDirectSongPlaylistId() {
  return -900000001
}

function getDirectSongPlaylist() {
  const tracks = state.directSongSearch.tracks || []
  return normalizePlaylist({
    id: getDirectSongPlaylistId(),
    sourcePlatform: 'netease',
    name: state.directSongSearch.query ? `直接查找：${state.directSongSearch.query}` : '直接查找歌曲',
    creatorName: '网易云',
    trackCount: tracks.length,
    tracks,
    hydrated: true,
  })
}

function syncDirectSongPlaylistMap() {
  if (!state.playlistMap || !(state.playlistMap instanceof Map)) {
    state.playlistMap = new Map()
  }

  const playlistId = getDirectSongPlaylistId()
  if (state.directSongSearch.open && state.directSongSearch.tracks.length) {
    state.playlistMap.set(playlistId, getDirectSongPlaylist())
  } else {
    state.playlistMap.delete(playlistId)
  }
}

function renderDirectSongSearchPanel() {
  if (!refs.directSongPanel) {
    return
  }

  const panelState = state.directSongSearch
  refs.directSongPanel.classList.toggle('hidden', !panelState.open)
  refs.directSongTitle.textContent = panelState.query ? `直接查找：${panelState.query}` : '临时歌单'
  refs.directSongMeta.textContent = panelState.status === 'ready'
    ? `${formatNumber(panelState.tracks.length)} 首 · 点击歌曲即可播放`
    : (panelState.message || '输入关键词后点击“直接查找歌曲”')
  refs.directSongStatus.textContent = panelState.message || ''
  refs.directSongStatus.classList.toggle('hidden', panelState.status === 'ready' && panelState.tracks.length)
  refs.directSongStatus.classList.toggle('is-error', panelState.status === 'error')
  refs.directSongList.innerHTML = panelState.status === 'ready' ? renderDirectSongRows(panelState.tracks) : ''
  syncDirectSongPlaylistMap()
  renderSearchInput()
}

function renderDirectSongRows(tracks) {
  if (!tracks.length) {
    return ''
  }

  const playlistId = getDirectSongPlaylistId()
  return tracks.map((track) => {
    const artists = Array.isArray(track.artists) ? track.artists.join(' / ') : ''
    const meta = [artists, track.album || ''].filter(Boolean).join(' · ')
    const durationSeconds = Math.round(Number(track.durationMs || 0) / 1000)
    const isPlaying = state.queueMode === 'playlist'
      && Number(state.queuePlaylistId || 0) === playlistId
      && Number(state.currentTrackId || 0) === Number(track.id || 0)
    const cover = track.albumCoverUrl
      ? `<img class="direct-song-row__cover" loading="lazy" decoding="async" src="${escapeHtml(optimizeCoverUrl(track.albumCoverUrl, 96))}" alt="">`
      : '<span class="direct-song-row__cover direct-song-row__cover--empty"></span>'
    return `
      <button class="direct-song-row${isPlaying ? ' is-playing' : ''}" type="button" data-direct-song-track-id="${track.id}">
        ${cover}
        <span class="direct-song-row__copy">
          <span class="direct-song-row__title" title="${escapeHtml(track.name)}">${escapeHtml(track.name)}</span>
          <span class="direct-song-row__meta" title="${escapeHtml(meta)}">${escapeHtml(meta || '未知艺人')}</span>
        </span>
        <span class="direct-song-row__duration">${durationSeconds > 0 ? formatTime(durationSeconds) : ''}</span>
      </button>
    `
  }).join('')
}

function closeDirectSongSearchPanel({ reset = false } = {}) {
  renderRuntime.directSongSearchToken += 1
  state.directSongSearch.open = false
  state.directSongSearch.status = 'idle'
  state.directSongSearch.message = '输入关键词后点击“直接查找歌曲”'
  if (reset) {
    state.directSongSearch.query = ''
    state.directSongSearch.tracks = []
  }
  syncDirectSongPlaylistMap()
  if (refs.directSongPanel) {
    refs.directSongPanel.classList.add('hidden')
  }
  renderSearchInput()
  scheduleDeferredPlaybackWorkFlush()
}

async function openDirectSongSearchFromInput() {
  const query = String(refs.searchInput?.value || state.search || '').trim()
  if (!query) {
    refs.searchInput?.focus()
    return
  }

  if (!canUseNeteaseFeatures()) {
    showToast('需要先登录网易云，才能直接查找歌曲。', 'error')
    return
  }

  if (!appBridge || typeof appBridge.searchSongs !== 'function') {
    showToast('当前环境不支持网易云歌曲搜索。', 'error')
    return
  }

  const token = renderRuntime.directSongSearchToken + 1
  renderRuntime.directSongSearchToken = token
  state.directSongSearch.open = true
  state.directSongSearch.query = query
  state.directSongSearch.status = 'loading'
  state.directSongSearch.message = '正在通过网易云查找歌曲...'
  state.directSongSearch.tracks = []
  renderDirectSongSearchPanel()

  try {
    const result = await appBridge.searchSongs(query, { limit: 50 })
    if (token !== renderRuntime.directSongSearchToken) {
      return
    }

    if (!result?.ok) {
      state.directSongSearch.status = 'error'
      state.directSongSearch.message = result?.error || '查找歌曲失败'
      state.directSongSearch.tracks = []
      renderDirectSongSearchPanel()
      return
    }

    const tracks = (result.tracks || [])
      .map((track, index) => normalizePlaylistTrack(track, index))
      .filter((track) => track.id > 0)
    state.directSongSearch.status = tracks.length ? 'ready' : 'empty'
    state.directSongSearch.message = tracks.length ? '' : '没有找到歌曲，换个关键词试试。'
    state.directSongSearch.tracks = tracks
    renderDirectSongSearchPanel()
  } catch (error) {
    if (token !== renderRuntime.directSongSearchToken) {
      return
    }
    state.directSongSearch.status = 'error'
    state.directSongSearch.message = error?.message || '查找歌曲失败'
    state.directSongSearch.tracks = []
    renderDirectSongSearchPanel()
  }
}

function handleDirectSongListClick(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-direct-song-track-id]')
    : null
  if (!button) {
    return
  }

  const trackId = Number(button.getAttribute('data-direct-song-track-id') || 0)
  if (trackId <= 0) {
    return
  }

  syncDirectSongPlaylistMap()
  void playFromPlaylist(getDirectSongPlaylistId(), trackId)
}

function handleDirectSongContextMenu(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-direct-song-track-id]')
    : null
  if (!button) {
    closeContextMenu()
    return
  }

  const trackId = Number(button.getAttribute('data-direct-song-track-id') || 0)
  const track = (state.directSongSearch.tracks || []).find((item) => Number(item.id || 0) === trackId)
  if (!track) {
    closeContextMenu()
    return
  }

  event.preventDefault()
  clearTrackSelection()
  syncDirectSongPlaylistMap()
  renderRuntime.contextMenuTrack = {
    canRemove: false,
    artistExploreTargets: getArtistExploreContextTargets(track),
    artistTargets: getArtistContextTargets(track),
    keepSource: true,
    playlistId: getDirectSongPlaylistId(),
    sourceType: 'direct-song-search',
    track,
    trackId,
    tracks: [track],
    transferLabel: '\u52a0\u5165\u5230',
    transferTargets: getRecommendedTransferTargets(track),
  }
  openContextMenu(event.clientX, event.clientY)
}

function clampDirectSongPanelPosition(left, top) {
  const panel = refs.directSongPanel
  if (!panel) {
    return { left, top }
  }

  const width = panel.offsetWidth || 520
  const height = panel.offsetHeight || 360
  const padding = 8
  return {
    left: clamp(Math.round(left), padding, Math.max(padding, window.innerWidth - width - padding)),
    top: clamp(Math.round(top), padding, Math.max(padding, window.innerHeight - height - padding)),
  }
}

function handleDirectSongPanelPointerDown(event) {
  if (event.button !== 0 || !refs.directSongPanel || event.target?.closest?.('.direct-song-panel__close')) {
    return
  }

  const rect = refs.directSongPanel.getBoundingClientRect()
  renderRuntime.directSongDragState = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  }
  refs.directSongDragHandle.classList.add('is-dragging')
  refs.directSongDragHandle.setPointerCapture?.(event.pointerId)
  event.preventDefault()
}

function handleDirectSongPanelPointerMove(event) {
  const dragState = renderRuntime.directSongDragState
  if (!dragState || dragState.pointerId !== event.pointerId || !refs.directSongPanel) {
    return
  }

  const nextPosition = clampDirectSongPanelPosition(
    event.clientX - dragState.offsetX,
    event.clientY - dragState.offsetY
  )
  refs.directSongPanel.style.left = `${nextPosition.left}px`
  refs.directSongPanel.style.top = `${nextPosition.top}px`
  refs.directSongPanel.style.right = 'auto'
  event.preventDefault()
}

function handleDirectSongPanelPointerUp(event) {
  const dragState = renderRuntime.directSongDragState
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return
  }

  renderRuntime.directSongDragState = null
  refs.directSongDragHandle?.classList.remove('is-dragging')
  refs.directSongDragHandle?.releasePointerCapture?.(event.pointerId)
}

function renderHeader() {
  const nickname = state.account?.nickname || '\u5f53\u524d\u8d26\u53f7'
  if (refs.accountLine) {
    refs.accountLine.textContent = nickname
  }
  refs.createOwnedPlaylistBtn.classList.toggle('hidden', state.activeTab !== 'owned' || !canUseNeteaseFeatures())
  renderSearchInput()
  renderConcertLocationFilter()
}

function applyFilters({ syncAll = false } = {}) {
  syncGalaxyHighlight()
  closeContextMenu()
  hideAlbumHoverPreview()
  const source = getSourcePlaylists()
  const query = normalizeQuery(state.search)
  if (state.activeTab === 'explore') {
    const visibleSource = state.exploreArtistFilterKey
      ? source.filter((playlist) => playlistContainsArtistKey(playlist, state.exploreArtistFilterKey))
      : source
    state.visiblePlaylists = visibleSource.map((playlist) => ({
      ...playlist,
      wallTracks: playlist.tracks,
      matchedCount: playlist.tracks.length,
      searchMode: query ? 'remote' : 'all',
    }))
    pruneTrackSelection()
    renderEmptyState(source)
    scheduleWallRenderWithOptions({ immediate: true, syncAll })
    return
  }

  if (state.activeTab === 'concerts') {
    if (!isConcertsFeatureEnabled()) {
      state.visiblePlaylists = []
      renderConcertLocationFilter()
      pruneTrackSelection()
      renderEmptyState([])
      scheduleWallRenderWithOptions({ immediate: true, syncAll })
      return
    }
    renderConcertLocationFilter()
    const cityFilter = String(state.concertCityFilter || '').trim()
    const filteredSource = cityFilter
      ? source.filter((playlist) => String(playlist?.concertCity || '').trim() === cityFilter)
      : source
    state.visiblePlaylists = filteredSource.flatMap((playlist) => {
      if (!query || playlist.searchText.includes(query)) {
        return [{
          ...playlist,
          wallTracks: playlist.tracks,
          matchedCount: playlist.tracks.length,
          searchMode: query ? 'playlist' : 'all',
        }]
      }
      return []
    })
    pruneTrackSelection()
    renderEmptyState(filteredSource)
    scheduleWallRenderWithOptions({ immediate: true, syncAll })
    return
  }

  const likedPlaylistCollectedTrackIds = state.activeTab === 'owned'
    && state.settings.likedPlaylistDisplayMode === LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED
    ? buildCollectedTrackIdSetForLikedPlaylist(source)
    : null

  state.visiblePlaylists = source.flatMap((playlist) => {
    const wallTracks = resolvePlaylistWallTracks(playlist, likedPlaylistCollectedTrackIds)
    if (wallTracks === null) {
      return []
    }

    if (!query) {
      if (shouldHideEmptyFilteredLikedPlaylist(playlist, wallTracks)) {
        return []
      }

      return [{ ...playlist, wallTracks, matchedCount: wallTracks.length, searchMode: 'all' }]
    }

    const playlistMatch = playlist.searchText.includes(query)
    const searchableTracks = playlist.isArtist && Array.isArray(playlist.artistAllTracks) && playlist.artistAllTracks.length
      ? playlist.artistAllTracks
      : wallTracks
    const matchedTracks = playlistMatch ? wallTracks : searchableTracks.filter((track) => trackMatches(track, query))
    if (!playlistMatch && !matchedTracks.length) {
      return []
    }

    if (shouldHideEmptyFilteredLikedPlaylist(playlist, matchedTracks)) {
      return []
    }

    return [{ ...playlist, wallTracks: matchedTracks, matchedCount: matchedTracks.length, searchMode: playlistMatch ? 'playlist' : 'track' }]
  })

  pruneTrackSelection()
  renderEmptyState(source)
  scheduleWallRenderWithOptions({ immediate: true, syncAll })
}

function restoreStableFocusById(elementId) {
  if (!elementId || !(document.activeElement instanceof HTMLBodyElement)) {
    return
  }

  const element = document.getElementById(elementId)
  if (
    element instanceof HTMLInputElement
    || element instanceof HTMLTextAreaElement
    || element instanceof HTMLSelectElement
  ) {
    element.focus()
  }
}

function buildCollectedTrackIdSetForLikedPlaylist(playlists) {
  const collectedTrackIds = new Set()

  for (const playlist of playlists) {
    if (isLikedPlaylist(playlist) || playlist.tracksError) {
      continue
    }

    for (const track of playlist.tracks || []) {
      collectedTrackIds.add(track.id)
    }
  }

  return collectedTrackIds
}

function resolvePlaylistWallTracks(playlist, likedPlaylistCollectedTrackIds) {
  if (!isLikedPlaylist(playlist)) {
    return playlist.tracks
  }

  const displayMode = normalizeLikedPlaylistDisplayMode(state.settings.likedPlaylistDisplayMode)
  if (displayMode === LIKED_PLAYLIST_DISPLAY_MODE_HIDDEN) {
    return null
  }

  if (
    displayMode !== LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED
    || playlist.hydrating
    || playlist.tracksError
    || !(likedPlaylistCollectedTrackIds instanceof Set)
  ) {
    return playlist.tracks
  }

  return playlist.tracks.filter((track) => !likedPlaylistCollectedTrackIds.has(track.id))
}

function shouldHideEmptyFilteredLikedPlaylist(playlist, tracks) {
  return isLikedPlaylist(playlist)
    && normalizeLikedPlaylistDisplayMode(state.settings.likedPlaylistDisplayMode) === LIKED_PLAYLIST_DISPLAY_MODE_UNCOLLECTED
    && !playlist.hydrating
    && !playlist.tracksError
    && !tracks.length
}

function renderExploreLoadingIndicator() {
  const showExploreLoading = state.activeTab === 'explore' && state.exploreLoading
  const showConcertLoading = state.activeTab === 'concerts' && state.concertsLoading
  const show = showExploreLoading || showConcertLoading
  refs.exploreLoadingIndicator.classList.toggle('hidden', !show)
  refs.wallView.setAttribute('aria-busy', String(show))

  if (!show) {
    return
  }

  refs.exploreLoadingText.textContent = showConcertLoading
    ? TEXT.loadingConcerts
    : queryHasContent()
      ? TEXT.loadingExploreSearch
      : TEXT.loadingExplore
}

function renderEmptyState(sourcePlaylists) {
  renderExploreLoadingIndicator()

  if (state.activeTab === 'explore' && state.exploreLoading) {
    refs.wallEmpty.querySelector('.empty-title').textContent = TEXT.loadingExplore
    refs.wallEmpty.querySelector('.empty-copy').textContent = '\u6b63\u5728\u62c9\u53d6\u6bcf\u65e5\u63a8\u9001\u4e0e\u793e\u533a\u6b4c\u5355\u3002'
    return
  }

  if (state.activeTab === 'concerts' && !isConcertsFeatureEnabled()) {
    refs.wallEmpty.querySelector('.empty-title').textContent = TEXT.tabConcerts
    refs.wallEmpty.querySelector('.empty-copy').textContent = TEXT.concertsFeatureDisabled
    return
  }

  if (state.activeTab === 'concerts' && state.concertsLoading) {
    refs.wallEmpty.querySelector('.empty-title').textContent = TEXT.loadingConcerts
    refs.wallEmpty.querySelector('.empty-copy').textContent = '\u6b63\u5728\u62c9\u53d6\u8fd1\u671f\u6f14\u51fa\u3001\u5de1\u6f14\u548c\u97f3\u4e50\u8282\u3002'
    return
  }

  if (state.activeTab === 'explore' && state.exploreError && !sourcePlaylists.length) {
    refs.wallEmpty.querySelector('.empty-title').textContent = TEXT.exploreFailed
    refs.wallEmpty.querySelector('.empty-copy').textContent = state.exploreError
    return
  }

  if (state.activeTab === 'concerts' && state.concertsError && !sourcePlaylists.length) {
    refs.wallEmpty.querySelector('.empty-title').textContent = TEXT.concertsFailed
    refs.wallEmpty.querySelector('.empty-copy').textContent = state.concertsError
    return
  }

  if (!sourcePlaylists.length) {
    refs.wallEmpty.querySelector('.empty-title').textContent = state.activeTab === 'explore'
      ? TEXT.emptyExplore
      : state.activeTab === 'spotify'
        ? TEXT.emptySpotify
        : state.activeTab === 'artists'
          ? TEXT.emptyArtists
          : state.activeTab === 'concerts'
            ? canUseNeteaseFeatures()
              ? '\u8fd1\u671f\u6ca1\u6709\u5339\u914d\u5230\u76f8\u5173\u6f14\u51fa'
              : TEXT.emptyConcerts
            : TEXT.emptyTab
    refs.wallEmpty.querySelector('.empty-copy').textContent = state.activeTab === 'explore'
      ? '\u53ef\u4ee5\u76f4\u63a5\u641c\u7d22\u793e\u533a\u6b4c\u5355\uff0c\u6216\u7a0d\u540e\u518d\u8bd5\u3002'
      : state.activeTab === 'spotify'
        ? '\u8fde\u4e0a Spotify \u4e4b\u540e\uff0c\u8fd9\u91cc\u4f1a\u5355\u72ec\u663e\u793a\u4f60\u7684 Spotify \u6b4c\u5355\u3002'
        : state.activeTab === 'artists'
          ? '\u8fd9\u91cc\u4f1a\u81ea\u52a8\u6309\u4f60\u5df2\u52a0\u8f7d\u7684\u66f2\u5e93\u805a\u5408\u51fa\u827a\u4eba\u6b4c\u5355\u3002'
          : state.activeTab === 'concerts'
            ? canUseNeteaseFeatures()
              ? '\u4f60\u5df2\u767b\u5f55\u7f51\u6613\u4e91\uff0c\u4f46\u6700\u8fd1\u4e00\u5e74\u6ca1\u6709\u5339\u914d\u5230\u66f2\u5e93\u827a\u4eba\u7684\u6f14\u51fa\uff1b\u4e5f\u53ef\u80fd\u662f\u6f14\u51fa\u65e5\u5386\u63a5\u53e3\u6682\u65f6\u6ca1\u6709\u8fd4\u56de\u3002'
              : '\u767b\u5f55\u7f51\u6613\u4e91\u540e\uff0c\u8fd9\u91cc\u4f1a\u663e\u793a\u8fd1\u671f\u6f14\u51fa\u65e5\u5386\u3002'
            : '\u8fd9\u4e2a\u5206\u533a\u8fd8\u6ca1\u6709\u6b4c\u5355\u3002'
    return
  }
  if (!state.visiblePlaylists.length && queryHasContent()) {
    refs.wallEmpty.querySelector('.empty-title').textContent = state.activeTab === 'explore'
      ? TEXT.emptyExplore
      : TEXT.noMatch
    refs.wallEmpty.querySelector('.empty-copy').textContent = state.activeTab === 'explore'
      ? '\u6362\u4e2a\u641c\u7d22\u8bcd\uff0c\u770b\u770b\u522b\u7684\u793e\u533a\u6b4c\u5355\u3002'
      : state.activeTab === 'artists'
        ? '\u6362\u4e2a\u827a\u4eba\u540d\u6216\u6b4c\u540d\uff0c\u770b\u770b\u522b\u7684\u827a\u4eba\u6b4c\u5355\u3002'
        : state.activeTab === 'concerts'
          ? '\u6362\u4e2a\u827a\u4eba\u3001\u57ce\u5e02\u6216\u573a\u9986\u8bd5\u8bd5\u3002'
          : '\u6362\u4e2a\u5173\u952e\u8bcd\uff0c\u6216\u8005\u5207\u6362\u5230\u53e6\u4e00\u4e2a tab \u3002'
    return
  }
  refs.wallEmpty.querySelector('.empty-title').textContent = '\u5f53\u524d\u6ca1\u6709\u53ef\u663e\u793a\u7684\u6b4c\u5355'
  refs.wallEmpty.querySelector('.empty-copy').textContent = '\u6362\u4e2a\u5173\u952e\u8bcd\uff0c\u6216\u8005\u5207\u6362\u5230\u53e6\u4e00\u4e2a tab \u3002'
}

function queryHasContent() {
  return Boolean(normalizeQuery(state.search))
}

function renderWall({ syncAll = false } = {}) {
  cancelWallRenderWork()

  const token = ++renderRuntime.wallRenderToken
  const columns = computeColumns()
  const wallItems = buildWallItems(state.visiblePlaylists)
  state.layout.columns = columns

  if (!wallItems.length) {
    refs.wallColumns.replaceChildren()
    refs.wallEmpty.classList.remove('hidden')
    renderRuntime.wallColumns = []
    renderRuntime.wallNodeMaps = []
    renderRuntime.wallPlacementsByColumn = []
    renderRuntime.wallTrackAnchors = new Map()
    renderRuntime.wallRenderedKeys = []
    renderRuntime.renderedPlaylistIds = new Set()
    syncWallPlaybackState()
    restorePendingTabScrollPosition()
    return
  }

  refs.wallEmpty.classList.add('hidden')
  const wallPlan = buildWallPlan(wallItems, columns)
  const columnNodes = Array.from({ length: columns }, (_, columnIndex) => {
    const column = document.createElement('div')
    column.className = 'wall-column'
    column.style.height = `${wallPlan.columnHeights[columnIndex]}px`
    return column
  })

  refs.wallColumns.replaceChildren(...columnNodes)
  renderRuntime.wallColumns = columnNodes
  renderRuntime.wallNodeMaps = Array.from({ length: columns }, () => new Map())
  renderRuntime.wallPlacementsByColumn = wallPlan.placementsByColumn
  renderRuntime.wallTrackAnchors = wallPlan.trackAnchors
  renderRuntime.wallRenderedKeys = new Array(columns).fill('')
  renderRuntime.renderedPlaylistIds = new Set()

  renderWallViewport({ token, force: true, syncAll })
  restorePendingTabScrollPosition()
}

function placeWallItem({
  item,
  columnIndex,
  metrics,
  placementsByColumn,
  columnHeights,
  trackAnchors,
  balanceColumnHeights = columnHeights,
}) {
  const height = estimateCardHeight(item)
  const layoutHeight = estimateCardLayoutHeight(item)
  const top = columnHeights[columnIndex]
  const placement = {
    key: String(item.playlist.id),
    columnIndex,
    item,
    top,
    height,
    layoutHeight,
    bottom: top + height,
  }

  placementsByColumn[columnIndex].push(placement)
  const visibleTracks = getRenderablePlaylistTracks(item.playlist)
  for (let trackIndex = 0; trackIndex < visibleTracks.length; trackIndex += 1) {
    const track = visibleTracks[trackIndex]
    trackAnchors.set(`${item.playlist.id}:${track.id}`, {
      top: placement.top + metrics.headerHeight + (trackIndex * metrics.rowHeight),
      playlistId: item.playlist.id,
    })
  }

  columnHeights[columnIndex] = placement.bottom + metrics.gap
  balanceColumnHeights[columnIndex] += layoutHeight + metrics.gap
}

function buildBalancedWallPlan(playlists, columns) {
  const metrics = getLayoutMetrics()
  const columnHeights = new Array(columns).fill(0)
  const balanceColumnHeights = new Array(columns).fill(0)
  const placementsByColumn = Array.from({ length: columns }, () => [])
  const trackAnchors = new Map()

  for (const item of playlists) {
    placeWallItem({
      item,
      columnIndex: indexOfSmallest(balanceColumnHeights),
      metrics,
      placementsByColumn,
      columnHeights,
      trackAnchors,
      balanceColumnHeights,
    })
  }

  return {
    placementsByColumn,
    columnHeights: columnHeights.map((height) => Math.max(0, height - metrics.gap)),
    trackAnchors,
  }
}

function buildWallPlanFromColumnLayout(playlists, columns, columnLayout) {
  const normalizedLayout = normalizePlaylistWallLayout(columnLayout)
  const metrics = getLayoutMetrics()
  const columnHeights = new Array(columns).fill(0)
  const balanceColumnHeights = new Array(columns).fill(0)
  const placementsByColumn = Array.from({ length: columns }, () => [])
  const trackAnchors = new Map()
  const itemByPlaylistId = new Map(
    playlists.map((item) => [Number(item?.playlist?.id || 0), item]).filter(([playlistId]) => playlistId > 0)
  )
  const usedPlaylistIds = new Set()

  for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
    const columnPlaylistIds = normalizedLayout.columnPlaylistIds[columnIndex] || []
    for (const playlistId of columnPlaylistIds) {
      if (usedPlaylistIds.has(playlistId) || !itemByPlaylistId.has(playlistId)) {
        continue
      }

      placeWallItem({
        item: itemByPlaylistId.get(playlistId),
        columnIndex,
        metrics,
        placementsByColumn,
        columnHeights,
        trackAnchors,
        balanceColumnHeights,
      })
      usedPlaylistIds.add(playlistId)
    }
  }

  for (const item of playlists) {
    const playlistId = Number(item?.playlist?.id || 0)
    if (playlistId <= 0 || usedPlaylistIds.has(playlistId)) {
      continue
    }

    placeWallItem({
      item,
      columnIndex: indexOfSmallest(balanceColumnHeights),
      metrics,
      placementsByColumn,
      columnHeights,
      trackAnchors,
      balanceColumnHeights,
    })
  }

  return {
    placementsByColumn,
    columnHeights: columnHeights.map((height) => Math.max(0, height - metrics.gap)),
    trackAnchors,
  }
}

function buildWallPlan(playlists, columns) {
  const preferredLayout = getPlaylistWallLayoutForTab(state.activeTab)
  if (
    preferredLayout.columns === columns
    && preferredLayout.columnPlaylistIds.some((columnPlaylistIds) => columnPlaylistIds.length)
  ) {
    return buildWallPlanFromColumnLayout(playlists, columns, preferredLayout)
  }

  return buildBalancedWallPlan(playlists, columns)
}

function buildWallItems(playlists) {
  return playlists.map((playlist) => ({ playlist }))
}

function renderWallViewport({ token = renderRuntime.wallRenderToken, force = false } = {}) {
  if (token !== renderRuntime.wallRenderToken) {
    return
  }

  const columnNodes = renderRuntime.wallColumns
  if (!columnNodes.length) {
    return
  }

  const viewportTop = refs.wallScroll.scrollTop
  const viewportBottom = viewportTop + refs.wallScroll.clientHeight
  const metrics = getLayoutMetrics()
  const overscan = Math.max(metrics.overscanPx, refs.wallScroll.clientHeight)
  const startY = Math.max(0, viewportTop - overscan)
  const endY = viewportBottom + overscan
  const nextRenderedPlaylistIds = new Set()

  for (let columnIndex = 0; columnIndex < columnNodes.length; columnIndex += 1) {
    const placements = renderRuntime.wallPlacementsByColumn[columnIndex] || []
    const visiblePlacements = collectVisiblePlacements(placements, startY, endY)
    const placementKey = visiblePlacements.map((placement) => placement.key).join('|')
    const nodeMap = renderRuntime.wallNodeMaps[columnIndex]

    if (force || renderRuntime.wallRenderedKeys[columnIndex] !== placementKey) {
      reconcileColumnCards(
        columnNodes[columnIndex],
        nodeMap,
        visiblePlacements
      )
      renderRuntime.wallRenderedKeys[columnIndex] = placementKey
    }

    for (const placement of visiblePlacements) {
      const node = nodeMap.get(placement.key)
      if (node) {
        updatePlaylistCardNode(node, placement, { force })
      }
      nextRenderedPlaylistIds.add(placement.item.playlist.id)
    }
  }

  renderRuntime.renderedPlaylistIds = nextRenderedPlaylistIds
  syncWallPlaybackState()
  syncTrackSelectionState()
  primeVisibleArtistPlaylists()
  primeVisibleRecommendations()
}

function reconcileColumnCards(columnNode, nodeMap, visiblePlacements) {
  const keepKeys = new Set(visiblePlacements.map((placement) => placement.key))

  for (const [key, node] of nodeMap.entries()) {
    if (keepKeys.has(key)) {
      continue
    }
    node.remove()
    nodeMap.delete(key)
  }

  let previousNode = null
  for (const placement of visiblePlacements) {
    let node = nodeMap.get(placement.key)
    if (!node) {
      node = createPlaylistCardNode(placement)
      nodeMap.set(placement.key, node)
    }

    const nextSibling = previousNode ? previousNode.nextSibling : columnNode.firstChild
    if (node.parentNode !== columnNode) {
      columnNode.insertBefore(node, nextSibling)
    } else if (node !== nextSibling) {
      columnNode.insertBefore(node, nextSibling)
    }

    previousNode = node
  }
}

function collectVisiblePlacements(placements, startY, endY) {
  if (!placements.length) {
    return []
  }

  const visible = []
  for (let index = findPlacementStartIndex(placements, startY); index < placements.length; index += 1) {
    const placement = placements[index]
    if (placement.top > endY) {
      break
    }
    visible.push(placement)
  }
  return visible
}

function findPlacementStartIndex(placements, startY) {
  let low = 0
  let high = placements.length - 1
  let result = placements.length

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    if (placements[mid].bottom >= startY) {
      result = mid
      high = mid - 1
    } else {
      low = mid + 1
    }
  }

  return result
}

function renderPositionedPlaylistCard(placement) {
  return renderPlaylistCard(placement, getPlaylistRowWindow(placement))
}

function createPlaylistCardNode(placement) {
  const template = document.createElement('template')
  template.innerHTML = renderPositionedPlaylistCard(placement).trim()
  return template.content.firstElementChild
}

function updatePlaylistCardNode(node, placement, { force = false } = {}) {
  const playlist = placement.item.playlist
  const rowWindow = getPlaylistRowWindow(placement)
  const totalCount = Math.max(playlist.trackCount, playlist.tracks.length)
  const headerKey = getPlaylistHeaderRenderKey(playlist, totalCount)
  const collapsed = isPlaylistCollapsed(playlist)
  const intrinsicHeight = estimateCardHeight(placement.item)

  node.classList.toggle('is-current', state.queuePlaylistId === playlist.id)
  node.classList.toggle('is-collapsed', collapsed)
  node.classList.toggle('is-playlist-focus-flash', Number(renderRuntime.focusFlashPlaylistId || 0) === Number(playlist.id || 0))
  node.style.top = `${Math.round(placement.top)}px`
  node.style.setProperty('contain-intrinsic-size', `auto ${intrinsicHeight}px`)

  if (force || node.dataset.headerKey !== headerKey) {
    const headerNode = node.querySelector('.playlist-header')
    if (headerNode) {
      headerNode.outerHTML = renderPlaylistHeader(playlist, totalCount)
    }
    node.dataset.headerKey = headerKey
  }

  if (force || node.dataset.rowWindowKey !== rowWindow.key) {
    const rowsNode = node.querySelector('.playlist-rows')
    if (!rowsNode) {
      return
    }

    rowsNode.innerHTML = renderPlaylistRows(placement, rowWindow)
    node.dataset.rowWindowKey = rowWindow.key
  }
}

function renderPlaylistCard(placement, rowWindow) {
  const playlist = placement.item.playlist
  const totalCount = Math.max(playlist.trackCount, playlist.tracks.length)
  const intrinsicHeight = estimateCardHeight(placement.item)
  const headerKey = getPlaylistHeaderRenderKey(playlist, totalCount)

  return `
    <article
      class="playlist-card${state.queuePlaylistId === playlist.id ? ' is-current' : ''}${isPlaylistCollapsed(playlist) ? ' is-collapsed' : ''}${Number(renderRuntime.focusFlashPlaylistId || 0) === Number(playlist.id || 0) ? ' is-playlist-focus-flash' : ''}"
      data-playlist-id="${playlist.id}"
      data-header-key="${escapeHtml(headerKey)}"
      data-row-window-key="${rowWindow.key}"
      style="top: ${Math.round(placement.top)}px; contain-intrinsic-size: auto ${intrinsicHeight}px;"
    >
      ${renderPlaylistHeader(playlist, totalCount)}
      <div class="playlist-rows">${renderPlaylistRows(placement, rowWindow)}</div>
    </article>
  `
}

function getPlaylistHeaderRenderKey(playlist, totalCount) {
  const collapsedState = isPlaylistCollapsed(playlist) ? 'collapsed' : 'expanded'
  const artistExpansionState = playlist.isArtist
    ? (playlist.artistExpanded ? 'artist-expanded' : 'artist-collapsed')
    : ''
  const subscribeState = playlist.isExplore
    ? isExplorePlaylistSubscribed(playlist)
      ? 'subscribed'
      : isExplorePlaylistSubscribing(playlist)
        ? 'loading'
        : 'idle'
    : ''
  const removeState = canRemoveSubscribedPlaylist(playlist)
    ? isSubscribedPlaylistRemoving(playlist)
      ? 'loading'
      : 'idle'
    : ''
  return [
    playlist.name || '',
    totalCount,
    describePlaylistMeta(playlist, totalCount),
    playlist.dominantAlbumCoverUrl || '',
    collapsedState,
    artistExpansionState,
    subscribeState,
    removeState,
  ].join('|')
}

function renderPlaylistHeader(playlist, totalCount) {
  const collapsed = isPlaylistCollapsed(playlist)
  const collapseLabel = collapsed ? TEXT.expandPlaylist : TEXT.collapsePlaylist
  const coverUrl = optimizeCoverUrl(playlist.dominantAlbumCoverUrl, 220)
  const coverStyle = coverUrl
    ? ` style="--playlist-cover-image: url('${escapeHtml(coverUrl)}');"`
    : ''

  return `
    <div class="playlist-header${coverUrl ? ' has-cover' : ''}"${coverStyle}>
      <button
        class="playlist-header-main"
        type="button"
        data-toggle-playlist-collapse="${playlist.id}"
        data-drag-playlist="${playlist.id}"
        draggable="true"
        title="${escapeHtml(collapseLabel)}"
        aria-label="${escapeHtml(collapseLabel)}"
        aria-expanded="${collapsed ? 'false' : 'true'}"
      >
        <span class="playlist-copy">
          <span class="playlist-title" title="${escapeHtml(playlist.name)}">${escapeHtml(playlist.name)}</span>
          <span class="playlist-meta">${describePlaylistMeta(playlist, totalCount)}</span>
        </span>
      </button>
      ${renderPlaylistHeaderAction(playlist)}
    </div>
  `
}

function renderPlaylistHeaderAction(playlist) {
  if (playlist?.isConcert) {
    const ticketSources = Array.isArray(playlist.concertTicketSources) ? playlist.concertTicketSources : []
    if (!String(playlist.externalUrl || '').trim() && !ticketSources.length) {
      return ''
    }
    const label = TEXT.openConcertDetail
    const sourceCount = Math.max(Number(playlist.concertTicketSourceCount || 0), ticketSources.length)
    return `
      <div class="playlist-header-actions">
        ${sourceCount ? `<span class="playlist-header-action-note" title="${escapeHtml(TEXT.concertTicketSourcesLabel)}">${escapeHtml(sourceCount)} \u6e90</span>` : ''}
        <button
          class="playlist-header-action"
          type="button"
          data-open-concert-detail="${playlist.id}"
          title="${escapeHtml(label)}"
          aria-label="${escapeHtml(label)}"
        >${renderOpenExternalIcon()}</button>
      </div>
    `
  }

  if (playlist?.isArtist) {
    const expanded = Boolean(playlist.artistExpanded)
    const label = expanded ? TEXT.shrinkArtistTracks : TEXT.expandArtistTracks
    return `
      <div class="playlist-header-actions">
        <button
          class="playlist-header-action playlist-header-action--artist-toggle${expanded ? ' is-expanded' : ''}"
          type="button"
          data-toggle-artist-track-expansion="${playlist.id}"
          title="${escapeHtml(label)}"
          aria-label="${escapeHtml(label)}"
          aria-pressed="${expanded ? 'true' : 'false'}"
        >${renderArtistTrackExpansionIcon(expanded)}</button>
      </div>
    `
  }

  if (canOpenSpotifyPlaylist(playlist)) {
    const label = TEXT.spotifyOpenPlaylist
    return `
      <div class="playlist-header-actions">
        <button
          class="playlist-header-action"
          type="button"
          data-open-spotify-playlist="${playlist.id}"
          title="${escapeHtml(label)}"
          aria-label="${escapeHtml(label)}"
        >${renderOpenExternalIcon()}</button>
      </div>
    `
  }

  if (canEditOwnedPlaylist(playlist)) {
    const label = TEXT.editOwnedPlaylist
    return `
      <div class="playlist-header-actions">
        <button
          class="playlist-header-action"
          type="button"
          data-open-owned-playlist-editor="${playlist.id}"
          title="${escapeHtml(label)}"
          aria-label="${escapeHtml(label)}"
        >${renderPlaylistEditIcon()}</button>
      </div>
    `
  }

  if (state.activeTab === 'subscribed' && canRemoveSubscribedPlaylist(playlist)) {
    const removing = isSubscribedPlaylistRemoving(playlist)
    const label = TEXT.removeSubscribedPlaylist
    const className = removing
      ? 'playlist-header-action is-loading is-danger'
      : 'playlist-header-action is-danger'

    return `
      <div class="playlist-header-actions">
        <button
          class="${className}"
          type="button"
          data-remove-subscribed-playlist="${playlist.id}"
          title="${escapeHtml(label)}"
          aria-label="${escapeHtml(label)}"
          ${removing ? 'disabled' : ''}
        >&times;</button>
      </div>
    `
  }

  if (!playlist?.isExplore) {
    return ''
  }

  const subscribed = isExplorePlaylistSubscribed(playlist)
  const subscribing = isExplorePlaylistSubscribing(playlist)
  const label = subscribed ? TEXT.subscribedPlaylist : TEXT.subscribePlaylist
  const symbol = subscribed ? '&#10003;' : subscribing ? '&#8230;' : '+'
  const className = subscribed
    ? 'playlist-header-action is-active'
    : subscribing
      ? 'playlist-header-action is-loading'
      : 'playlist-header-action'

  return `
    <div class="playlist-header-actions">
      <button
        class="${className}"
        type="button"
        data-subscribe-playlist="${playlist.id}"
        title="${escapeHtml(label)}"
        aria-label="${escapeHtml(label)}"
        ${subscribed || subscribing ? 'disabled' : ''}
      >${symbol}</button>
    </div>
  `
}

function renderArtistTrackExpansionIcon(expanded) {
  const paths = expanded
    ? [
      'M2.5 5.5V2.5H5.5',
      'M10.5 2.5H13.5V5.5',
      'M13.5 10.5V13.5H10.5',
      'M5.5 13.5H2.5V10.5',
      'M6 6 2.5 2.5',
      'M10 6 13.5 2.5',
      'M10 10 13.5 13.5',
      'M6 10 2.5 13.5',
    ]
    : [
      'M5.5 2.5H2.5V5.5',
      'M13.5 5.5V2.5H10.5',
      'M10.5 13.5H13.5V10.5',
      'M2.5 10.5V13.5H5.5',
      'M2.5 2.5 6 6',
      'M13.5 2.5 10 6',
      'M13.5 13.5 10 10',
      'M2.5 13.5 6 10',
    ]

  return `
    <svg class="playlist-header-action-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      ${paths.map((path) => `<path d="${path}"></path>`).join('')}
    </svg>
  `
}

function renderPlaylistEditIcon() {
  return `
    <svg class="playlist-header-action-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 11.75 11.2 3.55a1.4 1.4 0 0 1 1.98 0l.27.27a1.4 1.4 0 0 1 0 1.98L5.25 14H3z"></path>
      <path d="M9.9 4.85 12.15 7.1"></path>
    </svg>
  `
}

function renderOpenExternalIcon() {
  return `
    <svg class="playlist-header-action-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M9.5 2.5H13.5V6.5"></path>
      <path d="M8 8 13.5 2.5"></path>
      <path d="M13.5 8.5V12a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 12V4A1.5 1.5 0 0 1 4 2.5H7.5"></path>
    </svg>
  `
}

function describePlaylistMeta(playlist, totalCount) {
  if (isImportedReadOnlyPlaylist(playlist)) {
    const parts = [
      'Spotify',
      `${formatNumber(totalCount)} \u9996`,
      playlist.creatorName || '',
    ].filter(Boolean)
    return parts.join(' \u00b7 ')
  }

  if (playlist.isArtist) {
    const displayedCount = Number(playlist.artistDisplayedTrackCount || playlist.tracks?.length || 0)
    const knownTotalCount = Math.max(
      displayedCount,
      Number(playlist.artistTotalTrackCount || totalCount || 0)
    )
    const countLabel = !playlist.artistExpanded
      && Boolean(playlist.artistAllTracksComplete)
      && knownTotalCount > displayedCount
      ? `${formatNumber(displayedCount)}/${formatNumber(knownTotalCount)} \u9996`
      : `${formatNumber(displayedCount || knownTotalCount)} \u9996`
    const parts = [
      countLabel,
      playlist.artistSourcePlaylistCount ? `${formatNumber(playlist.artistSourcePlaylistCount)} \u5f20\u6b4c\u5355` : '',
      playlist.artistPlayCount ? `${formatNumber(playlist.artistPlayCount)} \u6b21\u64ad\u653e` : '',
    ].filter(Boolean)
    return parts.join(' \u00b7 ')
  }
  if (playlist.isConcert) {
    const parts = [
      formatConcertDateTime(playlist.concertStartTime),
      playlist.concertCity || '',
      playlist.concertVenue || '',
      (playlist.concertArtists || []).join('\u3001'),
      playlist.concertSourceLabel || '',
      playlist.concertTicketSourceCount ? `${formatNumber(playlist.concertTicketSourceCount)} \u4e2a\u7968\u52a1\u6e90` : '',
    ].filter(Boolean)
    return parts.join(' \u00b7 ')
  }
  if (playlist.isExplore) {
    const parts = [
      playlist.exploreSourceLabel || '',
      playlist.creatorName || '',
      `${formatNumber(totalCount)} \u9996`,
    ].filter(Boolean)
    return parts.join(' \u00b7 ')
  }
  if (playlist.tracksError) {
    return `${formatNumber(totalCount)} \u9996`
  }
  return `${formatNumber(totalCount)} \u9996`
}

function renderPlaylistRows(placement, rowWindow) {
  const playlist = placement.item.playlist
  if (isPlaylistCollapsed(playlist)) {
    return ''
  }

  const tracks = playlist.wallTracks || []

  if (!tracks.length) {
    if (playlist.isConcert) {
      const details = [
        formatConcertDateTime(playlist.concertStartTime),
        playlist.concertCity || '',
        playlist.concertVenue || '',
        (playlist.concertArtists || []).join('\u3001'),
        playlist.concertSourceLabel || '',
        playlist.concertTicketSourceCount ? `${formatNumber(playlist.concertTicketSourceCount)} \u4e2a\u7968\u52a1\u6e90` : '',
      ].filter(Boolean).join(' \u00b7 ')
      return `<div class="playlist-placeholder playlist-placeholder--concert">${escapeHtml(details || TEXT.emptyPlaylist)}</div>`
    }
    const message = playlist.hydrating ? TEXT.hydratingPlaylist : (playlist.tracksError || TEXT.emptyPlaylist)
    return `<div class="playlist-placeholder">${escapeHtml(message)}</div>`
  }

  const rows = tracks
    .slice(rowWindow.start, rowWindow.end)
    .map((track) => renderTrackRow(track, playlist.id))
    .join('')
  const topSpacer = rowWindow.topSpacer > 0
    ? `<div class="playlist-row-spacer" style="height: ${rowWindow.topSpacer}px" aria-hidden="true"></div>`
    : ''
  const bottomSpacer = rowWindow.bottomSpacer > 0
    ? `<div class="playlist-row-spacer" style="height: ${rowWindow.bottomSpacer}px" aria-hidden="true"></div>`
    : ''
  const recommendationSection = rowWindow.showRecommendations
    ? renderPlaylistRecommendationsSection(playlist)
    : ''
  return `${topSpacer}${rows}${bottomSpacer}${recommendationSection}`
}

function renderTrackRow(track, playlistId) {
  const playlist = getPlaylistById(playlistId)
  const canDrag = canMutatePlaylistOrder(playlist)
  const isPlaying = state.currentTrackId === track.id
  const isSelected = isTrackSelected(playlistId, track.id)
  const isFocusFlashing = renderRuntime.focusFlashTrackKey === getTrackSelectionKey(playlistId, track.id)
  const artists = track.artists.join('\u3001') || '\u672a\u77e5\u827a\u4eba'
  const albumCoverUrl = optimizeCoverUrl(track.albumCoverUrl, 96)
  const albumCoverAttr = albumCoverUrl
    ? ` data-album-cover-url="${escapeHtml(albumCoverUrl)}"`
    : ''
  const tierMark = renderTrackTierMark(track.id)

  return `
    <button
      class="track-row${isPlaying ? ' is-playing' : ''}${isSelected ? ' is-selected' : ''}${isFocusFlashing ? ' is-focus-flash' : ''}"
      type="button"
      data-play-track="1"
      data-playlist-id="${playlistId}"
      data-track-id="${track.id}"
      data-track-name="${escapeHtml(track.name)}"${albumCoverAttr}
      draggable="false"
      data-track-sortable="${canDrag ? 'true' : 'false'}"
      aria-selected="${isSelected ? 'true' : 'false'}"
    >
      <span class="track-name" title="${escapeHtml(track.name)}">${tierMark}<span class="track-name-label">${escapeHtml(track.name)}</span></span>
      <span class="track-meta" title="${escapeHtml(artists)}">${escapeHtml(artists)}</span>
      ${canDrag ? '<span class="track-drag-handle" data-drag-track draggable="true" aria-hidden="true" title="\u62d6\u52a8\u6392\u5e8f">\u22ee\u22ee</span>' : ''}
    </button>
  `
}

function renderTrackTierMark(trackId) {
  const tier = getTrackPlayTier(trackId)
  if (!tier) {
    return ''
  }

  return `<span class="track-tier-mark${tier === 'gold' ? ' track-tier-mark--gold' : ''}" aria-hidden="true">\u2605</span>`
}

function shouldRenderPlaylistRecommendations(item) {
  return state.settings.showPlaylistRecommendations
    && !isPlaylistCollapsed(item.playlist)
    && !item.playlist.isExplore
    && !item.playlist.isArtist
    && !item.playlist.isConcert
    && !isImportedReadOnlyPlaylist(item.playlist)
    && item.playlist.hydrated
    && !item.playlist.tracksError
    && item.playlist.tracks.length > 0
}

function pickPlaylistRecommendationSeedTrackIds(playlist) {
  const tracks = playlist.tracks || []
  if (!tracks.length) {
    return []
  }

  const candidateIndexes = [
    0,
    Math.floor(tracks.length * 0.2),
    Math.floor(tracks.length * 0.5),
    Math.floor(tracks.length * 0.8),
    tracks.length - 1,
  ]

  return [...new Set(candidateIndexes
    .map((index) => tracks[clamp(index, 0, Math.max(0, tracks.length - 1))]?.id)
    .filter((trackId) => Number(trackId) > 0))]
}

function scoreTrackAgainstPlaylist(track, playlist, options) {
  const profile = playlist.profile || { artistCounts: {}, albumCounts: {}, searchText: '' }
  const useIdf = !options || options.useIdf !== false
  const totalPlaylists = state.totalOwnedPlaylistCount || 1
  let score = 0

  for (const artistKey of getTrackArtistKeys(track)) {
    const count = Number(profile.artistCounts?.[artistKey] || 0)
    if (count > 0) {
      const idfWeight = useIdf
        ? Math.max(1, Math.log2(totalPlaylists / (state.artistPlaylistSets.get(artistKey)?.size || 1)))
        : 1
      score += count * 14 * idfWeight
    }
    if (profile.searchText && profile.searchText.includes(artistKey)) {
      score += 18
    }
  }

  const albumKey = getAlbumKey(track)
  if (albumKey) {
    score += Number(profile.albumCounts?.[albumKey] || 0) * 20
  }

  const albumText = normalizeQuery(track.album || '')
  if (albumText && profile.searchText && profile.searchText.includes(albumText)) {
    score += 10
  }

  if (useIdf) {
    score += computeCooccurrenceBonus(track, profile)
  }

  return score
}

function computeCooccurrenceBonus(track, profile) {
  const trackArtistKeys = getTrackArtistKeys(track)
  const unmatched = trackArtistKeys.filter((key) => !profile.artistCounts?.[key])
  if (unmatched.length === 0) return 0

  const playlistTopArtists = Object.entries(profile.artistCounts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map((entry) => entry[0])

  if (playlistTopArtists.length === 0) return 0

  let bestJaccard = 0
  for (const artistA of unmatched) {
    const setA = state.artistPlaylistSets.get(artistA)
    if (!setA || setA.size === 0) continue

    for (const artistB of playlistTopArtists) {
      const setB = state.artistPlaylistSets.get(artistB)
      if (!setB || setB.size === 0) continue

      let intersection = 0
      for (const id of setA) {
        if (setB.has(id)) intersection++
      }
      const union = setA.size + setB.size - intersection
      const jaccard = union > 0 ? intersection / union : 0
      if (jaccard > bestJaccard) bestJaccard = jaccard
    }
  }

  return bestJaccard * 20
}

function getPlaylistRowWindow(placement) {
  const metrics = getLayoutMetrics()
  const playlist = placement.item.playlist
  const tracks = getRenderablePlaylistTracks(playlist)
  const recommendationHeight = shouldRenderPlaylistRecommendations(placement.item)
    ? metrics.recommendationHeight
    : 0

  if (isPlaylistCollapsed(playlist)) {
    return {
      key: 'collapsed',
      start: 0,
      end: 0,
      topSpacer: 0,
      bottomSpacer: 0,
      showRecommendations: false,
    }
  }

  if (!tracks.length) {
    return {
      key: 'empty',
      start: 0,
      end: 0,
      topSpacer: 0,
      bottomSpacer: 0,
      showRecommendations: false,
    }
  }

  const viewportTop = refs.wallScroll.scrollTop
  const viewportBottom = viewportTop + refs.wallScroll.clientHeight
  const bodyTop = placement.top + metrics.headerHeight
  const totalRows = tracks.length
  const minWindow = Math.max(
    WALL_ROW_WINDOW_STEP * 3,
    Math.ceil((refs.wallScroll.clientHeight || 0) / metrics.rowHeight)
  )

  let start = Math.floor((viewportTop - bodyTop) / metrics.rowHeight) - WALL_ROW_OVERSCAN
  let end = Math.ceil((viewportBottom - bodyTop) / metrics.rowHeight) + WALL_ROW_OVERSCAN

  start = clamp(start, 0, totalRows)
  end = clamp(end, 0, totalRows)

  if (end < start + minWindow) {
    end = Math.min(totalRows, start + minWindow)
    start = Math.max(0, Math.min(start, end - minWindow))
  }

  start = Math.max(0, Math.floor(start / WALL_ROW_WINDOW_STEP) * WALL_ROW_WINDOW_STEP)
  end = Math.min(totalRows, Math.ceil(end / WALL_ROW_WINDOW_STEP) * WALL_ROW_WINDOW_STEP)

  if (end <= start) {
    end = Math.min(totalRows, start + WALL_ROW_WINDOW_STEP)
  }

  const showRecommendations = recommendationHeight > 0 && end >= totalRows

  return {
    key: `${start}:${end}:${totalRows}:${showRecommendations ? 1 : 0}`,
    start,
    end,
    topSpacer: start * metrics.rowHeight,
    bottomSpacer: Math.max(
      0,
      ((totalRows - end) * metrics.rowHeight) + (showRecommendations ? 0 : recommendationHeight)
    ),
    showRecommendations,
  }
}

function renderPlaylistRecommendationsSection(playlist) {
  return `
    <section class="playlist-recommendations" data-playlist-id="${playlist.id}">
      <div class="playlist-recommendations-title">${TEXT.recommendationsTitle}</div>
      <div class="playlist-recommendations-body">${renderPlaylistRecommendationsBody(playlist.id)}</div>
    </section>
  `
}

function renderPlaylistRecommendationsBody(playlistId) {
  const recommendationState = state.recommendations.get(Number(playlistId))
  if (!recommendationState || recommendationState.status === 'idle' || recommendationState.status === 'loading') {
    if (renderRuntime.recommendationGlobalError) {
      return `<div class="playlist-recommendations-placeholder">${escapeHtml(renderRuntime.recommendationGlobalError)}</div>`
    }
    return `<div class="playlist-recommendations-placeholder">${TEXT.recommendationsLoading}</div>`
  }

  if (recommendationState.status === 'error') {
    return `<div class="playlist-recommendations-placeholder">${escapeHtml(recommendationState.errorMessage || TEXT.recommendationsFailed)}</div>`
  }

  if (!recommendationState.tracks.length) {
    return `<div class="playlist-recommendations-placeholder">${TEXT.recommendationsEmpty}</div>`
  }

  return recommendationState.tracks.map((track) => renderRecommendationRow(playlistId, track, recommendationState)).join('')
}

function renderRecommendationRow(playlistId, track, recommendationState) {
  const adding = recommendationState.addingTrackIds.has(track.id)
  const isPlaying = state.queueMode === 'recommendation'
    && Number(state.queuePlaylistId || 0) === Number(playlistId)
    && Number(state.currentTrackId || 0) === Number(track.id)
  const buttonText = adding ? '...' : '+'
  const buttonTitle = TEXT.addToPlaylist
  const artists = track.artists.join('\u3001') || '\u672a\u77e5\u827a\u4eba'
  const tierMark = renderTrackTierMark(track.id)
  const trackLabel = `${track.name} / ${artists}`

  return `
    <div
      class="recommendation-row"
      data-recommendation-row="1"
      data-playlist-id="${playlistId}"
      data-track-id="${track.id}"
    >
      <button
        class="recommendation-play-btn${isPlaying ? ' is-playing' : ''}"
        type="button"
        data-play-recommend-track="1"
        data-playlist-id="${playlistId}"
        data-track-id="${track.id}"
      >${tierMark}<span class="recommendation-text" title="${escapeHtml(trackLabel)}">${escapeHtml(trackLabel)}</span></button>
      <button
        class="recommendation-add-btn"
        type="button"
        data-add-recommend-track="1"
        data-playlist-id="${playlistId}"
        data-track-id="${track.id}"
        title="${escapeHtml(buttonTitle)}"
        ${adding ? 'disabled' : ''}
      >${escapeHtml(buttonText)}</button>
    </div>
  `
}

function primeVisibleArtistPlaylists() {
  if (state.activeTab !== 'artists') {
    return
  }

  if (!appBridge || typeof appBridge.getArtistSongs !== 'function') {
    return
  }

  for (const playlistId of renderRuntime.renderedPlaylistIds) {
    queueArtistPlaylistHydration(playlistId)
  }
}

function buildArtistResolveContext(artistKey) {
  const entry = state.artistPlaylistEntriesByKey.get(artistKey)
  if (!entry?.trackMap?.size) {
    return null
  }

  const trackStats = getArtistTrackStats(entry).sort(compareArtistTracks)
  const trackNames = []
  const albumNames = []
  const seenTrackNames = new Set()
  const seenAlbumNames = new Set()

  for (const track of trackStats) {
    const normalizedTrackName = normalizeQuery(track?.name || '')
    if (normalizedTrackName && !seenTrackNames.has(normalizedTrackName) && trackNames.length < 6) {
      seenTrackNames.add(normalizedTrackName)
      trackNames.push(String(track.name || '').trim())
    }

    const normalizedAlbumName = normalizeQuery(track?.album || '')
    if (normalizedAlbumName && !seenAlbumNames.has(normalizedAlbumName) && albumNames.length < 6) {
      seenAlbumNames.add(normalizedAlbumName)
      albumNames.push(String(track.album || '').trim())
    }

    if (trackNames.length >= 6 && albumNames.length >= 6) {
      break
    }
  }

  if (!trackNames.length && !albumNames.length) {
    return null
  }

  return { trackNames, albumNames }
}

function resolveArtistHydrationRef(playlist, remoteState = null) {
  const artistKey = String(playlist?.artistKey || '')
  const artistId = Number(playlist?.artistId || remoteState?.artistId || 0)
  if (artistId > 0) {
    return {
      artistId,
      artistRef: artistId,
      resolveContext: null,
    }
  }

  const artistName = String(playlist?.artistName || playlist?.name || '').trim()
  return {
    artistId: 0,
    artistRef: artistName,
    resolveContext: buildArtistResolveContext(artistKey),
  }
}

function queueArtistPlaylistHydration(playlistId, options = {}) {
  if (!canUseNeteaseFeatures()) {
    return
  }

  const playlist = getPlaylistById(playlistId)
  const includeCollapsed = options.includeCollapsed === true
  const force = options.force === true
  const silent = options.silent === true
  if (!playlist?.isArtist || (!includeCollapsed && isPlaylistCollapsed(playlist))) {
    return
  }

  if (silent && shouldDeferBackgroundWorkForInteraction()) {
    return
  }

  const artistKey = playlist.artistKey || ''
  const remoteState = state.artistRemoteTracksByKey.get(artistKey)
  const artistRequest = resolveArtistHydrationRef(playlist, remoteState)
  const expanded = isArtistPlaylistExpanded(artistKey)
  const requestedMaxCount = expanded ? 0 : ARTIST_SUMMARY_TRACK_COUNT_MAX
  if (!artistKey || !artistRequest.artistRef) {
    return
  }

  if (!expanded && !force && Number(artistRequest.artistId || 0) <= 0) {
    return
  }

  const currentTrackCount = Array.isArray(remoteState?.tracks) ? remoteState.tracks.length : 0
  const isCovered = expanded
    ? Boolean(remoteState?.complete)
    : currentTrackCount >= ARTIST_SUMMARY_TRACK_COUNT_MAX
  const isAlreadyQueued = renderRuntime.artistHydrationQueue.includes(artistKey)
  const isAlreadyLoading = Boolean(remoteState?.loading)
    && (expanded ? remoteState?.requestedAll === true : Number(remoteState?.requestedMaxCount || 0) >= ARTIST_SUMMARY_TRACK_COUNT_MAX)
  const hasMatchingError = Boolean(remoteState?.error)
    && (expanded ? remoteState?.requestedAll === true : Number(remoteState?.requestedMaxCount || 0) >= ARTIST_SUMMARY_TRACK_COUNT_MAX)
  if (!force && (isCovered || isAlreadyQueued || isAlreadyLoading || hasMatchingError)) {
    return
  }

  state.artistRemoteTracksByKey.set(artistKey, {
    ...(remoteState || {}),
    artistId: artistRequest.artistId,
    loading: true,
    requestedAll: expanded,
    requestedMaxCount,
  })
  refreshArtistPlaylistByKey(artistKey)

  renderRuntime.artistHydrationQueue.push(artistKey)
  processArtistHydrationQueue()
}

function processArtistHydrationQueue() {
  while (
    renderRuntime.artistHydrationInFlight < ARTIST_TRACK_HYDRATION_CONCURRENCY
    && renderRuntime.artistHydrationQueue.length
  ) {
    const artistKey = renderRuntime.artistHydrationQueue.shift()
    const sessionId = renderRuntime.artistHydrationSessionId
    renderRuntime.artistHydrationInFlight += 1

    void hydrateArtistPlaylistTracks(artistKey, sessionId).finally(() => {
      if (sessionId !== renderRuntime.artistHydrationSessionId) {
        return
      }

      renderRuntime.artistHydrationInFlight = Math.max(0, renderRuntime.artistHydrationInFlight - 1)
      processArtistHydrationQueue()
      flushPendingArtistHydrationRerender()
    })
  }
}

function queuePendingArtistHydrationRerender() {
  if (state.activeTab !== 'artists') {
    return
  }

  renderRuntime.artistHydrationRerenderPending = true
}

function flushPendingArtistHydrationRerender() {
  if (!renderRuntime.artistHydrationRerenderPending) {
    return
  }

  if (state.activeTab !== 'artists') {
    renderRuntime.artistHydrationRerenderPending = false
    return
  }

  if (renderRuntime.artistHydrationQueue.length || renderRuntime.artistHydrationInFlight > 0) {
    return
  }

  renderRuntime.artistHydrationRerenderPending = false
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

async function hydrateArtistPlaylistTracks(artistKey, sessionId) {
  if (sessionId !== renderRuntime.artistHydrationSessionId) {
    return
  }

  const playlist = state.artistPlaylists.find((item) => item.artistKey === artistKey) || null
  const previousState = state.artistRemoteTracksByKey.get(artistKey) || {}
  const artistRequest = resolveArtistHydrationRef(playlist, previousState)
  const expanded = isArtistPlaylistExpanded(artistKey)
  const requestedMaxCount = expanded ? 0 : ARTIST_SUMMARY_TRACK_COUNT_MAX
  if (!playlist || !artistRequest.artistRef) {
    return
  }

  const result = await appBridge.getArtistSongs(artistRequest.artistRef, requestedMaxCount, {
    resolveContext: artistRequest.resolveContext || null,
  })
  if (sessionId !== renderRuntime.artistHydrationSessionId) {
    return
  }

  if (!state.artistPlaylistEntriesByKey.has(artistKey)) {
    return
  }

  const resolvedArtistId = Number(result?.artistId || artistRequest.artistId || previousState?.artistId || 0)
  const shouldRerenderImmediately = state.activeTab === 'artists' && expanded

  if (!result?.ok) {
    state.artistRemoteTracksByKey.set(artistKey, {
      ...previousState,
      artistId: resolvedArtistId,
      loading: false,
      error: result?.error || TEXT.goToArtistPlaylistFailed,
      requestedAll: expanded,
      requestedMaxCount,
    })
    refreshArtistPlaylistByKey(artistKey, { rerender: shouldRerenderImmediately })
    if (!shouldRerenderImmediately) {
      queuePendingArtistHydrationRerender()
    }
    return
  }

  state.artistRemoteTracksByKey.set(artistKey, {
    ...previousState,
    artistId: resolvedArtistId,
    loading: false,
    error: '',
    requestedAll: expanded,
    requestedMaxCount,
    complete: requestedMaxCount <= 0
      || (requestedMaxCount > 0 && (result.tracks || []).length < requestedMaxCount),
    tracks: (result.tracks || []).map((track, index) => normalizePlaylistTrack(track, index)),
  })
  refreshArtistPlaylistByKey(artistKey, { rerender: shouldRerenderImmediately })
  if (!shouldRerenderImmediately) {
    queuePendingArtistHydrationRerender()
  }
}

function primeVisibleRecommendations() {
  if (!state.settings.showPlaylistRecommendations) {
    renderRuntime.recommendationPrimePending = false
    return
  }

  if (shouldDeferBackgroundWorkForInteraction()) {
    renderRuntime.recommendationPrimePending = true
    scheduleDeferredPlaybackWorkFlush()
    return
  }

  renderRuntime.recommendationPrimePending = false
  for (const playlistId of renderRuntime.renderedPlaylistIds) {
    queuePlaylistRecommendationLoad(playlistId)
  }
}

function queuePlaylistRecommendationLoad(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!playlist || !playlist.tracks.length || isPlaylistCollapsed(playlist)) {
    return
  }

  const currentState = ensureRecommendationState(playlistId)
  if (renderRuntime.recommendationGlobalError) {
    currentState.status = 'error'
    currentState.tracks = []
    currentState.poolTracks = []
    currentState.errorMessage = renderRuntime.recommendationGlobalError
    updatePlaylistRecommendationNodes(playlistId)
    return
  }

  if (currentState.status === 'loading' || currentState.status === 'ready' || currentState.status === 'error') {
    return
  }

  currentState.status = 'loading'
  currentState.errorMessage = ''
  updatePlaylistRecommendationNodes(playlistId)

  if (!renderRuntime.recommendationQueue.includes(playlistId)) {
    renderRuntime.recommendationQueue.push(playlistId)
  }
  processRecommendationQueue()
}

function resetRecommendationRuntime() {
  renderRuntime.recommendationSessionId += 1
  renderRuntime.recommendationGlobalError = ''
  renderRuntime.recommendationQueue = []
  renderRuntime.recommendationInFlight = 0
  state.recommendations = new Map()
}

function applyRecommendationGlobalError(message) {
  renderRuntime.recommendationGlobalError = message
  renderRuntime.recommendationQueue = []
  renderRuntime.recommendationInFlight = 0

  for (const playlist of state.visiblePlaylists) {
    if (!playlist.hydrated || playlist.tracksError || !playlist.tracks.length) {
      continue
    }

    const recommendationState = ensureRecommendationState(playlist.id)
    recommendationState.status = 'error'
    recommendationState.tracks = []
    recommendationState.poolTracks = []
    recommendationState.errorMessage = message
    updatePlaylistRecommendationNodes(playlist.id)
  }
}

function ensureRecommendationState(playlistId) {
  const normalizedId = Number(playlistId)
  if (!state.recommendations.has(normalizedId)) {
    state.recommendations.set(normalizedId, {
      status: 'idle',
      tracks: [],
      poolTracks: [],
      errorMessage: '',
      addingTrackIds: new Set(),
    })
  }
  return state.recommendations.get(normalizedId)
}

function refreshAllRecommendationTracks() {
  for (const [playlistId, recommendationState] of state.recommendations.entries()) {
    if (recommendationState.status !== 'ready') {
      continue
    }

    refreshRecommendationTracks(playlistId, recommendationState)
  }
}

function refreshRecommendationTracks(playlistId, recommendationState = ensureRecommendationState(playlistId)) {
  const playlist = getPlaylistById(playlistId)
  recommendationState.tracks = pickVisibleRecommendationTracks(playlist, recommendationState.poolTracks)
  syncRecommendationQueueWithVisibleTracks(playlistId, recommendationState.tracks)
  // 星图上这张歌单的卫星跟着换
  scheduleGalaxyRefresh()
}

function pickVisibleRecommendationTracks(playlist, poolTracks) {
  const existingIds = new Set((playlist?.tracks || []).map((track) => track.id))
  return (poolTracks || [])
    .filter((track) => track.id > 0 && !existingIds.has(track.id))
    .slice(0, RECOMMENDATION_COUNT)
}

function syncRecommendationQueueWithVisibleTracks(playlistId, tracks) {
  if (state.queueMode !== 'recommendation' || Number(state.queuePlaylistId || 0) !== Number(playlistId)) {
    return
  }

  const currentTrackId = Number(state.currentTrackId || 0)
  if (!currentTrackId) {
    return
  }

  const nextIndex = tracks.findIndex((track) => track.id === currentTrackId)
  if (nextIndex === -1) {
    return
  }

  state.queue = tracks
  state.queueIndex = nextIndex
  scheduleRemotePlaybackPublish({ includeQueue: true })
}

function processRecommendationQueue() {
  while (renderRuntime.recommendationInFlight < RECOMMENDATION_CONCURRENCY && renderRuntime.recommendationQueue.length) {
    const playlistId = renderRuntime.recommendationQueue.shift()
    const sessionId = renderRuntime.recommendationSessionId
    renderRuntime.recommendationInFlight += 1
    void fetchPlaylistRecommendations(playlistId, sessionId).finally(() => {
      if (sessionId !== renderRuntime.recommendationSessionId) {
        return
      }
      renderRuntime.recommendationInFlight = Math.max(0, renderRuntime.recommendationInFlight - 1)
      processRecommendationQueue()
    })
  }
}

async function fetchPlaylistRecommendations(playlistId, sessionId) {
  if (sessionId !== renderRuntime.recommendationSessionId) {
    return
  }

  const playlist = getPlaylistById(playlistId)
  const recommendationState = ensureRecommendationState(playlistId)
  if (!playlist || !playlist.tracks.length) {
    recommendationState.status = 'empty'
    recommendationState.tracks = []
    recommendationState.poolTracks = []
    recommendationState.errorMessage = ''
    updatePlaylistRecommendationNodes(playlistId)
    return
  }

  const seedTrackIds = pickPlaylistRecommendationSeedTrackIds(playlist)
  if (!seedTrackIds.length) {
    recommendationState.status = 'empty'
    recommendationState.tracks = []
    recommendationState.poolTracks = []
    recommendationState.errorMessage = ''
    updatePlaylistRecommendationNodes(playlistId)
    return
  }

  const result = await appBridge.getPlaylistRecommendations(playlistId, seedTrackIds, RECOMMENDATION_FETCH_COUNT)
  if (sessionId !== renderRuntime.recommendationSessionId) {
    return
  }

  if (!result.ok) {
    if (Number(result.code || 0) === 301) {
      applyRecommendationGlobalError(result.error || TEXT.recommendationsFailed)
      return
    }

    recommendationState.status = 'error'
    recommendationState.tracks = []
    recommendationState.poolTracks = []
    recommendationState.errorMessage = result.error || TEXT.recommendationsFailed
    updatePlaylistRecommendationNodes(playlistId)
    return
  }

  recommendationState.status = 'ready'
  recommendationState.errorMessage = ''
  recommendationState.poolTracks = (result.tracks || [])
    .filter((track) => track.id > 0)
    .map((track) => ({
      ...track,
      _recommendationScore: scoreTrackAgainstPlaylist(track, playlist),
    }))
    .sort((left, right) => right._recommendationScore - left._recommendationScore || left.id - right.id)
  refreshRecommendationTracks(playlistId, recommendationState)
  updatePlaylistRecommendationNodes(playlistId)
}

function updatePlaylistRecommendationNodes(playlistId) {
  const sections = refs.wallColumns.querySelectorAll(`.playlist-recommendations[data-playlist-id="${playlistId}"] .playlist-recommendations-body`)
  if (!sections.length) {
    return
  }

  const html = renderPlaylistRecommendationsBody(playlistId)
  sections.forEach((section) => {
    section.innerHTML = html
  })
}

function updatePlaylistRecommendationNodesForVisible() {
  const playlistIds = [...new Set(Array.from(refs.wallColumns.querySelectorAll('.playlist-recommendations[data-playlist-id]'))
    .map((section) => Number(section.getAttribute('data-playlist-id')))
    .filter((playlistId) => playlistId > 0))]

  for (const playlistId of playlistIds) {
    updatePlaylistRecommendationNodes(playlistId)
  }
}

async function addRecommendedTrackToPlaylist(playlistId, trackId) {
  const playlist = getPlaylistById(playlistId)
  const recommendationState = ensureRecommendationState(playlistId)
  const track = recommendationState.tracks.find((item) => item.id === Number(trackId))

  if (!playlist || !track || recommendationState.addingTrackIds.has(track.id)) {
    return
  }

  recommendationState.addingTrackIds.add(track.id)
  updatePlaylistRecommendationNodes(playlistId)

  const result = await appBridge.addTrackToPlaylist(playlistId, track)
  recommendationState.addingTrackIds.delete(track.id)

  if (!result.ok) {
    updatePlaylistRecommendationNodes(playlistId)
    showToast(result.error || TEXT.addToPlaylistFailed, 'error')
    return
  }

  const nextPlaylist = normalizePlaylist({
    ...playlist,
    _normalized: false,
    trackCount: Math.max(playlist.trackCount, playlist.tracks.length) + 1,
    tracks: [...playlist.tracks, { ...track, position: playlist.tracks.length + 1 }],
  })
  const nextPlaylists = state.playlists.map((item) => item.id === playlist.id ? nextPlaylist : item)
  setPlaylists(sortWallPlaylists(nextPlaylists))
  syncQueueWithPlaylists()
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(TEXT.addToPlaylistDone)
}

async function subscribeExplorePlaylistFromCard(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!playlist || !playlist.isExplore) {
    return
  }

  if (isExplorePlaylistSubscribed(playlist) || isExplorePlaylistSubscribing(playlist)) {
    return
  }

  renderRuntime.subscribingPlaylistIds.add(playlist.id)
  renderWallViewport({ force: true })

  const result = await appBridge.subscribePlaylist(buildLibraryPlaylistFromExplore(playlist))
  renderRuntime.subscribingPlaylistIds.delete(playlist.id)

  if (!result?.ok) {
    renderWallViewport({ force: true })
    showToast(result?.error || TEXT.subscribePlaylistFailed, 'error')
    return
  }

  const nextPlaylist = normalizePlaylist(result.playlist || buildLibraryPlaylistFromExplore(playlist))
  setPlaylists(sortWallPlaylists(upsertPlaylistIntoLibrary(state.playlists, nextPlaylist)))
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(TEXT.subscribePlaylistDone)
}

function clonePlaylistSnapshot(playlist) {
  if (!playlist) {
    return null
  }

  return {
    id: Number(playlist.id || 0),
    sourcePlaylistId: Number(playlist.sourcePlaylistId || playlist.id || 0),
    name: playlist.name || '',
    trackCount: Math.max(Number(playlist.trackCount || 0), playlist.tracks?.length || 0),
    coverUrl: playlist.coverUrl || '',
    specialType: Number(playlist.specialType || 0),
    creatorId: Number(playlist.creatorId || 0),
    creatorName: playlist.creatorName || '',
    subscribed: true,
    playCount: Number(playlist.playCount || 0),
    copywriter: playlist.copywriter || '',
    exploreSourceLabel: playlist.exploreSourceLabel || '',
    isExplore: Boolean(playlist.isExplore),
    isArtist: Boolean(playlist.isArtist),
    artistKey: playlist.artistKey || '',
    artistId: Number(playlist.artistId || 0),
    artistName: playlist.artistName || playlist.name || '',
    artistImportance: Number(playlist.artistImportance || 0),
    artistSourcePlaylistCount: Number(playlist.artistSourcePlaylistCount || 0),
    artistOccurrenceCount: Number(playlist.artistOccurrenceCount || 0),
    tracksError: playlist.tracksError || '',
    hydrated: Boolean(playlist.hydrated),
    hydrating: Boolean(playlist.hydrating),
    tracks: (playlist.tracks || []).map((track, index) => ({
      id: Number(track.id || 0),
      position: Number(track.position || index + 1),
      name: track.name || '',
      artists: Array.isArray(track.artists) ? track.artists.slice() : [],
      artistEntries: normalizeTrackArtistEntries(track.artistEntries, track.artists || []).map((artist) => ({
        id: Number(artist.id || 0),
        name: artist.name,
      })),
      album: track.album || '',
      albumId: Number(track.albumId || 0),
      albumCoverUrl: track.albumCoverUrl || '',
      durationMs: Number(track.durationMs || 0),
    })),
  }
}

function buildPlaylistUndoAnchor(buttonRect) {
  if (!buttonRect) {
    return {
      preferredLeft: Math.max(12, window.innerWidth - 248),
      referenceLeft: Math.max(12, window.innerWidth - 248),
      top: 16,
    }
  }

  return {
    preferredLeft: Math.round(buttonRect.right + 12),
    referenceLeft: Math.round(buttonRect.left),
    top: Math.round(buttonRect.top - 6),
  }
}

function clearPlaylistUndoTimer() {
  window.clearTimeout(renderRuntime.playlistUndoTimer)
  renderRuntime.playlistUndoTimer = 0
}

function schedulePlaylistUndoDismiss() {
  clearPlaylistUndoTimer()
  renderRuntime.playlistUndoTimer = window.setTimeout(() => {
    dismissPlaylistUndoNotice()
  }, PLAYLIST_UNDO_NOTICE_MS)
}

function dismissPlaylistUndoNotice() {
  clearPlaylistUndoTimer()
  renderRuntime.playlistUndoNotice = null
  renderPlaylistUndoNotice()
}

function renderPlaylistUndoNotice() {
  if (!refs.playlistUndoLayer) {
    return
  }

  refs.playlistUndoLayer.replaceChildren()
  const noticeState = renderRuntime.playlistUndoNotice
  if (!noticeState?.playlist) {
    return
  }

  const notice = document.createElement('div')
  notice.className = `playlist-undo-notice${noticeState.restoring ? ' is-busy' : ''}`
  notice.innerHTML = `
    <button
      class="playlist-undo-notice__close"
      type="button"
      data-close-playlist-undo
      aria-label="${escapeHtml(TEXT.close)}"
      title="${escapeHtml(TEXT.close)}"
      ${noticeState.restoring ? 'disabled' : ''}
    >&times;</button>
    <div class="playlist-undo-notice__title">${escapeHtml(TEXT.playlistUndoPrompt)}</div>
    <div class="playlist-undo-notice__actions">
      <button
        class="playlist-undo-notice__action"
        type="button"
        data-undo-remove-playlist
        ${noticeState.restoring ? 'disabled' : ''}
      >${escapeHtml(noticeState.restoring ? TEXT.restoreSubscribedPlaylistBusy : TEXT.restoreSubscribedPlaylist)}</button>
    </div>
  `
  refs.playlistUndoLayer.appendChild(notice)

  const rect = notice.getBoundingClientRect()
  const width = Math.max(220, Math.round(rect.width || 0))
  const height = Math.max(96, Math.round(rect.height || 0))
  const anchor = noticeState.anchor || buildPlaylistUndoAnchor(null)
  let left = anchor.preferredLeft
  if (left + width > window.innerWidth - 8) {
    left = anchor.referenceLeft - width - 12
  }
  left = clamp(left, 8, Math.max(8, window.innerWidth - width - 8))
  const top = clamp(anchor.top, 8, Math.max(8, window.innerHeight - height - 8))

  notice.style.left = `${Math.round(left)}px`
  notice.style.top = `${Math.round(top)}px`
}

async function restoreRemovedSubscribedPlaylist() {
  const noticeState = renderRuntime.playlistUndoNotice
  if (!noticeState?.playlist || noticeState.restoring) {
    return
  }

  if (!appBridge || typeof appBridge.restoreSubscribedPlaylist !== 'function') {
    showToast(TEXT.restoreSubscribedPlaylistFailed, 'error')
    return
  }

  clearPlaylistUndoTimer()
  noticeState.restoring = true
  renderPlaylistUndoNotice()

  const playlistSnapshot = clonePlaylistSnapshot(noticeState.playlist)
  const result = await appBridge.restoreSubscribedPlaylist(playlistSnapshot)
  if (!result?.ok) {
    noticeState.restoring = false
    renderRuntime.playlistUndoNotice = noticeState
    renderPlaylistUndoNotice()
    schedulePlaylistUndoDismiss()
    showToast(result?.error || TEXT.restoreSubscribedPlaylistFailed, 'error')
    return
  }

  dismissPlaylistUndoNotice()
  setPlaylists(sortWallPlaylists(upsertPlaylistIntoLibrary(state.playlists, playlistSnapshot)))
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

function handleSubscribedPlaylistRemovalFailed(payload) {
  const playlistSnapshot = payload?.playlist ? clonePlaylistSnapshot(payload.playlist) : null
  if (playlistSnapshot?.id) {
    if (Number(renderRuntime.playlistUndoNotice?.playlist?.id || 0) === Number(playlistSnapshot.id)) {
      dismissPlaylistUndoNotice()
    }

    setPlaylists(sortWallPlaylists(upsertPlaylistIntoLibrary(state.playlists, playlistSnapshot)))
    if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
      syncQueueWithPlaylists()
    }
    renderTabs()
    renderHeader()
    renderPlayer()
    applyFilters({ syncAll: true })
  }

  showToast(payload?.error || TEXT.removeSubscribedPlaylistFailed, 'error')
}

async function removeSubscribedPlaylistFromCard(playlistId, buttonRect) {
  const normalizedPlaylistId = Number(playlistId || 0)
  const playlist = getPlaylistById(normalizedPlaylistId)

  if (!canRemoveSubscribedPlaylist(playlist) || isSubscribedPlaylistRemoving(playlist)) {
    return
  }

  const activeUndoPlaylistId = Number(renderRuntime.playlistUndoNotice?.playlist?.id || 0)
  if (activeUndoPlaylistId > 0 && activeUndoPlaylistId !== normalizedPlaylistId) {
    showToast(TEXT.playlistUndoPending, 'error')
    return
  }

  if (!appBridge || typeof appBridge.removeSubscribedPlaylist !== 'function') {
    showToast(TEXT.removeSubscribedPlaylistFailed, 'error')
    return
  }

  renderRuntime.playlistRemovalPendingIds.add(normalizedPlaylistId)
  renderWallViewport({ force: true })

  const playlistSnapshot = clonePlaylistSnapshot(playlist)
  const result = await appBridge.removeSubscribedPlaylist(playlistSnapshot)
  renderRuntime.playlistRemovalPendingIds.delete(normalizedPlaylistId)

  if (!result?.ok) {
    renderWallViewport({ force: true })
    showToast(result?.error || TEXT.removeSubscribedPlaylistFailed, 'error')
    return
  }

  setPlaylists(sortWallPlaylists(
    state.playlists.filter((item) => Number(item.id || 0) !== normalizedPlaylistId)
  ))
  if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })

  renderRuntime.playlistUndoNotice = {
    playlist: playlistSnapshot,
    anchor: buildPlaylistUndoAnchor(buttonRect),
    restoring: false,
  }
  renderPlaylistUndoNotice()
  schedulePlaylistUndoDismiss()
}

function handlePlaylistUndoLayerClick(event) {
  const target = event.target instanceof Element ? event.target : null
  const undoButton = target ? target.closest('[data-undo-remove-playlist]') : null
  if (undoButton) {
    void restoreRemovedSubscribedPlaylist()
    return
  }

  const closeButton = target ? target.closest('[data-close-playlist-undo]') : null
  if (closeButton) {
    dismissPlaylistUndoNotice()
  }
}

function handleWallClick(event) {
  if (event instanceof MouseEvent && event.button !== 0) {
    return
  }

  closeContextMenu()
  hideAlbumHoverPreview()
  const target = event.target instanceof Element ? event.target : null
  const draggedTrackRow = target?.closest('.track-row[data-play-track]')
  if (draggedTrackRow && consumeSuppressedTrackPointerDragClick(draggedTrackRow)) {
    return
  }
  const removePlaylistButton = target ? target.closest('[data-remove-subscribed-playlist]') : null
  if (removePlaylistButton) {
    void removeSubscribedPlaylistFromCard(
      Number(removePlaylistButton.getAttribute('data-remove-subscribed-playlist')),
      removePlaylistButton.getBoundingClientRect()
    )
    return
  }
  const subscribeButton = target ? target.closest('[data-subscribe-playlist]') : null
  if (subscribeButton) {
    void subscribeExplorePlaylistFromCard(Number(subscribeButton.getAttribute('data-subscribe-playlist')))
    return
  }
  const editOwnedPlaylistButton = target ? target.closest('[data-open-owned-playlist-editor]') : null
  if (editOwnedPlaylistButton) {
    void openPlaylistEditorForOwnedPlaylist(Number(editOwnedPlaylistButton.getAttribute('data-open-owned-playlist-editor')))
    return
  }
  const openSpotifyPlaylistButton = target ? target.closest('[data-open-spotify-playlist]') : null
  if (openSpotifyPlaylistButton) {
    void openSpotifyPlaylistFromCard(Number(openSpotifyPlaylistButton.getAttribute('data-open-spotify-playlist')))
    return
  }
  const openConcertDetailButton = target ? target.closest('[data-open-concert-detail]') : null
  if (openConcertDetailButton) {
    void openConcertDetailFromCard(Number(openConcertDetailButton.getAttribute('data-open-concert-detail')))
    return
  }
  const artistExpansionButton = target ? target.closest('[data-toggle-artist-track-expansion]') : null
  if (artistExpansionButton) {
    toggleArtistTrackExpansion(Number(artistExpansionButton.getAttribute('data-toggle-artist-track-expansion')))
    return
  }
  const collapseButton = target ? target.closest('[data-toggle-playlist-collapse]') : null
  if (collapseButton) {
    const playlistId = Number(collapseButton.getAttribute('data-toggle-playlist-collapse'))
    if (consumeSuppressedPlaylistCollapseClick(playlistId)) {
      return
    }

    togglePlaylistCollapsed(playlistId)
    return
  }
  if (target?.closest('[data-drag-track]')) {
    return
  }
  const addButton = target ? target.closest('[data-add-recommend-track]') : null
  if (addButton) {
    clearTrackSelection()
    addRecommendedTrackToPlaylist(
      Number(addButton.getAttribute('data-playlist-id')),
      Number(addButton.getAttribute('data-track-id'))
    )
    return
  }
  const recommendationRow = target ? target.closest('[data-play-recommend-track]') : null
  if (recommendationRow) {
    clearTrackSelection()
    playRecommendedTrack(
      Number(recommendationRow.getAttribute('data-playlist-id')),
      Number(recommendationRow.getAttribute('data-track-id'))
    )
    return
  }
  const row = target ? target.closest('[data-play-track]') : null
  if (!row) {
    clearTrackSelection()
    return
  }

  if (handleTrackSelectionClick(event, row)) {
    return
  }

  const rowInfo = getTrackRowSelectionInfo(row)
  if (rowInfo) {
    renderRuntime.trackRangeAnchorKey = rowInfo.key
  }
  clearTrackSelection()
  playFromPlaylist(Number(row.dataset.playlistId), Number(row.dataset.trackId))
}

function handleWallContextMenu(event) {
  hideAlbumHoverPreview()
  const target = event.target instanceof Element ? event.target : null
  const context = resolveTrackContextMenuState(target)

  if (!context) {
    closeContextMenu()
    return
  }

  event.preventDefault()
  renderRuntime.contextMenuTrack = context
  openContextMenu(event.clientX, event.clientY)
}

function openContextMenu(clientX, clientY) {
  renderContextMenu()
  renderRuntime.contextMenuOpenedAt = Date.now()
  refs.contextMenu.classList.remove('hidden', 'context-menu--submenu-left')
  refs.contextMenu.style.left = '0px'
  refs.contextMenu.style.top = '0px'

  const viewportPadding = 8
  const menuWidth = refs.contextMenu.offsetWidth || 224
  const menuHeight = refs.contextMenu.offsetHeight || 52
  const left = clamp(
    clientX,
    viewportPadding,
    Math.max(viewportPadding, window.innerWidth - menuWidth - viewportPadding)
  )
  const top = clamp(
    clientY,
    viewportPadding,
    Math.max(viewportPadding, window.innerHeight - menuHeight - viewportPadding)
  )
  refs.contextMenu.style.left = `${left}px`
  refs.contextMenu.style.top = `${top}px`

  const submenuEntries = [...refs.contextMenu.querySelectorAll('.context-menu-group')]
    .map((group) => ({
      group,
      submenu: group.querySelector('.context-menu-submenu'),
    }))
    .filter(({ group, submenu }) => group instanceof HTMLElement && submenu instanceof HTMLElement)
  if (!submenuEntries.length) {
    return
  }

  const submenuWidth = submenuEntries.reduce(
    (maxWidth, entry) => Math.max(maxWidth, entry.submenu.offsetWidth || 180),
    180
  )
  const spaceRight = window.innerWidth - (left + menuWidth) - viewportPadding
  const spaceLeft = left - viewportPadding
  if (spaceRight < submenuWidth && spaceLeft > spaceRight) {
    refs.contextMenu.classList.add('context-menu--submenu-left')
  }

  for (const entry of submenuEntries) {
    const submenuHeight = entry.submenu.offsetHeight || Math.min(480, entry.submenu.scrollHeight + 8)
    const submenuTop = clamp(
      top + entry.group.offsetTop,
      viewportPadding,
      Math.max(viewportPadding, window.innerHeight - submenuHeight - viewportPadding)
    ) - top - entry.group.offsetTop
    entry.submenu.style.setProperty('--context-menu-submenu-top', `${submenuTop}px`)
  }
}

function closeContextMenu() {
  renderRuntime.contextMenuTrack = null
  renderRuntime.contextMenuOpenedAt = 0
  refs.contextMenu.classList.add('hidden')
  refs.contextMenu.classList.remove('context-menu--submenu-left')
  refs.contextMenu.replaceChildren()
  scheduleDeferredPlaybackWorkFlush()
}

function shouldKeepContextMenuOpenOnScroll() {
  return !refs.contextMenu.classList.contains('hidden')
    && (Date.now() - Number(renderRuntime.contextMenuOpenedAt || 0)) < CONTEXT_MENU_SCROLL_GUARD_MS
}

function createContextMenuButton(item) {
  const button = document.createElement('button')
  button.className = 'context-menu-item'
  button.type = 'button'

  if (item.className) {
    button.classList.add(item.className)
  }
  if (item.id) {
    button.id = item.id
  }
  if (item.action) {
    button.dataset.contextAction = item.action
  }
  if (item.playlistId) {
    button.dataset.targetPlaylistId = String(item.playlistId)
  }
  if (item.artistPlaylistId) {
    button.dataset.targetArtistPlaylistId = String(item.artistPlaylistId)
  }
  if (item.artistKey) {
    button.dataset.artistKey = item.artistKey
  }
  if (item.artistId) {
    button.dataset.artistId = String(item.artistId)
  }
  if (item.seedTrackId) {
    button.dataset.seedTrackId = String(item.seedTrackId)
  }
  if (item.searchQuery) {
    button.dataset.searchQuery = item.searchQuery
  }
  if (item.disabled) {
    button.disabled = true
  }
  if (item.hint) {
    const label = document.createElement('span')
    label.className = 'context-menu-item__label'
    label.textContent = item.label

    const hint = document.createElement('span')
    hint.className = 'context-menu-item__hint'
    hint.textContent = item.hint

    button.append(label, hint)
  } else {
    button.textContent = item.label
  }

  return button
}

function renderContextMenu() {
  const context = renderRuntime.contextMenuTrack
  if (!context) {
    refs.contextMenu.replaceChildren()
    return
  }

  const items = buildContextMenuItems(context)
  const fragment = document.createDocumentFragment()

  for (const item of items) {
    if (item.type === 'divider') {
      const divider = document.createElement('div')
      divider.className = 'context-menu-divider'
      fragment.appendChild(divider)
      continue
    }

    if (item.type === 'submenu') {
      const group = document.createElement('div')
      group.className = 'context-menu-group'

      const trigger = createContextMenuButton({
        className: 'context-menu-item--submenu-trigger',
        hint: '>',
        label: item.label,
      })
      trigger.setAttribute('aria-haspopup', 'menu')

      const submenu = document.createElement('div')
      submenu.className = 'context-menu-submenu'

      for (const child of item.children) {
        submenu.appendChild(createContextMenuButton(child))
      }

      group.append(trigger, submenu)
      fragment.appendChild(group)
      continue
    }

    fragment.appendChild(createContextMenuButton(item))
  }

  refs.contextMenu.replaceChildren(fragment)
}

function buildContextMenuItems(context) {
  const pinToTopPlan = getContextMenuPinToTopPlan(context)
  const canSendToAi = canSendContextTrackToAi(context)
  const transferItems = (context.transferTargets || []).length
    ? context.transferTargets.map((target) => ({
      action: 'transfer-track',
      label: target.name,
      type: 'button',
      playlistId: target.id,
      disabled: target.disabled,
      hint: target.aiRecommended ? 'AI 推荐' : '',
    }))
    : [{
      action: 'transfer-track',
      label: TEXT.noMoveTarget,
      type: 'button',
      disabled: true,
    }]

  const items = []

  if (canOpenSpotifyTrack(context?.track)) {
    items.push({
      action: 'open-track-in-spotify',
      label: TEXT.spotifyOpenTrack,
      type: 'button',
    })
  }

  if (!canOpenSpotifyTrack(context?.track) || (context.transferTargets || []).length) {
    if (items.length) {
      items.push({ type: 'divider' })
    }

    items.push({
      children: transferItems,
      label: context.transferLabel || '\u52a0\u5165\u5230',
      type: 'submenu',
    })
  }

  if (canSendToAi || pinToTopPlan || context.canRemove) {
    if (items.length) {
      items.push({ type: 'divider' })
    }
    if (canSendToAi) {
      items.push({
        action: 'send-to-ai-similar-songs',
        id: 'context-send-to-ai-similar-songs-btn',
        label: TEXT.sendToAiSimilarSongs,
        type: 'button',
      })
    }
    if (pinToTopPlan) {
      items.push({
        action: 'pin-track-to-top',
        id: 'context-pin-track-btn',
        label: TEXT.pinToTop,
        type: 'button',
      })
    }
  }

  if (context.canRemove) {
    items.push({
      action: 'remove-track',
      id: 'context-remove-track-btn',
      label: TEXT.removeFromPlaylist,
      type: 'button',
    })
  }

  const artistTargets = (context.artistTargets || []).map((target) => ({
    action: 'go-to-artist-playlist',
    artistKey: target.key,
    artistPlaylistId: target.playlistId,
    disabled: target.disabled,
    label: target.name,
    type: 'button',
  }))
  const artistExploreTargets = (context.artistExploreTargets || []).map((target) => ({
    action: 'search-artist-community-playlists',
    artistId: target.artistId,
    artistKey: target.key,
    seedTrackId: target.seedTrackId,
    disabled: target.disabled,
    label: target.name,
    searchQuery: target.searchQuery,
    type: 'button',
  }))

  if (artistExploreTargets.length) {
    if (items.length) {
      items.push({ type: 'divider' })
    }
    if (artistExploreTargets.length === 1) {
      items.push({
        ...artistExploreTargets[0],
        id: 'context-search-artist-community-playlists-btn',
        label: TEXT.searchArtistCommunityPlaylists,
      })
    } else {
      items.push({
        children: artistExploreTargets,
        label: TEXT.searchArtistCommunityPlaylists,
        type: 'submenu',
      })
    }
  }

  if (artistTargets.length) {
    if (items.length) {
      items.push({ type: 'divider' })
    }
    if (artistTargets.length === 1) {
      items.push({
        ...artistTargets[0],
        label: TEXT.goToArtistPlaylist,
      })
    } else {
      items.push({
        children: artistTargets,
        label: TEXT.goToArtistPlaylist,
        type: 'submenu',
      })
    }
  }

  return items
}

function canSendContextTrackToAi(context) {
  const track = context?.track || null
  return Boolean(
    state.ai.enabled
    && canUseNeteaseFeatures()
    && !state.aiChat.busy
    && track
    && Number(track.id || 0) > 0
    && String(track?.sourcePlatform || '').trim() !== 'spotify'
  )
}

function buildAiSimilarSongsPrompt(track) {
  const artists = Array.isArray(track?.artists) ? track.artists.join(' / ') : ''
  const album = String(track?.album || '').trim()
  const parts = [track?.name || '', artists].filter(Boolean).join(' - ')
  const albumText = album ? `，专辑《${album}》` : ''
  return `以这首歌《${parts}》${albumText}为参考，结合我的听歌品味，推荐相似但不要重复的歌曲，并创建一张歌单。`
}

async function sendTrackToAiSimilarSongsFromContextMenu() {
  const context = renderRuntime.contextMenuTrack
  const track = context?.track || null
  closeContextMenu()

  if (!state.ai.enabled || !canUseNeteaseFeatures() || !track || Number(track.id || 0) <= 0) {
    showToast(TEXT.sendToAiSimilarSongsFailed, 'error')
    return
  }
  if (String(track?.sourcePlatform || '').trim() === 'spotify') {
    showToast(TEXT.sendToAiSimilarSongsFailed, 'error')
    return
  }

  openAiChatPanel()
  await sendAiMessage(buildAiSimilarSongsPrompt(track))
}

function getContextMenuPinToTopPlan(context) {
  const playlistId = Number(context?.playlistId || 0)
  const trackId = Number(context?.trackId || 0)
  const trackIds = (context?.tracks || [context?.track])
    .map((track) => Number(track?.id || 0))
    .filter((id) => id > 0)

  if (playlistId <= 0 || trackId <= 0 || !trackIds.length) {
    return null
  }

  return buildTrackMovePlan({
    sourcePlaylistId: playlistId,
    targetPlaylistId: playlistId,
    trackId,
    trackIds,
    targetIndex: 0,
  })
}

function resolveTrackContextMenuState(target) {
  if (!(target instanceof Element)) {
    return null
  }

  const recommendationRow = target.closest('.recommendation-row[data-playlist-id][data-track-id]')
  if (recommendationRow) {
    clearTrackSelection()
    return buildRecommendationContextMenuState(
      Number(recommendationRow.getAttribute('data-playlist-id')),
      Number(recommendationRow.getAttribute('data-track-id'))
    )
  }

  const row = target.closest('[data-play-track]')
  if (!row) {
    return null
  }

  const info = ensureTrackSelectionForContextRow(row)
  const playlistId = Number(info?.playlistId || row.getAttribute('data-playlist-id'))
  const trackId = Number(info?.trackId || row.getAttribute('data-track-id'))
  const playlist = getPlaylistById(playlistId)
  const tracks = getSelectedPlaylistTracks(playlistId)
  const track = tracks[0] || playlist?.tracks.find((item) => item.id === trackId)
  return buildPlaylistTrackContextMenuState(playlist, track, tracks, trackId)
}

function buildRecommendationContextMenuState(playlistId, trackId) {
  const playlist = getPlaylistById(playlistId)
  const recommendationState = ensureRecommendationState(playlistId)
  const track = recommendationState.tracks.find((item) => item.id === trackId)
    || recommendationState.poolTracks.find((item) => item.id === trackId)

  if (!playlist || !track) {
    return null
  }

  return {
    canRemove: false,
    artistExploreTargets: getArtistExploreContextTargets(track),
    artistTargets: getArtistContextTargets(track),
    keepSource: true,
    playlistId,
    sourceType: 'recommendation',
    track,
    trackId,
    transferLabel: '\u52a0\u5165\u5230',
    transferTargets: getRecommendedTransferTargets(track),
  }
}

function buildPlaylistTrackContextMenuState(playlist, track, selectedTracks = [], clickedTrackId = 0) {
  if (!playlist || !track) {
    return null
  }

  const playlistId = playlist.id
  const trackId = clickedTrackId || track.id
  const tracks = selectedTracks
  const keepSource = !isOwnedPlaylist(playlist) || isLikedPlaylist(playlist)
  const importedReadOnly = isImportedReadOnlyPlaylist(playlist)
  return {
    canRemove: isOwnedPlaylist(playlist) && !importedReadOnly,
    artistExploreTargets: tracks.length > 1 ? [] : getArtistExploreContextTargets(track),
    artistTargets: tracks.length > 1
      ? []
      : getArtistContextTargets(track, {
        excludeArtistKey: playlist.isArtist ? playlist.artistKey : '',
      }),
    keepSource,
    playlistId,
    sourceType: 'playlist',
    track,
    trackId,
    trackCount: Math.max(1, tracks.length),
    tracks: tracks.length ? tracks : [track],
    transferLabel: keepSource ? '\u52a0\u5165\u5230' : '\u79fb\u52a8\u5230',
    transferTargets: importedReadOnly
      ? []
      : getRecommendedTransferTargets(tracks.length ? tracks : [track], {
        excludePlaylistIds: [playlist.id],
      }),
  }
}

function getRecommendedTransferTargets(trackInput, options = {}) {
  const tracks = (Array.isArray(trackInput) ? trackInput : [trackInput])
    .filter((track) => track && Number(track.id) > 0)

  if (!tracks.length) {
    return []
  }

  if (tracks.some((track) => String(track?.sourcePlatform || '').trim() === 'spotify')) {
    return []
  }

  const excludedIds = new Set((options.excludePlaylistIds || []).map((id) => Number(id)).filter((id) => id > 0))
  const aiPlaylistIds = new Set(tracks
    .map((track) => Number(state.ai.playlistAssignments?.[String(track.id)] || 0))
    .filter((playlistId) => playlistId > 0))
  const aiRecommendedPlaylistId = aiPlaylistIds.size === 1 ? [...aiPlaylistIds][0] : 0
  const candidates = getOwnedPlaylists()
    .filter((playlist) => !excludedIds.has(playlist.id) && !playlist.tracksError)
    .map((playlist) => {
      const transferableTracks = tracks.filter((track) => !playlist.tracks.some((item) => item.id === track.id))
      const availableCount = transferableTracks.length
      const alreadyContains = availableCount === 0
      const scoreTracks = availableCount ? transferableTracks : tracks
      return {
        playlist,
        availableCount,
        alreadyContains,
        aiRecommended: !alreadyContains && playlist.id === aiRecommendedPlaylistId,
        score: alreadyContains
          ? -1
          : scoreTracks.reduce((sum, track) => sum + scoreTrackAgainstPlaylist(track, playlist), 0) / scoreTracks.length,
        fallbackScore: alreadyContains
          ? -1
          : scoreTracks.reduce((sum, track) => sum + scoreTrackAgainstPlaylist(
            { ...track, artists: [track.name, ...track.artists], album: '', albumId: 0 },
            { profile: { artistCounts: {}, albumCounts: {}, searchText: playlist.searchText } },
            { useIdf: false },
          ), 0) / scoreTracks.length,
      }
    })

  return candidates
    .sort((left, right) =>
      Number(right.aiRecommended) - Number(left.aiRecommended)
      || Number(right.alreadyContains) - Number(left.alreadyContains)
      || right.availableCount - left.availableCount
      || right.score - left.score
      || right.fallbackScore - left.fallbackScore
      || right.playlist.trackCount - left.playlist.trackCount
      || left.playlist.id - right.playlist.id)
    .map((entry) => ({
      id: entry.playlist.id,
      name: entry.playlist.name,
      disabled: entry.alreadyContains,
      aiRecommended: entry.aiRecommended,
    }))
}

function getArtistContextTargets(track, options = {}) {
  const excludeArtistKey = normalizeQuery(options.excludeArtistKey || '')
  return getTrackArtistEntries(track).flatMap((artist) => {
    if (artist.key === excludeArtistKey) {
      return []
    }

    const playlistId = Number(state.artistPlaylistIdByKey.get(artist.key) || 0)
    return [{
      key: artist.key,
      name: artist.name,
      playlistId,
      disabled: !playlistId || artist.key === excludeArtistKey,
    }]
  })
}

function getArtistExploreContextTargets(track) {
  return getTrackArtistEntries(track).flatMap((artist) => {
    const searchQuery = String(artist.name || '').trim()
    if (!searchQuery) {
      return []
    }

    return [{
      artistId: Number(artist.id || 0),
      key: artist.key,
      name: artist.name,
      seedTrackId: Number(track?.id || 0),
      searchQuery,
      disabled: false,
    }]
  })
}

function updateTrackFocusFlashState(trackKey, isFlashing, { restart = false } = {}) {
  const { playlistId, trackId } = parseTrackSelectionKey(trackKey)
  if (!playlistId || !trackId) {
    return
  }

  const row = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${playlistId}"][data-track-id="${trackId}"]`)
  if (!row) {
    return
  }

  if (restart) {
    row.classList.remove('is-focus-flash')
    void row.offsetWidth
  }

  row.classList.toggle('is-focus-flash', isFlashing)
}

function flashTrackFocus(playlistId, trackId) {
  const trackKey = getTrackSelectionKey(playlistId, trackId)
  if (!trackKey) {
    return
  }

  window.clearTimeout(renderRuntime.focusFlashTimer)
  renderRuntime.focusFlashTimer = 0

  if (renderRuntime.focusFlashTrackKey) {
    updateTrackFocusFlashState(renderRuntime.focusFlashTrackKey, false)
  }

  renderRuntime.focusFlashTrackKey = trackKey
  updateTrackFocusFlashState(trackKey, true, { restart: true })

  renderRuntime.focusFlashTimer = window.setTimeout(() => {
    updateTrackFocusFlashState(trackKey, false)
    if (renderRuntime.focusFlashTrackKey === trackKey) {
      renderRuntime.focusFlashTrackKey = ''
    }
    renderRuntime.focusFlashTimer = 0
  }, TRACK_FOCUS_FLASH_MS)
}

function ensureArtistTrackVisibleInPlaylist(playlistId, trackId) {
  const playlist = getPlaylistById(playlistId)
  if (!playlist?.isArtist || !playlist.artistKey) {
    return false
  }

  if ((playlist.tracks || []).some((track) => Number(track.id || 0) === Number(trackId || 0))) {
    return false
  }

  const entry = state.artistPlaylistEntriesByKey.get(playlist.artistKey)
  const sourceTrack = entry?.trackMap?.get(Number(trackId || 0))
  if (!sourceTrack) {
    return false
  }

  const nextTracks = [toArtistTrackOutput(sourceTrack), ...(playlist.tracks || [])]
  const nextPlaylist = normalizePlaylist({
    ...playlist,
    _normalized: false,
    trackCount: Math.max(Number(playlist.trackCount || 0), nextTracks.length),
    tracks: nextTracks,
  })
  if (!replaceArtistPlaylistByKey(playlist.artistKey, nextPlaylist)) {
    return false
  }

  applyFilters({ syncAll: true })
  return true
}

async function focusTrackRowInPlaylist(playlistId, trackId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  const normalizedTrackId = Number(trackId || 0)
  if (!normalizedPlaylistId || !normalizedTrackId) {
    return null
  }

  if (setPlaylistCollapsed(normalizedPlaylistId, false, { persist: true, rerender: true })) {
    await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))
  }

  const anchor = renderRuntime.wallTrackAnchors.get(`${normalizedPlaylistId}:${normalizedTrackId}`)
  if (anchor) {
    const targetTop = clamp(
      Math.round(anchor.top - refs.wallScroll.clientHeight * 0.35),
      0,
      Math.max(0, refs.wallScroll.scrollHeight - refs.wallScroll.clientHeight)
    )
    refs.wallScroll.scrollTop = targetTop
    renderWallViewport({ force: true })
  }

  await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))

  const row = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${normalizedPlaylistId}"][data-track-id="${normalizedTrackId}"]`)
  if (!(row instanceof HTMLElement)) {
    if (!ensureArtistTrackVisibleInPlaylist(normalizedPlaylistId, normalizedTrackId)) {
      return null
    }

    await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))
    const fallbackRow = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${normalizedPlaylistId}"][data-track-id="${normalizedTrackId}"]`)
    if (!(fallbackRow instanceof HTMLElement)) {
      return null
    }

    flashTrackFocus(normalizedPlaylistId, normalizedTrackId)
    return fallbackRow
  }

  flashTrackFocus(normalizedPlaylistId, normalizedTrackId)
  return row
}

function updatePlaylistFocusFlashState(playlistId, isFlashing, { restart = false } = {}) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0) {
    return
  }

  const card = refs.wallColumns?.querySelector?.(`.playlist-card[data-playlist-id="${normalizedPlaylistId}"]`)
  if (!card) {
    return
  }

  if (restart) {
    card.classList.remove('is-playlist-focus-flash')
    void card.offsetWidth
  }

  card.classList.toggle('is-playlist-focus-flash', isFlashing)
}

function flashPlaylistFocus(playlistId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0) {
    return
  }

  window.clearTimeout(renderRuntime.playlistFocusFlashTimer)
  renderRuntime.playlistFocusFlashTimer = 0

  if (renderRuntime.focusFlashPlaylistId) {
    updatePlaylistFocusFlashState(renderRuntime.focusFlashPlaylistId, false)
  }

  renderRuntime.focusFlashPlaylistId = normalizedPlaylistId
  updatePlaylistFocusFlashState(normalizedPlaylistId, true, { restart: true })

  renderRuntime.playlistFocusFlashTimer = window.setTimeout(() => {
    updatePlaylistFocusFlashState(normalizedPlaylistId, false)
    if (Number(renderRuntime.focusFlashPlaylistId || 0) === normalizedPlaylistId) {
      renderRuntime.focusFlashPlaylistId = 0
    }
    renderRuntime.playlistFocusFlashTimer = 0
  }, PLAYLIST_FOCUS_FLASH_MS)
}

async function focusAndFlashPlaylist(tab, playlistId, options = {}) {
  const focused = await focusPlaylistCardInTab(tab, playlistId, options)
  if (focused) {
    flashPlaylistFocus(playlistId)
  }
  return focused
}

async function focusPlaylistCardInTab(tab, playlistId, options = {}) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId === 0) {
    showToast(options.errorMessage || TEXT.locateFailed, 'error')
    return false
  }

  if (state.activeTab !== tab) {
    activateTab(tab, { restoreTargetScroll: false })
  }

  if (state.search) {
    await clearSearch({ syncAll: true })
  } else {
    applyFilters({ syncAll: true })
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const placement = getWallPlacementByPlaylistId(normalizedPlaylistId)
    if (placement) {
      const targetTop = clamp(
        Math.round(placement.top - refs.wallScroll.clientHeight * 0.28),
        0,
        Math.max(0, refs.wallScroll.scrollHeight - refs.wallScroll.clientHeight)
      )
      refs.wallScroll.scrollTop = targetTop
      renderWallViewport({ force: true })
    }

    await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))

    const card = refs.wallColumns.querySelector(`.playlist-card[data-playlist-id="${normalizedPlaylistId}"]`)
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      if (options.successMessage) {
        showToast(options.successMessage)
      }
      return true
    }
  }

  showToast(options.errorMessage || TEXT.locateFailed, 'error')
  return false
}

async function jumpToArtistPlaylistFromContextMenu(artistPlaylistId, artistKey = '') {
  const sourceTrackId = Number(renderRuntime.contextMenuTrack?.trackId || 0)
  closeContextMenu()
  closeGalaxyView()

  const normalizedArtistKey = normalizeQuery(artistKey)
  const targetPlaylistId = Number(artistPlaylistId || state.artistPlaylistIdByKey.get(normalizedArtistKey) || 0)
  if (!targetPlaylistId) {
    showToast(TEXT.goToArtistPlaylistFailed, 'error')
    return
  }

  const focused = await focusPlaylistCardInTab('artists', targetPlaylistId, {
    errorMessage: TEXT.goToArtistPlaylistFailed,
  })
  if (!focused) {
    return
  }

  if (sourceTrackId) {
    await focusTrackRowInPlaylist(targetPlaylistId, sourceTrackId)
  }

  showToast(TEXT.goToArtistPlaylistDone)
}

async function searchArtistCommunityPlaylistsFromContextMenu(searchQuery = '', artistKey = '', artistId = 0, seedTrackId = 0) {
  closeContextMenu()
  closeGalaxyView()

  const normalizedQuery = String(searchQuery || '').trim()
  if (!normalizedQuery) {
    showToast(TEXT.searchArtistCommunityPlaylistsFailed, 'error')
    return
  }

  if (!canUseNeteaseFeatures()) {
    showToast(TEXT.exploreRequiresNetease, 'error')
    return
  }

  // 搜索框里刚打的字还有一次排队中的普通搜索，不取消的话它会晚一步触发，把按歌手筛好的结果盖掉
  window.clearTimeout(renderRuntime.searchTimer)
  setSearchState(normalizedQuery)

  if (state.activeTab !== 'explore') {
    activateTab('explore', { restoreTargetScroll: false })
  }

  await loadExplorePlaylists(normalizedQuery, {
    force: true,
    limit: 36,
    artistRef: Number(artistId || 0) > 0 ? Number(artistId || 0) : normalizedQuery,
    artistName: normalizedQuery,
    seedTrackId: Number(seedTrackId || 0),
  })
}

async function openExternalUrl(url, failureText = TEXT.spotifyOpenFailed) {
  const normalizedUrl = String(url || '').trim()
  if (!normalizedUrl) {
    showToast(failureText, 'error')
    return false
  }

  try {
    if (appBridge && typeof appBridge.openExternalUrl === 'function') {
      const result = await appBridge.openExternalUrl(normalizedUrl)
      if (!result?.ok) {
        showToast(result?.error || failureText, 'error')
        return false
      }

      return true
    }

    const opened = window.open(normalizedUrl, '_blank', 'noopener,noreferrer')
    if (!opened) {
      showToast(failureText, 'error')
      return false
    }

    return true
  } catch (error) {
    showToast(error?.message || failureText, 'error')
    return false
  }
}

async function openSpotifyPlaylistFromCard(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!canOpenSpotifyPlaylist(playlist)) {
    showToast(TEXT.spotifyOpenFailed, 'error')
    return
  }

  await openExternalUrl(playlist.externalUrl, TEXT.spotifyOpenFailed)
}

async function openConcertDetailFromCard(playlistId) {
  const playlist = getPlaylistById(playlistId)
  const ticketSources = Array.isArray(playlist?.concertTicketSources) ? playlist.concertTicketSources : []
  const targetUrl = String(playlist?.externalUrl || ticketSources[0]?.url || '').trim()
  if (!playlist?.isConcert || !targetUrl) {
    showToast(TEXT.openConcertDetailFailed, 'error')
    return
  }

  await openExternalUrl(targetUrl, TEXT.openConcertDetailFailed)
}

async function openSpotifyTrackFromContextMenu() {
  const track = renderRuntime.contextMenuTrack?.track || null
  closeContextMenu()

  if (!canOpenSpotifyTrack(track)) {
    showToast(TEXT.spotifyOpenFailed, 'error')
    return
  }

  await openExternalUrl(track.externalUrl, TEXT.spotifyOpenFailed)
}

async function pinTracksToTopFromContextMenu() {
  const context = renderRuntime.contextMenuTrack
  closeContextMenu()

  const plan = getContextMenuPinToTopPlan(context)
  if (!plan) {
    return
  }

  await commitTrackMovePlan(plan)
  clearTrackSelection()
}

function handleContextMenuClick(event) {
  const target = event.target instanceof Element ? event.target.closest('[data-context-action]') : null
  if (!target || !(target instanceof HTMLButtonElement) || target.disabled) {
    return
  }

  const action = target.dataset.contextAction || ''
  if (action === 'open-track-in-spotify') {
    void openSpotifyTrackFromContextMenu()
    return
  }

  if (action === 'remove-track') {
    void removeTrackFromContextMenu()
    return
  }

  if (action === 'pin-track-to-top') {
    void pinTracksToTopFromContextMenu()
    return
  }

  if (action === 'send-to-ai-similar-songs') {
    void sendTrackToAiSimilarSongsFromContextMenu()
    return
  }

  if (action === 'transfer-track') {
    void addOrTransferTrackFromContextMenu(Number(target.dataset.targetPlaylistId))
    return
  }

  if (action === 'go-to-artist-playlist') {
    void jumpToArtistPlaylistFromContextMenu(
      Number(target.dataset.targetArtistPlaylistId),
      target.dataset.artistKey || ''
    )
    return
  }

  if (action === 'search-artist-community-playlists') {
    void searchArtistCommunityPlaylistsFromContextMenu(
      target.dataset.searchQuery || '',
      target.dataset.artistKey || '',
      Number(target.dataset.artistId || 0),
      Number(target.dataset.seedTrackId || 0)
    )
  }
}

function handleWallPointerOver(event) {
  const target = event.target instanceof Element ? event.target : null
  const row = target ? target.closest('[data-play-track]') : null
  if (!row) {
    return
  }

  const related = event.relatedTarget instanceof Element ? event.relatedTarget.closest('[data-play-track]') : null
  if (related === row) {
    return
  }

  scheduleAlbumHoverPreview(row)
}

function handleWallPointerOut(event) {
  const target = event.target instanceof Element ? event.target : null
  const row = target ? target.closest('[data-play-track]') : null
  if (!row) {
    return
  }

  const related = event.relatedTarget instanceof Element ? event.relatedTarget.closest('[data-play-track]') : null
  if (related === row) {
    return
  }

  const rowKey = getTrackRowKey(row)
  if (renderRuntime.albumHoverPendingKey === rowKey || renderRuntime.albumHoverTrackKey === rowKey) {
    hideAlbumHoverPreview()
  }
}

function scheduleAlbumHoverPreview(row) {
  const albumCoverUrl = row.getAttribute('data-album-cover-url') || ''
  const rowKey = getTrackRowKey(row)

  if (!albumCoverUrl) {
    hideAlbumHoverPreview()
    return
  }

  if (renderRuntime.albumHoverTrackKey === rowKey && !refs.albumHoverPreview.classList.contains('hidden')) {
    positionAlbumHoverPreview()
    return
  }

  if (renderRuntime.albumHoverPendingKey === rowKey) {
    return
  }

  window.clearTimeout(renderRuntime.albumHoverTimer)
  renderRuntime.albumHoverPendingKey = rowKey
  renderRuntime.albumHoverTimer = window.setTimeout(() => {
    showAlbumHoverPreview(row)
  }, ALBUM_HOVER_DELAY_MS)
}

function showAlbumHoverPreview(row) {
  const albumCoverUrl = row.getAttribute('data-album-cover-url') || ''
  const rowKey = getTrackRowKey(row)
  if (!albumCoverUrl || renderRuntime.albumHoverPendingKey !== rowKey) {
    return
  }

  renderRuntime.albumHoverTimer = 0
  renderRuntime.albumHoverPendingKey = ''
  renderRuntime.albumHoverTrackKey = rowKey
  refs.albumHoverPreviewImage.src = albumCoverUrl
  refs.albumHoverPreviewImage.alt = `${row.getAttribute('data-track-name') || '歌曲'} 专辑封面`
  refs.albumHoverPreview.classList.remove('hidden')
  positionAlbumHoverPreview()
}

function hideAlbumHoverPreview() {
  window.clearTimeout(renderRuntime.albumHoverTimer)
  renderRuntime.albumHoverTimer = 0
  renderRuntime.albumHoverPendingKey = ''
  renderRuntime.albumHoverTrackKey = ''
  refs.albumHoverPreview.classList.add('hidden')
  refs.albumHoverPreview.style.left = ''
  refs.albumHoverPreview.style.top = ''
  refs.albumHoverPreviewImage.removeAttribute('src')
  refs.albumHoverPreviewImage.alt = ''
}

function positionAlbumHoverPreview() {
  if (refs.albumHoverPreview.classList.contains('hidden')) {
    return
  }

  const metrics = getLayoutMetrics()

  const row = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${renderRuntime.albumHoverTrackKey.split(':')[0] || ''}"][data-track-id="${renderRuntime.albumHoverTrackKey.split(':')[1] || ''}"]`)
  if (!row) {
    hideAlbumHoverPreview()
    return
  }

  const previewWidth = refs.albumHoverPreview.offsetWidth || 112
  const previewHeight = refs.albumHoverPreview.offsetHeight || 112
  const rowRect = row.getBoundingClientRect()
  const left = clamp(
    Math.round(rowRect.right - previewWidth),
    metrics.albumHoverPadding,
    Math.max(metrics.albumHoverPadding, window.innerWidth - previewWidth - metrics.albumHoverPadding)
  )
  let top = rowRect.top - previewHeight - metrics.albumHoverGap
  if (top < metrics.albumHoverPadding) {
    top = rowRect.bottom + metrics.albumHoverGap
  }
  top = clamp(
    Math.round(top),
    metrics.albumHoverPadding,
    Math.max(metrics.albumHoverPadding, window.innerHeight - previewHeight - metrics.albumHoverPadding)
  )

  refs.albumHoverPreview.style.left = `${left}px`
  refs.albumHoverPreview.style.top = `${top}px`
}

function getTrackRowKey(row) {
  return `${row.getAttribute('data-playlist-id') || ''}:${row.getAttribute('data-track-id') || ''}`
}

function getTrackSelectionKey(playlistId, trackId) {
  return `${Number(playlistId) || 0}:${Number(trackId) || 0}`
}

function parseTrackSelectionKey(key) {
  const [playlistId, trackId] = String(key || '').split(':').map((value) => Number(value || 0))
  return { playlistId, trackId }
}

function getTrackRowSelectionInfo(row) {
  if (!(row instanceof Element)) {
    return null
  }

  const playlistId = Number(row.getAttribute('data-playlist-id'))
  const trackId = Number(row.getAttribute('data-track-id'))
  if (playlistId <= 0 || trackId <= 0) {
    return null
  }

  return {
    key: getTrackSelectionKey(playlistId, trackId),
    playlistId,
    trackId,
  }
}

function isTrackSelected(playlistId, trackId) {
  return renderRuntime.selectedTrackKeys.has(getTrackSelectionKey(playlistId, trackId))
}

function syncTrackSelectionState() {
  if (!refs.wallColumns) {
    return
  }

  refs.wallColumns.querySelectorAll('.track-row[data-play-track]').forEach((row) => {
    const info = getTrackRowSelectionInfo(row)
    const selected = info ? renderRuntime.selectedTrackKeys.has(info.key) : false
    row.classList.toggle('is-selected', selected)
    row.setAttribute('aria-selected', String(selected))
  })
}

function clearTrackSelection() {
  const hadSelection = renderRuntime.selectedTrackKeys.size > 0
  renderRuntime.selectedTrackKeys = new Set()
  renderRuntime.selectedTrackAnchorKey = ''
  renderRuntime.selectedPlaylistId = 0

  if (hadSelection) {
    syncTrackSelectionState()
  }
}

function setTrackSelection(keys, { anchorKey = '' } = {}) {
  const normalizedKeys = [...new Set((keys || []).filter(Boolean))]
  renderRuntime.selectedTrackKeys = new Set(normalizedKeys)

  if (!normalizedKeys.length) {
    renderRuntime.selectedTrackAnchorKey = ''
    renderRuntime.selectedPlaylistId = 0
    syncTrackSelectionState()
    return
  }

  const { playlistId } = parseTrackSelectionKey(normalizedKeys[0])
  renderRuntime.selectedPlaylistId = playlistId
  renderRuntime.selectedTrackAnchorKey = normalizedKeys.includes(anchorKey)
    ? anchorKey
    : normalizedKeys[normalizedKeys.length - 1]
  renderRuntime.trackRangeAnchorKey = renderRuntime.selectedTrackAnchorKey
  syncTrackSelectionState()
}

function getTrackRangeAnchorInfo(playlistId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0) {
    return null
  }

  if (
    renderRuntime.selectedTrackKeys.size
    && Number(renderRuntime.selectedPlaylistId || 0) === normalizedPlaylistId
  ) {
    const selectedAnchor = parseTrackSelectionKey(renderRuntime.selectedTrackAnchorKey)
    if (selectedAnchor.playlistId === normalizedPlaylistId && selectedAnchor.trackId > 0) {
      return selectedAnchor
    }
  }

  const rangeAnchor = parseTrackSelectionKey(renderRuntime.trackRangeAnchorKey)
  if (rangeAnchor.playlistId === normalizedPlaylistId && rangeAnchor.trackId > 0) {
    return rangeAnchor
  }

  return null
}

function getSelectableTracksForPlaylist(playlistId) {
  const visiblePlaylist = state.visiblePlaylists.find((playlist) => playlist.id === Number(playlistId))
  if (visiblePlaylist) {
    return visiblePlaylist.wallTracks || []
  }

  return getPlaylistById(playlistId)?.tracks || []
}

function buildTrackSelectionRange(playlistId, anchorTrackId, targetTrackId) {
  const tracks = getSelectableTracksForPlaylist(playlistId)
  const fallbackKey = getTrackSelectionKey(playlistId, targetTrackId)
  if (!tracks.length) {
    return [fallbackKey]
  }

  const anchorIndex = tracks.findIndex((track) => track.id === Number(anchorTrackId))
  const targetIndex = tracks.findIndex((track) => track.id === Number(targetTrackId))
  if (anchorIndex === -1 || targetIndex === -1) {
    return [fallbackKey]
  }

  const start = Math.min(anchorIndex, targetIndex)
  const end = Math.max(anchorIndex, targetIndex)
  return tracks.slice(start, end + 1).map((track) => getTrackSelectionKey(playlistId, track.id))
}

function handleTrackSelectionClick(event, row) {
  const info = getTrackRowSelectionInfo(row)
  if (!info) {
    return false
  }

  const toggleSelection = Boolean(event.ctrlKey || event.metaKey)
  const rangeSelection = Boolean(event.shiftKey)
  if (!toggleSelection && !rangeSelection) {
    return false
  }

  const samePlaylistSelection = renderRuntime.selectedTrackKeys.size > 0
    && Number(renderRuntime.selectedPlaylistId || 0) === info.playlistId
  if (rangeSelection) {
    const anchor = getTrackRangeAnchorInfo(info.playlistId)
    const rangeKeys = buildTrackSelectionRange(
      info.playlistId,
      anchor?.trackId || info.trackId,
      info.trackId
    )
    setTrackSelection(rangeKeys, { anchorKey: info.key })
    return true
  }

  if (!samePlaylistSelection) {
    setTrackSelection([info.key], { anchorKey: info.key })
    return true
  }

  const nextKeys = new Set(renderRuntime.selectedTrackKeys)
  if (nextKeys.has(info.key)) {
    nextKeys.delete(info.key)
  } else {
    nextKeys.add(info.key)
  }

  setTrackSelection([...nextKeys], { anchorKey: info.key })
  return true
}

function getSelectedPlaylistTracks(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!playlist) {
    return []
  }

  return playlist.tracks.filter((track) =>
    renderRuntime.selectedTrackKeys.has(getTrackSelectionKey(playlistId, track.id))
  )
}

function ensureTrackSelectionForContextRow(row) {
  const info = getTrackRowSelectionInfo(row)
  if (!info) {
    return null
  }

  if (!isTrackSelected(info.playlistId, info.trackId) || Number(renderRuntime.selectedPlaylistId || 0) !== info.playlistId) {
    setTrackSelection([info.key], { anchorKey: info.key })
  }

  return info
}

function pruneTrackSelection() {
  if (!renderRuntime.selectedTrackKeys.size) {
    return
  }

  const playlistId = Number(renderRuntime.selectedPlaylistId || 0)
  if (playlistId <= 0) {
    clearTrackSelection()
    return
  }

  const visiblePlaylist = state.visiblePlaylists.find((playlist) => playlist.id === playlistId)
  if (!visiblePlaylist) {
    clearTrackSelection()
    return
  }

  const nextKeys = (visiblePlaylist.wallTracks || [])
    .map((track) => getTrackSelectionKey(playlistId, track.id))
    .filter((key) => renderRuntime.selectedTrackKeys.has(key))

  if (!nextKeys.length) {
    clearTrackSelection()
    return
  }

  const anchorKey = nextKeys.includes(renderRuntime.selectedTrackAnchorKey)
    ? renderRuntime.selectedTrackAnchorKey
    : nextKeys[nextKeys.length - 1]

  if (
    nextKeys.length !== renderRuntime.selectedTrackKeys.size
    || anchorKey !== renderRuntime.selectedTrackAnchorKey
  ) {
    setTrackSelection(nextKeys, { anchorKey })
  }
}

function handleDocumentPointerDown(event) {
  if (refs.contextMenu.classList.contains('hidden')) {
    hideAlbumHoverPreview()
    return
  }

  const target = event.target instanceof Element ? event.target : null
  if (target && refs.contextMenu.contains(target)) {
    return
  }

  closeContextMenu()
  hideAlbumHoverPreview()
}

function normalizeTrackPositions(tracks) {
  return (tracks || []).map((track, index) => ({
    ...track,
    position: index + 1,
  }))
}

function buildPlaylistWithTracks(playlist, tracks) {
  if (!playlist) {
    return playlist
  }

  const nextTracks = normalizeTrackPositions(tracks)

  return normalizePlaylist({
    ...playlist,
    _normalized: false,
    trackCount: nextTracks.length,
    tracks: nextTracks,
  })
}

function buildPlaylistWithTrackAdded(playlist, track) {
  if (!playlist || !track || playlist.tracks.some((item) => item.id === track.id)) {
    return playlist
  }

  return buildPlaylistWithTracks(playlist, [...playlist.tracks, track])
}

function buildPlaylistWithoutTrack(playlist, trackId) {
  if (!playlist) {
    return playlist
  }

  return buildPlaylistWithTracks(
    playlist,
    playlist.tracks.filter((track) => track.id !== Number(trackId))
  )
}

function canMutatePlaylistOrder(playlist) {
  if (!playlist || !isOwnedPlaylist(playlist) || playlist.tracksError) {
    return false
  }

  return !playlist.hydrating && playlist.tracks.length >= Math.max(Number(playlist.trackCount || 0), 0)
}

function tracksHaveSameOrder(leftTracks, rightTracks) {
  if ((leftTracks || []).length !== (rightTracks || []).length) {
    return false
  }

  return (leftTracks || []).every((track, index) => track.id === rightTracks[index]?.id)
}

function reorderTracksToIndex(tracks, trackId, targetIndex) {
  const fromIndex = (tracks || []).findIndex((track) => track.id === Number(trackId))
  if (fromIndex === -1) {
    return null
  }

  const nextTracks = tracks.slice()
  const [movedTrack] = nextTracks.splice(fromIndex, 1)
  const normalizedTargetIndex = clamp(Number(targetIndex) || 0, 0, (tracks || []).length)
  const insertionIndex = clamp(
    fromIndex < normalizedTargetIndex ? normalizedTargetIndex - 1 : normalizedTargetIndex,
    0,
    nextTracks.length
  )
  nextTracks.splice(insertionIndex, 0, movedTrack)
  return normalizeTrackPositions(nextTracks)
}

function moveTracksToIndex(tracks, trackIds, targetIndex) {
  const normalizedTrackIds = [...new Set((trackIds || []).map((id) => Number(id)).filter((id) => id > 0))]
  if (!normalizedTrackIds.length) {
    return null
  }

  const movedTrackIdSet = new Set(normalizedTrackIds)
  const movedTracks = (tracks || []).filter((track) => movedTrackIdSet.has(Number(track.id)))
  if (movedTracks.length !== normalizedTrackIds.length) {
    return null
  }

  const remainingTracks = (tracks || []).filter((track) => !movedTrackIdSet.has(Number(track.id)))
  const normalizedTargetIndex = clamp(Number(targetIndex) || 0, 0, (tracks || []).length)
  const removedBeforeTarget = (tracks || [])
    .slice(0, normalizedTargetIndex)
    .filter((track) => movedTrackIdSet.has(Number(track.id)))
    .length
  const insertionIndex = clamp(normalizedTargetIndex - removedBeforeTarget, 0, remainingTracks.length)
  const nextTracks = remainingTracks.slice()
  nextTracks.splice(insertionIndex, 0, ...movedTracks)
  return normalizeTrackPositions(nextTracks)
}

function insertTrackAtIndex(tracks, track, targetIndex) {
  const nextTracks = tracks.slice()
  nextTracks.splice(clamp(targetIndex, 0, nextTracks.length), 0, track)
  return normalizeTrackPositions(nextTracks)
}

function insertTracksAtIndex(tracks, movedTracks, targetIndex) {
  const nextTracks = (tracks || []).slice()
  nextTracks.splice(clamp(Number(targetIndex) || 0, 0, nextTracks.length), 0, ...(movedTracks || []))
  return normalizeTrackPositions(nextTracks)
}

function resolveArtistAnchoredTrackIndex(targetTracks, movedTracks, fallbackTargetIndex, mode = 'prefer-artist') {
  const artistKeys = new Set((movedTracks || []).flatMap((track) => getTrackArtistKeys(track)))
  const normalizedFallbackIndex = clamp(Number(fallbackTargetIndex) || 0, 0, (targetTracks || []).length)
  if (!artistKeys.size) {
    return normalizedFallbackIndex
  }

  let lastMatchingIndex = -1
  for (let index = 0; index < (targetTracks || []).length; index += 1) {
    const targetTrack = targetTracks[index]
    const hasArtistMatch = getTrackArtistKeys(targetTrack).some((artistKey) => artistKeys.has(artistKey))
    if (hasArtistMatch) {
      lastMatchingIndex = index
    }
  }

  if (lastMatchingIndex === -1) {
    return normalizedFallbackIndex
  }

  const artistAnchorIndex = lastMatchingIndex + 1
  return mode === 'preserve-lower-bound'
    ? Math.max(normalizedFallbackIndex, artistAnchorIndex)
    : artistAnchorIndex
}

function insertTracksWithArtistAnchor(targetTracks, movedTracks, fallbackTargetIndex, mode = 'prefer-artist') {
  return insertTracksAtIndex(
    targetTracks,
    movedTracks,
    resolveArtistAnchoredTrackIndex(targetTracks, movedTracks, fallbackTargetIndex, mode)
  )
}

function buildTrackMovePlan({
  sourcePlaylistId,
  targetPlaylistId,
  trackId,
  trackIds,
  targetIndex,
  targetPlacementMode = 'preserve-lower-bound',
}) {
  const sourcePlaylist = getPlaylistById(sourcePlaylistId)
  const targetPlaylist = getPlaylistById(targetPlaylistId)
  const normalizedTrackIds = [...new Set((trackIds || [trackId]).map((id) => Number(id)).filter((id) => id > 0))]
  const tracks = sourcePlaylist?.tracks.filter((item) => normalizedTrackIds.includes(Number(item.id))) || []
  const track = tracks.find((item) => item.id === Number(trackId)) || tracks[0] || null

  if (!sourcePlaylist || !targetPlaylist || !track || tracks.length !== normalizedTrackIds.length) {
    return null
  }

  if (!canMutatePlaylistOrder(sourcePlaylist) || !canMutatePlaylistOrder(targetPlaylist)) {
    return null
  }

  if (
    sourcePlaylist.id !== targetPlaylist.id
    && tracks.some((movedTrack) => targetPlaylist.tracks.some((item) => item.id === movedTrack.id))
  ) {
    return null
  }

  if (sourcePlaylist.id === targetPlaylist.id) {
    const nextTracks = moveTracksToIndex(sourcePlaylist.tracks, normalizedTrackIds, targetIndex)
    if (!nextTracks || tracksHaveSameOrder(sourcePlaylist.tracks, nextTracks)) {
      return null
    }

    return {
      samePlaylist: true,
      keepSource: false,
      sourcePlaylist,
      targetPlaylist,
      tracks,
      trackIds: normalizedTrackIds,
      track,
      sourceTracks: nextTracks,
      targetTracks: nextTracks,
    }
  }

  const keepSource = isLikedPlaylist(sourcePlaylist)
  const nextTargetTracks = insertTracksWithArtistAnchor(
    targetPlaylist.tracks,
    tracks,
    targetIndex,
    targetPlacementMode
  )
  const movedTrackIdSet = new Set(normalizedTrackIds)
  const nextSourceTracks = keepSource
    ? sourcePlaylist.tracks.slice()
    : sourcePlaylist.tracks.filter((item) => !movedTrackIdSet.has(Number(item.id)))

  return {
    samePlaylist: false,
    keepSource,
    sourcePlaylist,
    targetPlaylist,
    tracks,
    trackIds: normalizedTrackIds,
    track,
    sourceTracks: normalizeTrackPositions(nextSourceTracks),
    targetTracks: nextTargetTracks,
  }
}

function applyTrackMovePlan(plan) {
  const nextPlaylists = state.playlists.map((playlist) => {
    if (playlist.id === plan.targetPlaylist.id) {
      return buildPlaylistWithTracks(playlist, plan.targetTracks)
    }

    if (!plan.samePlaylist && !plan.keepSource && playlist.id === plan.sourcePlaylist.id) {
      return buildPlaylistWithTracks(playlist, plan.sourceTracks)
    }

    return playlist
  })

  setPlaylists(sortWallPlaylists(nextPlaylists))

  if (
    !plan.samePlaylist
    && !plan.keepSource
    && state.queuePlaylistId === plan.sourcePlaylist.id
    && (plan.trackIds || []).includes(Number(state.currentTrackId || 0))
  ) {
    switchCurrentPlaybackQueueToPlaylist(plan.targetPlaylist.id)
  } else {
    syncQueueWithPlaylists()
  }

  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

function removeTracksById(tracks, trackIds) {
  const removedTrackIdSet = new Set((trackIds || []).map((id) => Number(id)).filter((id) => id > 0))
  return normalizeTrackPositions((tracks || []).filter((track) => !removedTrackIdSet.has(Number(track.id))))
}

function mergeTracksBackAtOriginalPositions(currentTracks, originalTracks, trackIds) {
  const restoredTrackIdSet = new Set((trackIds || []).map((id) => Number(id)).filter((id) => id > 0))
  if (!restoredTrackIdSet.size) {
    return normalizeTrackPositions(currentTracks)
  }

  const tracksToRestore = (originalTracks || []).filter((track) => restoredTrackIdSet.has(Number(track.id)))
  if (!tracksToRestore.length) {
    return normalizeTrackPositions(currentTracks)
  }

  const nextTracks = (currentTracks || []).filter((track) => !restoredTrackIdSet.has(Number(track.id)))
  const findNextExistingIndex = (originalIndex) => {
    for (let index = originalIndex + 1; index < (originalTracks || []).length; index += 1) {
      const nextOriginalTrackId = Number(originalTracks[index]?.id || 0)
      const nextIndex = nextTracks.findIndex((track) => Number(track.id) === nextOriginalTrackId)
      if (nextIndex >= 0) {
        return nextIndex
      }
    }
    return -1
  }
  const findPreviousExistingIndex = (originalIndex) => {
    for (let index = originalIndex - 1; index >= 0; index -= 1) {
      const previousOriginalTrackId = Number(originalTracks[index]?.id || 0)
      const previousIndex = nextTracks.findIndex((track) => Number(track.id) === previousOriginalTrackId)
      if (previousIndex >= 0) {
        return previousIndex
      }
    }
    return -1
  }

  for (const trackToRestore of tracksToRestore) {
    const originalIndex = (originalTracks || []).findIndex((track) => Number(track.id) === Number(trackToRestore.id))
    const nextIndex = findNextExistingIndex(originalIndex)
    if (nextIndex >= 0) {
      nextTracks.splice(nextIndex, 0, trackToRestore)
      continue
    }

    const previousIndex = findPreviousExistingIndex(originalIndex)
    nextTracks.splice(previousIndex >= 0 ? previousIndex + 1 : nextTracks.length, 0, trackToRestore)
  }

  return normalizeTrackPositions(nextTracks)
}

function rollbackTrackMovePlan(plan) {
  const movedTrackIds = plan.trackIds || []
  const nextPlaylists = state.playlists.map((playlist) => {
    if (playlist.id === plan.targetPlaylist.id) {
      const targetTracks = plan.samePlaylist
        ? mergeTracksBackAtOriginalPositions(playlist.tracks, plan.targetPlaylist.tracks, movedTrackIds)
        : removeTracksById(playlist.tracks, movedTrackIds)
      return buildPlaylistWithTracks(playlist, targetTracks)
    }

    if (!plan.samePlaylist && !plan.keepSource && playlist.id === plan.sourcePlaylist.id) {
      return buildPlaylistWithTracks(
        playlist,
        mergeTracksBackAtOriginalPositions(playlist.tracks, plan.sourcePlaylist.tracks, movedTrackIds)
      )
    }

    return playlist
  })

  setPlaylists(sortWallPlaylists(nextPlaylists))
  if (
    !plan.samePlaylist
    && !plan.keepSource
    && state.queuePlaylistId === plan.targetPlaylist.id
    && movedTrackIds.includes(Number(state.currentTrackId || 0))
  ) {
    switchCurrentPlaybackQueueToPlaylist(plan.sourcePlaylist.id)
  } else {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

function mergePlannedTracksIntoCurrent(currentTracks, plannedTracks, trackIds, fallbackTracks = []) {
  const movedTrackIdSet = new Set((trackIds || []).map((id) => Number(id)).filter((id) => id > 0))
  if (!movedTrackIdSet.size) {
    return normalizeTrackPositions(currentTracks)
  }

  const tracksToInsert = (plannedTracks || []).filter((track) => movedTrackIdSet.has(Number(track.id)))
  if (!tracksToInsert.length) {
    tracksToInsert.push(...(fallbackTracks || []).filter((track) => movedTrackIdSet.has(Number(track.id))))
  }
  if (!tracksToInsert.length) {
    return normalizeTrackPositions(currentTracks)
  }

  const nextTracks = (currentTracks || []).filter((track) => !movedTrackIdSet.has(Number(track.id)))
  const findNextExistingIndex = (plannedIndex) => {
    for (let index = plannedIndex + 1; index < (plannedTracks || []).length; index += 1) {
      const nextPlannedTrackId = Number(plannedTracks[index]?.id || 0)
      if (movedTrackIdSet.has(nextPlannedTrackId)) {
        continue
      }
      const nextIndex = nextTracks.findIndex((track) => Number(track.id) === nextPlannedTrackId)
      if (nextIndex >= 0) {
        return nextIndex
      }
    }
    return -1
  }
  const findPreviousExistingIndex = (plannedIndex) => {
    for (let index = plannedIndex - 1; index >= 0; index -= 1) {
      const previousPlannedTrackId = Number(plannedTracks[index]?.id || 0)
      if (movedTrackIdSet.has(previousPlannedTrackId)) {
        continue
      }
      const previousIndex = nextTracks.findIndex((track) => Number(track.id) === previousPlannedTrackId)
      if (previousIndex >= 0) {
        return previousIndex
      }
    }
    return -1
  }

  for (const trackToInsert of tracksToInsert) {
    const plannedIndex = (plannedTracks || []).findIndex((track) => Number(track.id) === Number(trackToInsert.id))
    const nextIndex = findNextExistingIndex(plannedIndex)
    if (nextIndex >= 0) {
      nextTracks.splice(nextIndex, 0, trackToInsert)
      continue
    }

    const previousIndex = findPreviousExistingIndex(plannedIndex)
    nextTracks.splice(previousIndex >= 0 ? previousIndex + 1 : nextTracks.length, 0, trackToInsert)
  }

  return normalizeTrackPositions(nextTracks)
}

function buildTrackMoveCommitPayload(plan) {
  const currentSourcePlaylist = getPlaylistById(plan.sourcePlaylist.id) || plan.sourcePlaylist
  const currentTargetPlaylist = getPlaylistById(plan.targetPlaylist.id) || plan.targetPlaylist
  const trackIds = plan.trackIds || []
  const targetTracks = mergePlannedTracksIntoCurrent(
    currentTargetPlaylist.tracks,
    plan.targetTracks,
    trackIds,
    plan.tracks
  )
  const sourceTracks = plan.samePlaylist
    ? targetTracks
    : plan.keepSource
      ? null
      : removeTracksById(currentSourcePlaylist.tracks, trackIds)

  return {
    sourcePlaylistId: plan.sourcePlaylist.id,
    targetPlaylistId: plan.targetPlaylist.id,
    track: plan.track,
    tracks: plan.tracks,
    trackIds,
    keepSource: plan.keepSource,
    sourceTracks,
    targetTracks,
  }
}

function enqueueTrackMoveCommit(task) {
  const runTask = renderRuntime.trackMoveCommitQueue.then(task, task)
  renderRuntime.trackMoveCommitQueue = runTask.catch(() => {})
  return runTask
}

async function commitTrackMovePlan(plan) {
  if (!appBridge || typeof appBridge.commitPlaylistTrackMove !== 'function') {
    showToast(plan.samePlaylist ? TEXT.reorderPlaylistFailed : TEXT.moveToPlaylistFailed, 'error')
    return false
  }

  applyTrackMovePlan(plan)

  return enqueueTrackMoveCommit(async () => {
    let result = null
    try {
      result = await appBridge.commitPlaylistTrackMove(buildTrackMoveCommitPayload(plan))
    } catch (error) {
      result = { ok: false, error: error?.message || String(error) }
    }

    if (!result?.ok) {
      rollbackTrackMovePlan(plan)
      showToast(
        result?.error || (plan.samePlaylist ? TEXT.reorderPlaylistFailed : TEXT.moveToPlaylistFailed),
        'error'
      )
      return false
    }

    if (plan.samePlaylist) {
      showToast(TEXT.reorderPlaylistDone)
      return true
    }

    showToast(`${plan.keepSource ? TEXT.copyToPlaylistDone : TEXT.moveToPlaylistDone}\uff1a${plan.targetPlaylist.name}`)
    return true
  })
}

function reorderPlaylistCollection(playlists, sourcePlaylistId, targetPlaylistId, position) {
  const nextPlaylists = (playlists || []).slice()
  const sourceIndex = nextPlaylists.findIndex((playlist) => playlist.id === Number(sourcePlaylistId))
  const targetIndex = nextPlaylists.findIndex((playlist) => playlist.id === Number(targetPlaylistId))
  if (sourceIndex === -1 || targetIndex === -1) {
    return null
  }

  const [movedPlaylist] = nextPlaylists.splice(sourceIndex, 1)
  const targetOffset = position === 'after' ? 1 : 0
  const insertionIndex = clamp(
    sourceIndex < targetIndex ? (targetIndex - 1) + targetOffset : targetIndex + targetOffset,
    0,
    nextPlaylists.length
  )
  nextPlaylists.splice(insertionIndex, 0, movedPlaylist)

  const changed = nextPlaylists.some((playlist, index) => playlist.id !== playlists[index]?.id)
  return changed ? nextPlaylists : null
}

function getPlaylistWallLayoutFromPlacements(placementsByColumn = renderRuntime.wallPlacementsByColumn) {
  if (!Array.isArray(placementsByColumn) || !placementsByColumn.length) {
    return normalizePlaylistWallLayout()
  }

  return normalizePlaylistWallLayout({
    columns: placementsByColumn.length,
    columnPlaylistIds: placementsByColumn.map((placements) => {
      return (placements || [])
        .map((placement) => Number(placement?.item?.playlist?.id || 0))
        .filter((playlistId) => playlistId > 0)
    }),
  })
}

function reorderPlaylistWallLayout(layout, sourcePlaylistId, targetPlaylistId, position, targetColumnIndex = -1) {
  const normalizedLayout = normalizePlaylistWallLayout(layout)
  if (!normalizedLayout.columns || !normalizedLayout.columnPlaylistIds.length) {
    return null
  }

  const sourceId = Number(sourcePlaylistId || 0)
  const targetId = Number(targetPlaylistId || 0)
  if (sourceId <= 0) {
    return null
  }

  const nextColumnPlaylistIds = normalizedLayout.columnPlaylistIds.map((columnPlaylistIds) => columnPlaylistIds.slice())
  const sourceColumnIndex = nextColumnPlaylistIds.findIndex((columnPlaylistIds) => columnPlaylistIds.includes(sourceId))
  const fallbackTargetColumnIndex = nextColumnPlaylistIds.findIndex((columnPlaylistIds) => columnPlaylistIds.includes(targetId))
  const resolvedTargetColumnIndex = (
    Number.isInteger(targetColumnIndex)
    && targetColumnIndex >= 0
    && targetColumnIndex < nextColumnPlaylistIds.length
  )
    ? targetColumnIndex
    : fallbackTargetColumnIndex

  if (sourceColumnIndex === -1 || resolvedTargetColumnIndex === -1) {
    return null
  }

  const sourceColumnPlaylistIds = nextColumnPlaylistIds[sourceColumnIndex]
  const sourceIndex = sourceColumnPlaylistIds.findIndex((playlistId) => playlistId === sourceId)
  if (sourceIndex === -1) {
    return null
  }

  sourceColumnPlaylistIds.splice(sourceIndex, 1)
  const targetColumnPlaylistIds = nextColumnPlaylistIds[resolvedTargetColumnIndex]
  let insertionIndex = 0
  if (targetId > 0) {
    const targetIndex = targetColumnPlaylistIds.findIndex((playlistId) => playlistId === targetId)
    if (targetIndex === -1) {
      return null
    }

    insertionIndex = position === 'after' ? targetIndex + 1 : targetIndex
    if (sourceColumnIndex === resolvedTargetColumnIndex && sourceIndex < insertionIndex) {
      insertionIndex -= 1
    }
  }

  targetColumnPlaylistIds.splice(clamp(insertionIndex, 0, targetColumnPlaylistIds.length), 0, sourceId)
  const nextLayout = normalizePlaylistWallLayout({
    columns: normalizedLayout.columns,
    columnPlaylistIds: nextColumnPlaylistIds,
  })
  return playlistWallLayoutsEqual(normalizedLayout, nextLayout)
    ? null
    : nextLayout
}

function getVisualPlaylistOrderIdsFromPlacements(placementsByColumn) {
  return (placementsByColumn || [])
    .flatMap((placements) => placements || [])
    .slice()
    .sort((left, right) => left.top - right.top || left.columnIndex - right.columnIndex)
    .map((placement) => Number(placement?.item?.playlist?.id || 0))
    .filter((playlistId) => playlistId > 0)
}

function buildPlaylistMovePlan({ sourcePlaylistId, targetPlaylistId, position, columnIndex = -1 }) {
  const tab = state.activeTab
  const sourcePlaylists = getSourcePlaylists()
  const currentWallLayout = getPlaylistWallLayoutFromPlacements()
  const nextWallLayout = reorderPlaylistWallLayout(
    currentWallLayout,
    sourcePlaylistId,
    targetPlaylistId,
    position,
    columnIndex
  )

  if (nextWallLayout) {
    const nextWallPlan = buildWallPlanFromColumnLayout(buildWallItems(sourcePlaylists), nextWallLayout.columns, nextWallLayout)
    return {
      tab,
      sourcePlaylistId: Number(sourcePlaylistId),
      targetPlaylistId: Number(targetPlaylistId),
      position,
      orderIds: getVisualPlaylistOrderIdsFromPlacements(nextWallPlan.placementsByColumn),
      wallLayout: nextWallLayout,
    }
  }

  const nextPlaylists = reorderPlaylistCollection(sourcePlaylists, sourcePlaylistId, targetPlaylistId, position)
  if (!nextPlaylists) {
    return null
  }

  return {
    tab,
    sourcePlaylistId: Number(sourcePlaylistId),
    targetPlaylistId: Number(targetPlaylistId),
    position,
    orderIds: nextPlaylists.map((playlist) => playlist.id),
  }
}

function applyPlaylistMovePlan(plan) {
  const orderChanged = setPlaylistOrderIdsForTab(plan.tab, plan.orderIds)
  const layoutChanged = plan.wallLayout
    ? setPlaylistWallLayoutForTab(plan.tab, plan.wallLayout)
    : false

  if (!orderChanged && !layoutChanged) {
    return
  }

  if (orderChanged && shouldPersistPlaylistOrderForTab(plan.tab)) {
    void syncPlaylistOrderToServer(plan.orderIds)
  }

  scheduleRemoteLibraryPublish()
  applyFilters({ syncAll: true })
}

async function syncPlaylistOrderToServer(orderIds) {
  if (!appBridge || typeof appBridge.commitPlaylistOrder !== 'function') {
    return
  }
  try {
    const result = await appBridge.commitPlaylistOrder(orderIds)
    if (result && result.ok === false && result.error) {
      console.warn('[playlist] sync order failed:', result.error)
    }
  } catch (error) {
    console.warn('[playlist] sync order error:', error)
  }
}

function clearPlaylistDragIndicator() {
  if (Number.isInteger(renderRuntime.playlistDragIndicator?.columnIndex)) {
    const column = renderRuntime.wallColumns[renderRuntime.playlistDragIndicator.columnIndex]
    if (column) {
      column.classList.remove('is-playlist-drop-column')
      column.style.removeProperty('--playlist-drop-y')
    }
  }

  if (renderRuntime.playlistDragIndicator?.playlistId) {
    const card = refs.wallColumns.querySelector(`.playlist-card[data-playlist-id="${renderRuntime.playlistDragIndicator.playlistId}"]`)
    card?.classList.remove('is-playlist-drop-before', 'is-playlist-drop-after')
  }

  renderRuntime.playlistDragIndicator = null
}

function setPlaylistDragIndicator(indicator) {
  const current = renderRuntime.playlistDragIndicator
  if (
    current?.playlistId === indicator?.playlistId
    && current?.position === indicator?.position
    && current?.columnIndex === indicator?.columnIndex
    && Math.abs(Number(current?.y || 0) - Number(indicator?.y || 0)) < 1
  ) {
    return
  }

  clearPlaylistDragIndicator()
  if (!indicator) {
    return
  }

  const card = refs.wallColumns.querySelector(`.playlist-card[data-playlist-id="${indicator.playlistId}"]`)
  card?.classList.add(indicator.position === 'before' ? 'is-playlist-drop-before' : 'is-playlist-drop-after')
  if (Number.isInteger(indicator.columnIndex)) {
    const column = renderRuntime.wallColumns[indicator.columnIndex]
    if (column) {
      column.classList.add('is-playlist-drop-column')
      column.style.setProperty('--playlist-drop-y', `${Math.round(indicator.y || 0)}px`)
    }
  }
  renderRuntime.playlistDragIndicator = indicator
}

function clearDragIndicator() {
  if (renderRuntime.dragIndicator?.type === 'row') {
    const row = refs.wallColumns.querySelector(
      `.track-row[data-playlist-id="${renderRuntime.dragIndicator.playlistId}"][data-track-id="${renderRuntime.dragIndicator.trackId}"]`
    )
    row?.classList.remove('is-drop-before', 'is-drop-after')
  }

  if (renderRuntime.dragIndicator?.type === 'card') {
    const card = refs.wallColumns.querySelector(`.playlist-card[data-playlist-id="${renderRuntime.dragIndicator.playlistId}"]`)
    card?.classList.remove('is-drop-target', 'is-drop-target-start', 'is-drop-target-end')
  }

  renderRuntime.dragIndicator = null
}

function setDragIndicator(indicator) {
  const sameIndicator = JSON.stringify(renderRuntime.dragIndicator) === JSON.stringify(indicator)
  if (sameIndicator) {
    return
  }

  clearDragIndicator()

  if (!indicator) {
    return
  }

  if (indicator.type === 'row') {
    const row = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${indicator.playlistId}"][data-track-id="${indicator.trackId}"]`)
    row?.classList.add(indicator.position === 'before' ? 'is-drop-before' : 'is-drop-after')
  } else if (indicator.type === 'card') {
    const card = refs.wallColumns.querySelector(`.playlist-card[data-playlist-id="${indicator.playlistId}"]`)
    if (card) {
      card.classList.add('is-drop-target')
      card.classList.add(indicator.position === 'start' ? 'is-drop-target-start' : 'is-drop-target-end')
    }
  }

  renderRuntime.dragIndicator = indicator
}

function scheduleTrackDragStateCleanup(delayOrEvent = 0) {
  const delayMs = typeof delayOrEvent === 'number' ? delayOrEvent : 0
  if (!renderRuntime.dragState && !renderRuntime.dragSourceRow && !renderRuntime.dragIndicator) {
    return
  }

  if (renderRuntime.dragCleanupTimer) {
    window.clearTimeout(renderRuntime.dragCleanupTimer)
  }

  renderRuntime.dragCleanupTimer = window.setTimeout(() => {
    renderRuntime.dragCleanupTimer = 0
    clearTrackDragState()
  }, Math.max(0, delayMs))
}

function scheduleTrackDragStateRecovery() {
  scheduleTrackDragStateCleanup(48)
}

function cancelFocusRefresh() {
  if (renderRuntime.focusRefreshTimer) {
    window.clearTimeout(renderRuntime.focusRefreshTimer)
    renderRuntime.focusRefreshTimer = 0
  }
}

function markWindowBackgrounded() {
  renderRuntime.windowWasBackgrounded = true
}

function handleWindowForegrounded() {
  if (document.hidden) {
    return
  }

  const wasBackgrounded = renderRuntime.windowWasBackgrounded
  renderRuntime.windowWasBackgrounded = false
  if (!wasBackgrounded) {
    return
  }

  renderRuntime.foregroundedAt = getRuntimeNow()
  scheduleDeferredPlaybackWorkFlush(WINDOW_RESUME_INTERACTION_GRACE_MS + BACKGROUND_UI_RESUME_FLUSH_MS)

  if (canUseNeteaseFeatures()) {
    cancelFocusRefresh()
    renderRuntime.focusRefreshTimer = window.setTimeout(() => {
      renderRuntime.focusRefreshTimer = 0
      void refreshLibraryFromServer({ reason: 'focus', silent: true })
    }, WINDOW_FOCUS_REFRESH_DELAY_MS)
  }
}

function handleDocumentVisibilityChange() {
  if (document.hidden) {
    markWindowBackgrounded()
    cancelFocusRefresh()
    clearPlaylistDragState()
    clearTrackDragState()
    clearLibraryRefreshTimer()
    return
  }

  handleWindowForegrounded()
}

function clearTrackDragState() {
  if (renderRuntime.dragCleanupTimer) {
    window.clearTimeout(renderRuntime.dragCleanupTimer)
    renderRuntime.dragCleanupTimer = 0
  }

  if (renderRuntime.dragSourceRow instanceof HTMLElement) {
    renderRuntime.dragSourceRow.classList.remove('is-dragging')
    renderRuntime.dragSourceRow.blur()
  }

  refs.wallColumns.querySelectorAll('.track-row.is-dragging').forEach((row) => {
    row.classList.remove('is-dragging')
  })

  if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.track-row[data-play-track]')) {
    document.activeElement.blur()
  }

  renderRuntime.dragSourceRow = null
  clearDragIndicator()
  renderRuntime.dragState = null
}

function clearPlaylistDragState() {
  const draggedPlaylistId = Number(
    renderRuntime.playlistDragState?.sourcePlaylistId
    || renderRuntime.playlistDragSourceCard?.getAttribute?.('data-playlist-id')
    || 0
  )

  if (renderRuntime.playlistDragSourceCard instanceof HTMLElement) {
    renderRuntime.playlistDragSourceCard.classList.remove('is-playlist-dragging')
  }

  refs.wallColumns?.querySelectorAll?.('.playlist-card.is-playlist-dragging').forEach((card) => {
    card.classList.remove('is-playlist-dragging')
  })

  renderRuntime.playlistDragSourceCard = null
  clearPlaylistDragIndicator()
  renderRuntime.playlistDragState = null
  if (draggedPlaylistId > 0) {
    suppressPlaylistCollapseClick(draggedPlaylistId)
  }
}

function suppressPlaylistCollapseClick(playlistId, durationMs = PLAYLIST_DRAG_CLICK_SUPPRESS_MS) {
  renderRuntime.playlistDragSuppressedId = Number(playlistId || 0)
  renderRuntime.playlistDragSuppressUntil = window.performance.now() + Math.max(0, durationMs)
}

function consumeSuppressedPlaylistCollapseClick(playlistId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0 || renderRuntime.playlistDragSuppressedId !== normalizedPlaylistId) {
    return false
  }

  if (window.performance.now() > renderRuntime.playlistDragSuppressUntil) {
    renderRuntime.playlistDragSuppressedId = 0
    renderRuntime.playlistDragSuppressUntil = 0
    return false
  }

  renderRuntime.playlistDragSuppressedId = 0
  renderRuntime.playlistDragSuppressUntil = 0
  return true
}

function resolvePlaylistDropColumn(target, clientX) {
  const columnCandidates = renderRuntime.wallColumns
    .map((columnNode, columnIndex) => ({
      columnNode,
      columnIndex,
      placements: renderRuntime.wallPlacementsByColumn[columnIndex] || [],
    }))

  if (!columnCandidates.length) {
    return null
  }

  const directColumn = target?.closest('.wall-column')
  if (directColumn) {
    const directMatch = columnCandidates.find((candidate) => candidate.columnNode === directColumn)
    if (directMatch) {
      return directMatch
    }
  }

  let bestCandidate = null
  let bestDistance = Number.POSITIVE_INFINITY

  for (const candidate of columnCandidates) {
    const rect = candidate.columnNode.getBoundingClientRect()
    const distance = clientX < rect.left
      ? rect.left - clientX
      : clientX > rect.right
        ? clientX - rect.right
        : 0

    if (distance < bestDistance) {
      bestDistance = distance
      bestCandidate = candidate
      if (distance === 0) {
        break
      }
    }
  }

  return bestCandidate
}

function getMeasuredPlaylistPlacementsForColumn(columnIndex) {
  const columnNode = renderRuntime.wallColumns[columnIndex]
  const placements = renderRuntime.wallPlacementsByColumn[columnIndex] || []
  if (!columnNode || !placements.length) {
    return {
      columnNode,
      placements,
      columnHeight: 0,
    }
  }

  const columnRect = columnNode.getBoundingClientRect()
  const columnHeight = Math.max(0, columnRect.height)
  const measuredBoundsByPlaylistId = new Map()

  columnNode.querySelectorAll('.playlist-card[data-playlist-id]').forEach((card) => {
    const playlistId = Number(card.getAttribute('data-playlist-id'))
    if (playlistId <= 0) {
      return
    }

    const rect = card.getBoundingClientRect()
    const top = clamp(rect.top - columnRect.top, 0, columnHeight)
    const bottom = clamp(rect.bottom - columnRect.top, 0, columnHeight)
    measuredBoundsByPlaylistId.set(playlistId, {
      top,
      bottom: Math.max(top, bottom),
    })
  })

  return {
    columnNode,
    columnHeight,
    placements: placements.map((placement) => {
      const playlistId = Number(placement?.item?.playlist?.id || 0)
      const measuredBounds = measuredBoundsByPlaylistId.get(playlistId)
      if (!measuredBounds) {
        return placement
      }

      return {
        ...placement,
        top: measuredBounds.top,
        bottom: measuredBounds.bottom,
        height: Math.max(0, measuredBounds.bottom - measuredBounds.top),
      }
    }),
  }
}

function resolvePlaylistGapTarget(columnIndex, clientY) {
  const {
    columnNode,
    placements,
    columnHeight,
  } = getMeasuredPlaylistPlacementsForColumn(columnIndex)
  if (!columnNode) {
    return null
  }

  if (!placements.length) {
    return {
      columnIndex,
      playlistId: 0,
      position: 'before',
      y: 0,
    }
  }

  const columnRect = columnNode.getBoundingClientRect()
  const relativeY = clamp(clientY - columnRect.top, 0, columnHeight)
  const gapTargets = []
  const firstPlacement = placements[0]
  gapTargets.push({
    playlistId: firstPlacement.item.playlist.id,
    position: 'before',
    y: Math.max(0, firstPlacement.top),
  })

  for (let index = 1; index < placements.length; index += 1) {
    const previousPlacement = placements[index - 1]
    const nextPlacement = placements[index]
    gapTargets.push({
      playlistId: nextPlacement.item.playlist.id,
      position: 'before',
      y: (previousPlacement.bottom + nextPlacement.top) / 2,
    })
  }

  const lastPlacement = placements[placements.length - 1]
  gapTargets.push({
    playlistId: lastPlacement.item.playlist.id,
    position: 'after',
    y: lastPlacement.bottom,
  })

  let closestGapTarget = gapTargets[0]
  let closestDistance = Math.abs(relativeY - closestGapTarget.y)

  for (let index = 1; index < gapTargets.length; index += 1) {
    const candidate = gapTargets[index]
    const distance = Math.abs(relativeY - candidate.y)
    if (distance < closestDistance) {
      closestDistance = distance
      closestGapTarget = candidate
    }
  }

  return {
    columnIndex,
    ...closestGapTarget,
  }
}

function resolvePlaylistDropTarget(event) {
  const dragState = renderRuntime.playlistDragState
  if (!dragState || dragState.tab !== state.activeTab) {
    return null
  }

  const target = event.target instanceof Element ? event.target : null
  const column = resolvePlaylistDropColumn(target, event.clientX)
  if (!column) {
    return null
  }

  const gapTarget = resolvePlaylistGapTarget(column.columnIndex, event.clientY)
  if (!gapTarget) {
    return null
  }

  const targetPlaylistId = Number(gapTarget.playlistId)
  const position = gapTarget.position
  const plan = buildPlaylistMovePlan({
    sourcePlaylistId: dragState.sourcePlaylistId,
    targetPlaylistId,
    position,
    columnIndex: column.columnIndex,
  })
  if (!plan) {
    return null
  }

  return {
    indicator: {
      columnIndex: column.columnIndex,
      playlistId: targetPlaylistId,
      position,
      y: gapTarget.y,
    },
    plan,
  }
}

function getDraggedTrackIdsForRow(playlistId, trackId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  const normalizedTrackId = Number(trackId || 0)
  const playlist = getPlaylistById(normalizedPlaylistId)
  if (!playlist || normalizedTrackId <= 0) {
    return []
  }

  const useSelection = Number(renderRuntime.selectedPlaylistId || 0) === normalizedPlaylistId
    && isTrackSelected(normalizedPlaylistId, normalizedTrackId)
  if (!useSelection) {
    return [normalizedTrackId]
  }

  const selectedTrackIds = playlist.tracks
    .filter((track) => isTrackSelected(normalizedPlaylistId, track.id))
    .map((track) => Number(track.id))
  return selectedTrackIds.length ? selectedTrackIds : [normalizedTrackId]
}

function buildDropTargetForRow(dragState, row, clientY) {
  const playlistId = Number(row.getAttribute('data-playlist-id'))
  const playlist = getPlaylistById(playlistId)
  const hoveredTrackId = Number(row.getAttribute('data-track-id'))

  if (!playlist || !canMutatePlaylistOrder(playlist)) {
    return null
  }

  const hoveredIndex = playlist.tracks.findIndex((track) => track.id === hoveredTrackId)
  if (hoveredIndex === -1) {
    return null
  }

  const rect = row.getBoundingClientRect()
  const position = clientY < rect.top + (rect.height / 2) ? 'before' : 'after'
  const targetIndex = position === 'before' ? hoveredIndex : hoveredIndex + 1

  const plan = buildTrackMovePlan({
    sourcePlaylistId: dragState.sourcePlaylistId,
    targetPlaylistId: playlist.id,
    trackId: dragState.trackId,
    trackIds: dragState.trackIds,
    targetIndex,
    targetPlacementMode: 'preserve-lower-bound',
  })
  if (!plan) {
    return null
  }

  return {
    indicator: {
      type: 'row',
      playlistId: playlist.id,
      trackId: hoveredTrackId,
      position,
    },
    plan,
  }
}

function buildDropTargetForCard(dragState, card, position) {
  const playlistId = Number(card.getAttribute('data-playlist-id'))
  const playlist = getPlaylistById(playlistId)
  if (!playlist || !canMutatePlaylistOrder(playlist)) {
    return null
  }

  const targetIndex = position === 'start' ? 0 : playlist.tracks.length

  const plan = buildTrackMovePlan({
    sourcePlaylistId: dragState.sourcePlaylistId,
    targetPlaylistId: playlist.id,
    trackId: dragState.trackId,
    trackIds: dragState.trackIds,
    targetIndex,
    targetPlacementMode: 'prefer-artist',
  })
  if (!plan) {
    return null
  }

  return {
    indicator: {
      type: 'card',
      playlistId: playlist.id,
      position,
    },
    plan,
  }
}

function resolveTrackDropTarget(event) {
  const dragState = renderRuntime.dragState
  if (!dragState) {
    return null
  }

  const target = event.target instanceof Element ? event.target : null
  if (!target) {
    return null
  }

  const row = target.closest('.track-row[data-play-track]')
  if (row) {
    return buildDropTargetForRow(dragState, row, event.clientY)
  }

  const header = target.closest('.playlist-header')
  const headerCard = header?.closest('.playlist-card[data-playlist-id]')
  if (headerCard) {
    return buildDropTargetForCard(dragState, headerCard, 'start')
  }

  const card = target.closest('.playlist-card[data-playlist-id]')
  if (card) {
    return buildDropTargetForCard(dragState, card, 'end')
  }

  return null
}

function handlePlaylistHeaderDragStart(event, handle) {
  const sourcePlaylistId = Number(handle.getAttribute('data-drag-playlist'))
  const playlist = getPlaylistById(sourcePlaylistId)
  const tab = getPlaylistTab(playlist)
  if (!playlist || !tab || tab !== state.activeTab) {
    event.preventDefault()
    return
  }

  clearTrackDragState()
  clearPlaylistDragState()
  renderRuntime.playlistDragState = {
    tab,
    sourcePlaylistId,
  }

  const sourceCard = handle.closest('.playlist-card[data-playlist-id]')
  renderRuntime.playlistDragSourceCard = sourceCard instanceof HTMLElement ? sourceCard : null
  renderRuntime.playlistDragSourceCard?.classList.add('is-playlist-dragging')
  closeContextMenu()
  hideAlbumHoverPreview()

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `playlist:${tab}:${sourcePlaylistId}`)
  }
}

function startTrackDrag(row, dataTransfer = null) {
  const sourcePlaylistId = Number(row?.getAttribute('data-playlist-id'))
  const trackId = Number(row?.getAttribute('data-track-id'))
  const playlist = getPlaylistById(sourcePlaylistId)
  const trackIds = getDraggedTrackIdsForRow(sourcePlaylistId, trackId)

  if (!row || !playlist || !canMutatePlaylistOrder(playlist) || !trackIds.length) {
    return false
  }

  clearTrackSelection()
  clearPlaylistDragState()
  clearTrackDragState()
  renderRuntime.dragState = {
    sourcePlaylistId,
    trackId,
    trackIds,
  }

  renderRuntime.dragSourceRow = row
  row.blur()
  const draggedTrackIdSet = new Set(trackIds)
  refs.wallColumns.querySelectorAll(`.track-row[data-playlist-id="${sourcePlaylistId}"]`).forEach((trackRow) => {
    const rowTrackId = Number(trackRow.getAttribute('data-track-id'))
    trackRow.classList.toggle('is-dragging', draggedTrackIdSet.has(rowTrackId))
  })
  closeContextMenu()
  hideAlbumHoverPreview()

  if (dataTransfer) {
    dataTransfer.effectAllowed = isLikedPlaylist(playlist) ? 'copyMove' : 'move'
    dataTransfer.setData('text/plain', `${sourcePlaylistId}:${trackIds.join(',')}`)
  }

  return true
}

function handleTrackPointerDragStart(event) {
  if (event.button !== 0 || event.isPrimary === false) {
    return
  }

  const target = event.target instanceof Element ? event.target : null
  if (!target || target.closest('[data-drag-track]')) {
    return
  }

  const row = target.closest('.track-row[data-play-track][data-track-sortable="true"]')
  if (!row) {
    return
  }

  renderRuntime.trackPointerDragState = {
    pointerId: event.pointerId,
    row,
    startX: event.clientX,
    startY: event.clientY,
    clientX: event.clientX,
    clientY: event.clientY,
    active: false,
  }
}

function resolveTrackPointerDropTarget(pointerState) {
  const target = document.elementFromPoint(pointerState.clientX, pointerState.clientY)
  if (!(target instanceof Element)) {
    return null
  }

  return resolveTrackDropTarget({
    target,
    clientY: pointerState.clientY,
  })
}

function handleTrackPointerDragMove(event) {
  const pointerState = renderRuntime.trackPointerDragState
  if (!pointerState || pointerState.pointerId !== event.pointerId) {
    return
  }

  pointerState.clientX = event.clientX
  pointerState.clientY = event.clientY

  if (!pointerState.active) {
    const distance = Math.hypot(
      event.clientX - pointerState.startX,
      event.clientY - pointerState.startY
    )
    if (distance < TRACK_POINTER_DRAG_THRESHOLD_PX) {
      return
    }

    if (!startTrackDrag(pointerState.row)) {
      cancelTrackPointerDrag()
      return
    }
    pointerState.active = true
  }

  event.preventDefault()
  const dropTarget = resolveTrackPointerDropTarget(pointerState)
  if (!dropTarget) {
    clearDragIndicator()
    return
  }
  setDragIndicator(dropTarget.indicator)
}

function suppressTrackPointerDragClick(row) {
  const info = getTrackRowSelectionInfo(row)
  renderRuntime.trackPointerDragSuppressedKey = info?.key || ''
  renderRuntime.trackPointerDragSuppressUntil = window.performance.now() + TRACK_POINTER_DRAG_CLICK_SUPPRESS_MS
}

function consumeSuppressedTrackPointerDragClick(row) {
  const info = getTrackRowSelectionInfo(row)
  if (
    !info
    || info.key !== renderRuntime.trackPointerDragSuppressedKey
    || window.performance.now() > renderRuntime.trackPointerDragSuppressUntil
  ) {
    return false
  }

  renderRuntime.trackPointerDragSuppressedKey = ''
  renderRuntime.trackPointerDragSuppressUntil = 0
  return true
}

function handleTrackPointerDragEnd(event) {
  const pointerState = renderRuntime.trackPointerDragState
  if (!pointerState || pointerState.pointerId !== event.pointerId) {
    return
  }

  pointerState.clientX = event.clientX
  pointerState.clientY = event.clientY
  renderRuntime.trackPointerDragState = null
  if (!pointerState.active) {
    return
  }

  event.preventDefault()
  const dropTarget = resolveTrackPointerDropTarget(pointerState)
  suppressTrackPointerDragClick(pointerState.row)
  clearTrackDragState()
  if (dropTarget) {
    void commitTrackMovePlan(dropTarget.plan)
  }
}

function cancelTrackPointerDrag() {
  const wasActive = Boolean(renderRuntime.trackPointerDragState?.active)
  renderRuntime.trackPointerDragState = null
  if (wasActive) {
    clearTrackDragState()
  }
}

function handleWallDragStart(event) {
  const target = event.target instanceof Element ? event.target : null
  const playlistHandle = target?.closest('[data-drag-playlist]')
  if (playlistHandle) {
    handlePlaylistHeaderDragStart(event, playlistHandle)
    return
  }

  const trackDragHandle = target?.closest('[data-drag-track]')
  const row = trackDragHandle?.closest('.track-row[data-play-track]')

  if (!row) {
    event.preventDefault()
    return
  }

  if (!startTrackDrag(row, event.dataTransfer)) {
    event.preventDefault()
    return
  }
  row.addEventListener('dragend', scheduleTrackDragStateCleanup, { once: true })
}

function handleWallDragOver(event) {
  if (renderRuntime.playlistDragState) {
    const playlistDropTarget = resolvePlaylistDropTarget(event)
    if (!playlistDropTarget) {
      clearPlaylistDragIndicator()
      return
    }

    event.preventDefault()
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move'
    }
    setPlaylistDragIndicator(playlistDropTarget.indicator)
    return
  }

  if (!renderRuntime.dragState) {
    return
  }

  const dropTarget = resolveTrackDropTarget(event)
  if (!dropTarget) {
    clearDragIndicator()
    return
  }

  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = dropTarget.plan.keepSource ? 'copy' : 'move'
  }
  setDragIndicator(dropTarget.indicator)
}

function handleWallDrop(event) {
  if (renderRuntime.playlistDragState) {
    const playlistDropTarget = resolvePlaylistDropTarget(event)
    clearPlaylistDragState()

    if (!playlistDropTarget) {
      return
    }

    event.preventDefault()
    applyPlaylistMovePlan(playlistDropTarget.plan)
    return
  }

  if (!renderRuntime.dragState) {
    return
  }

  const dropTarget = resolveTrackDropTarget(event)
  clearTrackDragState()

  if (!dropTarget) {
    return
  }

  event.preventDefault()
  void commitTrackMovePlan(dropTarget.plan)
}

function handleWallDragEnd() {
  clearPlaylistDragState()
  clearTrackDragState()
}

function clearCurrentPlayback() {
  state.playIntentToken += 1
  state.playToken += 1
  refs.audio.pause()
  cancelDeferredPauseRecord()
  refs.audio.removeAttribute('src')
  refs.audio.load()
  state.queue = []
  state.queueMode = ''
  state.queuePlaylistId = null
  state.queueContextLabel = ''
  state.queueIndex = -1
  state.currentTrackId = null
  state.isPlaying = false
  state.isResolving = false
  state.isPreview = false
  state.playRecord = null
  state.currentPlaybackRequestedQuality = ''
  state.currentPlaybackResolvedLevel = ''
  scheduleRemotePlaybackPublish({ includeQueue: true })
}

async function addDirectSongTrackFromContextMenu(targetPlaylistId) {
  const context = renderRuntime.contextMenuTrack
  closeContextMenu()

  if (!context || Number(targetPlaylistId || 0) <= 0) {
    return
  }

  const targetPlaylist = getPlaylistById(targetPlaylistId)
  const track = context.track || (context.tracks || [])[0] || null
  if (!targetPlaylist || !track || Number(track.id || 0) <= 0 || !canMutatePlaylistOrder(targetPlaylist)) {
    return
  }

  if (targetPlaylist.tracks.some((item) => Number(item.id || 0) === Number(track.id || 0))) {
    showToast(TEXT.addedToPlaylist)
    return
  }

  if (!appBridge || typeof appBridge.addTrackToPlaylist !== 'function') {
    showToast(TEXT.addToPlaylistFailed, 'error')
    return
  }

  const result = await appBridge.addTrackToPlaylist(targetPlaylistId, track)
  if (!result?.ok) {
    showToast(result?.error || TEXT.addToPlaylistFailed, 'error')
    return
  }

  const nextPlaylist = buildPlaylistWithTrackAdded(targetPlaylist, track)
  setPlaylists(sortWallPlaylists(state.playlists.map((item) => item.id === targetPlaylist.id ? nextPlaylist : item)))
  syncQueueWithPlaylists()
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(`${TEXT.addToPlaylistDone}\uff1a${targetPlaylist.name}`)
}

async function addOrTransferTrackFromContextMenu(targetPlaylistId) {
  const context = renderRuntime.contextMenuTrack
  if (context?.sourceType === 'direct-song-search') {
    await addDirectSongTrackFromContextMenu(targetPlaylistId)
    return
  }

  await transferTrackFromContextMenu(targetPlaylistId)
}

async function transferTrackFromContextMenu(targetPlaylistId) {
  const context = renderRuntime.contextMenuTrack
  closeContextMenu()

  if (!context || Number(targetPlaylistId || 0) <= 0) {
    return
  }

  const sourcePlaylist = getPlaylistById(context.playlistId)
  const targetPlaylist = getPlaylistById(targetPlaylistId)
  const tracks = (context.tracks || [context.track]).filter((track) => track && Number(track.id) > 0)
  const keepSource = Boolean(context.keepSource)

  if (!sourcePlaylist || !targetPlaylist || !tracks.length || !canMutatePlaylistOrder(targetPlaylist)) {
    return
  }

  if (!keepSource && !canMutatePlaylistOrder(sourcePlaylist)) {
    return
  }

  const tracksToAdd = tracks.filter((track) => !targetPlaylist.tracks.some((item) => item.id === track.id))
  if (!tracksToAdd.length) {
    return
  }

  clearTrackSelection()
  const movedTrackIdSet = new Set(tracksToAdd.map((track) => Number(track.id)))
  const plan = {
    samePlaylist: false,
    keepSource,
    sourcePlaylist,
    targetPlaylist,
    tracks: tracksToAdd,
    trackIds: [...movedTrackIdSet],
    track: tracksToAdd.find((track) => track.id === Number(context.track?.id)) || tracksToAdd[0] || null,
    sourceTracks: normalizeTrackPositions(
      keepSource
        ? sourcePlaylist.tracks.slice()
        : sourcePlaylist.tracks.filter((item) => !movedTrackIdSet.has(Number(item.id)))
    ),
    targetTracks: insertTracksWithArtistAnchor(
      targetPlaylist.tracks,
      tracksToAdd,
      targetPlaylist.tracks.length,
      'prefer-artist'
    ),
  }

  await commitTrackMovePlan(plan)

  /*
  const finalPlaylists = nextPlaylists.map((playlist) => {
    if (playlist.id === nextTargetPlaylist.id) {
      return nextTargetPlaylist
    }
    if (nextSourcePlaylist && playlist.id === nextSourcePlaylist.id) {
      return nextSourcePlaylist
    }
    return playlist
  })

  setPlaylists(sortWallPlaylists(finalPlaylists))
  clearTrackSelection()
  if (removedCurrentTrack) {
    clearCurrentPlayback()
  } else if (!(state.queuePlaylistId === null && state.currentTrackId === null)) {
    syncQueueWithPlaylists()
  }
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(`${context.keepSource ? TEXT.copyToPlaylistDone : TEXT.moveToPlaylistDone}\uff1a${targetPlaylist.name}`)
  return
  showToast(`${context.keepSource ? TEXT.copyToPlaylistDone : TEXT.moveToPlaylistDone}：${targetPlaylist.name}`)
  */
}

async function removeTrackFromContextMenu() {
  const context = renderRuntime.contextMenuTrack
  closeContextMenu()

  if (!context) {
    return
  }

  const playlist = getPlaylistById(context.playlistId)
  if (!playlist) {
    return
  }

  const tracks = (context.tracks || [context.track]).filter((track) => track && Number(track.id) > 0)
  let nextPlaylist = playlist
  let removedCurrentTrack = false

  for (const track of tracks) {
    const result = await appBridge.removeTrackFromPlaylist(context.playlistId, track.id)
    if (!result.ok) {
      if (nextPlaylist !== playlist) {
        const partialPlaylists = state.playlists.map((item) => item.id === playlist.id ? nextPlaylist : item)
        setPlaylists(sortWallPlaylists(partialPlaylists))
        if (removedCurrentTrack) {
          clearCurrentPlayback()
        } else {
          syncQueueWithPlaylists()
        }
        renderTabs()
        renderHeader()
        renderPlayer()
        applyFilters({ syncAll: true })
      }
      showToast(result.error || TEXT.removeFromPlaylistFailed, 'error')
      clearTrackSelection()
      return
    }

    nextPlaylist = buildPlaylistWithoutTrack(nextPlaylist, track.id)
    removedCurrentTrack = removedCurrentTrack
      || (state.queuePlaylistId === context.playlistId && state.currentTrackId === track.id)
  }

  const nextPlaylists = state.playlists.map((item) => item.id === playlist.id ? nextPlaylist : item)
  setPlaylists(sortWallPlaylists(nextPlaylists))
  clearTrackSelection()

  if (removedCurrentTrack) {
    clearCurrentPlayback()
  } else {
    syncQueueWithPlaylists()
  }

  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(TEXT.removeFromPlaylistDone)
}

function syncWallPlaybackState() {
  const nextTrackKey = state.currentTrackId && state.queuePlaylistId && state.queueMode === 'playlist'
    ? `${state.queuePlaylistId}:${state.currentTrackId}`
    : ''
  const nextRecommendationKey = state.currentTrackId && state.queuePlaylistId && state.queueMode === 'recommendation'
    ? `${state.queuePlaylistId}:${state.currentTrackId}`
    : ''

  if (renderRuntime.renderedTrackKey && renderRuntime.renderedTrackKey !== nextTrackKey) {
    updateTrackRowState(renderRuntime.renderedTrackKey, false)
  }

  if (renderRuntime.renderedRecommendationKey && renderRuntime.renderedRecommendationKey !== nextRecommendationKey) {
    updateRecommendationRowState(renderRuntime.renderedRecommendationKey, false)
  }

  if (renderRuntime.renderedPlaylistId && renderRuntime.renderedPlaylistId !== state.queuePlaylistId) {
    updatePlaylistCardState(renderRuntime.renderedPlaylistId, false)
  }

  if (nextTrackKey) {
    updateTrackRowState(nextTrackKey, true)
  }

  if (nextRecommendationKey) {
    updateRecommendationRowState(nextRecommendationKey, true)
  }

  if (state.queuePlaylistId) {
    updatePlaylistCardState(state.queuePlaylistId, true)
  }

  renderRuntime.renderedTrackKey = nextTrackKey
  renderRuntime.renderedRecommendationKey = nextRecommendationKey
  renderRuntime.renderedPlaylistId = state.queuePlaylistId || null
  renderDirectSongSearchPanel()
}

function updateTrackRowState(trackKey, isPlaying) {
  const [playlistId, trackId] = String(trackKey).split(':')
  const row = refs.wallColumns.querySelector(`.track-row[data-playlist-id="${playlistId}"][data-track-id="${trackId}"]`)
  if (!row) {
    return
  }

  row.classList.toggle('is-playing', isPlaying)
}

function updateRecommendationRowState(trackKey, isPlaying) {
  const [playlistId, trackId] = String(trackKey).split(':')
  const row = refs.wallColumns.querySelector(`.recommendation-play-btn[data-playlist-id="${playlistId}"][data-track-id="${trackId}"]`)
  if (!row) {
    return
  }

  row.classList.toggle('is-playing', isPlaying)
}

function updatePlaylistCardState(playlistId, isCurrent) {
  const cards = refs.wallColumns.querySelectorAll(`.playlist-card[data-playlist-id="${playlistId}"]`)
  if (!cards.length) {
    return
  }

  cards.forEach((card) => {
    card.classList.toggle('is-current', isCurrent)
  })
}

function isOwnedPlaylist(playlist) {
  return Number(playlist.creatorId || 0) === Number(state.account?.userId || 0)
}

function isLikedPlaylist(playlist) {
  return Number(playlist?.specialType || 0) === 5
}

function normalizeSpotifyPlaybackLookupText(input) {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildSpotifyPlaybackSearchQuery(track) {
  return [
    track?.name || '',
    Array.isArray(track?.artists) ? track.artists.slice(0, 2).join(' ') : '',
  ].filter(Boolean).join(' ').trim()
}

function scoreSpotifyPlaybackCandidate(sourceTrack, candidate) {
  const sourceName = normalizeSpotifyPlaybackLookupText(sourceTrack?.name)
  const candidateName = normalizeSpotifyPlaybackLookupText(candidate?.name)
  const sourceAlbum = normalizeSpotifyPlaybackLookupText(sourceTrack?.album)
  const candidateAlbum = normalizeSpotifyPlaybackLookupText(candidate?.album)
  const sourceArtists = new Set((sourceTrack?.artists || []).map(normalizeSpotifyPlaybackLookupText).filter(Boolean))
  const candidateArtists = new Set((candidate?.artists || []).map(normalizeSpotifyPlaybackLookupText).filter(Boolean))
  let score = 0

  if (sourceName && candidateName) {
    if (sourceName === candidateName) {
      score += 80
    } else if (sourceName.includes(candidateName) || candidateName.includes(sourceName)) {
      score += 45
    }
  }

  for (const artist of sourceArtists) {
    if (candidateArtists.has(artist)) {
      score += 35
    }
  }

  if (sourceAlbum && candidateAlbum && sourceAlbum === candidateAlbum) {
    score += 15
  }

  const sourceDuration = Number(sourceTrack?.durationMs || 0)
  const candidateDuration = Number(candidate?.durationMs || 0)
  if (sourceDuration > 0 && candidateDuration > 0) {
    const diffSeconds = Math.abs(sourceDuration - candidateDuration) / 1000
    if (diffSeconds <= 3) {
      score += 25
    } else if (diffSeconds <= 10) {
      score += 12
    } else if (diffSeconds > 30) {
      score -= 20
    }
  }

  return score
}

function pickSpotifyPlaybackCandidate(sourceTrack, candidates) {
  return (candidates || [])
    .map((track) => ({
      track: normalizePlaylistTrack(track),
      score: scoreSpotifyPlaybackCandidate(sourceTrack, track),
    }))
    .filter((entry) => entry.track.id > 0)
    .sort((left, right) => right.score - left.score)[0]?.track || null
}

async function resolveSpotifyTrackForPlayback(track) {
  if (!track || getTrackSourcePlatform(track) !== 'spotify') {
    return track
  }

  const currentPlaybackTrackId = Number(track.playbackTrackId || track.resolvedTrackId || 0)
  if (currentPlaybackTrackId > 0) {
    return {
      ...track,
      playbackTrackId: currentPlaybackTrackId,
      playbackSourcePlatform: track.playbackSourcePlatform || 'netease',
    }
  }

  if (!appBridge || typeof appBridge.searchSongs !== 'function') {
    if (track.externalUrl) {
      await openExternalUrl(track.externalUrl, TEXT.spotifyOpenFailed)
    } else {
      showToast(TEXT.spotifyPlaybackUnmatched, 'error')
    }
    return null
  }

  const query = buildSpotifyPlaybackSearchQuery(track)
  if (!query) {
    showToast(TEXT.spotifyPlaybackUnmatched, 'error')
    return null
  }

  const result = await appBridge.searchSongs(query, { limit: 12 })
  if (!result?.ok) {
    showToast(result?.error || TEXT.spotifyPlaybackUnmatched, 'error')
    return null
  }

  const matchedTrack = pickSpotifyPlaybackCandidate(track, result.tracks || [])
  if (!matchedTrack) {
    showToast(TEXT.spotifyPlaybackUnmatched, 'error')
    return null
  }

  return {
    ...track,
    playbackTrackId: matchedTrack.id,
    playbackSourcePlatform: 'netease',
    resolvedTrackId: matchedTrack.id,
    albumCoverUrl: track.albumCoverUrl || matchedTrack.albumCoverUrl,
    durationMs: Number(track.durationMs || 0) || matchedTrack.durationMs,
  }
}

function replaceQueueTrackAt(index, track) {
  if (index < 0 || index >= state.queue.length || !track) {
    return
  }

  state.queue = state.queue.map((item, itemIndex) => itemIndex === index ? track : item)
  if (state.shuffleOrderQueue) {
    state.shuffleOrderQueue = state.queue
  }
  scheduleRemotePlaybackPublish({ includeQueue: true })
}

async function playSpotifyPlaylist(playlist, trackId, intentToken) {
  if (!playlist || !playlist.tracks.length) {
    return
  }

  let queueTracks = (playlist.tracks || []).map((track) => normalizePlaylistTrack(track))
  let queueIndex = queueTracks.findIndex((track) => Number(track.id || 0) === Number(trackId || 0))
  if (queueIndex === -1 || !queueTracks.length) {
    return
  }

  if (appBridge && typeof appBridge.resolveSpotifyPlayback === 'function') {
    const result = await appBridge.resolveSpotifyPlayback(playlist)
    if (intentToken !== state.playIntentToken) {
      return
    }
    if (result?.ok && Array.isArray(result.resolvedTracks) && result.resolvedTracks.length) {
      const resolvedTracks = result.resolvedTracks.map((track) => normalizePlaylistTrack(track))
      const resolvedQueueIndex = resolvedTracks.findIndex((track) => Number(track.id || 0) === Number(trackId || 0))
      if (resolvedQueueIndex >= 0) {
        queueTracks = resolvedTracks
        queueIndex = resolvedQueueIndex
      }
    }
  }

  state.queue = queueTracks
  state.queueMode = 'playlist'
  state.queuePlaylistId = playlist.id
  state.queueContextLabel = ''
  await playQueueIndex(queueIndex, { intentToken })
}

async function playFromPlaylist(playlistId, trackId) {
  const intentToken = ++state.playIntentToken
  const playlist = getPlaylistById(playlistId)
  if (!playlist || !playlist.tracks.length) return
  if (getPlaylistSourcePlatform(playlist) === 'spotify') {
    await playSpotifyPlaylist(playlist, trackId, intentToken)
    return
  }
  const selectedTrack = (playlist.tracks || []).find((track) => track.id === trackId)
  const queueTracks = (playlist.tracks || []).map((track) => normalizePlaylistTrack(track))
  if (!selectedTrack || !queueTracks.length) {
    return
  }
  const queueIndex = queueTracks.findIndex((track) => track.id === trackId)
  if (queueIndex === -1) return
  state.queue = queueTracks
  state.queueMode = 'playlist'
  state.queuePlaylistId = playlistId
  state.queueContextLabel = ''
  await playQueueIndex(queueIndex, { intentToken })
}

async function playRecommendedTrack(playlistId, trackId) {
  const intentToken = ++state.playIntentToken
  const playlist = getPlaylistById(playlistId)
  const recommendationState = ensureRecommendationState(playlistId)
  const queue = recommendationState.tracks || []
  const queueIndex = queue.findIndex((track) => track.id === Number(trackId))
  if (!queue.length || queueIndex === -1) {
    return
  }

  state.queue = queue
  state.queueMode = 'recommendation'
  state.queuePlaylistId = playlistId
  state.queueContextLabel = playlist ? `${playlist.name} / ${TEXT.recommendationsTitle}` : TEXT.recommendationsTitle
  await playQueueIndex(queueIndex, { intentToken })
}

function waitForAudioMetadata(timeoutMs = AUDIO_SOURCE_WAIT_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    let settled = false
    let timer = 0

    const cleanup = () => {
      refs.audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      refs.audio.removeEventListener('error', handleError)
      if (timer) {
        window.clearTimeout(timer)
        timer = 0
      }
    }

    const handleLoadedMetadata = () => {
      if (settled) {
        return
      }

      settled = true
      cleanup()
      resolve()
    }

    const handleError = () => {
      if (settled) {
        return
      }

      settled = true
      cleanup()
      reject(new Error(TEXT.unavailableTrack))
    }

    refs.audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    refs.audio.addEventListener('error', handleError)
    timer = window.setTimeout(() => {
      if (settled) {
        return
      }

      settled = true
      cleanup()
      reject(new Error(TEXT.playbackFailed))
    }, timeoutMs)
  })
}

function getPlaybackResolveTimeoutMs() {
  const override = Number(window.__mockPlaybackResolveTimeoutMs || 0)
  if (Number.isFinite(override) && override > 0) {
    return Math.max(50, Math.round(override))
  }

  return PLAYBACK_RESOLVE_TIMEOUT_MS
}

function withPlaybackResolveTimeout(promise, timeoutMs = getPlaybackResolveTimeoutMs()) {
  return new Promise((resolve, reject) => {
    let settled = false
    let timer = window.setTimeout(() => {
      if (settled) {
        return
      }

      settled = true
      timer = 0
      reject(new Error(TEXT.playbackResolveTimeout))
    }, timeoutMs)

    Promise.resolve(promise).then(
      (value) => {
        if (settled) {
          return
        }

        settled = true
        if (timer) {
          window.clearTimeout(timer)
          timer = 0
        }
        resolve(value)
      },
      (error) => {
        if (settled) {
          return
        }

        settled = true
        if (timer) {
          window.clearTimeout(timer)
          timer = 0
        }
        reject(error)
      }
    )
  })
}

async function loadResolvedAudioSource(url, { resumeAtSeconds = 0, autoplay = true } = {}) {
  const needsMetadata = resumeAtSeconds > 0 || !autoplay
  refs.audio.src = url

  if (needsMetadata) {
    const metadataReady = waitForAudioMetadata()
    refs.audio.load()
    await metadataReady

    if (resumeAtSeconds > 0 && Number.isFinite(refs.audio.duration) && refs.audio.duration > 0) {
      refs.audio.currentTime = Math.min(
        resumeAtSeconds,
        Math.max(0, refs.audio.duration - 0.25)
      )
    }
  }

  if (autoplay) {
    await refs.audio.play()
  }
}

async function resolveQueueTrackSource(track, options = {}) {
  const requestedQuality = getRequestedAudioQualityPreference(
    options?.preferredQuality ?? state.settings.defaultAudioQuality
  )
  const autoplay = options?.autoplay !== false
  const resumeAtSeconds = Math.max(0, Number(options?.resumeAtSeconds || 0) || 0)
  const shouldRecordPlay = Boolean(options?.recordPlay)
  const playbackTrackId = Number(track?.playbackTrackId || track?.id || 0)
  if (shouldRecordPlay) {
    maybeRecordCurrentTrackPlay()
    state.playRecord = null
  }

  state.currentTrackId = track.id
  state.isResolving = true
  state.isPreview = false
  // 切歌时先把底部标题/元数据刷出来；歌单墙高亮和搜索面板属于次要工作，放到下一帧。
  renderPlayer()
  const syncPlaybackDecorations = () => {
    if (state.currentTrackId === track.id && state.isResolving) syncWallPlaybackState()
  }
  if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(syncPlaybackDecorations)
  else syncPlaybackDecorations()
  void pushLyricsForCurrentTrack()

  const token = ++state.playToken
  try {
    const result = await withPlaybackResolveTimeout(appBridge.getSongUrl(playbackTrackId, {
      preferredQuality: requestedQuality,
    }))
    if (token !== state.playToken) {
      return { ok: false, cancelled: true }
    }

    state.isResolving = false

    if (!result.ok || !result.url) {
      if (!refs.audio.src || state.currentTrackId === track.id) {
        state.currentPlaybackRequestedQuality = ''
        state.currentPlaybackResolvedLevel = ''
      }
      showToast(result.error || TEXT.noPlayableUrl, 'error')
      return { ok: false }
    }

    state.isPreview = isPreviewByDuration(track.durationMs, result.streamDurationMs)
    await loadResolvedAudioSource(result.url, {
      resumeAtSeconds,
      autoplay,
    })
    state.currentPlaybackRequestedQuality = requestedQuality
    state.currentPlaybackResolvedLevel = String(result.level || '')
    if (shouldRecordPlay && playbackTrackId > 0) {
      beginTrackPlayRecord(track, playbackTrackId)
      maybeRecordCurrentTrackPlay()
    }
  } catch (error) {
    if (token !== state.playToken) {
      return { ok: false, cancelled: true }
    }

    state.isResolving = false
    if (!refs.audio.src || state.currentTrackId === track.id) {
      state.currentPlaybackRequestedQuality = ''
      state.currentPlaybackResolvedLevel = ''
    }
    if ((error.message || '') !== TEXT.unavailableTrack) {
      showToast(error.message || TEXT.playbackFailed, 'error')
    }
    return { ok: false }
  } finally {
    if (token === state.playToken) {
      renderPlayer()
      syncWallPlaybackState()
    }
  }

  return { ok: true }
}

function scheduleAudioQualityRefresh(reason = AUDIO_QUALITY_REFRESH_REASON_SETTINGS) {
  renderRuntime.pendingAudioQualityRefreshReason = reason === AUDIO_QUALITY_REFRESH_REASON_NETWORK
    && renderRuntime.pendingAudioQualityRefreshReason === AUDIO_QUALITY_REFRESH_REASON_SETTINGS
    ? AUDIO_QUALITY_REFRESH_REASON_SETTINGS
    : reason
  window.clearTimeout(renderRuntime.audioQualityRefreshTimer)
  renderRuntime.audioQualityRefreshTimer = window.setTimeout(() => {
    const refreshReason = renderRuntime.pendingAudioQualityRefreshReason || reason
    renderRuntime.audioQualityRefreshTimer = 0
    renderRuntime.pendingAudioQualityRefreshReason = ''
    void refreshCurrentTrackAudioQuality(refreshReason)
  }, AUDIO_QUALITY_SWITCH_DEBOUNCE_MS)
}

async function refreshCurrentTrackAudioQuality(reason = AUDIO_QUALITY_REFRESH_REASON_SETTINGS) {
  const track = getCurrentTrack()
  if (!track || !refs.audio.src || state.isResolving || navigator.onLine === false) {
    return
  }

  const nextRequestedQuality = getRequestedAudioQualityPreference()
  if (nextRequestedQuality === state.currentPlaybackRequestedQuality) {
    return
  }

  // Keep passive connection telemetry from interrupting the current song mid-playback.
  if (reason === AUDIO_QUALITY_REFRESH_REASON_NETWORK && state.isPlaying) {
    return
  }

  await resolveQueueTrackSource(track, {
    preferredQuality: state.settings.defaultAudioQuality,
    resumeAtSeconds: Number.isFinite(refs.audio.currentTime) ? refs.audio.currentTime : 0,
    autoplay: !refs.audio.paused,
    recordPlay: false,
  })
}

async function playQueueIndex(index, options = {}) {
  const providedIntentToken = Number(options?.intentToken || 0)
  const intentToken = providedIntentToken > 0
    ? providedIntentToken
    : ++state.playIntentToken
  if (intentToken !== state.playIntentToken) {
    return
  }
  if (!state.queue.length || index < 0 || index >= state.queue.length) return
  state.queueIndex = index
  if (state.shuffle) {
    syncShufflePosition(index)
  }
  let track = state.queue[index]
  if (getTrackSourcePlatform(track) === 'spotify') {
    showToast(TEXT.spotifyPlaybackResolving)
    const resolvedTrack = await resolveSpotifyTrackForPlayback(track)
    if (intentToken !== state.playIntentToken) {
      return
    }
    if (!resolvedTrack) {
      return
    }

    replaceQueueTrackAt(index, resolvedTrack)
    track = resolvedTrack
  }

  await resolveQueueTrackSource(track, { recordPlay: true })
}

function getCurrentPlaybackSourceId() {
  const playlist = getPlaylistById(state.queuePlaylistId)
  if (playlist && getPlaylistSourcePlatform(playlist) !== 'netease') {
    return 0
  }

  const sourceId = Number(
    playlist?.sourcePlaylistId
    || playlist?.id
    || state.queuePlaylistId
    || 0
  )
  return sourceId > 0 ? Math.trunc(sourceId) : 0
}

function getPlaybackRecordDurationSeconds(track) {
  const audioDuration = Number(refs.audio?.duration || 0)
  if (Number.isFinite(audioDuration) && audioDuration > 0) {
    return audioDuration
  }

  const trackDuration = Number(track?.durationMs || 0) / 1000
  return Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0
}

function getPlayRecordThresholdSeconds(durationSeconds) {
  const normalizedDuration = Number(durationSeconds || 0)
  if (Number.isFinite(normalizedDuration) && normalizedDuration > 0) {
    return clamp(
      Math.min(PLAY_RECORD_MIN_SECONDS, normalizedDuration * PLAY_RECORD_MIN_PROGRESS_RATIO),
      1,
      PLAY_RECORD_MIN_SECONDS
    )
  }

  return PLAY_RECORD_MIN_SECONDS
}

function beginTrackPlayRecord(track, playbackTrackId) {
  const normalizedTrackId = Number(playbackTrackId || 0)
  if (normalizedTrackId <= 0) {
    state.playRecord = null
    return
  }

  state.playRecord = {
    trackId: normalizedTrackId,
    queueTrackId: Number(track?.id || 0),
    sourceId: getCurrentPlaybackSourceId(),
    durationSeconds: getPlaybackRecordDurationSeconds(track),
    maxPlayedSeconds: 0,
    submitted: false,
    syncCloud: !state.isPreview,
  }
}

function getCurrentPlaybackRecordSeconds() {
  const currentTime = Number(refs.audio?.currentTime || 0)
  return Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0
}

function maybeRecordCurrentTrackPlay(options = {}) {
  const record = state.playRecord
  if (!record || record.submitted || record.trackId <= 0) {
    return
  }
  if (record.queueTrackId > 0 && Number(state.currentTrackId || 0) !== record.queueTrackId) {
    return
  }

  const currentDurationSeconds = getPlaybackRecordDurationSeconds(getCurrentTrack())
  if (currentDurationSeconds > 0) {
    record.durationSeconds = currentDurationSeconds
  }
  record.maxPlayedSeconds = Math.max(record.maxPlayedSeconds || 0, getCurrentPlaybackRecordSeconds())
  const thresholdSeconds = getPlayRecordThresholdSeconds(record.durationSeconds)
  const force = options?.force === true

  if (!force && record.maxPlayedSeconds < thresholdSeconds) {
    return
  }
  if (force && record.maxPlayedSeconds <= 0) {
    return
  }

  record.submitted = true
  void recordTrackPlay(record.trackId, {
    sourceId: record.sourceId,
    listenedSeconds: Math.max(1, Math.round(record.maxPlayedSeconds || thresholdSeconds)),
    syncCloud: record.syncCloud,
  })
}

function cancelDeferredPauseRecord() {
  if (renderRuntime.playRecordPauseTimer) {
    window.clearTimeout(renderRuntime.playRecordPauseTimer)
    renderRuntime.playRecordPauseTimer = 0
  }
}

function schedulePausePlayRecord() {
  cancelDeferredPauseRecord()
  renderRuntime.playRecordPauseTimer = window.setTimeout(() => {
    renderRuntime.playRecordPauseTimer = 0
    maybeRecordCurrentTrackPlay()
    scheduleDeferredPlaybackWorkFlush()
  }, PLAY_RECORD_PAUSE_DEFER_MS)
}

function schedulePlaybackStatsUiRefresh() {
  if (renderRuntime.playbackStatsUiRefreshTimer) {
    return
  }

  renderRuntime.playbackStatsUiRefreshTimer = window.setTimeout(() => {
    renderRuntime.playbackStatsUiRefreshTimer = 0
    if (markBackgroundUiDirty()) {
      return
    }

    rebuildTrackPlayTiers()
    renderWallViewport({ force: true })
    updatePlaylistRecommendationNodesForVisible()
  }, PLAYBACK_STATS_UI_REFRESH_DEFER_MS)
}

async function recordTrackPlay(trackId, options = {}) {
  if (!state.account?.userId || !appBridge || typeof appBridge.recordTrackPlay !== 'function') {
    return
  }

  const normalizedTrackId = Number(trackId || 0)
  if (normalizedTrackId <= 0) {
    return
  }

  try {
    const result = await appBridge.recordTrackPlay(state.account.userId, {
      trackId: normalizedTrackId,
      sourceId: Math.max(0, Math.trunc(Number(options?.sourceId || 0) || 0)),
      listenedSeconds: Math.max(1, Math.round(Number(options?.listenedSeconds || 0) || 0)),
      syncCloud: options?.syncCloud !== false,
    })
    if (!result?.ok) {
      return
    }

    state.localPlayCounts.set(normalizedTrackId, Number(result.localPlayCount || 0))
    schedulePlaybackStatsUiRefresh()
  } catch (error) {
    console.warn('failed to record track play', error)
  }
}

function togglePlayback() {
  if (state.queueIndex === -1) {
    const firstTrack = getFirstVisibleTrack()
    if (firstTrack) {
      playFromPlaylist(firstTrack.playlistId, firstTrack.trackId)
    }
    return
  }

  if (!refs.audio.src && state.queueIndex >= 0) {
    playQueueIndex(state.queueIndex)
    return
  }

  if (refs.audio.paused) {
    cancelDeferredPauseRecord()
    refs.audio.play().catch((error) => showToast(error.message || TEXT.playbackFailed, 'error'))
  } else {
    refs.audio.pause()
    state.isPlaying = false
    syncPlayerButtonState(Boolean(getCurrentTrack()))
    updateProgressUI({ force: true })
    pushLyricsPlaybackTime({ force: true })
    scheduleDeferredPlaybackWorkFlush()
  }
}

function getFirstVisibleTrack() {
  for (const playlist of state.visiblePlaylists) {
    if (playlist.wallTracks[0]) {
      return { playlistId: playlist.id, trackId: playlist.wallTracks[0].id }
    }
  }
  return null
}

function previousTrack() {
  if (refs.audio.currentTime > 3) {
    refs.audio.currentTime = 0
    return
  }
  if (!state.queue.length) return
  if (state.shuffle && state.queue.length > 1) {
    ensureShuffleOrder()
    const pos = state.shufflePos > 0
      ? state.shufflePos - 1
      : state.repeat === 'all'
        ? state.shuffleOrder.length - 1
        : Math.max(state.shufflePos, 0)
    playQueueIndex(state.shuffleOrder[pos])
    return
  }

  const target = state.queueIndex > 0
    ? state.queueIndex - 1
    : state.repeat === 'all'
      ? state.queue.length - 1
      : state.queueIndex

  playQueueIndex(target)
}

function nextTrack({ fromEnded }) {
  if (!state.queue.length) return
  if (state.shuffle && state.queue.length > 1) {
    ensureShuffleOrder()
    let pos = state.shufflePos + 1
    if (pos >= state.shuffleOrder.length) {
      if (state.repeat === 'all') {
        regenerateShuffleOrder({ avoidCurrentFirst: true })
        pos = 0
      } else if (fromEnded) {
        refs.audio.pause()
        state.isPlaying = false
        renderPlayer()
        return
      } else {
        return
      }
    }
    playQueueIndex(state.shuffleOrder[pos])
    return
  }

  let target = state.queueIndex + 1
  if (target >= state.queue.length) {
    if (state.repeat === 'all') {
      target = 0
    } else if (fromEnded) {
      refs.audio.pause()
      state.isPlaying = false
      renderPlayer()
      return
    } else {
      return
    }
  }

  playQueueIndex(target)
}

function buildShuffleOrder() {
  const order = state.queue.map((_, index) => index)
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function regenerateShuffleOrder({ avoidCurrentFirst = false } = {}) {
  state.shuffleOrderQueue = state.queue
  state.shuffleOrder = buildShuffleOrder()
  state.shufflePos = -1
  if (!state.shuffleOrder.length) return

  if (avoidCurrentFirst) {
    if (state.shuffleOrder.length > 1 && state.shuffleOrder[0] === state.queueIndex) {
      const swap = 1 + Math.floor(Math.random() * (state.shuffleOrder.length - 1))
      ;[state.shuffleOrder[0], state.shuffleOrder[swap]] = [state.shuffleOrder[swap], state.shuffleOrder[0]]
    }
    return
  }

  const currentPos = state.shuffleOrder.indexOf(state.queueIndex)
  if (currentPos > 0) {
    state.shuffleOrder.splice(currentPos, 1)
    state.shuffleOrder.unshift(state.queueIndex)
  }
  if (currentPos !== -1) {
    state.shufflePos = 0
  }
}

function ensureShuffleOrder() {
  if (state.shuffleOrderQueue === state.queue && state.shuffleOrder.length === state.queue.length) {
    return
  }
  regenerateShuffleOrder()
}

function syncShufflePosition(index) {
  ensureShuffleOrder()
  state.shufflePos = state.shuffleOrder.indexOf(index)
}

function cycleRepeatMode() {
  const modes = ['all', 'one', 'off']
  state.repeat = modes[(modes.indexOf(state.repeat) + 1) % modes.length]
  renderPlayer()
}

function renderPlayer() {
  syncGalaxyPlayback()
  scheduleRemotePlaybackPublish({ includeQueue: true })
  const track = getCurrentTrack()
  refs.locateCurrentBtn.disabled = !track || !state.queuePlaylistId
  syncPlayerButtonState(Boolean(track))
  syncCommentsButtonForCurrentTrack(track)
  if (!track) {
    updatePlayerCover(null)
    refs.playerTitle.textContent = TEXT.notPlaying
    refs.playerMeta.textContent = TEXT.pickTrack
    updateProgressUI()
    return
  }

  const playlist = state.queuePlaylistId ? getPlaylistById(state.queuePlaylistId) : null
  const contextLabel = state.queueContextLabel || playlist?.name || ''
  // 先更新文字和进度，再更新封面；网络图片解码不能阻塞切歌后的标题反馈。
  refs.playerTitle.textContent = state.isResolving ? `${TEXT.resolving}${track.name}` : track.name
  refs.playerMeta.textContent = [track.artists.join('\u3001'), contextLabel, state.isPreview ? TEXT.previewTrack : ''].filter(Boolean).join(' / ')
  updateProgressUI()
  updatePlayerCover(track)
}

function updatePlayerCover(track) {
  if (!refs.playerCover || !refs.playerCoverImage) {
    return
  }

  const coverUrl = optimizeCoverUrl(track?.albumCoverUrl || '', 512)
  if (renderRuntime.playerCoverUrl === coverUrl) {
    return
  }
  renderRuntime.playerCoverUrl = coverUrl
  if (!coverUrl) {
    refs.playerCover.classList.add('hidden')
    refs.playerCoverImage.removeAttribute('src')
    refs.playerCoverImage.alt = ''
    return
  }

  refs.playerCover.classList.remove('hidden')
  refs.playerCoverImage.loading = 'eager'
  refs.playerCoverImage.decoding = 'async'
  refs.playerCoverImage.src = coverUrl
  refs.playerCoverImage.alt = `${track?.name || '\u6b4c\u66f2'} \u4e13\u8f91\u5c01\u9762`
}

function updatePreviewState() {
  const track = getCurrentTrack()
  if (!track) {
    state.isPreview = false
    return
  }

  const nextPreviewState = isPreviewByDuration(track.durationMs, Math.round((refs.audio.duration || 0) * 1000))
  if (!state.isPreview && nextPreviewState) {
    showToast(TEXT.previewTrack)
  }
  state.isPreview = nextPreviewState
}

function isPreviewByDuration(expectedDurationMs, actualDurationMs) {
  return expectedDurationMs > 0
    && actualDurationMs > 0
    && expectedDurationMs - actualDurationMs >= PREVIEW_DURATION_GAP_MS
}

function toggleTheme() {
  const nextTheme = state.theme === 'light' ? 'dark' : 'light'
  applyTheme(nextTheme)
  showToast(nextTheme === 'dark' ? TEXT.switchedDark : TEXT.switchedLight)
}

function applyTheme(theme, { silent = false, persistLocal = true } = {}) {
  state.theme = theme === 'dark' ? 'dark' : 'light'
  document.body.dataset.theme = state.theme
  galaxyRuntime.view?.refreshTheme()
  refs.themeToggleBtn.setAttribute('aria-label', state.theme === 'dark' ? '\u5207\u5230\u767d\u5e95' : '\u5207\u5230\u9ed1\u5e95')
  refs.themeToggleBtn.setAttribute('title', state.theme === 'dark' ? '\u5207\u5230\u767d\u5e95' : '\u5207\u5230\u9ed1\u5e95')
  refs.themeToggleBtn.dataset.theme = state.theme

  if (persistLocal) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, state.theme)
    } catch {}
  }

  if (!silent) {
    void persistPreferences()
  }
}

function shouldShowLyricsButton() {
  return state.settings.showLyricsButton !== false
}

function shouldShowCommentsButton() {
  return Boolean(state.settings.showCommentsButton)
}

function syncLyricsButtonVisibility() {
  if (!refs.lyricsBtn) return
  const visible = shouldShowLyricsButton()
  refs.lyricsBtn.classList.toggle('hidden', !visible)
  refs.lyricsBtn.setAttribute('aria-hidden', visible ? 'false' : 'true')
  if (!visible) {
    closeLyricsMenu()
    if (typeof refs.lyricsBtn.blur === 'function') {
      refs.lyricsBtn.blur()
    }
  }
}

function renderSongComments(comments) {
  return comments.map((comment) => renderSongComment(comment)).join('')
}

function renderSongComment(comment) {
  const commentId = Number(comment?.commentId || 0)
  const nickname = comment?.user?.nickname || '网易云用户'
  const avatar = comment?.user?.avatarUrl
    ? `<img class="comment-avatar" src="${escapeHtml(comment.user.avatarUrl)}" alt="">`
    : `<div class="comment-avatar comment-avatar--empty">${escapeHtml(nickname.slice(0, 1) || '云')}</div>`
  const references = (comment?.beReplied || []).map((reference) => `
    <div class="comment-reference"><b>@${escapeHtml(reference?.user?.nickname || '网易云用户')}</b>：${escapeHtml(reference?.content || '该评论已删除')}</div>
  `).join('')
  const replyState = state.comments.repliesByCommentId.get(commentId)
  const replyCount = Math.max(Number(comment?.replyCount || 0), Number(replyState?.totalCount || 0))
  const replyLabel = replyState?.loading
    ? '正在加载回复...'
    : replyState?.error
      ? '回复加载失败，点击重试'
      : replyState?.comments?.length
        ? (replyState.hasMore ? '查看更多回复' : '收起回复')
        : `查看 ${formatNumber(replyCount)} 条回复`
  const replies = replyState?.comments?.length
    ? `<div class="comment-replies">${replyState.comments.map((reply) => renderSongCommentReply(reply, commentId)).join('')}</div>`
    : ''
  const timeText = formatSongCommentTime(comment)
  const ipLocation = typeof comment?.ipLocation === 'string' ? comment.ipLocation.trim() : ''
  const locationText = ipLocation ? ` · ${escapeHtml(ipLocation)}` : ''
  const likePending = state.comments.pendingLikes.has(commentId)
  return `
    <article class="comment-item" data-comment-id="${commentId}">
      ${avatar}
      <div class="comment-copy">
        <div class="comment-author">${escapeHtml(nickname)}</div>
        <div class="comment-content">${escapeHtml(comment?.content || '')}</div>
        ${references}
        <div class="comment-footer">
          <span>${escapeHtml(timeText)}${locationText}</span>
          <span class="comment-spacer"></span>
          <button class="comment-action" type="button" data-comment-action="reply" data-comment-id="${commentId}" data-comment-root-id="${commentId}">回复</button>
          <button class="comment-action${comment?.liked ? ' is-active' : ''}" type="button" data-comment-action="like" data-comment-id="${commentId}" ${likePending ? 'disabled' : ''}>${comment?.liked ? '♥' : '♡'} ${formatNumber(comment?.likedCount || 0)}</button>
        </div>
        ${replyCount > 0 ? `<button class="comment-action" type="button" data-comment-action="replies" data-comment-id="${commentId}">${replyLabel}</button>` : ''}
        ${replies}
      </div>
    </article>
  `
}

function renderSongCommentReply(reply, rootCommentId) {
  const commentId = Number(reply?.commentId || 0)
  const nickname = reply?.user?.nickname || '网易云用户'
  const reference = (reply?.beReplied || [])[0]
  const likePending = state.comments.pendingLikes.has(commentId)
  const ipLocation = typeof reply?.ipLocation === 'string' ? reply.ipLocation.trim() : ''
  return `
    <div class="comment-reply-item" data-comment-id="${commentId}">
      <span class="comment-reply-author">${escapeHtml(nickname)}</span>：
      ${reference ? `<span class="comment-reference-inline">回复 @${escapeHtml(reference?.user?.nickname || '网易云用户')}：</span>` : ''}
      <span>${escapeHtml(reply?.content || '')}</span>
      <div class="comment-reply-meta">
        ${escapeHtml(formatSongCommentTime(reply))}${ipLocation ? ` · ${escapeHtml(ipLocation)}` : ''}
        <button class="comment-action" type="button" data-comment-action="reply" data-comment-id="${commentId}" data-comment-root-id="${rootCommentId}">回复</button>
        <button class="comment-action${reply?.liked ? ' is-active' : ''}" type="button" data-comment-action="like" data-comment-id="${commentId}" ${likePending ? 'disabled' : ''}>${reply?.liked ? '♥' : '♡'} ${formatNumber(reply?.likedCount || 0)}</button>
      </div>
    </div>
  `
}

function formatSongCommentTime(comment) {
  if (comment?.timeStr) {
    return String(comment.timeStr)
  }
  const timestamp = Number(comment?.time || 0)
  if (!timestamp) {
    return ''
  }
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}

async function loadSongComments({ append = false } = {}) {
  const trackId = state.comments.trackId
  if (
    !state.comments.open
    || trackId <= 0
    || !appBridge
    || typeof appBridge.getSongComments !== 'function'
    || state.comments.loading
    || state.comments.loadingMore
  ) {
    return
  }

  const token = ++state.comments.requestToken
  const pageNo = append ? state.comments.pageNo + 1 : 1
  state.comments.loading = !append
  state.comments.loadingMore = append
  state.comments.error = ''
  renderCommentsPanel()

  let result = null
  try {
    result = await appBridge.getSongComments(trackId, {
      pageNo,
      pageSize: COMMENTS_PAGE_SIZE,
      sortType: state.comments.sortType,
      cursor: append ? state.comments.cursor : '',
    })
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }

  if (token !== state.comments.requestToken || trackId !== state.comments.trackId) {
    return
  }
  state.comments.loading = false
  state.comments.loadingMore = false
  if (!result?.ok) {
    state.comments.error = result?.error || '评论加载失败'
    renderCommentsPanel()
    return
  }

  const incoming = Array.isArray(result.comments) ? result.comments : []
  state.comments.comments = append
    ? dedupeSongComments([...state.comments.comments, ...incoming])
    : dedupeSongComments(incoming)
  state.comments.pageNo = pageNo
  state.comments.cursor = String(result.cursor || '')
  state.comments.totalCount = Math.max(state.comments.comments.length, Number(result.totalCount || 0))
  state.comments.hasMore = Boolean(result.hasMore)
  state.comments.countByTrackId.set(trackId, state.comments.totalCount)
  syncCommentsButtonForCurrentTrack()
  renderCommentsPanel()
}

function dedupeSongComments(comments) {
  const seen = new Set()
  return comments.filter((comment) => {
    const commentId = Number(comment?.commentId || 0)
    if (commentId <= 0 || seen.has(commentId)) {
      return false
    }
    seen.add(commentId)
    return true
  })
}

function handleCommentsSortClick(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-comments-sort]')
    : null
  if (!button || state.comments.loading) {
    return
  }
  const sortType = Number(button.getAttribute('data-comments-sort') || 99)
  if (![2, 3, 99].includes(sortType) || sortType === state.comments.sortType) {
    return
  }
  state.comments.sortType = sortType
  state.comments.pageNo = 1
  state.comments.cursor = ''
  state.comments.comments = []
  state.comments.hasMore = false
  state.comments.repliesByCommentId = new Map()
  renderCommentsPanel()
  void loadSongComments()
}

function handleCommentsListClick(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-comment-action]')
    : null
  if (!button) {
    return
  }
  const action = button.getAttribute('data-comment-action')
  const commentId = Number(button.getAttribute('data-comment-id') || 0)
  const rootCommentId = Number(button.getAttribute('data-comment-root-id') || commentId)
  if (action === 'like') {
    void toggleSongCommentLike(commentId)
  } else if (action === 'reply') {
    setCommentReplyTarget(commentId, rootCommentId)
  } else if (action === 'replies') {
    void toggleSongCommentReplies(commentId)
  }
}

function findSongComment(commentId) {
  const normalizedCommentId = Number(commentId || 0)
  const topLevel = state.comments.comments.find((comment) => Number(comment?.commentId || 0) === normalizedCommentId)
  if (topLevel) {
    return topLevel
  }
  for (const replyState of state.comments.repliesByCommentId.values()) {
    const reply = (replyState?.comments || []).find((comment) => Number(comment?.commentId || 0) === normalizedCommentId)
    if (reply) {
      return reply
    }
  }
  return null
}

function setCommentReplyTarget(commentId, rootCommentId = commentId) {
  const comment = findSongComment(commentId)
  if (!comment) {
    return
  }
  state.comments.replyingTo = {
    commentId: Number(commentId),
    rootCommentId: Number(rootCommentId),
    nickname: comment?.user?.nickname || '网易云用户',
  }
  renderCommentsComposer()
  refs.commentsInput.focus()
}

function clearCommentReplyTarget() {
  state.comments.replyingTo = null
  renderCommentsComposer()
}

function getSongCommentContainer(commentId) {
  const normalizedCommentId = Number(commentId || 0)
  const topIndex = state.comments.comments.findIndex((comment) => Number(comment?.commentId || 0) === normalizedCommentId)
  if (topIndex >= 0) {
    return { comments: state.comments.comments, index: topIndex }
  }
  for (const replyState of state.comments.repliesByCommentId.values()) {
    const index = (replyState?.comments || []).findIndex((comment) => Number(comment?.commentId || 0) === normalizedCommentId)
    if (index >= 0) {
      return { comments: replyState.comments, index }
    }
  }
  return null
}

async function toggleSongCommentLike(commentId) {
  if (state.comments.pendingLikes.has(commentId) || typeof appBridge?.likeSongComment !== 'function') {
    return
  }
  const container = getSongCommentContainer(commentId)
  if (!container) {
    return
  }
  const previous = container.comments[container.index]
  const liked = !previous.liked
  container.comments[container.index] = {
    ...previous,
    liked,
    likedCount: Math.max(0, Number(previous.likedCount || 0) + (liked ? 1 : -1)),
  }
  state.comments.pendingLikes.add(commentId)
  renderCommentsPanel()

  let result = null
  try {
    result = await appBridge.likeSongComment(state.comments.trackId, commentId, liked)
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }
  state.comments.pendingLikes.delete(commentId)
  if (!result?.ok) {
    const currentContainer = getSongCommentContainer(commentId)
    if (currentContainer) {
      currentContainer.comments[currentContainer.index] = previous
    }
    showToast(result?.error || '评论点赞失败', 'error')
  }
  renderCommentsPanel()
}

async function toggleSongCommentReplies(commentId) {
  const current = state.comments.repliesByCommentId.get(commentId)
  if (current?.comments?.length && !current.hasMore) {
    state.comments.repliesByCommentId.delete(commentId)
    renderCommentsPanel()
    return
  }
  await loadSongCommentReplies(commentId, { append: Boolean(current?.comments?.length) })
}

async function loadSongCommentReplies(commentId, { append = false } = {}) {
  if (!appBridge || typeof appBridge.getSongCommentReplies !== 'function') {
    return
  }
  const previous = state.comments.repliesByCommentId.get(commentId) || {
    comments: [],
    totalCount: 0,
    hasMore: false,
    time: -1,
    loading: false,
    error: '',
  }
  if (previous.loading) {
    return
  }
  const nextState = { ...previous, loading: true, error: '' }
  state.comments.repliesByCommentId.set(commentId, nextState)
  renderCommentsPanel()

  let result = null
  try {
    result = await appBridge.getSongCommentReplies(state.comments.trackId, commentId, {
      limit: COMMENTS_PAGE_SIZE,
      time: append ? previous.time : -1,
    })
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }
  if (!result?.ok) {
    state.comments.repliesByCommentId.set(commentId, {
      ...previous,
      loading: false,
      error: result?.error || '回复加载失败',
    })
    renderCommentsPanel()
    return
  }

  const incoming = Array.isArray(result.comments) ? result.comments : []
  state.comments.repliesByCommentId.set(commentId, {
    comments: append ? dedupeSongComments([...previous.comments, ...incoming]) : dedupeSongComments(incoming),
    totalCount: Math.max(incoming.length, Number(result.totalCount || 0)),
    hasMore: Boolean(result.hasMore),
    time: Number(result.time ?? incoming.at(-1)?.time ?? -1),
    loading: false,
    error: '',
  })
  renderCommentsPanel()
}

async function submitSongComment() {
  const content = String(refs.commentsInput.value || '').trim()
  if (!content || state.comments.sending || typeof appBridge?.sendSongComment !== 'function') {
    return
  }
  const replyingTo = state.comments.replyingTo
  state.comments.sending = true
  renderCommentsComposer()

  let result = null
  try {
    result = await appBridge.sendSongComment(state.comments.trackId, content, {
      replyToCommentId: replyingTo?.commentId || 0,
    })
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }
  state.comments.sending = false
  if (!result?.ok) {
    showToast(result?.error || '发布评论失败', 'error')
    renderCommentsComposer()
    return
  }

  refs.commentsInput.value = ''
  state.comments.replyingTo = null
  state.comments.totalCount += 1
  state.comments.countByTrackId.set(state.comments.trackId, state.comments.totalCount)
  if (replyingTo) {
    const rootComment = findSongComment(replyingTo.rootCommentId)
    if (rootComment) {
      rootComment.replyCount = Number(rootComment.replyCount || 0) + 1
    }
    state.comments.repliesByCommentId.delete(replyingTo.rootCommentId)
    await loadSongCommentReplies(replyingTo.rootCommentId)
  } else if (result.comment) {
    state.comments.comments = dedupeSongComments([result.comment, ...state.comments.comments])
  } else {
    await loadSongComments()
  }
  syncCommentsButtonForCurrentTrack()
  renderCommentsPanel()
  showToast(replyingTo ? '回复已发送' : '评论已发布')
}

function getVolumeAssistSettings() {
  return normalizeVolumeAssistSettings(state.settings.volumeAssist)
}

function getVolumeAssistHotkeyLabel() {
  return getVolumeAssistSettings().hotkey
}

function renderVolumeAssistSettings() {
  if (!refs.volumeAssistToggle || !refs.volumeAssistHotkeyBtn || !refs.volumeAssistTargetSelect) {
    return
  }

  const settings = getVolumeAssistSettings()
  refs.volumeAssistToggle.checked = settings.enabled
  refs.volumeAssistTargetSelect.value = settings.target
  refs.volumeAssistHotkeyBtn.textContent = state.volumeAssist.recording
    ? TEXT.volumeAssistRecording
    : settings.hotkey
  refs.volumeAssistHotkeyBtn.classList.toggle('is-recording', state.volumeAssist.recording)
  refs.volumeAssistStatus.textContent = `当前：${settings.hotkey}${TEXT.volumeAssistShortcutSuffix}`
}

function renderCacheDirectorySettings() {
  if (!refs.settingsCacheDirectoryValue || !refs.settingsCacheDirectoryStatus) {
    return
  }

  const info = state.cacheDirectory || {}
  const cacheDirectory = String(info.cacheDirectory || info.defaultCacheDirectory || '').trim()
  const defaultDirectory = String(info.defaultCacheDirectory || '').trim()
  refs.settingsCacheDirectoryValue.textContent = info.busy
    ? '正在处理...'
    : (cacheDirectory || '未设置')
  refs.settingsCacheDirectoryStatus.textContent = info.error
    ? `缓存目录设置失败：${info.error}`
    : info.usesDefault
      ? `default cache directory: ${defaultDirectory || 'Playlist Wall Cache'}`
      : `custom cache directory; default: ${defaultDirectory || 'Playlist Wall Cache'}`
  refs.settingsCacheDirectoryStatus.classList.toggle('is-error', Boolean(info.error))
  refs.settingsCacheDirectoryStatus.classList.toggle('is-highlight', Boolean(cacheDirectory) && !info.error)
  if (refs.settingsCacheDirectoryChooseBtn) {
    refs.settingsCacheDirectoryChooseBtn.disabled = Boolean(info.busy)
  }
  if (refs.settingsCacheDirectoryResetBtn) {
    refs.settingsCacheDirectoryResetBtn.disabled = Boolean(info.busy || info.usesDefault)
  }
}

function getCommentsTrackId(track = getCurrentTrack()) {
  const trackId = Math.trunc(Number(track?.playbackTrackId || track?.id || 0))
  return Number.isSafeInteger(trackId) && trackId > 0 ? trackId : 0
}

function formatCommentsCountBadge(value) {
  const count = Math.max(0, Math.trunc(Number(value || 0)))
  if (count >= 100000) {
    return `${Math.floor(count / 10000)}万+`
  }
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1).replace(/\.0$/, '')}万`
  }
  if (count >= 1000) {
    return '999+'
  }
  return String(count)
}

function syncCommentsButtonForCurrentTrack(track = getCurrentTrack()) {
  if (!refs.commentsBtn || !refs.playerCommentsCount) {
    return
  }

  const visible = shouldShowCommentsButton()
  const trackId = getCommentsTrackId(track)
  refs.commentsBtn.classList.toggle('hidden', !visible)
  refs.commentsBtn.setAttribute('aria-hidden', visible ? 'false' : 'true')
  refs.commentsBtn.disabled = !trackId

  if (!visible) {
    refs.playerCommentsCount.textContent = '0'
    return
  }

  if (!trackId) {
    refs.playerCommentsCount.textContent = '0'
    refs.commentsBtn.title = '请先播放一首网易云歌曲'
    if (state.comments.open) {
      closeCommentsPanel()
    }
    return
  }

  const cachedCount = state.comments.countByTrackId.get(trackId)
  refs.playerCommentsCount.textContent = cachedCount === undefined
    ? '…'
    : formatCommentsCountBadge(cachedCount)
  refs.commentsBtn.title = cachedCount === undefined
    ? '正在读取评论数'
    : `评论（${formatNumber(cachedCount)}）`

  if (cachedCount === undefined && state.comments.countTrackId !== trackId) {
    void fetchSongCommentCount(trackId)
  }

  if (state.comments.open && state.comments.trackId !== trackId) {
    resetCommentsView(trackId)
    renderCommentsPanel()
    void loadSongComments()
  }
}

async function fetchSongCommentCount(trackId) {
  if (!appBridge || typeof appBridge.getSongComments !== 'function' || trackId <= 0) {
    return
  }

  const token = ++state.comments.countRequestToken
  state.comments.countTrackId = trackId
  let result = null
  try {
    result = await appBridge.getSongComments(trackId, {
      pageNo: 1,
      pageSize: 1,
      sortType: 99,
    })
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }

  if (token !== state.comments.countRequestToken) {
    return
  }
  state.comments.countTrackId = 0
  const totalCount = result?.ok ? Math.max(0, Number(result.totalCount || 0)) : 0
  state.comments.countByTrackId.set(trackId, totalCount)
  if (getCommentsTrackId() === trackId) {
    refs.playerCommentsCount.textContent = formatCommentsCountBadge(totalCount)
    refs.commentsBtn.title = `评论（${formatNumber(totalCount)}）`
  }
}

function resetCommentsView(trackId = getCommentsTrackId(), { keepSort = false } = {}) {
  state.comments.requestToken += 1
  state.comments.trackId = trackId
  state.comments.sortType = keepSort ? state.comments.sortType : 99
  state.comments.pageNo = 1
  state.comments.cursor = ''
  state.comments.comments = []
  state.comments.totalCount = Number(state.comments.countByTrackId.get(trackId) || 0)
  state.comments.hasMore = false
  state.comments.loading = false
  state.comments.loadingMore = false
  state.comments.error = ''
  state.comments.replyingTo = null
  state.comments.pendingLikes = new Set()
  state.comments.repliesByCommentId = new Map()
}

async function openCommentsPanel() {
  const track = getCurrentTrack()
  const trackId = getCommentsTrackId(track)
  if (!shouldShowCommentsButton() || !trackId) {
    showToast('请先播放一首网易云歌曲', 'error')
    return
  }

  state.comments.open = true
  refs.commentsPanel.classList.remove('hidden')
  refs.commentsBackdrop.classList.remove('hidden')
  resetCommentsView(trackId)
  renderCommentsPanel()
  await loadSongComments()
}

function closeCommentsPanel() {
  state.comments.open = false
  state.comments.requestToken += 1
  state.comments.replyingTo = null
  refs.commentsPanel?.classList.add('hidden')
  refs.commentsBackdrop?.classList.add('hidden')
  scheduleDeferredPlaybackWorkFlush()
}

function renderCommentsPanel() {
  if (!refs.commentsPanel || !state.comments.open) {
    return
  }

  const track = getCurrentTrack()
  const trackId = getCommentsTrackId(track)
  refs.commentsTitle.textContent = track?.name || '评论'
  refs.commentsTrackMeta.textContent = [
    Array.isArray(track?.artists) ? track.artists.join(' / ') : '',
    track?.album || '',
  ].filter(Boolean).join(' · ')
  const coverUrl = optimizeCoverUrl(String(track?.albumCoverUrl || ''), 180)
  refs.commentsTrackCover.classList.toggle('hidden', !coverUrl)
  if (coverUrl) {
    refs.commentsTrackCover.src = coverUrl
    refs.commentsTrackCover.alt = `${track?.name || '歌曲'} 专辑封面`
  } else {
    refs.commentsTrackCover.removeAttribute('src')
    refs.commentsTrackCover.alt = ''
  }

  refs.commentsTotal.textContent = `${formatNumber(state.comments.totalCount)} 条评论`
  refs.commentsSort.querySelectorAll('[data-comments-sort]').forEach((button) => {
    button.classList.toggle('is-active', Number(button.getAttribute('data-comments-sort')) === state.comments.sortType)
    button.disabled = state.comments.loading
  })

  const initialLoading = state.comments.loading && !state.comments.comments.length
  const empty = !state.comments.loading && !state.comments.error && !state.comments.comments.length
  refs.commentsStatus.classList.toggle('hidden', !initialLoading && !state.comments.error && !empty)
  refs.commentsStatus.classList.toggle('is-error', Boolean(state.comments.error))
  refs.commentsStatus.textContent = state.comments.error
    || (initialLoading ? '正在加载评论...' : '还没有评论，来写下第一条吧。')
  refs.commentsList.innerHTML = renderSongComments(state.comments.comments)
  refs.commentsLoadMoreBtn.classList.toggle('hidden', !state.comments.hasMore || initialLoading)
  refs.commentsLoadMoreBtn.disabled = state.comments.loadingMore
  refs.commentsLoadMoreBtn.textContent = state.comments.loadingMore ? '加载中...' : '加载更多'
  refs.commentsBody.dataset.trackId = String(trackId)
  renderCommentsComposer()
}

function renderCommentsComposer() {
  if (!refs.commentsInput) {
    return
  }
  const replyingTo = state.comments.replyingTo
  const content = refs.commentsInput.value || ''
  refs.commentsReplying.classList.toggle('hidden', !replyingTo)
  refs.commentsReplyingLabel.textContent = replyingTo
    ? `回复 @${replyingTo.nickname || '网易云用户'}`
    : ''
  refs.commentsInput.placeholder = replyingTo
    ? `回复 @${replyingTo.nickname || '网易云用户'}...`
    : '说点什么吧...'
  refs.commentsInputCount.textContent = `${content.length} / 1000`
  refs.commentsSendBtn.disabled = state.comments.sending || !content.trim()
  refs.commentsSendBtn.textContent = state.comments.sending
    ? '发送中...'
    : replyingTo ? '回复' : '评论'
}

function applyLyricsWindowState(payload = {}) {
  const enabled = Boolean(payload?.enabled)
  state.lyrics.windowOpen = enabled
  if (refs.lyricsBtn) {
    refs.lyricsBtn.dataset.active = enabled ? 'true' : 'false'
  }
  if (enabled) {
    state.lyrics.lastPushedTrackId = null
    void pushLyricsForCurrentTrack()
  }
}

async function syncLyricsWindowState() {
  if (!appBridge || typeof appBridge.getLyricsPrefs !== 'function') return
  try {
    const result = await appBridge.getLyricsPrefs()
    if (!result?.ok) return
    const enabled = typeof result.enabled === 'boolean'
      ? result.enabled
      : Boolean(result.lyrics?.enabled)
    applyLyricsWindowState({ enabled })
  } catch (error) {
    console.warn('sync lyrics window state failed', error)
  }
}

function renderPlaylistSnapshotSettings() {
  if (!refs.settingsPlaylistSnapshotDirectoryValue || !refs.settingsPlaylistSnapshotStatus) {
    return
  }

  const snapshot = state.playlistSnapshot || {}
  refs.settingsPlaylistSnapshotDirectoryValue.textContent = snapshot.directory || '\u5c1a\u672a\u786e\u5b9a\u5feb\u7167\u76ee\u5f55'

  if (snapshot.busy) {
    refs.settingsPlaylistSnapshotStatus.textContent = snapshot.status || TEXT.playlistSnapshotRestoreBusy
  } else if (snapshot.error) {
    refs.settingsPlaylistSnapshotStatus.textContent = snapshot.error
  } else if (snapshot.status) {
    refs.settingsPlaylistSnapshotStatus.textContent = snapshot.status
  } else if (snapshot.count > 0) {
    const latestTime = snapshot.latestModifiedAt
      ? new Date(snapshot.latestModifiedAt).toLocaleString('zh-CN')
      : '\u65f6\u95f4\u672a\u77e5'
    refs.settingsPlaylistSnapshotStatus.textContent = `\u5df2\u4fdd\u5b58 ${snapshot.count} \u4e2a\u5feb\u7167\uff0c\u6700\u65b0\uff1a${latestTime}`
  } else {
    refs.settingsPlaylistSnapshotStatus.textContent = '\u5c1a\u65e0\u672c\u5730\u5feb\u7167\uff0c\u4e0b\u6b21\u767b\u5f55\u5b8c\u6210\u540e\u4f1a\u81ea\u52a8\u751f\u6210'
  }

  refs.settingsPlaylistSnapshotStatus.classList.toggle('is-error', Boolean(snapshot.error))
  refs.settingsPlaylistSnapshotStatus.classList.toggle('is-highlight', !snapshot.error && snapshot.count > 0)
  refs.settingsPlaylistSnapshotOpenBtn.disabled = Boolean(snapshot.busy)
  refs.settingsPlaylistSnapshotRestoreBtn.disabled = Boolean(snapshot.busy || !canUseNeteaseFeatures())
  refs.settingsPlaylistSnapshotRestoreBtn.textContent = snapshot.busy
    ? '\u6b63\u5728\u6062\u590d...'
    : '\u8bfb\u53d6\u5feb\u7167\u5e76\u6062\u590d'
}

function applyPlaylistSnapshotInfo(info = {}) {
  state.playlistSnapshot.directory = String(info.directory || '').trim()
  state.playlistSnapshot.count = Math.max(0, Number(info.count || 0))
  state.playlistSnapshot.latestFilePath = String(info.latestFilePath || '').trim()
  state.playlistSnapshot.latestFileName = String(info.latestFileName || '').trim()
  state.playlistSnapshot.latestModifiedAt = String(info.latestModifiedAt || '').trim()
  state.playlistSnapshot.error = ''
}

async function refreshPlaylistSnapshotInfo() {
  if (!appBridge || typeof appBridge.getPlaylistSnapshotInfo !== 'function') {
    renderPlaylistSnapshotSettings()
    return false
  }

  const result = await appBridge.getPlaylistSnapshotInfo()
  if (result?.ok) {
    applyPlaylistSnapshotInfo(result)
  } else {
    state.playlistSnapshot.error = result?.error || TEXT.playlistSnapshotInfoFailed
  }
  renderPlaylistSnapshotSettings()
  return Boolean(result?.ok)
}

async function openPlaylistSnapshotDirectory() {
  if (!appBridge || typeof appBridge.openPlaylistSnapshotDirectory !== 'function') {
    showToast(TEXT.playlistSnapshotOpenFailed, 'error')
    return
  }

  const result = await appBridge.openPlaylistSnapshotDirectory()
  if (!result?.ok) {
    state.playlistSnapshot.error = result?.error || TEXT.playlistSnapshotOpenFailed
    renderPlaylistSnapshotSettings()
    showToast(state.playlistSnapshot.error, 'error')
    return
  }

  if (result.directory) {
    applyPlaylistSnapshotInfo(result)
  }
  renderPlaylistSnapshotSettings()
}

async function restorePlaylistSnapshotFromFile() {
  if (
    state.playlistSnapshot.busy
    || !appBridge
    || typeof appBridge.restorePlaylistSnapshot !== 'function'
  ) {
    return
  }

  state.playlistSnapshot.busy = true
  state.playlistSnapshot.error = ''
  state.playlistSnapshot.status = TEXT.playlistSnapshotRestoreBusy
  renderPlaylistSnapshotSettings()

  let result = null
  try {
    result = await appBridge.restorePlaylistSnapshot()
  } catch (error) {
    result = { ok: false, error: error?.message || String(error) }
  }

  state.playlistSnapshot.busy = false
  if (result?.canceled) {
    state.playlistSnapshot.status = ''
    renderPlaylistSnapshotSettings()
    return
  }
  if (!result?.ok) {
    state.playlistSnapshot.error = result?.error || TEXT.playlistSnapshotRestoreFailed
    state.playlistSnapshot.status = ''
    renderPlaylistSnapshotSettings()
    showToast(state.playlistSnapshot.error, 'error')
    return
  }

  const summary = result.summary || {}
  const detail = [
    summary.createdPlaylistCount ? `\u91cd\u5efa ${summary.createdPlaylistCount} \u5f20\u6b4c\u5355` : '',
    summary.subscribedPlaylistCount ? `\u91cd\u65b0\u6536\u85cf ${summary.subscribedPlaylistCount} \u5f20` : '',
    summary.restoredTrackCount ? `\u8865\u56de ${summary.restoredTrackCount} \u9996\u6b4c` : '',
    summary.failureCount ? `${summary.failureCount} \u9879\u5931\u8d25` : '',
  ].filter(Boolean).join('\uff0c')
  state.playlistSnapshot.status = `${result.partial ? TEXT.playlistSnapshotRestorePartial : TEXT.playlistSnapshotRestoreDone}${detail ? `\uff1a${detail}` : ''}`
  renderPlaylistSnapshotSettings()
  showToast(state.playlistSnapshot.status, result.partial ? 'error' : undefined)

  await refreshLibraryFromServer({ reason: 'snapshot-restore', silent: false, force: true })
  await refreshPlaylistSnapshotInfo()
}

function applyCacheDirectoryInfo(info = {}) {
  state.cacheDirectory.cacheDirectory = String(info.cacheDirectory || '').trim()
  state.cacheDirectory.customCacheDirectory = String(info.customCacheDirectory || '').trim()
  state.cacheDirectory.defaultCacheDirectory = String(info.defaultCacheDirectory || '').trim()
  state.cacheDirectory.usesDefault = info.usesDefault !== false
  state.cacheDirectory.error = ''
  state.settings.cacheDirectory = state.cacheDirectory.customCacheDirectory
}

function renderSettings() {
  syncSpotifyImportActionLabels()
  renderRemoteControlSettings()
  applyUiScale(state.settings.uiScale)
  refs.playlistRecommendationsToggle.checked = Boolean(state.settings.showPlaylistRecommendations)
  refs.likedPlaylistDisplayModeSelect.value = normalizeLikedPlaylistDisplayMode(
    state.settings.likedPlaylistDisplayMode
  )
  refs.defaultAudioQualitySelect.value = normalizeAudioQualityPreference(
    state.settings.defaultAudioQuality
  )
  refs.autoAdjustAudioQualityToggle.checked = state.settings.autoAdjustAudioQuality !== false
  refs.concertsEnabledToggle.checked = Boolean(state.settings.concertsEnabled)
  hydrateAiSettings()
  renderVolumeAssistSettings()
  refs.lyricsButtonToggle.checked = shouldShowLyricsButton()
  syncLyricsButtonVisibility()
  refs.commentsButtonToggle.checked = shouldShowCommentsButton()
  syncCommentsButtonForCurrentTrack()
  renderCacheDirectorySettings()
  renderPlaylistSnapshotSettings()
  const spotifyBusy = Boolean(state.spotifyImport.busy)
  const spotifyConnected = Boolean(state.spotifyImport.connected)
  const spotifySyncBusy = Boolean(state.spotifySync.busy)
  refs.settingsSpotifyAutoLoginBtn.disabled = spotifyBusy
  refs.settingsSpotifyRefreshBtn.disabled = spotifyBusy || !spotifyConnected
  refs.settingsSpotifyClearBtn.disabled = spotifyBusy || !spotifyConnected
  refs.settingsSpotifySyncToNeteaseBtn.disabled = spotifyBusy || spotifySyncBusy || !spotifyConnected || !canUseNeteaseFeatures()
  refs.settingsSpotifySyncToSpotifyBtn.disabled = spotifyBusy || spotifySyncBusy || !spotifyConnected || !canUseNeteaseFeatures()
  refs.settingsSpotifyStatus.textContent = spotifyBusy
    ? TEXT.spotifyImportLoading
    : spotifyConnected
      ? `${TEXT.spotifyImportStatusConnected}${state.spotifyImport.account?.nickname || 'Spotify'}`
      : TEXT.spotifyImportStatusDisconnected
  refs.settingsUpdateHint.textContent = getAppUpdateHintText()
  refs.settingsUpdateStatus.textContent = getAppUpdateStatusText()
  refs.settingsUpdateStatus.classList.toggle('is-error', Boolean(state.appUpdate.error) && !state.appUpdate.busy)
  refs.settingsUpdateStatus.classList.toggle(
    'is-highlight',
    Boolean(state.appUpdate.updateAvailable) && !state.appUpdate.error
  )
  refs.settingsUpdateCheckBtn.disabled = Boolean(state.appUpdate.busy)
  refs.settingsUpdateCheckBtn.textContent = state.appUpdate.busy && state.appUpdate.action !== 'install'
    ? TEXT.appUpdateCheckBusy
    : TEXT.appUpdateCheckButton
  refs.settingsUpdateInstallBtn.classList.toggle('hidden', !state.appUpdate.updateAvailable)
  refs.settingsUpdateInstallBtn.disabled = Boolean(state.appUpdate.busy)
    || (!state.appUpdate.installSupported && !getAppUpdateActionUrl())
  refs.settingsUpdateInstallBtn.textContent = getAppUpdateActionLabel()
}

function toggleSettingsPanel() {
  const open = refs.settingsPanel.classList.toggle('is-open')
  refs.settingsBackdrop.classList.toggle('hidden', !open)
  if (open && !state.playlistSnapshot.busy) {
    void refreshPlaylistSnapshotInfo()
  }
  if (open && !state.appUpdate.checked && !state.appUpdate.busy) {
    void refreshAppUpdateStatus({ silent: true })
  }
}

function closeSettingsPanel() {
  refs.settingsPanel.classList.remove('is-open')
  refs.settingsBackdrop.classList.add('hidden')
  scheduleDeferredPlaybackWorkFlush()
}

function syncPlaylistEditorUi() {
  const editorState = renderRuntime.playlistEditorState
  const open = Boolean(editorState)
  refs.playlistEditor.classList.toggle('hidden', !open)
  refs.playlistEditorBackdrop.classList.toggle('hidden', !open)
  if (!open) {
    return
  }

  const creating = editorState.mode === 'create'
  const busy = Boolean(editorState.saving || editorState.deleting)
  const previewUrl = editorState.coverUpload?.previewUrl || editorState.currentCoverUrl || ''

  refs.playlistEditorKicker.textContent = creating ? TEXT.createOwnedPlaylist : TEXT.editOwnedPlaylist
  refs.playlistEditorTitle.textContent = creating ? TEXT.playlistEditorCreateTitle : TEXT.playlistEditorEditTitle
  refs.playlistEditorSaveBtn.textContent = creating ? TEXT.playlistEditorSaveCreate : TEXT.playlistEditorSaveUpdate
  refs.playlistEditorDeleteBtn.classList.toggle('hidden', creating)
  refs.playlistEditorDeleteBtn.textContent = editorState.deleting
    ? `${TEXT.deleteOwnedPlaylist}...`
    : TEXT.deleteOwnedPlaylist
  refs.playlistEditorSaveBtn.disabled = busy
  refs.playlistEditorDeleteBtn.disabled = busy
  refs.playlistEditorCancelBtn.disabled = busy
  refs.playlistEditorCloseBtn.disabled = busy
  refs.playlistEditorName.disabled = busy
  refs.playlistEditorDescription.disabled = busy
  refs.playlistEditorCoverInput.disabled = busy
  refs.playlistEditorCoverResetBtn.disabled = busy

  refs.playlistEditorCoverPreview.classList.toggle('hidden', !previewUrl)
  refs.playlistEditorCoverEmpty.classList.toggle('hidden', Boolean(previewUrl))
  if (previewUrl) {
    refs.playlistEditorCoverPreview.src = previewUrl
    refs.playlistEditorCoverPreview.alt = `${refs.playlistEditorName.value || TEXT.playlistEditorName} ${TEXT.playlistEditorCover}`
  } else {
    refs.playlistEditorCoverPreview.removeAttribute('src')
    refs.playlistEditorCoverPreview.alt = ''
  }

  refs.playlistEditorCoverResetBtn.classList.toggle('hidden', !editorState.coverUpload)
}

function openPlaylistEditor(editorState) {
  closeContextMenu()
  hideAlbumHoverPreview()
  closeSettingsPanel()
  renderRuntime.playlistEditorState = editorState
  refs.playlistEditorName.value = editorState.playlist?.name || ''
  refs.playlistEditorDescription.value = editorState.playlist?.description || ''
  refs.playlistEditorCoverInput.value = ''
  syncPlaylistEditorUi()
  window.requestAnimationFrame(() => {
    if (renderRuntime.playlistEditorState !== editorState) {
      return
    }
    const activeElement = document.activeElement
    if (
      activeElement
      && refs.playlistEditor.contains(activeElement)
      && activeElement !== refs.playlistEditorName
    ) {
      return
    }
    refs.playlistEditorName.focus()
    refs.playlistEditorName.select()
  })
}

function closePlaylistEditor() {
  const editorState = renderRuntime.playlistEditorState
  if (editorState?.saving || editorState?.deleting) {
    return
  }

  renderRuntime.playlistEditorState = null
  refs.playlistEditorForm.reset()
  refs.playlistEditorCoverInput.value = ''
  refs.playlistEditorCoverPreview.removeAttribute('src')
  refs.playlistEditorCoverPreview.classList.add('hidden')
  refs.playlistEditorCoverEmpty.classList.remove('hidden')
  refs.playlistEditorBackdrop.classList.add('hidden')
  refs.playlistEditor.classList.add('hidden')
  scheduleDeferredPlaybackWorkFlush()
}

function openPlaylistEditorForCreate() {
  openPlaylistEditor({
    mode: 'create',
    playlist: {
      id: 0,
      name: '',
      description: '',
      coverUrl: '',
    },
    currentCoverUrl: '',
    coverUpload: null,
    saving: false,
    deleting: false,
  })
}

async function openPlaylistEditorForOwnedPlaylist(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!canEditOwnedPlaylist(playlist)) {
    return
  }

  let nextPlaylist = playlist
  if (appBridge && typeof appBridge.getOwnedPlaylistSummary === 'function') {
    const result = await appBridge.getOwnedPlaylistSummary(playlistId)
    if (result?.ok && result.playlist) {
      nextPlaylist = normalizePlaylist({
        ...playlist,
        ...result.playlist,
        _normalized: false,
      })
      setPlaylists(upsertPlaylistIntoLibrary(state.playlists, nextPlaylist))
    } else if (result?.error) {
      showToast(result.error, 'error')
    }
  }

  openPlaylistEditor({
    mode: 'edit',
    playlist: nextPlaylist,
    currentCoverUrl: nextPlaylist.coverUrl || '',
    coverUpload: null,
    saving: false,
    deleting: false,
  })
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error || new Error(TEXT.playlistEditorPickCoverFailed))
    reader.readAsDataURL(file)
  })
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(TEXT.playlistEditorPickCoverFailed))
    image.src = src
  })
}

function dataUrlToUint8Array(dataUrl) {
  const [, base64] = String(dataUrl || '').split(',', 2)
  const binary = window.atob(base64 || '')
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function convertImageFileToJpegPayload(file) {
  const sourceUrl = await fileToDataUrl(file)
  const image = await loadImageElement(sourceUrl)
  const maxSide = 1200
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth || 1, image.naturalHeight || 1))
  const width = Math.max(1, Math.round((image.naturalWidth || 1) * scale))
  const height = Math.max(1, Math.round((image.naturalHeight || 1) * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error(TEXT.playlistEditorPickCoverFailed)
  }

  context.drawImage(image, 0, 0, width, height)
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9)
  return {
    name: String(file?.name || 'playlist-cover').replace(/\.[a-z0-9]+$/i, '') + '.jpg',
    previewUrl: jpegDataUrl,
    data: dataUrlToUint8Array(jpegDataUrl),
  }
}

async function handlePlaylistEditorCoverChange() {
  const editorState = renderRuntime.playlistEditorState
  const file = refs.playlistEditorCoverInput.files?.[0]
  if (!editorState || !file) {
    return
  }

  try {
    editorState.coverUpload = await convertImageFileToJpegPayload(file)
    syncPlaylistEditorUi()
  } catch (error) {
    refs.playlistEditorCoverInput.value = ''
    editorState.coverUpload = null
    syncPlaylistEditorUi()
    showToast(error.message || TEXT.playlistEditorPickCoverFailed, 'error')
  }
}

function resetPlaylistEditorCoverSelection() {
  const editorState = renderRuntime.playlistEditorState
  if (!editorState || editorState.saving || editorState.deleting) {
    return
  }

  editorState.coverUpload = null
  refs.playlistEditorCoverInput.value = ''
  syncPlaylistEditorUi()
}

function refreshUiAfterOwnedPlaylistMutation() {
  syncQueueWithPlaylists()
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
}

function removeOwnedPlaylistLocalState(playlistId) {
  const normalizedPlaylistId = Number(playlistId || 0)
  if (normalizedPlaylistId <= 0) {
    return
  }

  const nextOrderIds = getPlaylistOrderIdsForTab('owned').filter((id) => id !== normalizedPlaylistId)
  setPlaylistOrderIdsForTab('owned', nextOrderIds, { persist: true })

  const nextCollapsedIds = getCollapsedPlaylistIdsForTab('owned').filter((id) => id !== normalizedPlaylistId)
  setCollapsedPlaylistIdsForTab('owned', nextCollapsedIds, { persist: true })

  if (renderRuntime.selectedPlaylistId === normalizedPlaylistId) {
    clearTrackSelection()
  }

  const removedCurrentPlaylist = Number(state.queuePlaylistId || 0) === normalizedPlaylistId
  setPlaylists(state.playlists.filter((playlist) => Number(playlist.id || 0) !== normalizedPlaylistId))
  if (removedCurrentPlaylist) {
    clearCurrentPlayback()
  } else {
    syncQueueWithPlaylists()
  }
}

async function submitPlaylistEditor() {
  const editorState = renderRuntime.playlistEditorState
  if (!editorState || editorState.saving || editorState.deleting) {
    return
  }

  const name = refs.playlistEditorName.value.trim()
  if (!name) {
    showToast(TEXT.playlistEditorNameRequired, 'error')
    refs.playlistEditorName.focus()
    return
  }

  const description = refs.playlistEditorDescription.value.trim()
  editorState.saving = true
  syncPlaylistEditorUi()

  const coverFile = editorState.coverUpload
    ? {
      name: editorState.coverUpload.name,
      previewUrl: editorState.coverUpload.previewUrl,
      data: editorState.coverUpload.data,
    }
    : null

  try {
    if (!appBridge) {
      throw new Error(editorState.mode === 'create' ? TEXT.createOwnedPlaylistFailed : TEXT.updateOwnedPlaylistFailed)
    }

    if (editorState.mode === 'create') {
      const result = await appBridge.createOwnedPlaylist({
        name,
        description,
        coverFile,
      })
      if (!result?.ok || !result.playlist) {
        throw new Error(result?.error || TEXT.createOwnedPlaylistFailed)
      }

      setPlaylists(upsertPlaylistIntoLibrary(state.playlists, result.playlist))
      pinOwnedPlaylistToFront(result.playlist.id, { persist: true, syncServer: true })
      editorState.saving = false
      closePlaylistEditor()
      refreshUiAfterOwnedPlaylistMutation()
      showToast(TEXT.createOwnedPlaylistDone)
      return
    }

    const result = await appBridge.updateOwnedPlaylist({
      playlist: editorState.playlist,
      name,
      description,
      coverFile,
    })
    if (!result?.ok || !result.playlist) {
      throw new Error(result?.error || TEXT.updateOwnedPlaylistFailed)
    }

    setPlaylists(upsertPlaylistIntoLibrary(state.playlists, result.playlist))
    editorState.saving = false
    closePlaylistEditor()
    refreshUiAfterOwnedPlaylistMutation()
    showToast(TEXT.updateOwnedPlaylistDone)
  } catch (error) {
    editorState.saving = false
    syncPlaylistEditorUi()
    showToast(error.message || (editorState.mode === 'create' ? TEXT.createOwnedPlaylistFailed : TEXT.updateOwnedPlaylistFailed), 'error')
  }
}

async function deleteOwnedPlaylistFromEditor() {
  const editorState = renderRuntime.playlistEditorState
  const playlist = editorState?.playlist
  if (!editorState || editorState.mode !== 'edit' || editorState.saving || editorState.deleting || !canEditOwnedPlaylist(playlist)) {
    return
  }

  if (!window.confirm(TEXT.playlistEditorDeleteConfirm)) {
    return
  }

  editorState.deleting = true
  syncPlaylistEditorUi()

  try {
    const result = await appBridge.deleteOwnedPlaylist({ playlist })
    if (!result?.ok) {
      throw new Error(result?.error || TEXT.deleteOwnedPlaylistFailed)
    }

    editorState.deleting = false
    closePlaylistEditor()
    removeOwnedPlaylistLocalState(playlist.id)
    refreshUiAfterOwnedPlaylistMutation()
    showToast(TEXT.deleteOwnedPlaylistDone)
  } catch (error) {
    editorState.deleting = false
    syncPlaylistEditorUi()
    showToast(error.message || TEXT.deleteOwnedPlaylistFailed, 'error')
  }
}

async function refreshCacheDirectoryInfo() {
  if (!appBridge || typeof appBridge.getCacheDirectoryInfo !== 'function') {
    renderCacheDirectorySettings()
    return
  }

  const result = await appBridge.getCacheDirectoryInfo()
  if (result?.ok) {
    applyCacheDirectoryInfo(result)
  } else {
    state.cacheDirectory.error = result?.error || '读取缓存目录失败'
  }
  renderCacheDirectorySettings()
}

async function chooseCacheDirectory() {
  if (!appBridge || typeof appBridge.selectCacheDirectory !== 'function') {
    state.cacheDirectory.error = '当前环境不支持选择缓存目录'
    renderCacheDirectorySettings()
    showToast(state.cacheDirectory.error, 'error')
    return
  }

  state.cacheDirectory.busy = true
  state.cacheDirectory.error = ''
  renderCacheDirectorySettings()

  const result = await appBridge.selectCacheDirectory()
  state.cacheDirectory.busy = false
  if (result?.ok) {
    applyCacheDirectoryInfo(result)
    state.playlistSnapshot.status = ''
    await refreshPlaylistSnapshotInfo()
    saveSettings()
    renderSettings()
    showToast('缓存目录已更新，后续缓存会写入新目录')
    return
  }

  state.cacheDirectory.error = result?.error || '选择缓存目录失败'
  renderCacheDirectorySettings()
  showToast(state.cacheDirectory.error, 'error')
}

async function resetCacheDirectory() {
  if (!appBridge || typeof appBridge.resetCacheDirectory !== 'function') {
    state.cacheDirectory.error = '当前环境不支持恢复默认缓存目录'
    renderCacheDirectorySettings()
    showToast(state.cacheDirectory.error, 'error')
    return
  }

  state.cacheDirectory.busy = true
  state.cacheDirectory.error = ''
  renderCacheDirectorySettings()

  const result = await appBridge.resetCacheDirectory()
  state.cacheDirectory.busy = false
  if (result?.ok) {
    applyCacheDirectoryInfo(result)
    state.playlistSnapshot.status = ''
    await refreshPlaylistSnapshotInfo()
    saveSettings()
    renderSettings()
    showToast('已恢复默认缓存目录')
    return
  }

  state.cacheDirectory.error = result?.error || '恢复默认缓存目录失败'
  renderCacheDirectorySettings()
  showToast(state.cacheDirectory.error, 'error')
}

function handleSettingsChange() {
  const nextShowPlaylistRecommendations = refs.playlistRecommendationsToggle.checked
  const nextLikedPlaylistDisplayMode = normalizeLikedPlaylistDisplayMode(
    refs.likedPlaylistDisplayModeSelect.value
  )
  const nextDefaultAudioQuality = normalizeAudioQualityPreference(
    refs.defaultAudioQualitySelect.value
  )
  const nextAutoAdjustAudioQuality = refs.autoAdjustAudioQualityToggle.checked
  const nextConcertsEnabled = refs.concertsEnabledToggle.checked
  const nextVolumeAssist = normalizeVolumeAssistSettings({
    enabled: refs.volumeAssistToggle.checked,
    target: refs.volumeAssistTargetSelect.value,
    hotkey: getVolumeAssistHotkeyLabel(),
  })
  const nextShowLyricsButton = refs.lyricsButtonToggle.checked
  const nextShowCommentsButton = refs.commentsButtonToggle.checked
  const recommendationsChanged = nextShowPlaylistRecommendations !== state.settings.showPlaylistRecommendations
  const audioQualityChanged = nextDefaultAudioQuality !== state.settings.defaultAudioQuality
    || nextAutoAdjustAudioQuality !== state.settings.autoAdjustAudioQuality
  const lyricsButtonChanged = nextShowLyricsButton !== shouldShowLyricsButton()
  const commentsButtonChanged = nextShowCommentsButton !== shouldShowCommentsButton()
  const concertsEnabledChanged = nextConcertsEnabled !== Boolean(state.settings.concertsEnabled)

  state.settings.showPlaylistRecommendations = nextShowPlaylistRecommendations
  state.settings.likedPlaylistDisplayMode = nextLikedPlaylistDisplayMode
  state.settings.defaultAudioQuality = nextDefaultAudioQuality
  state.settings.autoAdjustAudioQuality = nextAutoAdjustAudioQuality
  state.settings.volumeAssist = nextVolumeAssist
  state.settings.showLyricsButton = nextShowLyricsButton
  state.settings.showCommentsButton = nextShowCommentsButton
  state.settings.concertsEnabled = nextConcertsEnabled

  if (recommendationsChanged) {
    resetRecommendationRuntime()
  }

  saveSettings()
  if (lyricsButtonChanged) {
    syncLyricsButtonVisibility()
  }
  if (commentsButtonChanged) {
    if (!nextShowCommentsButton) {
      closeCommentsPanel()
    }
    syncCommentsButtonForCurrentTrack()
  }
  renderVolumeAssistSettings()
  if (audioQualityChanged) {
    scheduleAudioQualityRefresh(AUDIO_QUALITY_REFRESH_REASON_SETTINGS)
  }
  if (concertsEnabledChanged) {
    handleConcertsEnabledChange()
    return
  }
  applyFilters({ syncAll: true })
}

function startVolumeAssistHotkeyRecording() {
  state.volumeAssist.recording = true
  renderVolumeAssistSettings()
  let pendingModifierHotkey = ''

  const finish = (hotkey) => {
    window.removeEventListener('keydown', handleRecordKey, true)
    window.removeEventListener('keyup', handleRecordKeyUp, true)
    window.removeEventListener('pointerdown', handleCancel, true)
    state.volumeAssist.recording = false
    if (hotkey) {
      state.settings.volumeAssist = normalizeVolumeAssistSettings({
        ...getVolumeAssistSettings(),
        hotkey,
      })
      saveSettings()
    }
    renderVolumeAssistSettings()
  }

  const handleRecordKey = (event) => {
    event.preventDefault()
    event.stopPropagation()

    if (event.key === 'Escape') {
      finish('')
      return
    }

    const rawKey = String(event.key || '').trim()
    const modifierOnly = rawKey === 'Control'
      || rawKey === 'Shift'
      || rawKey === 'Alt'
      || rawKey === 'Meta'
      || rawKey === 'OS'
    const hotkey = formatHotkeyFromKeyboardEvent(event)
    if (modifierOnly) {
      pendingModifierHotkey = hotkey
      refs.volumeAssistHotkeyBtn.textContent = hotkey
      return
    }

    finish(hotkey)
  }

  const handleRecordKeyUp = (event) => {
    if (!pendingModifierHotkey) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    finish(pendingModifierHotkey)
  }

  const handleCancel = (event) => {
    if (event.target === refs.volumeAssistHotkeyBtn) {
      return
    }

    finish('')
  }

  window.addEventListener('keydown', handleRecordKey, true)
  window.addEventListener('keyup', handleRecordKeyUp, true)
  window.addEventListener('pointerdown', handleCancel, true)
}

function handleVolumeAssistKeydown(event) {
  const key = getPressedKeySetValue(event)
  if (key) {
    state.volumeAssist.pressedKeys.add(key)
  }
}

function handleVolumeAssistKeyup(event) {
  const key = getPressedKeySetValue(event)
  if (key) {
    state.volumeAssist.pressedKeys.delete(key)
  }
}

function clearVolumeAssistPressedKeys() {
  state.volumeAssist.pressedKeys.clear()
}

function handleGlobalVolumeAssistWheel(payload = {}) {
  const direction = Number(payload?.direction || 0)
  if (direction === 0) {
    return
  }

  const settings = getVolumeAssistSettings()
  if (!settings.enabled || state.volumeAssist.recording || settings.target !== VOLUME_ASSIST_TARGET_APP) {
    return
  }

  adjustAppVolumeByAssist(direction)
}

function handleVolumeAssistWheel(event) {
  const settings = getVolumeAssistSettings()
  if (!settings.enabled || state.volumeAssist.recording) {
    return
  }

  handleVolumeAssistKeydown(event)

  const direction = event.deltaY < 0 ? 1 : event.deltaY > 0 ? -1 : 0
  if (direction === 0 || !isVolumeAssistHotkeyPressed(event, settings.hotkey)) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  if (settings.target === VOLUME_ASSIST_TARGET_SYSTEM) {
    void adjustSystemVolumeByAssist(direction)
    return
  }

  adjustAppVolumeByAssist(direction)
}

function adjustAppVolumeByAssist(direction) {
  const current = Number(refs.volumeRange.value || 0)
  const next = clamp(
    Math.round((current + (direction > 0 ? VOLUME_ASSIST_STEP : -VOLUME_ASSIST_STEP)) * 10) / 10,
    0,
    100
  )
  if (next === current) {
    return
  }

  refs.volumeRange.step = String(VOLUME_ASSIST_STEP)
  refs.volumeRange.value = String(next)
  refs.audio.volume = next / 100
  refs.volumeRange.dispatchEvent(new Event('input', { bubbles: true }))
  showToast(`${TEXT.volumeAssistAppAdjusted} ${next}%`)
}

async function adjustSystemVolumeByAssist(direction) {
  const now = Date.now()
  if (now - state.volumeAssist.lastSystemAdjustAt < VOLUME_ASSIST_SYSTEM_THROTTLE_MS) {
    return
  }
  state.volumeAssist.lastSystemAdjustAt = now

  if (!appBridge || typeof appBridge.adjustSystemVolume !== 'function') {
    showToast(TEXT.volumeAssistSystemUnsupported, 'error')
    return
  }

  const result = await appBridge.adjustSystemVolume({ direction })
  if (!result?.ok) {
    showToast(result?.error || TEXT.volumeAssistSystemFailed, 'error')
  }
}

function handleUiScaleInput(event) {
  applyUiScale(event.target.value, { rerender: true })
}

function handleUiScaleCommit() {
  saveSettings()
}

function applyUiScale(scale, { rerender = false } = {}) {
  const normalizedScale = normalizeUiScale(scale)
  const changed = normalizedScale !== state.settings.uiScale
  state.settings.uiScale = normalizedScale

  document.documentElement.style.setProperty('--ui-scale', (normalizedScale / 100).toFixed(2))
  galaxyRuntime.view?.refreshTheme()
  if (refs.uiScaleRange) {
    refs.uiScaleRange.value = String(normalizedScale)
  }
  if (refs.uiScaleValue) {
    refs.uiScaleValue.textContent = `${normalizedScale}%`
    refs.uiScaleValue.value = `${normalizedScale}%`
  }

  if (changed && rerender) {
    scheduleWallRenderWithOptions({ immediate: true, syncAll: true })
  }
}

function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings))
  } catch {}

  void persistPreferences()
}

function loadUiSessionState() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_LAYOUT_STORAGE_KEY) || '{}'
    return normalizeUiSessionState(JSON.parse(raw))
  } catch {
    return normalizeUiSessionState()
  }
}

function saveUiSessionState() {
  try {
    window.sessionStorage.setItem(SESSION_LAYOUT_STORAGE_KEY, JSON.stringify(state.uiSession))
  } catch {}
}

function loadStoredTheme() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function loadStoredSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}'
    const parsed = JSON.parse(raw)
    return {
      showPlaylistRecommendations: Boolean(parsed.showPlaylistRecommendations),
      likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(parsed.likedPlaylistDisplayMode),
      defaultAudioQuality: normalizeAudioQualityPreference(parsed.defaultAudioQuality),
      autoAdjustAudioQuality: parsed.autoAdjustAudioQuality !== false,
      cacheDirectory: typeof parsed.cacheDirectory === 'string' ? parsed.cacheDirectory.trim() : '',
      volumeAssist: normalizeVolumeAssistSettings(parsed.volumeAssist),
      showLyricsButton: Object.prototype.hasOwnProperty.call(parsed, 'showLyricsButton')
        ? parsed.showLyricsButton !== false
        : true,
      showCommentsButton: Boolean(parsed.showCommentsButton),
      artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(parsed.artistTrackDisplayLimit),
      collapsedPlaylistIds: normalizeCollapsedPlaylistIds(parsed.collapsedPlaylistIds),
      ownedPlaylistOrderIds: normalizePlaylistOrderIds(parsed.ownedPlaylistOrderIds),
      uiScale: normalizeUiScale(parsed.uiScale),
      concertsEnabled: Boolean(parsed.concertsEnabled),
    }
  } catch {
    return {
      showPlaylistRecommendations: false,
      likedPlaylistDisplayMode: LIKED_PLAYLIST_DISPLAY_MODE_ALL,
      defaultAudioQuality: AUDIO_QUALITY_BEST,
      autoAdjustAudioQuality: true,
      cacheDirectory: '',
      volumeAssist: normalizeVolumeAssistSettings(),
      showLyricsButton: true,
      showCommentsButton: false,
      artistTrackDisplayLimit: ARTIST_TRACK_DISPLAY_LIMIT_DEFAULT,
      collapsedPlaylistIds: [],
      ownedPlaylistOrderIds: [],
      uiScale: UI_SCALE_DEFAULT,
      concertsEnabled: false,
    }
  }
}

async function hydrateStoredPreferences() {
  if (!appBridge || typeof appBridge.getPreferences !== 'function') {
    return
  }

  const result = await appBridge.getPreferences()
  if (!result?.ok || !result.preferences) {
    return
  }

  state.theme = result.preferences.theme === 'dark' ? 'dark' : 'light'
  state.settings.showPlaylistRecommendations = Boolean(
    result.preferences.showPlaylistRecommendations
  )
  state.settings.likedPlaylistDisplayMode = normalizeLikedPlaylistDisplayMode(
    result.preferences.likedPlaylistDisplayMode
  )
  state.settings.defaultAudioQuality = normalizeAudioQualityPreference(
    result.preferences.defaultAudioQuality
  )
  state.settings.autoAdjustAudioQuality = result.preferences.autoAdjustAudioQuality !== false
  state.settings.cacheDirectory = typeof result.preferences.cacheDirectory === 'string'
    ? result.preferences.cacheDirectory.trim()
    : ''
  if (result.cacheDirectoryInfo) {
    applyCacheDirectoryInfo(result.cacheDirectoryInfo)
  } else {
    await refreshCacheDirectoryInfo()
  }
  await refreshPlaylistSnapshotInfo()
  state.settings.volumeAssist = normalizeVolumeAssistSettings(result.preferences.volumeAssist)
  state.settings.showLyricsButton = result.preferences.showLyricsButton !== false
  state.settings.showCommentsButton = Boolean(result.preferences.showCommentsButton)
  state.settings.artistTrackDisplayLimit = normalizeArtistTrackDisplayLimit(
    result.preferences.artistTrackDisplayLimit
  )
  state.settings.collapsedPlaylistIds = normalizeCollapsedPlaylistIds(
    result.preferences.collapsedPlaylistIds
  )
  state.settings.ownedPlaylistOrderIds = normalizePlaylistOrderIds(
    result.preferences.ownedPlaylistOrderIds
  )
  state.settings.uiScale = normalizeUiScale(result.preferences.uiScale)
  state.settings.concertsEnabled = Boolean(result.preferences.concertsEnabled)
  applyAiPreferences(result.preferences.aiAssistant)

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, state.theme)
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings))
  } catch {}
}

async function persistPreferences() {
  if (!appBridge || typeof appBridge.savePreferences !== 'function') {
    return
  }

  await appBridge.savePreferences({
    theme: state.theme,
    showPlaylistRecommendations: Boolean(state.settings.showPlaylistRecommendations),
    likedPlaylistDisplayMode: normalizeLikedPlaylistDisplayMode(state.settings.likedPlaylistDisplayMode),
    defaultAudioQuality: normalizeAudioQualityPreference(state.settings.defaultAudioQuality),
    autoAdjustAudioQuality: state.settings.autoAdjustAudioQuality !== false,
    cacheDirectory: typeof state.settings.cacheDirectory === 'string'
      ? state.settings.cacheDirectory.trim()
      : '',
    volumeAssist: normalizeVolumeAssistSettings(state.settings.volumeAssist),
    showLyricsButton: state.settings.showLyricsButton !== false,
    showCommentsButton: Boolean(state.settings.showCommentsButton),
    artistTrackDisplayLimit: normalizeArtistTrackDisplayLimit(state.settings.artistTrackDisplayLimit),
    collapsedPlaylistIds: normalizeCollapsedPlaylistIds(state.settings.collapsedPlaylistIds),
    ownedPlaylistOrderIds: normalizePlaylistOrderIds(state.settings.ownedPlaylistOrderIds),
    uiScale: normalizeUiScale(state.settings.uiScale),
    concertsEnabled: Boolean(state.settings.concertsEnabled),
    aiAssistant: {
      enabled: Boolean(state.ai.enabled),
      provider: state.ai.provider,
      cliPath: state.ai.cliPath,
      model: state.ai.model,
      ollamaModel: state.ai.ollamaModel,
      playlistCount: Number(state.ai.playlistCount) || 30,
      playlistAssignments: state.ai.playlistAssignments,
      playlistAssignmentsAnalyzedAt: state.ai.playlistAssignmentsAnalyzedAt,
      permissions: {
        generate: state.ai.permissions.generate !== false,
        modify: Boolean(state.ai.permissions.modify),
        delete: Boolean(state.ai.permissions.delete),
      },
    },
  })
}

async function locateCurrentTrack() {
  const track = getCurrentTrack()
  if (!track || !state.queuePlaylistId) {
    showToast(TEXT.noCurrentTrack, 'error')
    return
  }

  const playlist = getPlaylistById(state.queuePlaylistId)
  if (!playlist) {
    showToast(TEXT.locateFailed, 'error')
    return
  }

  const nextTab = getPlaylistTab(playlist)
  if (!nextTab) {
    showToast(TEXT.locateFailed, 'error')
    return
  }
  if (state.activeTab !== nextTab) {
    activateTab(nextTab, { restoreTargetScroll: false })
  }

  setPlaylistCollapsed(state.queuePlaylistId, false, { persist: true, rerender: false })

  if (state.search) {
    await clearSearch({ syncAll: true })
  } else {
    applyFilters({ syncAll: true })
  }

  if (state.queueMode === 'recommendation') {
    const placement = getWallPlacementByPlaylistId(state.queuePlaylistId)
    if (placement) {
      const targetTop = clamp(
        Math.round((placement.top + placement.height) - refs.wallScroll.clientHeight * 0.65),
        0,
        Math.max(0, refs.wallScroll.scrollHeight - refs.wallScroll.clientHeight)
      )
      refs.wallScroll.scrollTop = targetTop
      renderWallViewport({ force: true })
    }

    await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))

    const recommendationRow = refs.wallColumns.querySelector(`.recommendation-play-btn[data-playlist-id="${state.queuePlaylistId}"][data-track-id="${track.id}"]`)
    if (recommendationRow) {
      recommendationRow.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      showToast(TEXT.locatedCurrent)
      return
    }
  }

  const row = await focusTrackRowInPlaylist(state.queuePlaylistId, track.id)
  if (!row) {
    showToast(TEXT.locateFailed, 'error')
    return
  }

  showToast(TEXT.locatedCurrent)
}

function getWallPlacementByPlaylistId(playlistId) {
  for (const placements of renderRuntime.wallPlacementsByColumn) {
    const placement = (placements || []).find((item) => item.item.playlist.id === Number(playlistId))
    if (placement) {
      return placement
    }
  }

  return null
}

function formatRepeatButton() {
  if (state.repeat === 'one') return TEXT.repeatOne
  if (state.repeat === 'off') return TEXT.repeatOff
  return TEXT.repeatAll
}

function setButtonLabel(button, label) {
  button.setAttribute('aria-label', label)
  button.title = label
}

function syncPlayerButtonState(hasTrack) {
  const isPlaying = hasTrack && !refs.audio.paused
  setButtonLabel(refs.playBtn, isPlaying ? TEXT.pause : TEXT.play)
  refs.playBtn.dataset.state = isPlaying ? 'playing' : 'paused'
  setButtonLabel(refs.prevBtn, TEXT.prev)
  setButtonLabel(refs.nextBtn, TEXT.next)
  setButtonLabel(refs.shuffleBtn, state.shuffle ? TEXT.shuffleOn : TEXT.shuffleOff)
  refs.shuffleBtn.dataset.active = String(state.shuffle)
  setButtonLabel(refs.repeatBtn, formatRepeatButton())
  refs.repeatBtn.dataset.mode = state.repeat
  if (refs.lyricsBtn) {
    refs.lyricsBtn.setAttribute('aria-label', TEXT.lyricsButton)
    refs.lyricsBtn.title = TEXT.lyricsButtonMore
    refs.lyricsBtn.dataset.active = state.lyrics.windowOpen ? 'true' : 'false'
  }
}

function getProgressDurationSeconds() {
  const mediaDuration = Number(refs.audio?.duration || 0)
  if (Number.isFinite(mediaDuration) && mediaDuration > 0) return mediaDuration
  const trackDuration = Number(getCurrentTrack()?.durationMs || 0) / 1000
  return Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0
}

function scheduleProgressUIUpdate() {
  if (renderRuntime.progressUserSeeking) {
    return
  }

  const currentSecond = Number.isFinite(refs.audio.currentTime) ? Math.floor(refs.audio.currentTime) : 0
  const totalSecond = Math.floor(getProgressDurationSeconds())
  if (
    currentSecond === renderRuntime.progressUiLastSecond
    && totalSecond === renderRuntime.progressUiLastTotalSecond
  ) {
    return
  }

  renderRuntime.progressUiLastSecond = currentSecond
  renderRuntime.progressUiLastTotalSecond = totalSecond
  if (renderRuntime.progressUiFrame) {
    return
  }

  renderRuntime.progressUiFrame = window.requestAnimationFrame(() => {
    renderRuntime.progressUiFrame = 0
    updateProgressUI()
  })
}

function updateProgressUI({ force = false } = {}) {
  const pending = Number.isFinite(renderRuntime.pendingSeekSeconds)
    ? renderRuntime.pendingSeekSeconds
    : null
  const current = pending !== null
    ? pending
    : (Number.isFinite(refs.audio.currentTime) ? refs.audio.currentTime : 0)
  const total = getProgressDurationSeconds()
  refs.currentTime.textContent = formatTime(current)
  refs.totalTime.textContent = formatTime(total)
  if (pending === null && (force || !renderRuntime.progressUserSeeking)) {
    refs.progressRange.value = total > 0 ? String(Math.round((current / total) * 1000)) : '0'
  }
}

function computeColumns() {
  const metrics = getLayoutMetrics()
  const scrollWidth = Math.max(refs.wallScroll?.clientWidth || 0, window.innerWidth || 0)
  const availableWidth = Math.max(
    metrics.cardWidth,
    scrollWidth - (metrics.wallPaddingX * 2)
  )
  const autoColumns = Math.floor((availableWidth + metrics.gap) / (metrics.cardWidth + metrics.gap))
  return clamp(autoColumns, 1, WALL_MAX_COLUMNS)
}

function estimateCardHeight(item) {
  const metrics = getLayoutMetrics()
  const collapsed = isPlaylistCollapsed(item.playlist)
  const rowCount = collapsed ? 0 : (item.playlist.wallTracks?.length || 0)
  const bodyHeight = collapsed
    ? 0
    : rowCount
      ? rowCount * metrics.rowHeight
      : metrics.placeholderHeight
  const recommendationHeight = shouldRenderPlaylistRecommendations(item) ? metrics.recommendationHeight : 0
  return metrics.headerHeight + bodyHeight + recommendationHeight + metrics.footerHeight + 2
}

function estimateCardLayoutHeight(item) {
  const metrics = getLayoutMetrics()
  const playlist = item?.playlist || {}
  const collapsed = isPlaylistCollapsed(playlist)
  const visibleRowCount = playlist.wallTracks?.length || 0
  const rowCount = collapsed
    ? 0
    : isLikedPlaylist(playlist)
      ? Math.min(visibleRowCount, LIKED_PLAYLIST_LAYOUT_TRACK_ESTIMATE_LIMIT)
      : visibleRowCount
  const bodyHeight = collapsed
    ? 0
    : rowCount
      ? rowCount * metrics.rowHeight
      : metrics.placeholderHeight
  const recommendationHeight = shouldRenderPlaylistRecommendations(item) ? metrics.recommendationHeight : 0
  return metrics.headerHeight + bodyHeight + recommendationHeight + metrics.footerHeight + 2
}

function setPlaylistCollapsed(playlistId, collapsed, options = {}) {
  const normalizedPlaylistId = getPlaylistCollapseId(playlistId)
  if (!Number.isSafeInteger(normalizedPlaylistId) || normalizedPlaylistId === 0) {
    return false
  }

  const playlistTab = getPlaylistTab(playlistId)
  if (!playlistTab) {
    return false
  }

  const {
    persist = true,
    rerender = true,
    syncAll = true,
  } = options

  const currentIds = getCollapsedPlaylistIdsForTab(playlistTab)
  const alreadyCollapsed = currentIds.includes(normalizedPlaylistId)
  if (collapsed === alreadyCollapsed) {
    return false
  }

  const nextIds = collapsed
    ? normalizeCollapsedPlaylistIds([...currentIds, normalizedPlaylistId])
    : currentIds.filter((id) => id !== normalizedPlaylistId)

  if (collapsed && Number(renderRuntime.selectedPlaylistId || 0) === normalizedPlaylistId) {
    clearTrackSelection()
  }

  setCollapsedPlaylistIdsForTab(playlistTab, nextIds, { persist })

  if (rerender) {
    scheduleWallRenderWithOptions({ immediate: true, syncAll })
  }

  return true
}

function togglePlaylistCollapsed(playlistId) {
  const normalizedPlaylistId = getPlaylistCollapseId(playlistId)
  if (!normalizedPlaylistId) {
    return
  }

  setPlaylistCollapsed(normalizedPlaylistId, !isPlaylistCollapsed(normalizedPlaylistId))
}

function indexOfSmallest(values) {
  let smallestIndex = 0
  for (let index = 1; index < values.length; index += 1) {
    if (values[index] < values[smallestIndex]) smallestIndex = index
  }
  return smallestIndex
}

function scheduleWallRender() {
  scheduleWallRenderWithOptions()
}

function handleWallScroll() {
  if (!shouldDeferPendingTabScrollRestore()) {
    rememberTabScrollPosition()
  }

  if (!renderRuntime.wallColumns.length) {
    return
  }

  if (renderRuntime.wallViewportFrame) {
    return
  }

  renderRuntime.wallViewportFrame = window.requestAnimationFrame(() => {
    renderRuntime.wallViewportFrame = 0
    renderWallViewport()
  })
}

function scheduleWallRenderWithOptions({ immediate = false, syncAll = false } = {}) {
  window.clearTimeout(scheduleWallRender.timer)
  cancelWallRenderWork()

  const run = () => {
    renderRuntime.wallRenderFrame = 0
    if (!refs.app.classList.contains('hidden')) {
      renderWall({ syncAll })
    }
  }

  if (immediate) {
    run()
    return
  }

  scheduleWallRender.timer = window.setTimeout(() => {
    renderRuntime.wallRenderFrame = window.requestAnimationFrame(run)
  }, 60)
}

function cancelWallRenderWork() {
  if (renderRuntime.wallRenderFrame) {
    window.cancelAnimationFrame(renderRuntime.wallRenderFrame)
    renderRuntime.wallRenderFrame = 0
  }

  if (renderRuntime.wallViewportFrame) {
    window.cancelAnimationFrame(renderRuntime.wallViewportFrame)
    renderRuntime.wallViewportFrame = 0
  }

}

function handleKeydown(event) {
  const target = event.target
  const editing = target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement
    || Boolean(target?.isContentEditable)
  const quickAddShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v'

  if (
    quickAddShortcut
    && document.hasFocus()
    && !editing
    && refs.app
    && !refs.app.classList.contains('hidden')
    && refs.playlistEditor.classList.contains('hidden')
    && !refs.settingsPanel.classList.contains('is-open')
    && !state.comments.open
  ) {
    event.preventDefault()
    void openQuickAddFromClipboard()
    return
  }

  if (event.key === 'Escape' && !refs.contextMenu.classList.contains('hidden')) {
    closeContextMenu()
    return
  }

  if (event.key === 'Escape' && renderRuntime.playlistUndoNotice?.playlist) {
    dismissPlaylistUndoNotice()
    return
  }

  if (event.key === 'Escape' && !refs.albumHoverPreview.classList.contains('hidden')) {
    hideAlbumHoverPreview()
    return
  }

  if (event.key === 'Escape' && !refs.playlistEditor.classList.contains('hidden')) {
    closePlaylistEditor()
    return
  }

  if (event.key === 'Escape' && isDirectSongSearchPanelOpen()) {
    closeDirectSongSearchPanel()
    return
  }

  if (event.key === 'Escape' && isQuickAddModalOpen()) {
    closeQuickAddModal()
    return
  }

  if (event.key === 'Escape' && state.comments.open) {
    closeCommentsPanel()
    return
  }

  if (event.key === 'Escape' && refs.settingsPanel.classList.contains('is-open')) {
    closeSettingsPanel()
    return
  }

  if (event.key === 'Escape' && state.galaxy.open) {
    handleGalaxyEscape()
    return
  }

  if (event.key === 'Escape' && renderRuntime.selectedTrackKeys.size) {
    clearTrackSelection()
    return
  }

  if (event.key === '/' && !editing) {
    event.preventDefault()
    refs.searchInput.focus()
    refs.searchInput.select()
    return
  }

  if (editing) {
    if (event.key === 'Escape') target.blur()
    return
  }

  if (event.code === 'Space') {
    event.preventDefault()
    togglePlayback()
  } else if (event.key === '1') {
    void setActiveTab('owned')
  } else if (event.key === '2') {
    void setActiveTab('subscribed')
  } else if (event.key === '3') {
    void setActiveTab('explore')
  } else if (event.key === '4') {
    void setActiveTab('artists')
  } else if (event.key === '5') {
    void setActiveTab('concerts')
  } else if (event.key.toLowerCase() === 'n') {
    nextTrack({ fromEnded: false })
  } else if (event.key.toLowerCase() === 'p') {
    previousTrack()
  }
}

function getCurrentTrack() {
  if (state.queueIndex < 0 || state.queueIndex >= state.queue.length) return null
  return state.queue[state.queueIndex]
}

function getPlaylistById(playlistId) {
  return state.playlistMap.get(Number(playlistId)) || null
}

function trackMatches(track, query) {
  return track.searchText.includes(query)
}

function normalizeQuery(value) {
  return String(value || '').trim().toLowerCase()
}

function formatTime(seconds) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('zh-CN')
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function showToast(message, type = 'success') {
  if (!message) {
    return
  }

  const toast = document.createElement('div')
  toast.className = `toast${type === 'error' ? ' error' : ''}`
  toast.textContent = message
  refs.toastWrap.appendChild(toast)
  window.setTimeout(() => toast.remove(), 2800)
}

function getQuickAddTargetPlaylists() {
  return state.playlists.filter((playlist) =>
    canEditOwnedPlaylist(playlist)
    && !playlist.tracksError
    && !playlist.hydrating
    && playlist.tracks.length >= Math.max(Number(playlist.trackCount || 0), 0)
    && !isImportedReadOnlyPlaylist(playlist)
  )
}

function formatQuickAddTrackMeta(track) {
  return [
    Array.isArray(track?.artists) ? track.artists.join(' / ') : '',
    track?.album || '',
  ].filter(Boolean).join(' · ')
}

function sanitizeClipboardSongQuery(text) {
  return String(text || '')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

function isQuickAddModalOpen() {
  return Boolean(refs.quickAddModal && !refs.quickAddModal.classList.contains('hidden'))
}

function closeQuickAddModal() {
  renderRuntime.quickAddSearchToken += 1
  renderRuntime.quickAddState = null
  refs.quickAddBackdrop.classList.add('hidden')
  refs.quickAddModal.classList.add('hidden')
  scheduleDeferredPlaybackWorkFlush()
}

function renderQuickAddModal() {
  const quickAddState = renderRuntime.quickAddState
  if (!quickAddState) {
    return
  }

  refs.quickAddQuery.textContent = quickAddState.query ? `“${quickAddState.query}”` : ''
  refs.quickAddStatus.textContent = quickAddState.statusMessage || ''
  refs.quickAddStatus.classList.toggle('hidden', !quickAddState.statusMessage)
  refs.quickAddTrackList.innerHTML = renderQuickAddTrackList(quickAddState)
  refs.quickAddTargetList.innerHTML = renderQuickAddTargetList(quickAddState)
}

function renderQuickAddTrackList(quickAddState) {
  if (!quickAddState.tracks.length) {
    return ''
  }

  return quickAddState.tracks.map((track, index) => {
    const selected = Number(track.id || 0) === Number(quickAddState.selectedTrackId || 0)
    const title = track.name || '\u672a\u547d\u540d'
    const meta = formatQuickAddTrackMeta(track)
    const cover = track.albumCoverUrl
      ? `<img class="quick-add-track-cover" loading="lazy" decoding="async" src="${escapeHtml(optimizeCoverUrl(track.albumCoverUrl, 96))}" alt="">`
      : '<div class="quick-add-track-cover quick-add-track-cover--empty"></div>'
    return `
      <button class="quick-add-track${selected ? ' is-selected' : ''}${index === 0 ? ' is-best' : ''}" type="button" data-quick-add-track-id="${track.id}">
        ${cover}
        <span class="quick-add-track-copy">
          <span class="quick-add-track-title">${index === 0 ? '<b>最相近</b> ' : ''}${escapeHtml(title)}</span>
          <span class="quick-add-track-meta">${escapeHtml(meta)}</span>
        </span>
      </button>
    `
  }).join('')
}

function renderQuickAddTargetList(quickAddState) {
  if (quickAddState.status === 'loading') {
    return ''
  }

  const targets = getQuickAddTargetPlaylists()
  if (!targets.length) {
    return `<div class="quick-add-empty">${TEXT.quickAddNoTargetPlaylist}</div>`
  }

  const selectedTrack = quickAddState.tracks.find((track) => Number(track.id || 0) === Number(quickAddState.selectedTrackId || 0))
  const disabled = !selectedTrack || quickAddState.status !== 'ready'

  return targets.map((playlist) => {
    const playlistId = Number(playlist.id || 0)
    const containsTrack = selectedTrack
      ? playlist.tracks.some((track) => Number(track.id || 0) === Number(selectedTrack.id || 0))
      : false
    const busy = quickAddState.addingPlaylistId === playlistId
    const buttonText = busy
      ? '\u6dfb\u52a0\u4e2d...'
      : containsTrack
        ? TEXT.addedToPlaylist
        : TEXT.addToPlaylist
    return `
      <button class="quick-add-target" type="button" data-quick-add-playlist-id="${playlistId}" ${disabled || containsTrack || busy ? 'disabled' : ''}>
        <span class="quick-add-target-copy">
          <span class="quick-add-target-title">${escapeHtml(playlist.name)}</span>
          <span class="quick-add-target-meta">${formatNumber(Math.max(Number(playlist.trackCount || 0), playlist.tracks.length))} 首</span>
        </span>
        <span class="quick-add-target-action">${buttonText}</span>
      </button>
    `
  }).join('')
}

function handleQuickAddTrackListClick(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-quick-add-track-id]')
    : null
  if (!button || !renderRuntime.quickAddState) {
    return
  }

  const trackId = Number(button.getAttribute('data-quick-add-track-id') || 0)
  if (trackId <= 0) {
    return
  }

  renderRuntime.quickAddState.selectedTrackId = trackId
  renderQuickAddModal()
}

async function handleQuickAddTargetListClick(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-quick-add-playlist-id]')
    : null
  const quickAddState = renderRuntime.quickAddState
  if (!button || !quickAddState || quickAddState.addingPlaylistId) {
    return
  }

  const playlistId = Number(button.getAttribute('data-quick-add-playlist-id') || 0)
  const playlist = getPlaylistById(playlistId)
  const track = quickAddState.tracks.find((item) => Number(item.id || 0) === Number(quickAddState.selectedTrackId || 0))
  if (!playlist || !track) {
    return
  }

  if (playlist.tracks.some((item) => Number(item.id || 0) === Number(track.id || 0))) {
    showToast(TEXT.addedToPlaylist)
    renderQuickAddModal()
    return
  }

  quickAddState.addingPlaylistId = playlistId
  renderQuickAddModal()

  const result = await appBridge.addTrackToPlaylist(playlistId, track)
  if (!renderRuntime.quickAddState) {
    return
  }

  quickAddState.addingPlaylistId = 0
  if (!result?.ok) {
    showToast(result?.error || TEXT.addToPlaylistFailed, 'error')
    renderQuickAddModal()
    return
  }

  const nextPlaylist = buildPlaylistWithTrackAdded(playlist, track)
  setPlaylists(sortWallPlaylists(state.playlists.map((item) => item.id === playlist.id ? nextPlaylist : item)))
  syncQueueWithPlaylists()
  renderTabs()
  renderHeader()
  renderPlayer()
  applyFilters({ syncAll: true })
  showToast(`${TEXT.addToPlaylistDone}\uff1a${playlist.name}`)
  renderQuickAddModal()
}

async function openQuickAddFromClipboard() {
  if (!appBridge || typeof appBridge.readClipboardText !== 'function' || typeof appBridge.searchSongs !== 'function') {
    showToast(TEXT.quickAddClipboardReadFailed, 'error')
    return
  }

  const clipboardResult = await appBridge.readClipboardText()
  if (!clipboardResult?.ok) {
    showToast(clipboardResult?.error || TEXT.quickAddClipboardReadFailed, 'error')
    return
  }

  const query = sanitizeClipboardSongQuery(clipboardResult.text)
  if (!query) {
    showToast(TEXT.quickAddEmptyClipboard, 'error')
    return
  }

  const token = renderRuntime.quickAddSearchToken + 1
  renderRuntime.quickAddSearchToken = token
  renderRuntime.quickAddState = {
    query,
    status: 'loading',
    statusMessage: TEXT.quickAddSearchLoading,
    tracks: [],
    selectedTrackId: 0,
    addingPlaylistId: 0,
  }

  refs.quickAddBackdrop.classList.remove('hidden')
  refs.quickAddModal.classList.remove('hidden')
  renderQuickAddModal()

  const result = await appBridge.searchSongs(query, { limit: QUICK_ADD_SEARCH_LIMIT })
  if (token !== renderRuntime.quickAddSearchToken || !renderRuntime.quickAddState) {
    return
  }

  if (!result?.ok) {
    renderRuntime.quickAddState.status = 'error'
    renderRuntime.quickAddState.statusMessage = result?.error || TEXT.quickAddSearchFailed
    renderRuntime.quickAddState.tracks = []
    renderRuntime.quickAddState.selectedTrackId = 0
    renderQuickAddModal()
    return
  }

  const tracks = (result.tracks || []).map((track, index) => normalizePlaylistTrack(track, index))
    .filter((track) => track.id > 0)
  renderRuntime.quickAddState.status = tracks.length ? 'ready' : 'empty'
  renderRuntime.quickAddState.statusMessage = tracks.length ? '' : TEXT.quickAddSearchEmpty
  renderRuntime.quickAddState.tracks = tracks
  renderRuntime.quickAddState.selectedTrackId = Number(tracks[0]?.id || 0)
  renderQuickAddModal()
}

/* ===================== AI 歌单助手 ===================== */

const AI_PROVIDER_LABELS = { claude: 'Claude CLI', codex: 'Codex CLI', ollama: 'Ollama' }
const AI_ASSIGNMENT_BATCH_SIZE = 100

function normalizeAiPlaylistAssignments(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const normalized = {}
  for (const [trackIdValue, playlistIdValue] of Object.entries(source)) {
    const trackId = Number(trackIdValue)
    const playlistId = Number(playlistIdValue)
    if (Number.isSafeInteger(trackId) && trackId > 0 && Number.isSafeInteger(playlistId) && playlistId > 0) {
      normalized[String(trackId)] = playlistId
    }
  }
  return normalized
}

// 把主进程偏好里的 aiAssistant 读进 state.ai，并刷新所有与 AI 启用状态相关的 UI。
function applyAiPreferences(raw) {
  const ai = raw && typeof raw === 'object' ? raw : {}
  const perms = ai.permissions && typeof ai.permissions === 'object' ? ai.permissions : {}
  state.ai.enabled = Boolean(ai.enabled)
  state.ai.provider = ['claude', 'codex', 'ollama'].includes(ai.provider) ? ai.provider : 'claude'
  state.ai.cliPath = typeof ai.cliPath === 'string' ? ai.cliPath : ''
  state.ai.model = typeof ai.model === 'string' ? ai.model : ''
  state.ai.ollamaModel = typeof ai.ollamaModel === 'string' && ai.ollamaModel ? ai.ollamaModel : 'qwen2.5:7b'
  state.ai.playlistCount = Number(ai.playlistCount) || 30
  state.ai.playlistAssignments = normalizeAiPlaylistAssignments(ai.playlistAssignments)
  state.ai.playlistAssignmentsAnalyzedAt = Math.max(0, Number(ai.playlistAssignmentsAnalyzedAt || 0) || 0)
  state.ai.permissions = {
    generate: perms.generate !== false,
    modify: Boolean(perms.modify),
    delete: Boolean(perms.delete),
  }
  syncAiEntryVisibility()
  hydrateAiSettings()
}

// AI 入口按钮：仅在启用且已登录网易云时显示。
function syncAiEntryVisibility() {
  if (!refs.aiChatBtn) {
    return
  }
  const visible = Boolean(state.ai.enabled) && canUseNeteaseFeatures()
  refs.aiChatBtn.classList.toggle('hidden', !visible)
  if (!visible && state.aiChat.open) {
    closeAiChatPanel()
  }
}

// 把 state.ai 写回设置控件。
function hydrateAiSettings() {
  if (!refs.aiEnabledToggle) {
    return
  }
  refs.aiEnabledToggle.checked = Boolean(state.ai.enabled)
  refs.aiSettingsBlock.classList.toggle('hidden', !state.ai.enabled)
  refs.aiProviderSelect.value = state.ai.provider
  refs.aiCliPathInput.value = state.ai.cliPath
  refs.aiPlaylistCountRange.value = String(state.ai.playlistCount)
  refs.aiPlaylistCountValue.textContent = String(state.ai.playlistCount)
  refs.aiPermGenerate.checked = state.ai.permissions.generate !== false
  refs.aiPermModify.checked = Boolean(state.ai.permissions.modify)
  refs.aiPermDelete.checked = Boolean(state.ai.permissions.delete)
  renderAiAssignmentStatus()
  syncAiModelField()
}

// Ollama 用下拉选模型，Claude/Codex 用文本框填模型名。
function syncAiModelField() {
  const isOllama = state.ai.provider === 'ollama'
  refs.aiOllamaModelSelect.classList.toggle('hidden', !isOllama)
  refs.aiModelInput.classList.toggle('hidden', isOllama)
  if (isOllama) {
    refs.aiModelInput.value = state.ai.ollamaModel
  } else {
    refs.aiModelInput.value = state.ai.model
  }
}

function readAiSettingsFromControls() {
  state.ai.enabled = refs.aiEnabledToggle.checked
  state.ai.provider = refs.aiProviderSelect.value
  state.ai.cliPath = refs.aiCliPathInput.value.trim()
  state.ai.playlistCount = Number(refs.aiPlaylistCountRange.value) || 30
  state.ai.permissions = {
    generate: refs.aiPermGenerate.checked,
    modify: refs.aiPermModify.checked,
    delete: refs.aiPermDelete.checked,
  }
  if (state.ai.provider === 'ollama') {
    const selected = refs.aiOllamaModelSelect.value || refs.aiModelInput.value.trim()
    if (selected) {
      state.ai.ollamaModel = selected
    }
  } else {
    state.ai.model = refs.aiModelInput.value.trim()
  }
}

async function handleAiSettingsChange() {
  readAiSettingsFromControls()
  refs.aiSettingsBlock.classList.toggle('hidden', !state.ai.enabled)
  syncAiModelField()
  syncAiEntryVisibility()
  renderAiAssignmentStatus()
  await persistPreferences()
}

function resetAiDetectStatus(message = '尚未检测', cancelActive = false) {
  if (cancelActive) {
    renderRuntime.aiDetectToken = (renderRuntime.aiDetectToken || 0) + 1
    setAiDetectBusy(false)
  }
  if (!refs.aiDetectStatus) {
    return
  }
  refs.aiDetectStatus.textContent = message
  refs.aiDetectStatus.classList.remove('is-ok', 'is-error')
}

function renderAiAssignmentStatus(message = '') {
  if (!refs.aiAnalyzeAssignmentsBtn || !refs.aiAnalyzeAssignmentsStatus) return
  const busy = Boolean(state.aiAssignment.busy)
  refs.aiAnalyzeAssignmentsBtn.disabled = busy || !state.ai.enabled || !canUseNeteaseFeatures()
  refs.aiAnalyzeAssignmentsBtn.textContent = busy ? 'AI 分析中…' : 'AI 预分析收藏歌单归属'
  refs.aiAnalyzeAssignmentsBtn.setAttribute('aria-busy', String(busy))
  if (message) {
    refs.aiAnalyzeAssignmentsStatus.textContent = message
  } else if (state.ai.playlistAssignmentsAnalyzedAt) {
    const count = Object.keys(state.ai.playlistAssignments || {}).length
    refs.aiAnalyzeAssignmentsStatus.textContent = `已分析 ${count} 首 · ${new Date(state.ai.playlistAssignmentsAnalyzedAt).toLocaleString()}`
  } else {
    refs.aiAnalyzeAssignmentsStatus.textContent = '尚未分析'
  }
}

function buildAiAssignmentAnalysisData() {
  const targets = getOwnedPlaylists().filter((playlist) => !isLikedPlaylist(playlist) && !playlist.tracksError)
  const likedPlaylists = getOwnedPlaylists().filter((playlist) => isLikedPlaylist(playlist) && !playlist.tracksError)
  const sources = likedPlaylists.length ? likedPlaylists : getOwnedPlaylists()
  const seen = new Set()
  const tracks = sources.flatMap((playlist) => playlist.tracks || []).filter((track) => {
    const trackId = Number(track?.id || 0)
    if (trackId <= 0 || seen.has(trackId) || String(track?.sourcePlatform || '') === 'spotify') return false
    seen.add(trackId)
    return true
  })
  return {
    targets,
    tracks,
    playlists: targets.map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      sampleTracks: (playlist.tracks || []).slice(0, 30).map((track) =>
        `${track.name} - ${(track.artists || []).join('/')}`
      ),
    })),
  }
}

function getFallbackAiAssignment(track, targets) {
  return targets
    .filter((playlist) => !(playlist.tracks || []).some((item) => Number(item.id) === Number(track.id)))
    .map((playlist) => ({ playlistId: playlist.id, score: scoreTrackAgainstPlaylist(track, playlist) }))
    .sort((left, right) => right.score - left.score || left.playlistId - right.playlistId)[0]?.playlistId || 0
}

async function startNextAiAssignmentBatch() {
  const index = state.aiAssignment.batchIndex
  const batch = state.aiAssignment.batches[index]
  if (!batch) {
    const assignments = { ...state.aiAssignment.assignments }
    for (const track of state.aiAssignment.tracks || []) {
      if (!assignments[String(track.id)]) {
        const playlistId = getFallbackAiAssignment(track, state.aiAssignment.targets || [])
        if (playlistId) assignments[String(track.id)] = playlistId
      }
    }
    state.ai.playlistAssignments = assignments
    state.ai.playlistAssignmentsAnalyzedAt = Date.now()
    state.aiAssignment.busy = false
    state.aiAssignment.sessionId = ''
    await persistPreferences()
    renderAiAssignmentStatus(`分析完成：已为 ${Object.keys(assignments).length} 首歌生成推荐归属`)
    showToast(`AI 已预分析 ${Object.keys(assignments).length} 首收藏歌曲`, 'success')
    return
  }

  const sessionId = `ai-assignment-${Date.now()}-${index}`
  state.aiAssignment.sessionId = sessionId
  renderAiAssignmentStatus(`正在分析第 ${index + 1}/${state.aiAssignment.batches.length} 批（共 ${state.aiAssignment.totalTracks} 首）…`)
  const result = await appBridge.aiChatStart({
    sessionId,
    task: 'playlist-assignment-analysis',
    assignmentData: { playlists: state.aiAssignment.playlists, tracks: batch },
  })
  if (!result?.ok) {
    state.aiAssignment.busy = false
    state.aiAssignment.sessionId = ''
    renderAiAssignmentStatus(`分析失败：${result?.error || 'AI 启动失败'}`)
    showToast('AI 预分析失败', 'error')
  }
}

async function analyzeAiPlaylistAssignments() {
  if (state.aiAssignment.busy) return
  const data = buildAiAssignmentAnalysisData()
  if (!data.targets.length || !data.tracks.length) {
    showToast('至少需要“我喜欢的音乐”和一张可移动到的自建歌单', 'error')
    return
  }
  state.aiAssignment.busy = true
  state.aiAssignment.batchIndex = 0
  state.aiAssignment.assignments = {}
  state.aiAssignment.totalTracks = data.tracks.length
  state.aiAssignment.targets = data.targets
  state.aiAssignment.tracks = data.tracks
  state.aiAssignment.playlists = data.playlists
  state.aiAssignment.batches = []
  for (let index = 0; index < data.tracks.length; index += AI_ASSIGNMENT_BATCH_SIZE) {
    state.aiAssignment.batches.push(data.tracks.slice(index, index + AI_ASSIGNMENT_BATCH_SIZE).map((track) => ({
      id: track.id,
      name: track.name,
      artists: track.artists || [],
      album: track.album || '',
    })))
  }
  await startNextAiAssignmentBatch()
}

function handleAiAssignmentEvent(payload) {
  if (!state.aiAssignment.busy || payload?.sessionId !== state.aiAssignment.sessionId) return false
  if (payload.type === 'status') {
    renderAiAssignmentStatus(payload.message || 'AI 分析中…')
  } else if (payload.type === 'done') {
    for (const entry of Array.isArray(payload.assignments) ? payload.assignments : []) {
      const trackId = Number(entry?.trackId || 0)
      const playlistId = Number(entry?.playlistId || 0)
      if (trackId > 0 && playlistId > 0) state.aiAssignment.assignments[String(trackId)] = playlistId
    }
    state.aiAssignment.batchIndex += 1
    void startNextAiAssignmentBatch()
  } else if (payload.type === 'error') {
    state.aiAssignment.busy = false
    state.aiAssignment.sessionId = ''
    renderAiAssignmentStatus(`分析失败：${payload.message || 'AI 运行出错'}`)
    showToast('AI 预分析失败', 'error')
  }
  return true
}

function setAiDetectBusy(busy, provider = refs.aiProviderSelect?.value || state.ai.provider) {
  if (refs.aiDetectBtn) {
    refs.aiDetectBtn.disabled = Boolean(busy)
    refs.aiDetectBtn.textContent = busy ? '检测中…' : '检测可用性'
    refs.aiDetectBtn.setAttribute('aria-busy', String(Boolean(busy)))
  }
  if (refs.aiDetectStatus && busy) {
    refs.aiDetectStatus.textContent = `正在检测 ${AI_PROVIDER_LABELS[provider] || provider}…`
    refs.aiDetectStatus.classList.remove('is-ok', 'is-error')
  }
}

async function detectAiProvider() {
  if (!appBridge || typeof appBridge.detectAiCli !== 'function') {
    if (refs.aiDetectStatus) {
      refs.aiDetectStatus.textContent = '不可用：当前环境不支持 CLI 检测'
      refs.aiDetectStatus.classList.add('is-error')
    }
    return
  }

  const provider = refs.aiProviderSelect.value
  const cliPath = refs.aiCliPathInput.value.trim()
  const token = (renderRuntime.aiDetectToken || 0) + 1
  renderRuntime.aiDetectToken = token
  setAiDetectBusy(true, provider)

  try {
    const result = await appBridge.detectAiCli(provider, cliPath)
    if (renderRuntime.aiDetectToken !== token) {
      return
    }
    refs.aiDetectStatus.classList.remove('is-ok', 'is-error')
    if (result?.available) {
      refs.aiDetectStatus.textContent = `可用：${result.version || AI_PROVIDER_LABELS[provider]}`
      refs.aiDetectStatus.classList.add('is-ok')
      if (provider === 'ollama') {
        await refreshOllamaModels()
      }
    } else {
      refs.aiDetectStatus.textContent = `不可用：${result?.error || '未找到该 CLI'}`
      refs.aiDetectStatus.classList.add('is-error')
    }
  } catch (error) {
    if (renderRuntime.aiDetectToken === token) {
      refs.aiDetectStatus.textContent = `检测失败：${error?.message || String(error)}`
      refs.aiDetectStatus.classList.add('is-error')
    }
  } finally {
    if (renderRuntime.aiDetectToken === token) {
      setAiDetectBusy(false, provider)
    }
  }
}

async function refreshOllamaModels() {
  if (!appBridge || typeof appBridge.listOllamaModels !== 'function') {
    return
  }
  const result = await appBridge.listOllamaModels(refs.aiCliPathInput.value.trim())
  const models = result?.ok ? result.models : []
  refs.aiOllamaModelSelect.innerHTML = ''
  if (!models.length) {
    const opt = document.createElement('option')
    opt.value = state.ai.ollamaModel
    opt.textContent = `${state.ai.ollamaModel}（未检测到已安装模型）`
    refs.aiOllamaModelSelect.appendChild(opt)
  } else {
    for (const name of models) {
      const opt = document.createElement('option')
      opt.value = name
      opt.textContent = name
      refs.aiOllamaModelSelect.appendChild(opt)
    }
    if (models.includes(state.ai.ollamaModel)) {
      refs.aiOllamaModelSelect.value = state.ai.ollamaModel
    } else {
      state.ai.ollamaModel = models[0]
    }
  }
}

// ---------- 聊天面板 ----------

function openAiChatPanel() {
  if (!state.ai.enabled || !canUseNeteaseFeatures()) {
    showToast('请先在设置中启用 AI 助手', 'error')
    return
  }
  state.aiChat.open = true
  refs.aiChatPanel.classList.remove('hidden')
  if (!state.aiChat.messages.length) {
    appendAiMessage('assistant', `你好，我是你的网易云歌单助手（当前引擎：${AI_PROVIDER_LABELS[state.ai.provider]}）。\n点下面的快捷按钮，或直接告诉我你想要什么样的歌单。`)
  }
  refs.aiChatInput.focus()
}

function closeAiChatPanel() {
  state.aiChat.open = false
  refs.aiChatPanel.classList.add('hidden')
}

function toggleAiChatPanel() {
  if (state.aiChat.open) {
    closeAiChatPanel()
  } else {
    openAiChatPanel()
  }
}

function appendAiMessage(role, text) {
  const id = ++state.aiChat.streamingId
  state.aiChat.messages.push({ id, role, text: text || '', tools: [], streaming: false })
  renderAiMessages()
  return id
}

function getAiMessage(id) {
  return state.aiChat.messages.find((m) => m.id === id)
}

function renderAiMessages() {
  const html = state.aiChat.messages.map((msg) => {
    if (msg.role === 'status') {
      return `<div class="ai-status-line"><span class="ai-status-line__spinner"></span><span>${escapeHtml(msg.text)}</span></div>`
    }
    if (msg.role === 'tool') {
      const detail = msg.text ? `<div class="ai-tool-card__detail">${escapeHtml(msg.text)}</div>` : ''
      return `<div class="ai-tool-card"><div class="ai-tool-card__name">${escapeHtml(msg.toolLabel || msg.text)}</div>${detail}</div>`
    }
    const cls = msg.role === 'user' ? 'ai-msg--user' : msg.role === 'error' ? 'ai-msg--error' : 'ai-msg--assistant'
    const cursor = msg.streaming ? '<span class="ai-msg__cursor">▋</span>' : ''
    return `<div class="ai-msg ${cls}">${escapeHtml(msg.text)}${cursor}</div>`
  }).join('')
  // 只要 AI 在运行，就在消息流末尾常驻一个「运行中」指示器，
  // 它独立于 status 角色消息，不会被 removeAiStatus() 删掉。
  const running = state.aiChat.busy
    ? `<div class="ai-running" id="ai-running-line"><span class="ai-status-line__spinner"></span><span class="ai-running__text">${escapeHtml(aiRunningText())}</span></div>`
    : ''
  refs.aiChatMessages.innerHTML = html + running
  refs.aiChatMessages.scrollTop = refs.aiChatMessages.scrollHeight
}

// 组装运行指示器文案：阶段 · 已运行 Xs（长时间无输出时追加「仍在处理中」）。
function aiRunningText() {
  const now = Date.now()
  const elapsed = Math.max(0, Math.floor((now - (state.aiChat.runningSince || now)) / 1000))
  const phase = state.aiChat.phaseText || '正在处理'
  const idle = now - (state.aiChat.lastActivityAt || now) > 8000
  return `${phase} · 已运行 ${elapsed}s${idle ? '（仍在处理中…）' : ''}`
}

// 每秒只更新运行行的文字，避免整块重渲染打断用户选中文本。
function renderAiRunningLine() {
  const line = document.getElementById('ai-running-line')
  if (!line) {
    if (state.aiChat.busy) {
      renderAiMessages()
    }
    return
  }
  const textEl = line.querySelector('.ai-running__text')
  if (textEl) {
    textEl.textContent = aiRunningText()
  }
}

function startAiTick() {
  stopAiTick()
  state.aiChat.tickTimer = setInterval(renderAiRunningLine, 1000)
}

function stopAiTick() {
  if (state.aiChat.tickTimer) {
    clearInterval(state.aiChat.tickTimer)
    state.aiChat.tickTimer = null
  }
}

// 工具名 -> 中文动作描述
function describeAiTool(name, input) {
  const map = {
    get_taste_profile: '分析你的音乐品味',
    list_my_playlists: '查看你的歌单列表',
    get_playlist_tracks: '读取歌单内容',
    search_songs: `搜索歌曲${input?.keywords ? `：${input.keywords}` : ''}`,
    create_playlist: `创建歌单${input?.name ? `《${input.name}》` : ''}`,
    add_tracks: '向歌单添加歌曲',
    remove_tracks: '从歌单移除歌曲',
    rename_playlist: '重命名歌单',
    delete_playlist: '删除歌单',
  }
  return map[name] || `调用工具 ${name}`
}

function setAiBusy(busy) {
  state.aiChat.busy = busy
  refs.aiChatSendBtn.classList.toggle('hidden', busy)
  refs.aiChatStopBtn.classList.toggle('hidden', !busy)
  refs.aiChatInput.disabled = busy
  if (busy) {
    const now = Date.now()
    state.aiChat.runningSince = now
    state.aiChat.lastActivityAt = now
    state.aiChat.phaseText = '正在启动 AI'
    startAiTick()
  } else {
    stopAiTick()
    state.aiChat.phaseText = ''
  }
  renderAiMessages()
}

async function sendAiMessage(text) {
  const content = String(text || '').trim()
  if (!content || state.aiChat.busy) {
    return
  }
  appendAiMessage('user', content)
  refs.aiChatInput.value = ''
  autoSizeAiInput()

  // 组装历史（只取 user/assistant 文本）。
  const history = state.aiChat.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text)
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.text }))

  const sessionId = `ai-${Date.now()}`
  state.aiChat.sessionId = sessionId
  setAiBusy(true)
  // 「正在启动 AI」由常驻运行指示器（setAiBusy 中启动）显示，无需再插 status 消息。

  const result = await appBridge.aiChatStart({ sessionId, prompt: content, history })
  if (!result?.ok) {
    removeAiStatus()
    appendAiMessage('error', result?.error || 'AI 启动失败')
    setAiBusy(false)
  }
}

function removeAiStatus() {
  state.aiChat.messages = state.aiChat.messages.filter((m) => m.role !== 'status')
}

function ensureStreamingAssistant() {
  let msg = [...state.aiChat.messages].reverse().find((m) => m.role === 'assistant' && m.streaming)
  if (!msg) {
    removeAiStatus()
    const id = appendAiMessage('assistant', '')
    msg = getAiMessage(id)
    msg.streaming = true
  }
  return msg
}

// 处理主进程推来的流式事件。
function handleAiChatEvent(payload) {
  if (handleAiAssignmentEvent(payload)) {
    return
  }
  if (!payload || payload.sessionId !== state.aiChat.sessionId) {
    return
  }
  const { type } = payload
  // 任何事件都刷新「最近活动时间」，证明后端进程还活着。
  state.aiChat.lastActivityAt = Date.now()
  if (type === 'heartbeat') {
    // 心跳仅用于保活计时，不改阶段文案、不增删消息。
    renderAiRunningLine()
    return
  }
  if (type === 'status') {
    state.aiChat.phaseText = payload.message || '正在处理'
    removeAiStatus()
    state.aiChat.messages.push({ id: ++state.aiChat.streamingId, role: 'status', text: payload.message || '处理中…' })
    renderAiMessages()
  } else if (type === 'token') {
    state.aiChat.phaseText = '正在回复'
    const msg = ensureStreamingAssistant()
    msg.text += payload.text || ''
    renderAiMessages()
  } else if (type === 'tool') {
    const label = describeAiTool(payload.name, payload.input)
    state.aiChat.phaseText = label
    removeAiStatus()
    const detail = payload.output?.matched ? `→ ${payload.output.matched}` : ''
    state.aiChat.messages.push({ id: ++state.aiChat.streamingId, role: 'tool', toolLabel: label, text: detail })
    renderAiMessages()
  } else if (type === 'done') {
    removeAiStatus()
    const msg = [...state.aiChat.messages].reverse().find((m) => m.role === 'assistant' && m.streaming)
    if (msg) {
      msg.streaming = false
      if (payload.text && payload.text.length > msg.text.length) {
        msg.text = payload.text
      }
    } else if (payload.text) {
      appendAiMessage('assistant', payload.text)
    }
    setAiBusy(false)
    if (payload.playlist) {
      showToast(`已生成歌单《${payload.playlist.name}》`, 'success')
      void refreshLibraryAfterAi(payload.playlist)
    } else {
      void refreshLibraryAfterAi()
    }
    renderAiMessages()
  } else if (type === 'error') {
    removeAiStatus()
    const streaming = state.aiChat.messages.find((m) => m.role === 'assistant' && m.streaming)
    if (streaming) {
      streaming.streaming = false
    }
    appendAiMessage('error', payload.message || 'AI 运行出错')
    setAiBusy(false)
  }
}

function resolveAiGeneratedPlaylistId(payloadPlaylist, refreshedPlaylists, previousPlaylists) {
  const explicitId = Number(payloadPlaylist?.id || 0)
  if (explicitId > 0 && refreshedPlaylists.some((playlist) => Number(playlist.id || 0) === explicitId)) {
    return explicitId
  }

  const previousIds = new Set((previousPlaylists || [])
    .map((playlist) => Number(playlist?.id || 0))
    .filter((playlistId) => playlistId > 0))
  const newOwned = (refreshedPlaylists || []).filter((playlist) => {
    const playlistId = Number(playlist?.id || 0)
    return playlistId > 0 && !previousIds.has(playlistId) && isOwnedPlaylist(playlist)
  })

  if (newOwned.length === 1) {
    return Number(newOwned[0].id || 0)
  }

  const payloadName = normalizeQuery(payloadPlaylist?.name || '')
  if (payloadName) {
    const named = newOwned.find((playlist) => normalizeQuery(playlist?.name || '') === payloadName)
      || refreshedPlaylists.find((playlist) => normalizeQuery(playlist?.name || '') === payloadName)
    if (named) {
      return Number(named.id || 0)
    }
  }

  return explicitId > 0 ? explicitId : 0
}

// AI 改动了歌单后，静默刷新一次曲库让新歌单出现。
async function refreshLibraryAfterAi(payloadPlaylist = null) {
  try {
    if (appBridge && typeof appBridge.refreshLibrary === 'function') {
      const previousPlaylists = state.playlists.slice()
      const result = await appBridge.refreshLibrary({ reason: 'ai-generated' })
      if (result?.ok && Array.isArray(result.playlists)) {
        applyLibraryRefreshResult(result, { silent: true })
        const generatedPlaylistId = resolveAiGeneratedPlaylistId(payloadPlaylist, state.playlists, previousPlaylists)
        if (generatedPlaylistId > 0) {
          pinOwnedPlaylistToFront(generatedPlaylistId, { playlists: state.playlists, persist: true, syncServer: true })
          await focusAndFlashPlaylist('owned', generatedPlaylistId)
        }
      }
    }
  } catch {
    // ignore：刷新失败不影响对话
  }
}

function autoSizeAiInput() {
  const el = refs.aiChatInput
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`
}

// AI 面板拖拽（复用 direct-song 的范式）。
function handleAiChatPointerDown(event) {
  if (event.button !== 0 || !refs.aiChatPanel || event.target?.closest?.('.ai-chat-panel__close')) {
    return
  }
  const rect = refs.aiChatPanel.getBoundingClientRect()
  renderRuntime.aiChatDragState = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  }
  refs.aiChatDragHandle.classList.add('is-dragging')
  refs.aiChatDragHandle.setPointerCapture?.(event.pointerId)
  event.preventDefault()
}

function handleAiChatPointerMove(event) {
  const dragState = renderRuntime.aiChatDragState
  if (!dragState || dragState.pointerId !== event.pointerId || !refs.aiChatPanel) {
    return
  }
  const padding = 12
  const width = refs.aiChatPanel.offsetWidth
  const height = refs.aiChatPanel.offsetHeight
  const left = clamp(Math.round(event.clientX - dragState.offsetX), padding, Math.max(padding, window.innerWidth - width - padding))
  const top = clamp(Math.round(event.clientY - dragState.offsetY), padding, Math.max(padding, window.innerHeight - height - padding))
  refs.aiChatPanel.style.left = `${left}px`
  refs.aiChatPanel.style.top = `${top}px`
  refs.aiChatPanel.style.right = 'auto'
  event.preventDefault()
}

function handleAiChatPointerUp(event) {
  const dragState = renderRuntime.aiChatDragState
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return
  }
  renderRuntime.aiChatDragState = null
  refs.aiChatDragHandle?.classList.remove('is-dragging')
  refs.aiChatDragHandle?.releasePointerCapture?.(event.pointerId)
}

// 绑定所有 AI 相关事件（在 bindEvents 末尾调用一次）。
function bindAiEvents() {
  if (!refs.aiEnabledToggle) {
    return
  }
  refs.aiEnabledToggle.addEventListener('change', handleAiSettingsChange)
  refs.aiProviderSelect.addEventListener('change', () => {
    readAiSettingsFromControls()
    syncAiModelField()
    resetAiDetectStatus('\u5c1a\u672a\u68c0\u6d4b', true)
    void handleAiSettingsChange()
  })
  refs.aiDetectBtn.addEventListener('click', () => void detectAiProvider())
  refs.aiAnalyzeAssignmentsBtn.addEventListener('click', () => void analyzeAiPlaylistAssignments())
  refs.aiCliPathInput.addEventListener('input', () => resetAiDetectStatus('\u5c1a\u672a\u68c0\u6d4b', true))
  refs.aiCliPathInput.addEventListener('change', handleAiSettingsChange)
  refs.aiModelInput.addEventListener('change', handleAiSettingsChange)
  refs.aiOllamaModelSelect.addEventListener('change', handleAiSettingsChange)
  refs.aiPlaylistCountRange.addEventListener('input', () => {
    refs.aiPlaylistCountValue.textContent = String(refs.aiPlaylistCountRange.value)
  })
  refs.aiPlaylistCountRange.addEventListener('change', handleAiSettingsChange)
  refs.aiPermGenerate.addEventListener('change', handleAiSettingsChange)
  refs.aiPermModify.addEventListener('change', handleAiSettingsChange)
  refs.aiPermDelete.addEventListener('change', handleAiSettingsChange)

  refs.aiChatBtn.addEventListener('click', toggleAiChatPanel)
  refs.aiChatCloseBtn.addEventListener('click', closeAiChatPanel)
  refs.aiChatDragHandle.addEventListener('pointerdown', handleAiChatPointerDown)
  window.addEventListener('pointermove', handleAiChatPointerMove)
  window.addEventListener('pointerup', handleAiChatPointerUp)
  refs.aiChatSendBtn.addEventListener('click', () => void sendAiMessage(refs.aiChatInput.value))
  refs.aiChatStopBtn.addEventListener('click', () => {
    if (state.aiChat.sessionId && appBridge.aiChatCancel) {
      void appBridge.aiChatCancel(state.aiChat.sessionId)
    }
  })
  refs.aiChatInput.addEventListener('input', autoSizeAiInput)
  refs.aiChatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendAiMessage(refs.aiChatInput.value)
    }
  })
  refs.aiChatQuick.addEventListener('click', (event) => {
    const btn = event.target?.closest?.('[data-ai-quick]')
    if (btn) {
      void sendAiMessage(btn.dataset.aiQuick)
    }
  })
}

// ---------- 歌单星图 ----------
// 歌单 = 星球（越像挨得越近，风格决定星球长什么样），歌 = 星球上的地点，飞船 = 现在播到哪了。
// 相似度、排版、认风格在 galaxy-layout.js，星球的画法在 galaxy-shaders.js，3D 画面在 galaxy-view.js，这里只做接线。

// 另外两样“还没收的”都画成虚线圈：
// - 卫星 = 这张歌单的相似推荐里还没收进来的歌（跟歌单墙里“相似推荐”是同一份），点了试听；
// - 未知星球 = 网易云推荐来、还没收藏的歌单，落在最像它的那几颗星球中间。
const galaxyRuntime = {
  view: null,
  enginePromise: null,
  unsupported: false,
  signature: '',
  playbackKey: '',
  refreshTimer: 0,
  guestsRequested: false,
  guestRetryAt: 0,
  moonTimer: 0,
}

function getGalaxyPlaylists() {
  return [...state.playlists, ...state.spotifyPlaylists].filter((playlist) => {
    const tab = getPlaylistTab(playlist)
    return state.galaxy.sources[tab] !== false
  })
}

function saveGalaxyPrefs() {
  try {
    window.localStorage.setItem(GALAXY_PREFS_KEY, JSON.stringify({
      sources: state.galaxy.sources,
    }))
  } catch {}
}

function renderGalaxyFilterBar() {
  for (const button of refs.galaxyFilterBar.querySelectorAll('[data-galaxy-source]')) {
    button.setAttribute('aria-pressed', String(state.galaxy.sources[button.dataset.galaxySource] !== false))
  }
  refs.galaxyRoamBtn.setAttribute('aria-pressed', String(state.galaxy.roam))
}

function toggleGalaxySource(key) {
  if (!GALAXY_SOURCE_KEYS.includes(key)) {
    return
  }
  state.galaxy.sources[key] = state.galaxy.sources[key] === false
  saveGalaxyPrefs()
  renderGalaxyFilterBar()
  // 藏起来的歌单不该再被播放队列或搜索高亮牵着走
  galaxyRuntime.playbackKey = ''
  refreshGalaxyView()
}

function toggleGalaxyRoam() {
  state.galaxy.roam = !state.galaxy.roam
  renderGalaxyFilterBar()
  showToast(state.galaxy.roam ? '漫游已开启：一首放完后飞去另一颗星球' : '漫游已关闭')
}

// 漫游：一首歌放完，从星图里另一颗星球随机挑一首接着放。没有别的星球可去时返回 false，照常放下一首
function playGalaxyRoamTrack() {
  const currentId = Number(state.queuePlaylistId || 0)
  const candidates = getGalaxyPlaylists().filter((playlist) =>
    playlist.id !== currentId
    && playlist.tracks.length
    && !playlist.tracksError
  )
  if (!candidates.length) {
    return false
  }
  const guests = getGalaxyGuestPlaylists()
  const pool = [...candidates, ...guests.filter((guest) => guest.id !== currentId && !candidates.includes(guest))]
  const playlist = pool[Math.floor(Math.random() * pool.length)]
  const track = playlist.tracks[Math.floor(Math.random() * playlist.tracks.length)]
  void playFromPlaylist(playlist.id, track.id)
  return true
}

function loadGalaxyLayout() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(GALAXY_STORAGE_KEY) || 'null')
    if (!stored || typeof stored.positions !== 'object' || !stored.positions) {
      return { signature: '', positions: new Map() }
    }
    return {
      signature: String(stored.signature || ''),
      positions: new Map(Object.entries(stored.positions).map(([id, point]) => [
        Number(id),
        { x: Number(point?.[0]), y: Number(point?.[1]), z: Number(point?.[2]) },
      ])),
    }
  } catch {
    return { signature: '', positions: new Map() }
  }
}

function saveGalaxyLayout(signature, positions) {
  try {
    const serialized = {}
    for (const [id, point] of positions) {
      serialized[id] = [point.x, point.y, point.z].map((value) => Math.round(value * 10) / 10)
    }
    window.localStorage.setItem(GALAXY_STORAGE_KEY, JSON.stringify({ signature, positions: serialized }))
  } catch {}
}

// three.js 有六百多 KB，第一次打开星图时才加载，不拖慢歌单墙启动
function loadGalaxyEngine() {
  if (window.THREE) {
    return Promise.resolve(true)
  }
  if (!galaxyRuntime.enginePromise) {
    galaxyRuntime.enginePromise = new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = 'vendor/three.min.js'
      script.onload = () => resolve(Boolean(window.THREE))
      script.onerror = () => resolve(false)
      document.head.appendChild(script)
    })
  }
  return galaxyRuntime.enginePromise
}

function ensureGalaxyView() {
  if (galaxyRuntime.view || galaxyRuntime.unsupported || !window.THREE) {
    return galaxyRuntime.view
  }

  try {
    galaxyRuntime.view = window.GalaxyView.create({
      canvas: refs.galaxyCanvas,
      overlay: refs.galaxyOverlay,
      tooltip: refs.galaxyTooltip,
      renderTooltip: (node) => {
        // 鼠标指到的星球先要卫星，不用等轮到它
        requestGalaxyMoons(node.id)
        return renderGalaxyTooltip(node)
      },
      getTracks: getGalaxySurfaceTracks,
      onPlayTrack: (playlistId, trackId) => void playFromPlaylist(playlistId, trackId),
      onPlayMoon: (playlistId, trackId) => void playRecommendedTrack(playlistId, trackId),
      onContextMenu: openGalaxyTrackContextMenu,
      onEnterChange: (node) => {
        if (node) requestGalaxyMoons(node.id)
        renderGalaxyPlanetBar(node)
      },
    })
  } catch (error) {
    // 显卡或驱动不支持 WebGL 时画不了 3D
    console.warn('[galaxy] 3D view unavailable', error)
    galaxyRuntime.unsupported = true
  }
  return galaxyRuntime.view
}

// 星球上的地点 / 卫星右键：弹歌单墙里同一套菜单（加入到、移出歌单、置顶……）
function openGalaxyTrackContextMenu({ playlistId, trackId, moon, clientX, clientY }) {
  hideAlbumHoverPreview()
  const playlist = getPlaylistById(playlistId)
  const track = playlist?.tracks.find((item) => item.id === trackId)
  const context = moon
    ? buildRecommendationContextMenuState(playlistId, trackId)
    : buildPlaylistTrackContextMenuState(playlist, track, [], trackId)
  if (!context) {
    closeContextMenu()
    return
  }
  renderRuntime.contextMenuTrack = context
  openContextMenu(clientX, clientY)
}

function getGalaxySurfaceTracks(playlistId) {
  const playlist = getPlaylistById(playlistId)
  return (playlist?.tracks || []).map((track) => ({
    id: track.id,
    name: track.name,
    artist: (track.artists || []).join(' / '),
  }))
}

// ---- 未知星球 ----

function getGalaxyGuestPlaylists() {
  if (state.galaxy.sources.guests === false) {
    return []
  }
  return state.galaxy.guestPlaylists
    .filter((playlist) => playlist.tracks.length && !isExplorePlaylistSubscribed(playlist))
    .slice(0, GALAXY_GUEST_LIMIT)
}

// 要一次网易云的推荐歌单（每日推荐 + 社区精选）。探索页已经拿过默认推荐的话直接用它的
async function loadGalaxyGuests() {
  if (galaxyRuntime.guestsRequested || Date.now() < galaxyRuntime.guestRetryAt) {
    return
  }
  galaxyRuntime.guestsRequested = true

  let playlists = []
  if (state.exploreLoaded && !state.exploreQuery && !state.exploreArtistSearchRef && state.explorePlaylists.length) {
    playlists = state.explorePlaylists
  } else {
    let result = null
    try {
      result = await appBridge.getExplorePlaylists({})
    } catch {}
    if (!result?.ok) {
      // 没登录或者网络不通：星图照常用，过一会儿再开星图时重试
      galaxyRuntime.guestsRequested = false
      galaxyRuntime.guestRetryAt = Date.now() + GALAXY_GUEST_RETRY_MS
      return
    }
    playlists = (Array.isArray(result.playlists) ? result.playlists : []).map(normalizePlaylist)
  }

  state.galaxy.guestPlaylists = playlists.filter((playlist) => playlist.isExplore)
  refreshPlaylistMap()
}

async function subscribeGalaxyGuest(playlistId) {
  // 顶栏按钮先变成“正在收藏…”；收藏成了这颗星球会原地换成自己的星球，没成就把按钮恢复
  const renderBar = () => {
    if (galaxyRuntime.view?.getEnteredId() === playlistId && galaxyRuntime.view.isGuest(playlistId)) {
      renderGalaxyPlanetBar({ ...getGalaxyNodeSummary(playlistId), id: playlistId, guest: true })
    }
  }
  const watching = galaxyRuntime.view?.getEnteredId() === playlistId
  const source = getPlaylistById(playlistId)
  const pending = subscribeExplorePlaylistFromCard(playlistId)
  renderBar()
  await pending
  const subscribed = getLibraryPlaylistBySourceId(source?.sourcePlaylistId || source?.id)
  if (subscribed && watching && state.galaxy.open) {
    // 新星球比未知星球大一圈，会被旁边的星球挤开一点：镜头跟过去
    refreshGalaxyView()
    galaxyRuntime.view?.enterPlanet(subscribed.id)
    return
  }
  renderBar()
}

function getGalaxyNodeSummary(playlistId) {
  const playlist = getPlaylistById(playlistId)
  return {
    name: playlist?.name || '',
    trackCount: Math.max(Number(playlist?.trackCount || 0), playlist?.tracks?.length || 0),
    style: galaxyRuntime.view?.getStyle(playlistId) || null,
  }
}

// ---- 卫星 ----

function canGalaxyPlaylistHaveMoons(playlist) {
  return Boolean(
    playlist
    && !playlist.isExplore
    && !playlist.isArtist
    && !playlist.isConcert
    && !isImportedReadOnlyPlaylist(playlist)
    && playlist.hydrated
    && !playlist.tracksError
    && playlist.tracks.length
  )
}

// 给一张歌单要相似推荐；走歌单墙“相似推荐”同一条队列，要过的不会再要
function requestGalaxyMoons(playlistId) {
  const playlist = getPlaylistById(playlistId)
  if (!canGalaxyPlaylistHaveMoons(playlist) || renderRuntime.recommendationGlobalError) {
    return false
  }
  const recommendationState = ensureRecommendationState(playlist.id)
  if (recommendationState.status !== 'idle') {
    return false
  }
  recommendationState.status = 'loading'
  recommendationState.errorMessage = ''
  updatePlaylistRecommendationNodes(playlist.id)
  if (!renderRuntime.recommendationQueue.includes(playlist.id)) {
    renderRuntime.recommendationQueue.push(playlist.id)
  }
  processRecommendationQueue()
  return true
}

// 星图开着的时候一张一张把卫星要齐：正在播的那张先要，其余从大到小
function pumpGalaxyMoons() {
  galaxyRuntime.moonTimer = 0
  if (!state.galaxy.open || renderRuntime.recommendationGlobalError) {
    return
  }
  const pending = getGalaxyPlaylists().filter((playlist) =>
    canGalaxyPlaylistHaveMoons(playlist)
    && (state.recommendations.get(Number(playlist.id))?.status || 'idle') === 'idle'
  )
  if (!pending.length) {
    return
  }
  if (renderRuntime.recommendationQueue.length < RECOMMENDATION_CONCURRENCY) {
    const playingId = Number(state.queuePlaylistId || 0)
    pending.sort((left, right) =>
      Number(right.id === playingId) - Number(left.id === playingId)
      || right.tracks.length - left.tracks.length
    )
    requestGalaxyMoons(pending[0].id)
  }
  galaxyRuntime.moonTimer = window.setTimeout(pumpGalaxyMoons, GALAXY_MOON_PUMP_MS)
}

function startGalaxyMoonPump() {
  if (state.galaxy.open && !galaxyRuntime.moonTimer) {
    galaxyRuntime.moonTimer = window.setTimeout(pumpGalaxyMoons, GALAXY_MOON_PUMP_MS)
  }
}

function syncGalaxyMoons() {
  const view = galaxyRuntime.view
  if (!state.galaxy.open || !view) {
    return
  }
  const moons = new Map()
  for (const playlist of getGalaxyPlaylists()) {
    const recommendationState = state.recommendations.get(Number(playlist.id))
    if (recommendationState?.status !== 'ready' || !recommendationState.tracks.length) {
      continue
    }
    moons.set(playlist.id, recommendationState.tracks.map((track) => ({
      id: track.id,
      name: track.name,
      artist: (track.artists || []).join(' / '),
    })))
  }
  view.setMoons(moons)
}

// 每颗星球上最常听的几首歌长成地貌：听得越多越高。
// 高度按整个星图里听得最多的那首歌来比，所以常听的歌单山也更高。
function syncGalaxyLandmarks() {
  const view = galaxyRuntime.view
  if (!state.galaxy.open || !view) {
    return
  }
  const playlists = getGalaxyPlaylists()
  let mostPlayed = 0
  for (const playlist of playlists) {
    for (const track of playlist.tracks || []) {
      mostPlayed = Math.max(mostPlayed, Number(state.combinedPlayCounts.get(track.id) || 0))
    }
  }
  const landmarks = new Map()
  if (mostPlayed >= GALAXY_LANDMARK_MIN_PLAYS) {
    const scale = Math.log(1 + mostPlayed)
    for (const playlist of playlists) {
      const tracks = playlist.tracks || []
      const ranked = tracks
        .map((track) => ({ trackId: track.id, plays: Number(state.combinedPlayCounts.get(track.id) || 0) }))
        .filter((item) => item.plays >= GALAXY_LANDMARK_MIN_PLAYS)
        .sort((left, right) => right.plays - left.plays || left.trackId - right.trackId)
        // 歌少的星球少长几座，不然满地都是
        .slice(0, Math.min(GALAXY_LANDMARK_LIMIT, Math.max(1, Math.floor(tracks.length / 4))))
      if (ranked.length) {
        landmarks.set(playlist.id, ranked.map((item) => ({
          trackId: item.trackId,
          // 取成 0.05 一档：多听一两遍不用把山重新捏一遍
          level: Math.round((Math.log(1 + item.plays) / scale) * 20) / 20,
        })))
      }
    }
  }
  view.setLandmarks(landmarks)
}

// 正在试听的那颗卫星：哪张歌单的、哪首歌
function getGalaxyAuditionMoon() {
  if (state.queueMode !== 'recommendation') {
    return null
  }
  const playlist = getPlaylistById(state.queuePlaylistId)
  const track = getCurrentTrack()
  const recommendationState = playlist ? state.recommendations.get(Number(playlist.id)) : null
  if (!track || !recommendationState?.tracks.some((item) => item.id === track.id)) {
    return null
  }
  return { playlist, track, adding: recommendationState.addingTrackIds.has(track.id) }
}

function renderGalaxyMoonBar() {
  const moon = state.galaxy.open ? getGalaxyAuditionMoon() : null
  refs.galaxyMoonBar.classList.toggle('hidden', !moon)
  if (!moon) {
    return
  }
  const artists = (moon.track.artists || []).join(' / ')
  const canAdd = isOwnedPlaylist(moon.playlist)
  refs.galaxyMoonText.textContent = `正在试听卫星：${moon.track.name}${artists ? ` · ${artists}` : ''}`
  refs.galaxyMoonAddBtn.classList.toggle('hidden', !canAdd)
  refs.galaxyMoonAddBtn.disabled = moon.adding
  refs.galaxyMoonAddBtn.textContent = moon.adding ? '正在收进去…' : `收进「${moon.playlist.name}」`
  refs.galaxyMoonAddBtn.title = `把这首歌加进「${moon.playlist.name}」`
}

async function addGalaxyAuditionMoon() {
  const moon = getGalaxyAuditionMoon()
  if (!moon || moon.adding) {
    return
  }
  const pending = addRecommendedTrackToPlaylist(moon.playlist.id, moon.track.id)
  renderGalaxyMoonBar()
  await pending
  renderGalaxyMoonBar()
}

function renderGalaxyStyleLabel(style) {
  const color = window.GalaxyShaders.STYLE_COLORS[style?.id] || window.GalaxyShaders.STYLE_COLORS.unknown
  const text = style?.label ? `${style.label} · ${style.planet}` : '认不出风格 · 荒月'
  return `<span class="galaxy-style-dot" style="background:${color}"></span>${escapeHtml(text)}`
}

function renderGalaxyGuestLabel(node) {
  return escapeHtml(node.style?.label ? `未知星球，还没收藏 · 像${node.style.label}` : '未知星球，还没收藏')
}

function renderGalaxyTooltip(node) {
  const rows = (node.neighbors || []).map((neighbor) => {
    const reasons = []
    if (neighbor.sharedArtists.length) {
      const names = neighbor.sharedArtists.slice(0, 2).join('、')
      reasons.push(neighbor.sharedArtistCount > 2
        ? `都有 ${names} 等 ${formatNumber(neighbor.sharedArtistCount)} 位歌手`
        : `都有 ${names}`)
    }
    if (neighbor.sharedTrackCount > 0) {
      reasons.push(`${formatNumber(neighbor.sharedTrackCount)} 首相同`)
    }
    return `<div class="galaxy-tip__row"><div class="galaxy-tip__peer">${escapeHtml(neighbor.name)}</div>${
      reasons.length ? `<div class="galaxy-tip__why">${escapeHtml(reasons.join(' · '))}</div>` : ''
    }</div>`
  })
  const cover = node.coverUrl
    ? `<img class="galaxy-tip__cover" src="${escapeHtml(node.coverUrl)}" alt="">`
    : ''
  return [
    `<div class="galaxy-tip__head">${cover}<div>`,
    `<div class="galaxy-tip__name">${escapeHtml(node.name)}</div>`,
    `<div class="galaxy-tip__meta">${formatNumber(node.trackCount)} 首 · ${
      node.guest ? renderGalaxyGuestLabel(node) : renderGalaxyStyleLabel(node.style)
    }</div>`,
    '</div></div>',
    node.guest && node.guestSource ? `<div class="galaxy-tip__kicker">${escapeHtml(node.guestSource)}</div>` : '',
    `<div class="galaxy-tip__kicker">${node.guest
      ? (rows.length ? '最像你的' : '跟你的歌单都不太像，排在星图边上')
      : (rows.length ? '最像' : '附近没有相像的歌单')}</div>`,
    ...rows,
  ].join('')
}

function renderGalaxyPlanetBar(node) {
  refs.galaxyPlanetBar.classList.toggle('hidden', !node)
  if (!node) {
    refs.galaxyHint.textContent = '点星球飞过去 · 拖动旋转 · 滚轮缩放 · 右键拖动平移 · 虚线圈着的是还没收的'
    return
  }
  refs.galaxyPlanetName.textContent = node.name
  if (node.guest) {
    const playlist = getPlaylistById(node.id)
    const subscribing = isExplorePlaylistSubscribing(playlist)
    refs.galaxyHint.textContent = '点一个地点试听 · 喜欢就点上面的「收藏这张歌单」 · Esc 回星图'
    refs.galaxyPlanetMeta.innerHTML = `${formatNumber(node.trackCount)} 首 · ${renderGalaxyGuestLabel(node)}`
    refs.galaxyOpenWallBtn.textContent = subscribing ? '正在收藏…' : '收藏这张歌单'
    refs.galaxyOpenWallBtn.disabled = subscribing
    return
  }
  refs.galaxyHint.textContent = '隆起来的地貌是这里你最常听的歌，听得越多越高'
  refs.galaxyPlanetMeta.innerHTML = `${formatNumber(node.trackCount)} 首 · ${renderGalaxyStyleLabel(node.style)}`
  refs.galaxyOpenWallBtn.textContent = '在歌单墙里看'
  refs.galaxyOpenWallBtn.disabled = false
}

function refreshGalaxyView({ animate = true } = {}) {
  if (!state.galaxy.open) {
    return
  }

  const view = ensureGalaxyView()
  if (!view && !galaxyRuntime.unsupported) {
    // 引擎还在加载，加载完会再来一次
    return
  }
  const playlists = getGalaxyPlaylists()
  const hasGalaxy = Boolean(view) && playlists.length >= 2
  refs.galaxyEmpty.classList.toggle('hidden', hasGalaxy)
  refs.galaxyHint.classList.toggle('hidden', !hasGalaxy)
  refs.galaxyEmptyTitle.textContent = view ? '歌单不到两张，排不出星图' : '这台电脑画不了 3D 星图'
  refs.galaxyEmptyCopy.textContent = view ? '多建或者多收藏几张歌单，或者在左上角打开更多来源。' : '显卡或驱动不支持 WebGL。'
  if (!view) {
    return
  }

  // 未知星球每天都在换，不算进“歌单变没变”：存下来的排版只认自己的歌单
  const guests = hasGalaxy ? getGalaxyGuestPlaylists() : []
  const ownSignature = window.GalaxyLayout.buildSignature(playlists)
  const signature = guests.length ? `${ownSignature}|${window.GalaxyLayout.buildSignature(guests)}` : ownSignature
  if (signature !== galaxyRuntime.signature) {
    // 画面上已经有星球就接着它们的位置排；刚打开应用则用上次存下来的
    const shownPositions = view.getPositions()
    const stored = shownPositions.size ? null : loadGalaxyLayout()
    const previousPositions = stored ? stored.positions : shownPositions
    // 刚收藏的未知星球：在原地变成自己的星球，不挪窝
    for (const playlist of playlists) {
      const guestId = -Math.abs(Number(playlist.sourcePlaylistId || playlist.id || 0))
      if (guestId && !previousPositions.has(playlist.id) && previousPositions.has(guestId)) {
        previousPositions.set(playlist.id, previousPositions.get(guestId))
      }
    }
    const galaxy = window.GalaxyLayout.buildGalaxy(hasGalaxy ? playlists : [], {
      previousPositions,
      settled: Boolean(stored && stored.signature === ownSignature),
      guests,
    })
    for (const node of galaxy.nodes) {
      const playlist = getPlaylistById(node.id)
      node.coverUrl = optimizeCoverUrl(playlist?.coverUrl || playlist?.dominantAlbumCoverUrl || '', 160)
      if (node.guest) {
        node.guestSource = playlist?.exploreSourceLabel || ''
      }
    }
    view.setData(galaxy, { animate })
    galaxyRuntime.signature = signature
    galaxyRuntime.playbackKey = ''
    if (hasGalaxy) {
      const guestIds = new Set(guests.map((playlist) => playlist.id))
      saveGalaxyLayout(ownSignature, new Map([...view.getPositions()].filter(([id]) => !guestIds.has(id))))
    }
    startGalaxyMoonPump()
  }

  syncGalaxyMoons()
  syncGalaxyLandmarks()
  syncGalaxyHighlight()
  syncGalaxyPlayback()
  renderGalaxyMoonBar()
}

function scheduleGalaxyRefresh() {
  if (!state.galaxy.open || galaxyRuntime.refreshTimer) {
    return
  }
  galaxyRuntime.refreshTimer = window.setTimeout(() => {
    galaxyRuntime.refreshTimer = 0
    refreshGalaxyView()
  }, GALAXY_REFRESH_DELAY_MS)
}

function syncGalaxyHighlight() {
  const view = galaxyRuntime.view
  if (!state.galaxy.open || !view) {
    return
  }

  const query = normalizeQuery(state.search)
  if (!query) {
    view.setHighlight(null)
    return
  }

  const matchedIds = new Set()
  for (const playlist of getGalaxyPlaylists()) {
    if (playlist.searchText.includes(query) || playlist.tracks.some((track) => trackMatches(track, query))) {
      matchedIds.add(playlist.id)
    }
  }
  view.setHighlight(matchedIds)
}

// 飞船接下来要去的几站 = 播放队列里的下几首
function getGalaxyUpcomingTrackIds() {
  if (state.queueMode !== 'playlist' || state.repeat === 'one' || state.queue.length < 2 || state.queueIndex < 0) {
    return []
  }

  const trackIds = []
  if (state.shuffle) {
    if (state.shuffleOrderQueue !== state.queue || state.shuffleOrder.length !== state.queue.length) {
      return []
    }
    for (let pos = state.shufflePos + 1; pos < state.shuffleOrder.length && trackIds.length < GALAXY_ROUTE_STOPS; pos += 1) {
      trackIds.push(state.queue[state.shuffleOrder[pos]].id)
    }
    return trackIds
  }

  for (let step = 1; step <= GALAXY_ROUTE_STOPS && step < state.queue.length; step += 1) {
    let index = state.queueIndex + step
    if (index >= state.queue.length) {
      if (state.repeat !== 'all') {
        break
      }
      index -= state.queue.length
    }
    trackIds.push(state.queue[index].id)
  }
  return trackIds
}

function syncGalaxyPlayback() {
  const view = galaxyRuntime.view
  if (!state.galaxy.open || !view) {
    return
  }

  const track = getCurrentTrack()
  const playlistId = track && state.queuePlaylistId ? state.queuePlaylistId : null
  const upcoming = playlistId ? getGalaxyUpcomingTrackIds() : []
  const playing = Boolean(state.isPlaying)
  const playbackKey = `${playlistId}:${track?.id || 0}:${playing}:${upcoming.join(',')}`
  if (playbackKey === galaxyRuntime.playbackKey) {
    return
  }
  galaxyRuntime.playbackKey = playbackKey
  view.setPlayback({ playlistId, trackId: track ? track.id : null, upcoming, playing })
  renderGalaxyMoonBar()
}

function openGalaxyView() {
  if (state.galaxy.open) {
    return
  }
  closeContextMenu()
  hideAlbumHoverPreview()
  state.galaxy.open = true
  refs.galaxyView.classList.add('is-open')
  refs.galaxyView.setAttribute('aria-hidden', 'false')
  refs.galaxyBtn.classList.add('is-active')
  refs.galaxyBtn.setAttribute('aria-pressed', 'true')
  renderGalaxyPlanetBar(galaxyRuntime.view?.getEnteredNode() || null)
  void loadGalaxyGuests()
  startGalaxyMoonPump()
  void loadGalaxyEngine().then((loaded) => {
    if (!loaded) {
      galaxyRuntime.unsupported = true
    }
    if (!state.galaxy.open) {
      return
    }
    const view = ensureGalaxyView()
    if (view) {
      view.resize()
      view.setActive(true)
    }
    refreshGalaxyView()
  })
}

function closeGalaxyView() {
  if (!state.galaxy.open) {
    return
  }
  state.galaxy.open = false
  if (galaxyRuntime.refreshTimer) {
    window.clearTimeout(galaxyRuntime.refreshTimer)
    galaxyRuntime.refreshTimer = 0
  }
  if (galaxyRuntime.moonTimer) {
    window.clearTimeout(galaxyRuntime.moonTimer)
    galaxyRuntime.moonTimer = 0
  }
  refs.galaxyMoonBar.classList.add('hidden')
  refs.galaxyView.classList.remove('is-open')
  refs.galaxyView.setAttribute('aria-hidden', 'true')
  refs.galaxyBtn.classList.remove('is-active')
  refs.galaxyBtn.setAttribute('aria-pressed', 'false')
  refs.galaxyTooltip.classList.add('hidden')
  closeContextMenu()
  // 关了就不再画；镜头停在原地，下次打开回到离开时的位置（双击空白处才回全景）
  galaxyRuntime.view?.setActive(false)
}

function toggleGalaxyView() {
  if (state.galaxy.open) {
    closeGalaxyView()
  } else {
    openGalaxyView()
  }
}

function handleGalaxyEscape() {
  const view = galaxyRuntime.view
  if (view && view.getEnteredId() !== null) {
    view.fit()
    return
  }
  closeGalaxyView()
}

async function openGalaxyPlanetInWall() {
  const playlistId = galaxyRuntime.view?.getEnteredId()
  const playlist = playlistId === null || playlistId === undefined ? null : getPlaylistById(playlistId)
  if (!playlist) {
    return
  }
  if (galaxyRuntime.view.isGuest(playlistId)) {
    await subscribeGalaxyGuest(playlistId)
    return
  }
  closeGalaxyView()
  await focusAndFlashPlaylist(getPlaylistTab(playlist), playlist.id)
}

function bindGalaxyEvents() {
  refs.galaxyBtn.addEventListener('click', toggleGalaxyView)
  refs.galaxyBackBtn.addEventListener('click', () => galaxyRuntime.view?.fit())
  refs.galaxyFilterBar.addEventListener('click', (event) => {
    const button = event.target.closest('[data-galaxy-source]')
    if (button) toggleGalaxySource(button.dataset.galaxySource)
  })
  refs.galaxyRoamBtn.addEventListener('click', toggleGalaxyRoam)
  renderGalaxyFilterBar()
  refs.galaxyOpenWallBtn.addEventListener('click', () => void openGalaxyPlanetInWall())
  refs.galaxyMoonAddBtn.addEventListener('click', () => void addGalaxyAuditionMoon())
}
