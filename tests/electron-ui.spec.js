const path = require('path')
const { test, expect } = require('playwright/test')

const rendererPath = path.resolve(__dirname, '../src/renderer/index.html').replace(/\\/g, '/')
const PAGE_URL = `file:///${rendererPath}?mock=1`
const AUTH_PAGE_URL = `file:///${rendererPath}?mock=1&auth=1`
const PROGRESSIVE_PAGE_URL = `file:///${rendererPath}?mock=1&progressive=1`
const HUGE_PAGE_URL = `file:///${rendererPath}?mock=1&huge=1`
const EXPLORE_DELAY_PAGE_URL = `file:///${rendererPath}?mock=1&exploreDelay=900`
const PRE_INIT_EXPLORE_PAGE_URL = `file:///${rendererPath}?mock=1&initDelay=900&exploreDelay=900`
const LYRICS_OPEN_PAGE_URL = `file:///${rendererPath}?mock=1&lyricsOpen=1`
const GALAXY_PAGE_URL = `file:///${rendererPath}?mock=1&galaxy=1`

test.use({
  viewport: { width: 1440, height: 960 },
  // 3D 歌单星图要 WebGL；无头浏览器里用软件渲染
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
})

async function waitForWall(page, url = PAGE_URL) {
  await page.goto(url)
  await page.waitForSelector('.playlist-card')
}

async function closeSettingsPanel(page) {
  await page.keyboard.press('Escape')
  await expect(page.locator('#settings-panel')).not.toHaveClass(/is-open/)
}

async function setCheckbox(page, selector, checked) {
  await page.locator(selector).evaluate((node, nextChecked) => {
    if (!(node instanceof HTMLInputElement)) {
      throw new Error(`checkbox not found: ${node}`)
    }
    if (node.checked === nextChecked) {
      return
    }
    node.checked = nextChecked
    node.dispatchEvent(new Event('change', { bubbles: true }))
  }, checked)
}

async function mockPlayableSongUrl(page, durationSeconds = 160) {
  await page.evaluate((mockDurationSeconds) => {
    function createSilentWavUrl(durationSeconds = 4, sampleRate = 8000) {
      const sampleCount = Math.max(1, Math.round(durationSeconds * sampleRate))
      const dataLength = sampleCount * 2
      const buffer = new ArrayBuffer(44 + dataLength)
      const view = new DataView(buffer)
      const writeString = (offset, value) => {
        for (let index = 0; index < value.length; index += 1) {
          view.setUint8(offset + index, value.charCodeAt(index))
        }
      }

      writeString(0, 'RIFF')
      view.setUint32(4, 36 + dataLength, true)
      writeString(8, 'WAVE')
      writeString(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 2, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      writeString(36, 'data')
      view.setUint32(40, dataLength, true)

      return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
    }

    window.__mockSongUrlResult = {
      ok: true,
      url: createSilentWavUrl(mockDurationSeconds),
      level: 'standard',
      streamDurationMs: Math.round(mockDurationSeconds * 1000),
    }
  }, durationSeconds)
}

async function dragTrack(page, sourceSelector, targetSelector, placement = 'after') {
  await page.evaluate(({ sourceSelector, targetSelector, placement }) => {
    const source = document.querySelector(sourceSelector)
    const target = document.querySelector(targetSelector)
    if (!source || !target) {
      throw new Error(`drag target missing: ${sourceSelector} -> ${targetSelector}`)
    }

    const dragSource = source.querySelector('[data-drag-track]') || source
    const sourceRect = dragSource.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const clientX = Math.round(targetRect.left + Math.min(24, Math.max(10, targetRect.width / 2)))
    const clientY = placement === 'before'
      ? Math.round(targetRect.top + 2)
      : Math.round(targetRect.bottom - 2)
    const sourceX = Math.round(sourceRect.left + Math.min(24, Math.max(10, sourceRect.width / 2)))
    const sourceY = Math.round(sourceRect.top + (sourceRect.height / 2))
    const dataTransfer = new DataTransfer()

    dragSource.dispatchEvent(new DragEvent('dragstart', {
      bubbles: true,
      cancelable: true,
      clientX: sourceX,
      clientY: sourceY,
      dataTransfer,
    }))
    target.dispatchEvent(new DragEvent('dragover', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    target.dispatchEvent(new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    dragSource.dispatchEvent(new DragEvent('dragend', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
  }, { sourceSelector, targetSelector, placement })
}

async function dragPlaylistHeader(page, sourcePlaylistId, targetPlaylistId, placement = 'after') {
  await page.evaluate(({ sourcePlaylistId, targetPlaylistId, placement }) => {
    const source = document.querySelector(`.playlist-card[data-playlist-id="${sourcePlaylistId}"] [data-drag-playlist="${sourcePlaylistId}"]`)
    const target = document.querySelector(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
    if (!source || !target) {
      throw new Error(`playlist drag target missing: ${sourcePlaylistId} -> ${targetPlaylistId}`)
    }

    const sourceRect = source.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const clientX = Math.round(targetRect.left + Math.min(40, Math.max(16, targetRect.width / 2)))
    const clientY = placement === 'before'
      ? Math.round(targetRect.top + 2)
      : Math.round(targetRect.bottom - 2)
    const sourceX = Math.round(sourceRect.left + Math.min(40, Math.max(16, sourceRect.width / 2)))
    const sourceY = Math.round(sourceRect.top + (sourceRect.height / 2))
    const dataTransfer = new DataTransfer()

    source.dispatchEvent(new DragEvent('dragstart', {
      bubbles: true,
      cancelable: true,
      clientX: sourceX,
      clientY: sourceY,
      dataTransfer,
    }))
    target.dispatchEvent(new DragEvent('dragover', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    target.dispatchEvent(new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    source.dispatchEvent(new DragEvent('dragend', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
  }, { sourcePlaylistId, targetPlaylistId, placement })
}

async function dragPlaylistHeaderToGap(page, sourcePlaylistId, beforePlaylistId, afterPlaylistId) {
  await page.evaluate(({ sourcePlaylistId, beforePlaylistId, afterPlaylistId }) => {
    const source = document.querySelector(`.playlist-card[data-playlist-id="${sourcePlaylistId}"] [data-drag-playlist="${sourcePlaylistId}"]`)
    const beforeCard = beforePlaylistId
      ? document.querySelector(`.playlist-card[data-playlist-id="${beforePlaylistId}"]`)
      : null
    const afterCard = afterPlaylistId
      ? document.querySelector(`.playlist-card[data-playlist-id="${afterPlaylistId}"]`)
      : null
    const column = beforeCard?.closest('.wall-column') || afterCard?.closest('.wall-column')

    if (!source || !column || !beforeCard || !afterCard) {
      throw new Error(`playlist gap target missing: ${sourcePlaylistId} -> ${beforePlaylistId}/${afterPlaylistId}`)
    }

    const sourceRect = source.getBoundingClientRect()
    const beforeRect = beforeCard.getBoundingClientRect()
    const afterRect = afterCard.getBoundingClientRect()
    const columnRect = column.getBoundingClientRect()
    const clientX = Math.round(columnRect.left + Math.min(40, Math.max(16, columnRect.width / 2)))
    const clientY = Math.round((beforeRect.bottom + afterRect.top) / 2)
    const sourceX = Math.round(sourceRect.left + Math.min(40, Math.max(16, sourceRect.width / 2)))
    const sourceY = Math.round(sourceRect.top + (sourceRect.height / 2))
    const dataTransfer = new DataTransfer()

    source.dispatchEvent(new DragEvent('dragstart', {
      bubbles: true,
      cancelable: true,
      clientX: sourceX,
      clientY: sourceY,
      dataTransfer,
    }))
    column.dispatchEvent(new DragEvent('dragover', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    column.dispatchEvent(new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    source.dispatchEvent(new DragEvent('dragend', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
  }, { sourcePlaylistId, beforePlaylistId, afterPlaylistId })
}

async function dragPlaylistHeaderToVisibleGapNative(page, sourcePlaylistId, beforePlaylistId, afterPlaylistId) {
  const target = await page.evaluate(({ beforePlaylistId, afterPlaylistId }) => {
    const beforeCard = beforePlaylistId
      ? document.querySelector(`.playlist-card[data-playlist-id="${beforePlaylistId}"]`)
      : null
    const afterCard = afterPlaylistId
      ? document.querySelector(`.playlist-card[data-playlist-id="${afterPlaylistId}"]`)
      : null
    const column = beforeCard?.closest('.wall-column') || afterCard?.closest('.wall-column')
    const columns = Array.from(document.querySelectorAll('.wall-column'))

    if (!column || !beforeCard || !afterCard) {
      throw new Error(`playlist native gap target missing: ${beforePlaylistId}/${afterPlaylistId}`)
    }

    const beforeRect = beforeCard.getBoundingClientRect()
    const afterRect = afterCard.getBoundingClientRect()
    const columnRect = column.getBoundingClientRect()
    return {
      columnIndex: columns.indexOf(column),
      targetX: Math.round(Math.min(40, Math.max(16, columnRect.width / 2))),
      targetY: Math.round(((beforeRect.bottom + afterRect.top) / 2) - columnRect.top),
    }
  }, { beforePlaylistId, afterPlaylistId })

  const source = page.locator(`.playlist-card[data-playlist-id="${sourcePlaylistId}"] [data-drag-playlist="${sourcePlaylistId}"]`)
  const column = page.locator('.wall-column').nth(target.columnIndex)
  await source.dragTo(column, {
    targetPosition: {
      x: target.targetX,
      y: target.targetY,
    },
  })
}

async function dragPlaylistHeaderToColumn(page, sourcePlaylistId, targetColumnIndex, clientYOffset = 2) {
  await page.evaluate(({ sourcePlaylistId, targetColumnIndex, clientYOffset }) => {
    const source = document.querySelector(`.playlist-card[data-playlist-id="${sourcePlaylistId}"] [data-drag-playlist="${sourcePlaylistId}"]`)
    const columns = Array.from(document.querySelectorAll('.wall-column'))
    const targetColumn = columns[targetColumnIndex]
    if (!source || !targetColumn) {
      throw new Error(`playlist column target missing: ${sourcePlaylistId} -> column ${targetColumnIndex}`)
    }

    const sourceRect = source.getBoundingClientRect()
    const targetRect = targetColumn.getBoundingClientRect()
    const clientX = Math.round(targetRect.left + Math.min(40, Math.max(16, targetRect.width / 2)))
    const clientY = Math.round(targetRect.top + clientYOffset)
    const sourceX = Math.round(sourceRect.left + Math.min(40, Math.max(16, sourceRect.width / 2)))
    const sourceY = Math.round(sourceRect.top + (sourceRect.height / 2))
    const dataTransfer = new DataTransfer()

    source.dispatchEvent(new DragEvent('dragstart', {
      bubbles: true,
      cancelable: true,
      clientX: sourceX,
      clientY: sourceY,
      dataTransfer,
    }))
    targetColumn.dispatchEvent(new DragEvent('dragover', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    targetColumn.dispatchEvent(new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    source.dispatchEvent(new DragEvent('dragend', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
  }, { sourcePlaylistId, targetColumnIndex, clientYOffset })
}

async function createOwnedPlaylistFromUi(page, name) {
  await page.click('#create-owned-playlist-btn')
  await expect(page.locator('#playlist-editor')).toBeVisible()
  await page.fill('#playlist-editor-name', name)
  await page.click('#playlist-editor-save-btn')
  await expect(page.locator('#playlist-editor')).toBeHidden()
}

async function scrollWallTo(page, top) {
  await page.locator('#wall-scroll').evaluate((node, nextTop) => {
    node.scrollTop = nextTop
  }, top)
  await page.waitForTimeout(150)
  return page.locator('#wall-scroll').evaluate((node) => node.scrollTop)
}

async function getVisiblePlaylistOrder(page) {
  return page.evaluate(() => {
    return Array.from(document.querySelectorAll('.playlist-card[data-playlist-id]'))
      .map((node) => ({
        id: node.getAttribute('data-playlist-id'),
        top: Math.round(node.getBoundingClientRect().top),
        left: Math.round(node.getBoundingClientRect().left),
      }))
      .sort((left, right) => left.top - right.top || left.left - right.left)
      .map((entry) => entry.id)
  })
}

test('shows qr login before entering the wall', async ({ page }) => {
  await page.goto(AUTH_PAGE_URL)

  await expect(page.locator('#auth-screen')).toBeVisible()
  await expect(page.locator('#auth-qr-image')).toBeVisible()
  await expect(page.locator('#auth-stage')).toContainText(/\u626b\u7801|\u767b\u5f55\u6210\u529f/)

  await expect(page.locator('#app')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('#auth-screen')).toBeHidden()
  await expect(page.locator('.playlist-card').first()).toBeVisible()
})

test('renders a dense 7-column wall with top actions', async ({ page }) => {
  await waitForWall(page)

  await expect(page.locator('#tab-owned')).toHaveClass(/is-active/)
  await expect(page.locator('.wall-column')).toHaveCount(7)
  await expect(page.locator('#locate-current-btn')).toBeVisible()
  await expect(page.locator('#theme-toggle-btn')).toBeVisible()
  await expect(page.locator('#settings-btn')).toBeVisible()

  const firstHeader = page.locator('.playlist-card').first().locator('.playlist-header')
  await expect(firstHeader).toHaveClass(/has-cover/)
  await expect(firstHeader.locator('.playlist-title')).not.toHaveText('')
  await expect(firstHeader.locator('.playlist-meta')).toContainText('首')

  const firstRow = page.locator('.track-row').first()
  await expect(firstRow.locator('.track-name')).toHaveCount(1)
  await expect(firstRow.locator('.track-meta')).toHaveCount(1)
  await expect(firstRow.locator('.track-tier-mark')).toHaveCount(1)
})

test('library refresh adds newly subscribed playlists without reloading the wall', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  await expect(page.locator('.playlist-card[data-playlist-id="301"]')).toHaveCount(0)
  await page.evaluate(() => {
    window.__mockNextLibraryPlaylist = {
      id: 301,
      sourcePlaylistId: 301,
      name: '新收藏 Lo-Fi',
      trackCount: 2,
      coverUrl: '',
      subscribed: true,
      creatorId: 3010,
      creatorName: '新朋友',
      hydrated: true,
      hydrating: false,
      tracks: [
        {
          id: 301001,
          position: 1,
          name: '新收藏 Lo-Fi 1',
          artists: ['艺术家 1'],
          artistEntries: [{ id: 1, name: '艺术家 1' }],
          album: '专辑 1',
          albumId: 1,
          albumCoverUrl: '',
          durationMs: 180000,
        },
        {
          id: 301002,
          position: 2,
          name: '新收藏 Lo-Fi 2',
          artists: ['艺术家 2'],
          artistEntries: [{ id: 2, name: '艺术家 2' }],
          album: '专辑 2',
          albumId: 2,
          albumCoverUrl: '',
          durationMs: 180000,
        },
      ],
    }
    return window.refreshLibraryFromServer({ reason: 'manual', silent: false })
  })

  await expect(page.locator('.playlist-card[data-playlist-id="301"]')).toBeVisible()
  await expect(page.locator('#tab-subscribed-count')).toHaveText('4')
  await expect(page.locator('.playlist-card[data-playlist-id="301"] .playlist-title')).toContainText('新收藏 Lo-Fi')
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockRefreshLibraryReasons || [])
  }).toContain('manual')
})

test('library refresh removes playlists that no longer exist upstream', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  await expect(page.locator('.playlist-card[data-playlist-id="201"]')).toBeVisible()
  await page.evaluate(() => {
    window.__mockRefreshLibraryResult = {
      ok: true,
      account: { userId: 1, nickname: 'Mock 用户' },
      playlists: [
        {
          id: 101,
          sourcePlaylistId: 101,
          name: '我喜欢的音乐',
          trackCount: 1,
          coverUrl: '',
          specialType: 5,
          subscribed: false,
          creatorId: 1,
          hydrated: true,
          hydrating: false,
          tracks: [{
            id: 101001,
            position: 1,
            name: '我喜欢的音乐 1',
            artists: ['艺术家 1'],
            artistEntries: [{ id: 1, name: '艺术家 1' }],
            album: '专辑 1',
            albumId: 1,
            albumCoverUrl: '',
            durationMs: 180000,
          }],
        },
      ],
      playback: { localPlayCounts: {}, cloudPlayCounts: {} },
    }
    return window.refreshLibraryFromServer({ reason: 'manual', silent: true })
  })

  await expect(page.locator('.playlist-card[data-playlist-id="201"]')).toHaveCount(0)
  await expect(page.locator('#tab-owned-count')).toHaveText('1')
  await expect(page.locator('#tab-subscribed-count')).toHaveText('0')
})

test('refocusing the window delays background library refresh so controls stay responsive', async ({ page }) => {
  await waitForWall(page)

  await page.evaluate(() => {
    window.__mockRefreshLibraryReasons = []
    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('focus'))
  })

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await page.fill('#search-input', 'abc')
  await expect(page.locator('#search-input')).toHaveValue('abc')

  await page.waitForTimeout(900)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockRefreshLibraryReasons || [])
  }).toEqual([])
})

test('explore playlists preload silently after app init', async ({ page }) => {
  await waitForWall(page, EXPLORE_DELAY_PAGE_URL)

  await expect(page.locator('#tab-owned')).toHaveClass(/is-active/)
  await expect(page.locator('#explore-loading-indicator')).toHaveClass(/hidden/)
  await expect.poll(async () => {
    const text = await page.locator('#tab-explore-count').textContent()
    return Number(text || 0)
  }, { timeout: 2500 }).toBeGreaterThan(0)

  await page.click('#tab-explore')
  await expect(page.locator('#tab-explore')).toHaveClass(/is-active/)
  await expect(page.locator('.playlist-card').first().locator('.playlist-meta')).toContainText(/\u6bcf\u65e5\u63a8\u9001|\u63a8\u8350|\u7cbe\u9009/)
})

test('explore preload starts before app init finishes', async ({ page }) => {
  await page.goto(PRE_INIT_EXPLORE_PAGE_URL)

  await expect(page.locator('#loading')).toBeVisible()
  await expect(page.locator('#app')).toBeHidden()
  await page.evaluate(() => {
    state.neteaseAuthenticated = true
    silentlyPreloadExplorePlaylists()
  })
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockStats?.exploreRequestCount || 0)
  }, { timeout: 700 }).toBeGreaterThan(0)

  await page.waitForSelector('.playlist-card')
  await expect(page.locator('#tab-explore-count')).not.toHaveText('0')
})

test('closed quick add layer does not steal search input focus', async ({ page }) => {
  await waitForWall(page)

  await page.locator('#search-input').click()
  await expect(page.locator('#search-input')).toBeFocused()

  await page.locator('#search-input').fill('Jazz')
  await expect(page.locator('#search-input')).toBeFocused()
  await expect(page.locator('#search-input')).toHaveValue('Jazz')
})

test('library refresh keeps search input focused while typing', async ({ page }) => {
  await waitForWall(page)

  await page.locator('#search-input').click()
  await page.locator('#search-input').fill('Jazz')
  await page.evaluate(() => {
    applyLibraryRefreshResult({
      ok: true,
      playlists: state.playlists,
      account: state.account,
    }, { silent: true })
  })

  await expect(page.locator('#search-input')).toBeFocused()
  await expect(page.locator('#search-input')).toHaveValue('Jazz')
})

test('artist playlists preload silently after app init', async ({ page }) => {
  await waitForWall(page)

  await expect(page.locator('#tab-owned')).toHaveClass(/is-active/)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockStats?.artistRequestCount || 0)
  }, { timeout: 2500 }).toBeGreaterThan(0)
})

test('explore tab loads discovery playlists and supports remote playlist search', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-explore')
  await expect(page.locator('#tab-explore')).toHaveClass(/is-active/)
  await expect(page.locator('.playlist-card').first()).toBeVisible()
  await expect(page.locator('.playlist-card').first().locator('.playlist-meta')).toContainText(/\u63a8\u9001|\u63a8\u8350|\u7cbe\u9009/)
  await expect(page.locator('#search-clear-btn')).toBeHidden()

  await page.fill('#search-input', 'Jazz')
  await expect(page.locator('.playlist-card')).toHaveCount(1)
  await expect(page.locator('.playlist-card').first().locator('.playlist-title')).toContainText('Jazz')
  await expect(page.locator('#search-clear-btn')).toBeVisible()

  await page.click('#search-clear-btn')
  await expect(page.locator('#search-input')).toHaveValue('')
  await expect(page.locator('#search-clear-btn')).toBeHidden()
  await expect.poll(async () => page.locator('.playlist-card').count()).toBeGreaterThan(1)
})

test('switching tabs restores each tab scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 640 })
  await waitForWall(page, HUGE_PAGE_URL)

  const ownedTop = await scrollWallTo(page, 960)
  expect(ownedTop).toBeGreaterThan(300)

  await page.click('#tab-subscribed')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  const subscribedTop = await scrollWallTo(page, 720)
  expect(subscribedTop).toBeGreaterThan(200)

  await page.click('#tab-owned')
  await expect(page.locator('#tab-owned')).toHaveClass(/is-active/)
  await expect.poll(async () => {
    const currentTop = await page.locator('#wall-scroll').evaluate((node) => node.scrollTop)
    return Math.abs(currentTop - ownedTop)
  }).toBeLessThanOrEqual(2)

  await page.click('#tab-subscribed')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  await expect.poll(async () => {
    const currentTop = await page.locator('#wall-scroll').evaluate((node) => node.scrollTop)
    return Math.abs(currentTop - subscribedTop)
  }).toBeLessThanOrEqual(2)
})

test('playlist headers can drag-sort subscribed playlists and keep that order within the session', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['202', '201', '203'])

  await dragPlaylistHeader(page, 203, 201, 'before')

  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['202', '203', '201'])

  await page.click('#tab-owned')
  await page.click('#tab-subscribed')
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['202', '203', '201'])
})

test('owned playlist header order persists after reload', async ({ page }) => {
  await waitForWall(page)
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '102', '103'])

  await dragPlaylistHeader(page, 103, 102, 'before')
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '103', '102'])

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '103', '102'])
})

test('playlist headers can drop into the visible gap between playlists', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 2600 })
  await waitForWall(page)

  await expect(page.locator('.wall-column')).toHaveCount(1)
  await expect(page.locator('.playlist-card[data-playlist-id]')).toHaveCount(3)
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '102', '103'])

  await dragPlaylistHeaderToGap(page, 103, 101, 102)

  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '103', '102'])
})

test('playlist headers use rendered card bounds when native-dragging into a visible gap', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 3400 })
  await waitForWall(page)

  await page.evaluate(() => {
    const rows = document.querySelector('.playlist-card[data-playlist-id="101"] .playlist-rows')
    rows.style.height = '40px'
    rows.style.overflow = 'hidden'
  })

  const visibleGap = await page.evaluate(() => {
    const beforeCard = document.querySelector('.playlist-card[data-playlist-id="101"]')
    const afterCard = document.querySelector('.playlist-card[data-playlist-id="102"]')
    const beforeRect = beforeCard.getBoundingClientRect()
    const afterRect = afterCard.getBoundingClientRect()
    return Math.round(afterRect.top - beforeRect.bottom)
  })
  expect(visibleGap).toBeGreaterThan(500)

  await dragPlaylistHeaderToVisibleGapNative(page, 103, 101, 102)

  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['101', '103', '102'])
})

test('collapsed playlist headers keep their collapsed state while dragging', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 2600 })
  await waitForWall(page)

  const collapsedCard = page.locator('.playlist-card[data-playlist-id="102"]')
  await collapsedCard.locator('[data-toggle-playlist-collapse="102"]').click()
  await expect(collapsedCard).toHaveClass(/is-collapsed/)

  const source = collapsedCard.locator('[data-drag-playlist="102"]')
  const target = page.locator('.playlist-card[data-playlist-id="101"] [data-drag-playlist="101"]')
  await source.dragTo(target)

  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['102', '101', '103'])
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveClass(/is-collapsed/)
})

test('collapsed playlist drag does not immediately trigger a collapse click on release', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 2600 })
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const toggle = card.locator('[data-toggle-playlist-collapse="102"]')

  await toggle.click()
  await expect(card).toHaveClass(/is-collapsed/)

  await dragPlaylistHeader(page, 102, 101, 'before')
  await expect.poll(async () => getVisiblePlaylistOrder(page)).toEqual(['102', '101', '103'])
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveClass(/is-collapsed/)

  await toggle.click()
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveClass(/is-collapsed/)

  await page.waitForTimeout(320)
  await toggle.click()
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).not.toHaveClass(/is-collapsed/)
})

test('dragging one playlist does not reshuffle untouched columns', async ({ page }) => {
  await waitForWall(page)

  for (let index = 0; index < 7; index += 1) {
    await createOwnedPlaylistFromUi(page, `布局测试 ${index + 1}`)
  }

  const scenario = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.playlist-card[data-playlist-id]')).map((node) => ({
      id: Number(node.getAttribute('data-playlist-id')),
      top: Math.round(node.getBoundingClientRect().top),
      left: Math.round(node.getBoundingClientRect().left),
    }))

    const columns = [...new Map(
      cards
        .sort((left, right) => left.left - right.left || left.top - right.top)
        .map((card) => [card.left, null])
    ).keys()].map((left) => {
      const items = cards
        .filter((card) => card.left === left)
        .sort((leftCard, rightCard) => leftCard.top - rightCard.top || leftCard.id - rightCard.id)
      return { left, items }
    })

    const sourceColumn = columns.find((column) => column.items.length >= 2)
    const witnessColumn = columns.find((column) => column.left !== sourceColumn?.left && column.items.length >= 1)
    if (!sourceColumn || !witnessColumn) {
      return null
    }

    return {
      sourcePlaylistId: sourceColumn.items[1].id,
      targetPlaylistId: sourceColumn.items[0].id,
      witnessPlaylistId: witnessColumn.items[0].id,
      witnessTop: witnessColumn.items[0].top,
      witnessLeft: witnessColumn.items[0].left,
    }
  })

  expect(scenario).not.toBeNull()
  await dragPlaylistHeader(page, scenario.sourcePlaylistId, scenario.targetPlaylistId, 'before')

  await expect.poll(async () => {
    return page.evaluate((witnessPlaylistId) => {
      const node = document.querySelector(`.playlist-card[data-playlist-id="${witnessPlaylistId}"]`)
      if (!node) {
        return null
      }

      const rect = node.getBoundingClientRect()
      return {
        top: Math.round(rect.top),
        left: Math.round(rect.left),
      }
    }, scenario.witnessPlaylistId)
  }).toEqual({
    top: scenario.witnessTop,
    left: scenario.witnessLeft,
  })
})

test('playlist headers can move into an empty column', async ({ page }) => {
  await waitForWall(page)

  const initialColumns = await page.locator('.wall-column').count()
  expect(initialColumns).toBeGreaterThan(3)

  const before = await page.evaluate(() => {
    const columns = Array.from(document.querySelectorAll('.wall-column'))
    const cards = Array.from(document.querySelectorAll('.playlist-card[data-playlist-id]')).map((node) => {
      const rect = node.getBoundingClientRect()
      return {
        id: Number(node.getAttribute('data-playlist-id')),
        left: Math.round(rect.left),
      }
    })

    const occupiedLefts = new Set(cards.map((card) => card.left))
    const emptyColumnIndex = columns.findIndex((column) => {
      const rect = column.getBoundingClientRect()
      return !occupiedLefts.has(Math.round(rect.left))
    })

    return {
      emptyColumnIndex,
      playlist101Left: cards.find((card) => card.id === 101)?.left || 0,
      playlist102Left: cards.find((card) => card.id === 102)?.left || 0,
      playlist103Left: cards.find((card) => card.id === 103)?.left || 0,
      emptyColumnLeft: emptyColumnIndex >= 0
        ? Math.round(columns[emptyColumnIndex].getBoundingClientRect().left)
        : -1,
    }
  })

  expect(before.emptyColumnIndex).toBeGreaterThanOrEqual(0)
  await dragPlaylistHeaderToColumn(page, 101, before.emptyColumnIndex)

  await expect.poll(async () => {
    return page.evaluate(() => {
      const readCard = (playlistId) => {
        const node = document.querySelector(`.playlist-card[data-playlist-id="${playlistId}"]`)
        if (!node) {
          return null
        }

        const rect = node.getBoundingClientRect()
        return {
          left: Math.round(rect.left),
          top: Math.round(rect.top),
        }
      }

      return {
        playlist101: readCard(101),
        playlist102: readCard(102),
        playlist103: readCard(103),
      }
    })
  }).toEqual({
    playlist101: {
      left: before.emptyColumnLeft,
      top: expect.any(Number),
    },
    playlist102: {
      left: before.playlist102Left,
      top: expect.any(Number),
    },
    playlist103: {
      left: before.playlist103Left,
      top: expect.any(Number),
    },
  })
})

test('owned and subscribed collapsed playlists persist after reload', async ({ page }) => {
  await waitForWall(page)

  await page.click('.playlist-card[data-playlist-id="102"] [data-toggle-playlist-collapse="102"]')
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveClass(/is-collapsed/)

  await page.click('#tab-subscribed')
  await page.click('.playlist-card[data-playlist-id="201"] [data-toggle-playlist-collapse="201"]')
  await expect(page.locator('.playlist-card[data-playlist-id="201"]')).toHaveClass(/is-collapsed/)

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveClass(/is-collapsed/)

  await page.click('#tab-subscribed')
  await expect(page.locator('.playlist-card[data-playlist-id="201"]')).toHaveClass(/is-collapsed/)
})

test('explore tab shows loading feedback while community playlists are fetching', async ({ page }) => {
  await waitForWall(page, EXPLORE_DELAY_PAGE_URL)

  await page.click('#tab-explore')
  await expect(page.locator('#explore-loading-indicator')).toBeVisible()
  await expect(page.locator('#explore-loading-indicator')).toContainText('\u52a0\u8f7d\u63a2\u7d22\u6b4c\u5355')
  await expect(page.locator('#wall-empty')).toHaveClass(/hidden/)
  await expect(page.locator('.playlist-card[data-playlist-id="102"]')).toHaveCount(1)

  await expect(page.locator('#explore-loading-indicator')).toHaveClass(/hidden/)
  await expect(page.locator('.playlist-card').first().locator('.playlist-meta')).toContainText(/\u63a8\u9001|\u63a8\u8350|\u7cbe\u9009/)
})

test('explore playlist header plus subscribes the playlist into subscribed tab', async ({ page }) => {
  await waitForWall(page)

  const subscribedCountBefore = Number(await page.locator('#tab-subscribed-count').textContent())

  await page.click('#tab-explore')
  const firstCard = page.locator('.playlist-card').first()
  const title = ((await firstCard.locator('.playlist-title').textContent()) || '').trim()
  const subscribeButton = firstCard.locator('[data-subscribe-playlist]')

  await expect(subscribeButton).toHaveText('+')
  await subscribeButton.click()

  await expect(subscribeButton).toBeDisabled()
  await expect(subscribeButton).toContainText('\u2713')
  await expect(page.locator('#tab-subscribed-count')).toHaveText(String(subscribedCountBefore + 1))

  await page.click('#tab-subscribed')
  await page.fill('#search-input', title)
  await expect(page.locator('.playlist-card')).toHaveCount(1)
  await expect(page.locator('.playlist-card').first().locator('.playlist-title')).toContainText(title)
})

test('artist tab groups artists by importance and context menu can jump to the matching artist track', async ({ page }) => {
  await waitForWall(page)
  await page.setViewportSize({ width: 320, height: 900 })

  await page.click('#tab-artists')
  await expect(page.locator('#tab-artists')).toHaveClass(/is-active/)
  await expect(page.locator('#tab-artists-count')).toHaveText('5')
  await expect(page.locator('.playlist-card').first().locator('.playlist-title')).toContainText('\u827a\u672f\u5bb6 1')
  await expect(page.locator('.playlist-card').first().locator('.playlist-meta')).toContainText('\u6b21\u64ad\u653e')

  await page.fill('#search-input', '\u827a\u672f\u5bb6 3')
  await expect(page.locator('.playlist-card')).toHaveCount(1)
  await expect(page.locator('.playlist-card').first().locator('.playlist-title')).toContainText('\u827a\u672f\u5bb6 3')

  await page.fill('#search-input', '')
  await expect(page.locator('#search-input')).toHaveValue('')

  await page.click('#tab-owned')
  await page.fill('#search-input', '\u827a\u672f\u5bb6 5')
  const sourceRow = page.locator('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102005"]')
  await expect(sourceRow).toBeVisible()
  await sourceRow.click({ button: 'right' })

  const jumpButton = page.locator('#context-menu [data-context-action="go-to-artist-playlist"]')
  await expect(jumpButton).toBeVisible()
  await jumpButton.evaluate((node) => node.click())

  await expect(page.locator('#tab-artists')).toHaveClass(/is-active/)
  await expect(page.locator('#search-input')).toHaveValue('')
  const targetCard = page.locator('.playlist-card', {
    has: page.locator('.playlist-title', { hasText: '\u827a\u672f\u5bb6 5' }),
  }).first()
  await expect(targetCard).toBeVisible()
  const targetRow = targetCard.locator('.track-row[data-track-id="102005"]')
  await expect(targetRow).toBeVisible()
  await expect(targetRow).toHaveClass(/is-focus-flash/)

  const position = await page.evaluate(() => {
    const container = document.getElementById('wall-scroll')
    const cards = Array.from(document.querySelectorAll('.playlist-card'))
    const card = cards.find((node) => node.querySelector('.playlist-title')?.textContent?.includes('\u827a\u672f\u5bb6 5'))
    const containerRect = container.getBoundingClientRect()
    const rowRect = card?.querySelector('.track-row[data-track-id="102005"]')?.getBoundingClientRect()
    return {
      scrollTop: container.scrollTop,
      top: rowRect?.top || 0,
      bottom: rowRect?.bottom || 0,
      containerTop: containerRect.top,
      containerBottom: containerRect.bottom,
    }
  })

  expect(position.scrollTop).toBeGreaterThan(0)
  expect(position.top).toBeGreaterThan(position.containerTop - 1)
  expect(position.bottom).toBeLessThan(position.containerBottom + 1)
})

test('track context menu can search community playlists containing songs by the selected artist in explore tab', async ({ page }) => {
  await waitForWall(page)

  const exploreRequestsBefore = await page.evaluate(() => window.__mockStats?.exploreRequestCount || 0)

  await page.click('#tab-owned')
  await page.fill('#search-input', '艺术家 5')
  const sourceRow = page.locator('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102005"]')
  await expect(sourceRow).toBeVisible()
  await sourceRow.click({ button: 'right' })

  const searchButton = page.locator('#context-menu [data-context-action="search-artist-community-playlists"]')
  await expect(searchButton).toBeVisible()
  await searchButton.evaluate((node) => node.click())

  await expect(page.locator('#tab-explore')).toHaveClass(/is-active/)
  await expect(page.locator('#search-input')).toHaveValue('艺术家 5')
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockStats?.exploreRequestCount || 0)
  }).toBeGreaterThan(exploreRequestsBefore)
  await expect(page.locator('.playlist-card')).toHaveCount(2)
  await expect(page.locator('.playlist-card .playlist-title')).toContainText([
    '社区精选 艺术家 5 夜航精选',
    '搜索热门 艺术家 5 城市回声',
  ])
  await expect(page.locator('.playlist-card .playlist-title[title=\"社区精选 艺术家 5 标题党\"]')).toHaveCount(0)
})

test('artist playlists show a computed summary and can expand to all tracks', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-artists')
  const firstCard = page.locator('.playlist-card').first()
  const firstArtistMeta = firstCard.locator('.playlist-meta')
  const expansionButton = firstCard.locator('[data-toggle-artist-track-expansion]')

  await expect(expansionButton).toHaveAttribute('aria-label', '扩大')
  await expect(expansionButton.locator('svg')).toHaveCount(1)

  const summaryInfo = await page.evaluate(() => {
    const text = document.querySelector('.playlist-card .playlist-meta')?.textContent || ''
    const match = text.match(/(\d+)(?:\/(\d+))?\s*首/)
    return {
      displayed: Number(match?.[1] || 0),
      total: Number(match?.[2] || 0),
    }
  })

  expect(summaryInfo.displayed).toBeGreaterThanOrEqual(3)
  expect(summaryInfo.displayed).toBeLessThanOrEqual(20)
  expect(summaryInfo.total).toBeLessThanOrEqual(20)

  await expansionButton.click()
  await expect(expansionButton).toHaveAttribute('aria-label', '缩小')
  await expect(firstArtistMeta).toContainText('160 首')

  await expansionButton.click()
  await expect(expansionButton).toHaveAttribute('aria-label', '扩大')
  await expect.poll(async () => {
    return page.evaluate(() => {
      const text = document.querySelector('.playlist-card .playlist-meta')?.textContent || ''
      const match = text.match(/(\d+)\/(\d+)\s*首/)
      return {
        displayed: Number(match?.[1] || 0),
        total: Number(match?.[2] || 0),
      }
    })
  }).toEqual({
    displayed: summaryInfo.displayed,
    total: 160,
  })
})

test('owned playlists can create edit metadata and delete custom playlists', async ({ page }) => {
  await waitForWall(page)

  const cards = page.locator('.playlist-card')
  const beforeCount = await cards.count()

  await page.click('#create-owned-playlist-btn')
  await expect(page.locator('#playlist-editor')).toBeVisible()
  await page.fill('#playlist-editor-name', '通勤混音')
  await page.fill('#playlist-editor-description', '早高峰备用')
  await page.click('#playlist-editor-save-btn')

  const createdCard = page.locator('.playlist-card', {
    has: page.locator('.playlist-title', { hasText: '通勤混音' }),
  }).first()
  await expect(createdCard).toBeVisible()
  await expect(cards).toHaveCount(beforeCount + 1)

  const createdPlaylistId = Number(await createdCard.getAttribute('data-playlist-id'))
  const initialHeaderStyle = await createdCard.locator('.playlist-header').getAttribute('style')

  await createdCard.locator(`[data-open-owned-playlist-editor="${createdPlaylistId}"]`).click()
  await expect(page.locator('#playlist-editor-description')).toHaveValue('早高峰备用')
  await page.fill('#playlist-editor-name', '深夜通勤')
  await page.fill('#playlist-editor-description', '地铁循环')
  await page.locator('#playlist-editor-cover-input').setInputFiles({
    name: 'cover.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(`
      <svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="22" fill="#111111"/>
        <circle cx="64" cy="64" r="38" fill="#f4d35e"/>
      </svg>
    `),
  })
  await expect(page.locator('#playlist-editor-cover-preview')).toHaveAttribute('src', /^data:image\/jpeg/)
  await page.click('#playlist-editor-save-btn')

  const updatedCard = page.locator('.playlist-card', {
    has: page.locator('.playlist-title', { hasText: '深夜通勤' }),
  }).first()
  await expect(updatedCard).toBeVisible()
  const updatedHeaderStyle = await updatedCard.locator('.playlist-header').getAttribute('style')
  expect(updatedHeaderStyle).not.toBe(initialHeaderStyle)

  await updatedCard.locator(`[data-open-owned-playlist-editor="${createdPlaylistId}"]`).click()
  await expect(page.locator('#playlist-editor-description')).toHaveValue('地铁循环')
  page.once('dialog', (dialog) => dialog.accept())
  await page.click('#playlist-editor-delete-btn')

  await expect(page.locator(`.playlist-card[data-playlist-id="${createdPlaylistId}"]`)).toHaveCount(0)
  await expect(cards).toHaveCount(beforeCount)
})

test('renaming an owned playlist keeps its loaded tracks', async ({ page }) => {
  await waitForWall(page)

  const targetPlaylistId = 102
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  const firstTrackName = ((await targetCard.locator('.track-row .track-name').first().textContent()) || '').trim()
  expect(firstTrackName).not.toBe('')

  await targetCard.locator(`[data-open-owned-playlist-editor="${targetPlaylistId}"]`).click()
  await page.fill('#playlist-editor-name', '自建电子夜航')
  await page.click('#playlist-editor-save-btn')

  const renamedCard = page.locator('.playlist-card', {
    has: page.locator('.playlist-title', { hasText: '自建电子夜航' }),
  }).first()
  await expect(renamedCard).toBeVisible()
  await expect(renamedCard.locator('.track-row')).not.toHaveCount(0)
  await expect(renamedCard.locator('.track-row .track-name').first()).toHaveText(firstTrackName)
})



test('lyrics button can be hidden in settings and stays at the right end of player controls', async ({ page }) => {
  await waitForWall(page)

  const buttonOrder = await page.locator('.player-buttons > .player-btn').evaluateAll((buttons) => {
    return buttons.map((button) => button.id)
  })
  expect(buttonOrder).toEqual(['comments-btn', 'shuffle-btn', 'prev-btn', 'play-btn', 'next-btn', 'repeat-btn', 'lyrics-btn'])

  const rightmostButtonId = await page.locator('.player-buttons > .player-btn').evaluateAll((buttons) => {
    return buttons
      .map((button) => ({ id: button.id, right: button.getBoundingClientRect().right }))
      .sort((left, right) => right.right - left.right)[0]?.id || ''
  })
  expect(rightmostButtonId).toBe('lyrics-btn')

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await expect(page.locator('#lyrics-button-toggle')).toBeChecked()
  await setCheckbox(page, '#lyrics-button-toggle', false)
  await expect(page.locator('#lyrics-btn')).toBeHidden()
  await closeSettingsPanel(page)

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await expect(page.locator('#lyrics-btn')).toBeHidden()
  await page.click('#settings-btn')
  await expect(page.locator('#lyrics-button-toggle')).not.toBeChecked()
})

test('restored lyrics window state is synchronized before the first button click', async ({ page }) => {
  await waitForWall(page, LYRICS_OPEN_PAGE_URL)

  await expect(page.locator('#lyrics-btn')).toHaveAttribute('data-active', 'true')
  await page.click('#lyrics-btn')
  await expect(page.locator('#lyrics-btn')).toHaveAttribute('data-active', 'false')
  await expect.poll(() => page.evaluate(() => window.__mockLyricsToggleCalls || [])).toEqual([false])
})

test('comments entry can be enabled and supports viewing, liking, replying, and posting', async ({ page }) => {
  await waitForWall(page)

  await expect(page.locator('#comments-btn')).toHaveClass(/hidden/)
  await page.click('#settings-btn')
  await setCheckbox(page, '#comments-button-toggle', true)
  await closeSettingsPanel(page)
  await expect(page.locator('#comments-btn')).not.toHaveClass(/hidden/)

  await page.locator('.track-row').first().click()
  await expect(page.locator('#player-comments-count')).toHaveText('2')
  await page.click('#comments-btn')
  await expect(page.locator('#comments-panel')).not.toHaveClass(/hidden/)
  await expect(page.locator('.comment-item')).toHaveCount(2)
  await expect(page.locator('#comments-total')).toHaveText('2 条评论')

  const firstComment = page.locator('.comment-item').first()
  await expect(firstComment).toContainText('第一次听到这里就记住了。')
  await firstComment.locator('[data-comment-action="like"]').click()
  await expect(firstComment.locator('[data-comment-action="like"]')).toContainText('29')

  await firstComment.locator('[data-comment-action="replies"]').click()
  await expect(firstComment.locator('.comment-reply-item')).toHaveCount(2)
  await firstComment.locator('[data-comment-action="reply"]').first().click()
  await page.fill('#comments-input', '这是一条测试回复')
  await page.click('#comments-send-btn')
  await expect(firstComment.locator('.comment-reply-item')).toHaveCount(3)
  await expect(firstComment).toContainText('这是一条测试回复')

  await page.fill('#comments-input', '这是一条新评论')
  await page.click('#comments-send-btn')
  await expect(page.locator('.comment-item').first()).toContainText('这是一条新评论')
  await expect(page.locator('#player-comments-count')).toHaveText('4')
})

test('volume assist hotkey with mouse wheel adjusts app volume and persists', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await expect(page.locator('#volume-assist-hotkey-btn')).toHaveText('Alt')
  await setCheckbox(page, '#volume-assist-toggle', true)
  await expect(page.locator('#volume-assist-status')).toContainText('Alt + 鼠标滚轮')
  await closeSettingsPanel(page)

  await page.locator('#volume-range').evaluate((node) => {
    node.value = '50'
    node.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.evaluate(() => {
    document.dispatchEvent(new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: -120,
      altKey: true,
    }))
  })

  await expect(page.locator('#volume-range')).toHaveValue('50.2')
  await expect.poll(async () => {
    return page.evaluate(() => document.querySelector('audio')?.volume)
  }).toBe(0.502)

  await page.evaluate(() => window.__mockEmitVolumeAssistWheel?.({ direction: -1 }))
  await expect(page.locator('#volume-range')).toHaveValue('50')
  await expect.poll(async () => {
    return page.evaluate(() => document.querySelector('audio')?.volume)
  }).toBe(0.5)

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await page.click('#settings-btn')
  await expect(page.locator('#volume-assist-toggle')).toBeChecked()
  await expect(page.locator('#volume-assist-hotkey-btn')).toHaveText('Alt')
})

test('volume assist can record a hotkey and send system volume requests', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await setCheckbox(page, '#volume-assist-toggle', true)
  await page.selectOption('#volume-assist-target-select', 'system')
  await page.click('#volume-assist-hotkey-btn')
  await expect(page.locator('#volume-assist-hotkey-btn')).toContainText('请按下')
  await page.keyboard.press('Control+Shift+X')
  await expect(page.locator('#volume-assist-hotkey-btn')).toHaveText('Ctrl+Shift+X')
  await closeSettingsPanel(page)

  await page.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'x',
      code: 'KeyX',
      ctrlKey: true,
      shiftKey: true,
    }))
    document.dispatchEvent(new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 120,
      ctrlKey: true,
      shiftKey: true,
    }))
  })

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockSystemVolumeAdjustments || [])
  }).toEqual([-1])
})

test('audio quality settings affect playback requests and persist across reload', async ({ page }) => {
  await waitForWall(page)

  await page.locator('.track-row').first().click()
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockLastSongUrlRequest?.options?.preferredQuality || '')
  }).toBe('best')

  await page.evaluate(() => {
    window.__mockConnection = {
      effectiveType: '4g',
      downlink: 10,
      saveData: true,
      addEventListener() {},
    }
  })

  await page.locator('.track-row').nth(1).click()
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockLastSongUrlRequest?.options?.preferredQuality || '')
  }).toBe('standard')

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await page.selectOption('#default-audio-quality-select', 'exhigh')
  await setCheckbox(page, '#auto-adjust-audio-quality-toggle', false)
  await closeSettingsPanel(page)

  await page.locator('.track-row').nth(2).click()
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockLastSongUrlRequest?.options?.preferredQuality || '')
  }).toBe('exhigh')

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await page.click('#settings-btn')
  await expect(page.locator('#default-audio-quality-select')).toHaveValue('exhigh')
  await expect(page.locator('#auto-adjust-audio-quality-toggle')).not.toBeChecked()
})



test('concerts tab loads event cards and filters by city picker or venue search', async ({ page }) => {
  await waitForWall(page)
  await page.evaluate(() => {
    window.__mockConcertRequestOptions = []
    window.__mockConcertEventsResult = (options = {}) => {
      window.__mockConcertRequestOptions.push(options)
      return {
        ok: true,
        events: [
          {
            id: 801001,
            eventId: 'mock-concert-1',
            title: '艺术家 1 世界巡演',
            name: '艺术家 1 世界巡演',
            artists: ['艺术家 1'],
            artistEntries: [{ id: 1, name: '艺术家 1' }],
            city: '上海',
            venue: '梅奔中心-主场馆',
            startTime: Date.now() + 14 * 24 * 60 * 60 * 1000,
            endTime: Date.now() + 14 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000,
            externalUrl: 'https://music.163.com/',
            source: 'netease-calendar',
            sourceLabel: '网易云',
            ticketSources: [
              { id: 'damai', name: '大麦', url: 'https://search.damai.cn/search.html?keyword=艺术家%201%20上海' },
              { id: 'showstart', name: '秀动', url: 'https://www.showstart.com/event/list?keyword=艺术家%201' },
            ],
          },
          {
            id: 801002,
            eventId: 'mock-concert-2',
            title: '夏日音乐节',
            name: '夏日音乐节',
            artists: ['艺术家 2', '艺术家 5'],
            artistEntries: [{ id: 2, name: '艺术家 2' }, { id: 5, name: '艺术家 5' }],
            city: '北京',
            venue: '凯迪拉克中心',
            startTime: Date.now() + 46 * 24 * 60 * 60 * 1000,
            externalUrl: 'https://music.163.com/',
            source: 'showstart',
            sourceLabel: '秀动',
            ticketSources: [
              { id: 'showstart', name: '秀动', url: 'https://www.showstart.com/event/list?keyword=夏日音乐节' },
            ],
          },
        ],
      }
    }
  })

  await expect(page.locator('#tab-concerts')).toBeHidden()
  await page.click('#settings-btn')
  await setCheckbox(page, '#concerts-enabled-toggle', true)
  await closeSettingsPanel(page)

  await expect(page.locator('#tab-concerts')).toBeVisible()
  await expect.poll(async () => page.evaluate(() => window.__mockConcertRequestOptions?.[0]?.artistEntries?.length || 0)).toBeGreaterThan(0)
  await expect(page.locator('#tab-concerts')).toBeEnabled()
  await page.click('#tab-concerts')
  const concertCards = page.locator('.playlist-card')
  await expect(concertCards).toHaveCount(2)
  await expect(concertCards.filter({ hasText: '夏日音乐节' })).toBeVisible()
  await expect(concertCards.filter({ hasText: '源' })).toHaveCount(2)
  await expect(page.locator('#tab-concerts')).toHaveClass(/is-active/)
  await expect(page.locator('#search-input')).toHaveAttribute('placeholder', /\u6f14\u51fa/)
  await expect(page.locator('#concert-location-filter')).toBeVisible()
  await expect(page.locator('[data-concert-city-filter=""]')).toContainText('\u5168\u90e8\u5730\u70b9')
  await expect(page.locator('[data-concert-city-filter="\u4e0a\u6d77"]')).toContainText('\u4e0a\u6d77')
  await expect(page.locator('[data-concert-city-filter="\u5317\u4eac"]')).toContainText('\u5317\u4eac')
  await expect(page.locator('.playlist-title').filter({ hasText: '\u827a\u672f\u5bb6 1 \u4e16\u754c\u5de1\u6f14' })).toBeVisible()
  await expect(page.locator('.playlist-card').filter({ hasText: '\u827a\u672f\u5bb6 1 \u4e16\u754c\u5de1\u6f14' }).locator('.track-row').first()).toBeVisible()

  await page.click('[data-concert-city-filter="\u5317\u4eac"]')
  await expect(page.locator('.playlist-title').filter({ hasText: '\u590f\u65e5\u97f3\u4e50\u8282' })).toBeVisible()
  await expect(page.locator('.playlist-card')).toHaveCount(1)
  await expect(page.locator('[data-concert-city-filter="\u5317\u4eac"]')).toHaveClass(/is-active/)

  await page.click('[data-concert-city-filter=""]')
  await expect(page.locator('.playlist-card')).toHaveCount(2)

  await page.fill('#search-input', '\u51ef\u8fea\u62c9\u514b')
  await expect(page.locator('.playlist-title').filter({ hasText: '\u590f\u65e5\u97f3\u4e50\u8282' })).toBeVisible()
  await expect(page.locator('.playlist-card')).toHaveCount(1)

  await page.fill('#search-input', '\u4e0d\u5b58\u5728\u7684\u573a\u9986')
  await expect(page.locator('#wall-empty .empty-copy')).toContainText('\u6362\u4e2a\u827a\u4eba\u3001\u57ce\u5e02\u6216\u573a\u9986\u8bd5\u8bd5')
})

test('concerts empty state explains logged-in account with no matched events', async ({ page }) => {
  await waitForWall(page)
  await page.evaluate(() => {
    window.__mockConcertRequestOptions = []
    window.__mockConcertEventsResult = (options = {}) => {
      window.__mockConcertRequestOptions.push(options)
      return { ok: true, events: [] }
    }
  })

  await page.click('#settings-btn')
  await setCheckbox(page, '#concerts-enabled-toggle', true)
  await closeSettingsPanel(page)

  await expect(page.locator('#tab-concerts')).toBeVisible()
  await page.click('#tab-concerts')

  await expect(page.locator('#wall-empty .empty-title')).toContainText('\u8fd1\u671f\u6ca1\u6709\u5339\u914d\u5230\u76f8\u5173\u6f14\u51fa')
  await expect(page.locator('#wall-empty .empty-copy')).toContainText('\u4f60\u5df2\u767b\u5f55\u7f51\u6613\u4e91')
  await expect(page.locator('#wall-empty .empty-copy')).not.toContainText('\u767b\u5f55\u7f51\u6613\u4e91\u540e')
  await expect.poll(async () => page.evaluate(() => window.__mockConcertRequestOptions?.[0]?.keywords?.length || 0)).toBeGreaterThan(0)
})

test('playback reports listened tracks with NetEase source and listened seconds', async ({ page }) => {
  await waitForWall(page)

  await mockPlayableSongUrl(page, 160)
  await page.evaluate(() => {
    window.__mockRecordTrackPlayCalls = []
  })

  await page.locator('.playlist-card[data-playlist-id="101"] .track-row[data-track-id="101001"]').click()
  await expect.poll(async () => {
    return page.evaluate(() => Number(document.getElementById('audio')?.duration || 0))
  }).toBeGreaterThan(0)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockRecordTrackPlayCalls?.length || 0)
  }).toBe(0)

  await page.evaluate(() => {
    const audio = document.getElementById('audio')
    audio.currentTime = 31
    audio.dispatchEvent(new Event('timeupdate'))
  })

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockRecordTrackPlayCalls?.length || 0)
  }).toBe(1)

  const call = await page.evaluate(() => window.__mockRecordTrackPlayCalls[0])
  expect(call.payload.trackId).toBe(101001)
  expect(call.payload.sourceId).toBe(101)
  expect(call.payload.listenedSeconds).toBeGreaterThanOrEqual(30)
  expect(call.payload.syncCloud).toBe(true)
})

test('pause button responds immediately during playback', async ({ page }) => {
  await waitForWall(page)
  await mockPlayableSongUrl(page, 160)

  await page.locator('.playlist-card[data-playlist-id="101"] .track-row[data-track-id="101001"]').click()
  await expect.poll(async () => {
    return page.evaluate(() => document.getElementById('play-btn')?.dataset.state || '')
  }).toBe('playing')

  const stateAfterClick = await page.evaluate(() => {
    const button = document.getElementById('play-btn')
    button?.click()
    return button?.dataset.state || ''
  })
  expect(stateAfterClick).toBe('paused')
  await expect(page.locator('#play-btn')).toHaveAttribute('data-state', 'paused')
})

test('progress seeking is not overwritten by playback timeupdate', async ({ page }) => {
  await waitForWall(page)
  await mockPlayableSongUrl(page, 160)

  await page.locator('.playlist-card[data-playlist-id="101"] .track-row[data-track-id="101001"]').click()
  await expect.poll(async () => {
    return page.evaluate(() => Number(document.getElementById('audio')?.duration || 0))
  }).toBeGreaterThan(0)

  const valueWhileSeeking = await page.evaluate(() => {
    const audio = document.getElementById('audio')
    const range = document.getElementById('progress-range')
    if (!(audio instanceof HTMLAudioElement) || !(range instanceof HTMLInputElement)) {
      throw new Error('player controls missing')
    }

    audio.currentTime = 20
    audio.dispatchEvent(new Event('timeupdate'))
    range.value = '750'
    range.dispatchEvent(new Event('input', { bubbles: true }))
    audio.currentTime = 21
    audio.dispatchEvent(new Event('timeupdate'))
    return range.value
  })

  expect(valueWhileSeeking).toBe('750')

  const seekResult = await page.evaluate(() => {
    const audio = document.getElementById('audio')
    const range = document.getElementById('progress-range')
    range.dispatchEvent(new Event('change', { bubbles: true }))
    return {
      rangeValue: range.value,
      currentTime: audio.currentTime,
      duration: audio.duration,
    }
  })

  expect(seekResult.rangeValue).toBe('750')
  expect(seekResult.currentTime).toBeGreaterThan(seekResult.duration * 0.72)
})

test('timed out song resolution does not leave playback stuck in resolving state', async ({ page }) => {
  await waitForWall(page)

  await page.evaluate(() => {
    window.__mockSongUrlDelayMs = 150
    window.__mockPlaybackResolveTimeoutMs = 60
  })

  const firstTrack = page.locator('.track-row').first()
  const secondTrack = page.locator('.track-row').nth(1)
  const secondTrackId = await secondTrack.getAttribute('data-track-id')

  await firstTrack.click()
  await expect(page.locator('#player-title')).toContainText('正在解析')
  await expect.poll(async () => {
    const title = (await page.locator('#player-title').textContent()) || ''
    return title.includes('正在解析')
  }).toBe(false)

  await page.evaluate(() => {
    window.__mockSongUrlDelayMs = 0
  })

  await secondTrack.click()
  await expect.poll(async () => {
    return String(await page.evaluate(() => window.__mockLastSongUrlRequest?.songId || ''))
  }).toBe(String(secondTrackId || ''))
  await expect(page.locator('#player-title')).not.toContainText('正在解析')
})

test('a newer track click wins when an earlier Spotify match finishes late', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&spotify=1`)
  await page.evaluate(async () => {
    await refreshSpotifyImportLibrary({ silent: true })
  })
  await page.click('#tab-spotify')
  await mockPlayableSongUrl(page, 160)

  await page.evaluate(() => {
    window.__mockSpotifySearchSequence = 0
    window.__mockSearchSongsResult = (query) => {
      const sequence = ++window.__mockSpotifySearchSequence
      const name = String(query || '').match(/Spotify Mock Mix \d+/)?.[0] || 'Spotify Mock Mix 1'
      const ordinal = Number(name.match(/\d+$/)?.[0] || 1)
      const delayMs = sequence === 1 ? 180 : 20
      return new Promise((resolve) => {
        window.setTimeout(() => resolve({
          ok: true,
          tracks: [{
            id: 900000 + ordinal,
            name,
            artists: ['Mock Artist'],
            album: 'Mock Album',
            durationMs: 180000,
          }],
        }), delayMs)
      })
    }
  })

  const card = page.locator('.playlist-card[data-playlist-id="7001"]')
  const firstTrack = card.locator('.track-row[data-track-id="7001001"]')
  const secondTrack = card.locator('.track-row[data-track-id="7001002"]')
  await firstTrack.click()
  await page.waitForTimeout(10)
  await secondTrack.click()

  await expect(page.locator('#player-title')).toHaveText('Spotify Mock Mix 2')
  await page.waitForTimeout(240)
  await expect(page.locator('#player-title')).toHaveText('Spotify Mock Mix 2')
  await expect.poll(async () => {
    return page.evaluate(() => Number(window.__mockLastSongUrlRequest?.songId || 0))
  }).toBe(900002)
})

test('toast messages do not block track interactions', async ({ page }) => {
  await waitForWall(page)
  await page.evaluate(() => showToast('请求超时，请稍后重试', 'error'))
  await expect(page.locator('#toast-wrap')).toHaveCSS('pointer-events', 'none')
})

test('settings auto-detect a GitHub update and expose the one-click update button', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&appUpdate=available&appUpdateVersion=0.22.0`)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await expect(page.locator('#settings-update-status')).toContainText('v0.22.0')
  await expect(page.locator('#settings-update-install-btn')).toBeVisible()
  await expect(page.locator('#settings-update-install-btn')).toHaveText('一键更新到 v0.22.0')

  await page.click('#settings-update-install-btn')

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockAppUpdateCheckCount || 0)
  }).toBeGreaterThan(0)

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockAppUpdateInstallCount || 0)
  }).toBe(1)
})

test('settings keep a clickable download action when one-click update is unavailable', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&appUpdate=unsupported&appUpdateVersion=0.22.4`)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await expect(page.locator('#settings-update-status')).toContainText('v0.22.4')
  await expect(page.locator('#settings-update-install-btn')).toBeVisible()
  await expect(page.locator('#settings-update-install-btn')).toBeEnabled()
  await expect(page.locator('#settings-update-install-btn')).toHaveText('前往下载 v0.22.4')

  await page.click('#settings-update-install-btn')

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockLastOpenedExternalUrl || '')
  }).toBe('https://example.com/playlist-wall.zip')

  await expect.poll(async () => {
    return page.evaluate(() => window.__mockAppUpdateInstallCount || 0)
  }).toBe(0)
})

test('network auto quality changes do not reload the current track mid-playback', async ({ page }) => {
  await page.addInitScript(() => {
    let lastRequest = null
    let requestCount = 0

    Object.defineProperty(window, '__mockLastSongUrlRequest', {
      configurable: true,
      get() {
        return lastRequest
      },
      set(value) {
        lastRequest = value
        requestCount += 1
        window.__mockSongUrlRequestCount = requestCount
      },
    })

    window.__mockSongUrlRequestCount = 0
  })

  await waitForWall(page)

  await page.locator('.track-row').first().click()
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockSongUrlRequestCount || 0)
  }).toBe(1)

  await page.evaluate(() => {
    function createSilentWavUrl(durationSeconds = 2, sampleRate = 8000) {
      const sampleCount = Math.max(1, Math.round(durationSeconds * sampleRate))
      const dataLength = sampleCount * 2
      const buffer = new ArrayBuffer(44 + dataLength)
      const view = new DataView(buffer)
      const writeString = (offset, value) => {
        for (let index = 0; index < value.length; index += 1) {
          view.setUint8(offset + index, value.charCodeAt(index))
        }
      }

      writeString(0, 'RIFF')
      view.setUint32(4, 36 + dataLength, true)
      writeString(8, 'WAVE')
      writeString(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 2, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      writeString(36, 'data')
      view.setUint32(40, dataLength, true)

      return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
    }

    const audio = document.getElementById('audio')
    audio.src = createSilentWavUrl()
    audio.dispatchEvent(new Event('play'))
    window.__mockConnection = {
      effectiveType: '4g',
      downlink: 10,
      saveData: true,
    }
    window.scheduleAudioQualityRefresh('network')
  })

  await page.waitForTimeout(350)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockSongUrlRequestCount || 0)
  }).toBe(1)
})

test('artist track rows stay stable while hovered', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await waitForWall(page)

  await page.click('#tab-artists')
  const hoverRow = page.locator('.playlist-card').first().locator('.track-row').first()
  await expect(hoverRow).toBeVisible()

  const before = await hoverRow.boundingBox()
  await hoverRow.hover()
  await page.waitForTimeout(160)

  const after = await hoverRow.boundingBox()
  const transform = await hoverRow.evaluate((node) => getComputedStyle(node).transform)

  expect(before).not.toBeNull()
  expect(after).not.toBeNull()
  expect(Math.abs((after?.x || 0) - (before?.x || 0))).toBeLessThanOrEqual(0.5)
  expect(Math.abs((after?.y || 0) - (before?.y || 0))).toBeLessThanOrEqual(0.5)
  expect(transform).toBe('none')
})

test('playlist header can collapse rows and remember the collapsed state after reload', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="101"]')
  const toggle = card.locator('[data-toggle-playlist-collapse="101"]')

  await expect(card.locator('.track-row').first()).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')

  await toggle.click()

  await expect(card).toHaveClass(/is-collapsed/)
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(card.locator('.track-row')).toHaveCount(0)

  await page.reload()
  await page.waitForSelector('.playlist-card[data-playlist-id="101"]')

  const persistedCard = page.locator('.playlist-card[data-playlist-id="101"]')
  const persistedToggle = persistedCard.locator('[data-toggle-playlist-collapse="101"]')
  await expect(persistedCard).toHaveClass(/is-collapsed/)
  await expect(persistedToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(persistedCard.locator('.track-row')).toHaveCount(0)

  await persistedToggle.click()
  await expect(persistedCard).not.toHaveClass(/is-collapsed/)
  await expect(persistedToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(persistedCard.locator('.track-row').first()).toBeVisible()
})

test('player shows the album cover for the current track', async ({ page }) => {
  await waitForWall(page)

  const firstRow = page.locator('.track-row').first()
  await firstRow.click()

  await expect(page.locator('#player-cover')).toBeVisible()
  await expect(page.locator('#player-cover-image')).toHaveAttribute('src', /.+/)
})

test('short artist names do not truncate nearby track titles', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await waitForWall(page)

  const metrics = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.track-row')).slice(0, 4)
    const names = ['nobody answers', 'lightning strikes', 'light prayer', 'You May Crawl']
    const artists = ['winnie', 'winnie', 'winnie', 'School Food Punishment']

    rows.forEach((row, index) => {
      const label = row.querySelector('.track-name-label')
      const meta = row.querySelector('.track-meta')
      if (label && names[index]) {
        label.textContent = names[index]
      }
      if (meta && artists[index]) {
        meta.textContent = artists[index]
      }
    })

    return rows.map((row) => {
      const label = row.querySelector('.track-name-label')
      const meta = row.querySelector('.track-meta')
      return {
        name: label?.textContent || '',
        labelWidth: label?.getBoundingClientRect().width || 0,
        labelScrollWidth: label?.scrollWidth || 0,
        meta: meta?.textContent || '',
      }
    })
  })

  for (const item of metrics.slice(0, 3)) {
    expect(item.meta).toBe('winnie')
    expect(item.labelScrollWidth).toBeLessThanOrEqual(item.labelWidth + 1)
  }
})

test('album cover preview appears after 200ms hover delay', async ({ page }) => {
  await waitForWall(page)

  const hoverRow = page.locator('.track-row').nth(5)
  const rowBox = await hoverRow.boundingBox()
  const hoverX = Math.round(rowBox.x + 24)
  const hoverY = Math.round(rowBox.y + (rowBox.height / 2))

  await page.mouse.move(hoverX, hoverY)
  await page.waitForTimeout(100)
  await expect(page.locator('#album-hover-preview')).toBeHidden()

  await page.waitForTimeout(140)
  await expect(page.locator('#album-hover-preview')).toBeVisible()

  const preview = await page.locator('#album-hover-preview').boundingBox()
  expect(preview.y + preview.height).toBeLessThanOrEqual(rowBox.y + 1)
  expect(preview.x).toBeGreaterThan(rowBox.x + (rowBox.width * 0.3))

  await page.mouse.move(4, 4)
  await expect(page.locator('#album-hover-preview')).toBeHidden()
})

test('theme toggle persists across reload', async ({ page }) => {
  await waitForWall(page)

  await expect(page.locator('body')).toHaveAttribute('data-theme', 'light')
  await page.click('#theme-toggle-btn')
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark')

  const darkBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(darkBackground).toBe('rgb(11, 11, 11)')

  await page.reload()
  await page.waitForSelector('.playlist-card')
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark')

  await page.click('#theme-toggle-btn')
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'light')
})

test('ui scale slider changes column count and persists across reload', async ({ page }) => {
  await waitForWall(page)

  const before = await page.evaluate(() => {
    const card = document.querySelector('.playlist-card')
    const row = document.querySelector('.track-row')
    return {
      columnCount: document.querySelectorAll('.wall-column').length,
      cardWidth: Math.round(card?.getBoundingClientRect().width || 0),
      rowHeight: Math.round(row?.getBoundingClientRect().height || 0),
    }
  })

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)

  await page.locator('#ui-scale-range').evaluate((node) => {
    node.value = '125'
    node.dispatchEvent(new Event('input', { bubbles: true }))
    node.dispatchEvent(new Event('change', { bubbles: true }))
  })

  await expect(page.locator('#ui-scale-value')).toHaveText('125%')
  const after = await page.evaluate(() => {
    const card = document.querySelector('.playlist-card')
    const row = document.querySelector('.track-row')
    return {
      columnCount: document.querySelectorAll('.wall-column').length,
      cardWidth: Math.round(card?.getBoundingClientRect().width || 0),
      rowHeight: Math.round(row?.getBoundingClientRect().height || 0),
    }
  })

  expect(after.columnCount).toBeLessThan(before.columnCount)
  expect(after.cardWidth).toBeGreaterThan(before.cardWidth)
  expect(after.rowHeight).toBeGreaterThan(before.rowHeight)

  await page.reload()
  await page.waitForSelector('.playlist-card')

  const persisted = await page.evaluate(() => {
    const card = document.querySelector('.playlist-card')
    const row = document.querySelector('.track-row')
    return {
      columnCount: document.querySelectorAll('.wall-column').length,
      cardWidth: Math.round(card?.getBoundingClientRect().width || 0),
      rowHeight: Math.round(row?.getBoundingClientRect().height || 0),
    }
  })

  expect(persisted.columnCount).toBe(after.columnCount)
  expect(persisted.cardWidth).toBe(after.cardWidth)
  expect(persisted.rowHeight).toBe(after.rowHeight)

  await page.click('#settings-btn')
  await expect(page.locator('#ui-scale-value')).toHaveText('125%')
})

test('liked playlist display mode can show only uncollected tracks', async ({ page }) => {
  await waitForWall(page)

  const likedCard = page.locator('.playlist-card[data-playlist-id="101"]')
  await expect(likedCard.locator('.track-row[data-track-id="101001"]')).toHaveCount(1)
  await expect(likedCard.locator('.track-row[data-track-id="101002"]')).toHaveCount(1)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await page.selectOption('#liked-playlist-display-mode-select', 'uncollected')
  await closeSettingsPanel(page)

  await expect(likedCard.locator('.track-row[data-track-id="101001"]')).toHaveCount(1)
  await expect(likedCard.locator('.track-row[data-track-id="101002"]')).toHaveCount(0)
})

test('liked playlist can be hidden and setting persists across reload', async ({ page }) => {
  await waitForWall(page)

  await expect(page.locator('.playlist-card[data-playlist-id="101"]')).toHaveCount(1)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await page.selectOption('#liked-playlist-display-mode-select', 'hidden')
  await closeSettingsPanel(page)

  await expect(page.locator('.playlist-card[data-playlist-id="101"]')).toHaveCount(0)

  await page.reload()
  await page.waitForSelector('.playlist-card')

  await expect(page.locator('.playlist-card[data-playlist-id="101"]')).toHaveCount(0)
  await page.click('#settings-btn')
  await expect(page.locator('#liked-playlist-display-mode-select')).toHaveValue('hidden')
})

test('subscribed playlist can be removed and restored from the undo notice', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  const subscribedCard = page.locator('.playlist-card[data-playlist-id="201"]')
  await expect(subscribedCard).toHaveCount(1)

  const removeButton = subscribedCard.locator('[data-remove-subscribed-playlist]')
  await expect(removeButton).toBeVisible()
  await removeButton.click()

  const undoNotice = page.locator('#playlist-undo-layer .playlist-undo-notice')
  await expect(subscribedCard).toHaveCount(0)
  await expect(undoNotice).toBeVisible()
  await expect(undoNotice).toContainText('\u662f\u5426\u64a4\u9500')
  await expect(undoNotice.locator('[data-undo-remove-playlist]')).toBeVisible()
  await expect(undoNotice.locator('[data-close-playlist-undo]')).toBeVisible()

  await undoNotice.locator('[data-undo-remove-playlist]').click()

  await expect(page.locator('#playlist-undo-layer .playlist-undo-notice')).toHaveCount(0)
  await expect(page.locator('.playlist-card[data-playlist-id="201"]')).toHaveCount(1)
})

test('subscribed playlist undo notice auto-dismisses after 20 seconds', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeSetTimeout = window.setTimeout.bind(window)
    window.setTimeout = (handler, timeout = 0, ...args) => {
      return nativeSetTimeout(handler, timeout === 20000 ? 60 : timeout, ...args)
    }
  })

  await waitForWall(page)

  await page.click('#tab-subscribed')
  const subscribedCard = page.locator('.playlist-card[data-playlist-id="201"]')
  await subscribedCard.locator('[data-remove-subscribed-playlist]').click()

  const undoNotice = page.locator('#playlist-undo-layer .playlist-undo-notice')
  await expect(undoNotice).toBeVisible()
  await page.waitForTimeout(120)
  await expect(undoNotice).toHaveCount(0)
})

test('locate jumps to the active track and restores the right tab', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  const targetRow = page.locator('.track-row').last()
  const trackId = await targetRow.getAttribute('data-track-id')
  await targetRow.click()
  await expect(page.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveClass(/is-playing/)

  await page.click('#tab-owned')
  await page.fill('#search-input', 'no-hit-keyword-locate')
  await expect(page.locator('#wall-empty')).toBeVisible()

  await page.click('#locate-current-btn')
  await expect(page.locator('#tab-subscribed')).toHaveClass(/is-active/)
  await expect(page.locator('#search-input')).toHaveValue('')

  const position = await page.evaluate((id) => {
    const container = document.getElementById('wall-scroll')
    const row = document.querySelector(`.track-row[data-track-id="${id}"]`)
    const containerRect = container.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    return {
      top: rowRect.top,
      bottom: rowRect.bottom,
      containerTop: containerRect.top,
      containerBottom: containerRect.bottom,
    }
  }, trackId)

  expect(position.top).toBeGreaterThan(position.containerTop)
  expect(position.bottom).toBeLessThan(position.containerBottom)
})

test('locate jumps to the current recommendation inside its source playlist', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#playlist-recommendations-toggle', true)
  await closeSettingsPanel(page)

  const firstRecommendationSection = page.locator('.playlist-recommendations').first()
  await expect(firstRecommendationSection).toBeVisible()

  const playlistId = await firstRecommendationSection.getAttribute('data-playlist-id')
  const recommendationButton = firstRecommendationSection.locator('.recommendation-play-btn').first()
  const trackId = await recommendationButton.getAttribute('data-track-id')

  await recommendationButton.click()
  await expect(page.locator('#locate-current-btn')).toBeEnabled()

  await page.click('#tab-subscribed')
  await page.fill('#search-input', 'no-hit-keyword-recommend')
  await expect(page.locator('#wall-empty')).toBeVisible()

  await page.click('#locate-current-btn')
  await expect(page.locator('#tab-owned')).toHaveClass(/is-active/)
  await expect(page.locator('#search-input')).toHaveValue('')

  const targetButton = page.locator(`.recommendation-play-btn[data-playlist-id="${playlistId}"][data-track-id="${trackId}"]`)
  await expect(targetButton).toBeVisible()
  await expect(targetButton).toHaveClass(/is-playing/)

  const position = await page.evaluate(({ currentPlaylistId, currentTrackId }) => {
    const container = document.getElementById('wall-scroll')
    const row = document.querySelector(`.recommendation-play-btn[data-playlist-id="${currentPlaylistId}"][data-track-id="${currentTrackId}"]`)
    const containerRect = container.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    return {
      top: rowRect.top,
      bottom: rowRect.bottom,
      containerTop: containerRect.top,
      containerBottom: containerRect.bottom,
    }
  }, { currentPlaylistId: playlistId, currentTrackId: trackId })

  expect(position.top).toBeGreaterThan(position.containerTop)
  expect(position.bottom).toBeLessThan(position.containerBottom)
})

test('progressive hydration opens the wall before tracks finish expanding', async ({ page }) => {
  await page.goto(PROGRESSIVE_PAGE_URL)
  await expect(page.locator('#app')).toBeVisible()
  await expect(page.locator('#loading')).toHaveClass(/hidden/)
  await expect(page.locator('.playlist-placeholder')).toContainText('\u6b63\u5728\u7ee7\u7eed\u5c55\u5f00')
  await expect(page.locator('.wall-column')).toHaveCount(7)

  await expect(page.locator('.playlist-placeholder')).toHaveCount(0)
  await expect(page.locator('.playlist-card[data-playlist-id="101"]')).toHaveCount(1)

  const hydratedRows = await page.locator('.playlist-card[data-playlist-id="101"] .track-row').count()
  expect(hydratedRows).toBeGreaterThan(40)
})

test('recommended tracks can be added into a playlist', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#playlist-recommendations-toggle', true)
  await closeSettingsPanel(page)

  const firstRecommendationSection = page.locator('.playlist-recommendations').first()
  await expect(firstRecommendationSection).toBeVisible()

  const playlistId = await firstRecommendationSection.getAttribute('data-playlist-id')
  const recommendationSection = page.locator(`.playlist-recommendations[data-playlist-id="${playlistId}"]`)
  await expect(recommendationSection.locator('.recommendation-add-btn').first()).toBeVisible()
  await expect(recommendationSection.locator('.recommendation-play-btn').first()).toBeVisible()

  const beforeTrackIds = await recommendationSection.locator('.recommendation-play-btn').evaluateAll((nodes) => {
    return nodes.map((node) => node.getAttribute('data-track-id')).filter(Boolean)
  })
  const addedTrackId = beforeTrackIds[0]

  await recommendationSection.locator('.recommendation-play-btn').first().click()
  await expect(page.locator('#player-title')).toContainText('\u63a8\u8350')
  await expect(page.locator('#player-cover')).toBeVisible()
  await expect(page.locator('#player-cover-image')).toHaveAttribute('src', /.+/)

  const targetCard = page.locator(`.playlist-card[data-playlist-id="${playlistId}"]`)
  const metaBefore = await targetCard.locator('.playlist-meta').textContent()
  const countBefore = Number((metaBefore || '0').match(/\d+/)?.[0] || 0)

  await recommendationSection.locator('.recommendation-add-btn').first().click()
  await expect.poll(async () => {
    const metaText = await targetCard.locator('.playlist-meta').textContent()
    return Number((metaText || '0').match(/\d+/)?.[0] || 0)
  }).toBe(countBefore + 1)

  await expect(recommendationSection.locator(`.recommendation-play-btn[data-track-id="${addedTrackId}"]`)).toHaveCount(0)
  await expect.poll(async () => recommendationSection.locator('.recommendation-play-btn').count()).toBe(beforeTrackIds.length)

  const afterTrackIds = await recommendationSection.locator('.recommendation-play-btn').evaluateAll((nodes) => {
    return nodes.map((node) => node.getAttribute('data-track-id')).filter(Boolean)
  })
  expect(afterTrackIds).not.toContain(addedTrackId)
  expect(afterTrackIds.some((trackId) => !beforeTrackIds.includes(trackId))).toBeTruthy()
})

test('liked playlist context menu pins already-added targets to the top without removing source track', async ({ page }) => {
  await waitForWall(page)

  const likedCard = page.locator('.playlist-card[data-playlist-id="101"]')
  const overlapRow = likedCard.locator('.track-row[data-track-id="101002"]')
  const trackId = await overlapRow.getAttribute('data-track-id')

  await overlapRow.click({ button: 'right' })
  const moveTrigger = page.locator('#context-menu .context-menu-item--submenu-trigger')
  await expect(moveTrigger).toBeVisible()

  const triggerBox = await moveTrigger.boundingBox()
  await moveTrigger.click()

  const submenu = page.locator('#context-menu .context-menu-submenu')
  await expect(submenu).toBeVisible()
  const submenuBox = await submenu.boundingBox()
  expect(submenuBox.x).toBeGreaterThan(triggerBox.x + triggerBox.width - 8)

  const transferButtons = submenu.locator('[data-context-action="transfer-track"]')
  await expect(transferButtons).toHaveCount(2)

  const alreadyAddedButton = transferButtons.first()
  const moveButton = transferButtons.nth(1)
  await expect(alreadyAddedButton).toBeDisabled()
  await expect(alreadyAddedButton).toHaveAttribute('data-target-playlist-id', '102')
  await expect(moveButton).toBeEnabled()

  const targetPlaylistId = await moveButton.getAttribute('data-target-playlist-id')
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  const targetMetaBefore = await targetCard.locator('.playlist-meta').textContent()
  const targetCountBefore = Number((targetMetaBefore || '0').match(/\d+/)?.[0] || 0)

  await moveButton.click()
  await expect(likedCard.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveCount(1)
  await expect(targetCard.locator('.playlist-meta')).toContainText(String(targetCountBefore + 1))
})

test('context menu stays near the clicked track while submenu reflows inside a narrow viewport', async ({ page }) => {
  const viewport = { width: 520, height: 650 }
  await page.setViewportSize(viewport)
  await waitForWall(page, HUGE_PAGE_URL)

  const row = page.locator('.playlist-card[data-playlist-id="1011"] .track-row[data-track-id="1011009"]')
  const rowBox = await row.boundingBox()
  if (!rowBox) {
    throw new Error('expected the target row to be visible')
  }

  const clickX = Math.round(rowBox.x + Math.min(24, Math.max(10, rowBox.width / 2)))
  const clickY = Math.round(rowBox.y + (rowBox.height / 2))
  await page.mouse.click(clickX, clickY, { button: 'right' })

  const menu = page.locator('#context-menu')
  await expect(menu).toBeVisible()
  const menuBox = await menu.boundingBox()
  if (!menuBox) {
    throw new Error('expected the context menu to be visible')
  }
  expect(Math.abs(menuBox.x - clickX)).toBeLessThanOrEqual(2)
  expect(Math.abs(menuBox.y - clickY)).toBeLessThanOrEqual(2)
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width)
  expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(viewport.height)

  const moveTrigger = menu.locator('.context-menu-item--submenu-trigger')
  await moveTrigger.click()

  const submenu = menu.locator('.context-menu-submenu')
  await expect(submenu).toBeVisible()
  const submenuBox = await submenu.boundingBox()
  if (!submenuBox) {
    throw new Error('expected the submenu to be visible')
  }
  expect(submenuBox.x).toBeGreaterThanOrEqual(8)
  expect(submenuBox.y).toBeGreaterThanOrEqual(8)
  expect(submenuBox.x + submenuBox.width).toBeLessThanOrEqual(viewport.width)
  expect(submenuBox.y + submenuBox.height).toBeLessThanOrEqual(viewport.height)
})

test('later context submenus keep their own alignment when a tall first submenu reflows', async ({ page }) => {
  const viewport = { width: 520, height: 540 }
  await page.setViewportSize(viewport)
  await waitForWall(page)

  await page.evaluate(() => {
    const sourcePlaylist = state.playlists.find((playlist) => Number(playlist?.id || 0) === 102)
    const sourceTrack = sourcePlaylist?.tracks?.find((track) => Number(track?.id || 0) === 102005)
    if (!sourcePlaylist || !sourceTrack) {
      throw new Error('expected the source track to exist')
    }

    sourceTrack.artistEntries = [
      { id: 501, name: 'Enkei' },
      { id: 502, name: 'Kornel' },
      { id: 503, name: '68+1' },
    ]
    sourceTrack.artists = sourceTrack.artistEntries.map((artist) => artist.name)

    const extraPlaylists = Array.from({ length: 16 }, (_, index) =>
      buildMockPlaylist(400 + index, `额外歌单 ${index + 1}`, 8, 1, false)
    )
    setPlaylists([...state.playlists, ...extraPlaylists])
    applyFilters({ syncAll: true })

    const row = document.querySelector('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102005"]')
    if (!(row instanceof HTMLElement)) {
      throw new Error('expected the row to stay rendered')
    }

    const context = resolveTrackContextMenuState(row)
    if (!context) {
      throw new Error('expected a context menu state for the row')
    }

    renderRuntime.contextMenuTrack = context
    openContextMenu(140, 360)
  })

  const menu = page.locator('#context-menu')
  await expect(menu).toBeVisible()

  const triggers = menu.locator('.context-menu-item--submenu-trigger')
  await expect(triggers).toHaveCount(3)

  const artistTrigger = triggers.nth(2)
  const artistTriggerBox = await artistTrigger.boundingBox()
  if (!artistTriggerBox) {
    throw new Error('expected the artist trigger to be visible')
  }

  const triggerCenterY = Math.round(artistTriggerBox.y + (artistTriggerBox.height / 2))
  await page.mouse.move(
    Math.round(artistTriggerBox.x + artistTriggerBox.width - 12),
    triggerCenterY,
    { steps: 6 }
  )

  const artistSubmenu = menu.locator('.context-menu-submenu').nth(2)
  await expect(artistSubmenu).toBeVisible()
  await expect(artistSubmenu.locator('[data-context-action="go-to-artist-playlist"]')).toHaveCount(3)

  const artistSubmenuBox = await artistSubmenu.boundingBox()
  if (!artistSubmenuBox) {
    throw new Error('expected the artist submenu to be visible')
  }

  expect(artistSubmenuBox.y).toBeLessThanOrEqual(triggerCenterY)
  expect(artistSubmenuBox.y + artistSubmenuBox.height).toBeGreaterThanOrEqual(triggerCenterY)
  expect(artistSubmenuBox.y).toBeGreaterThanOrEqual(8)
  expect(artistSubmenuBox.y + artistSubmenuBox.height).toBeLessThanOrEqual(viewport.height)

  await page.mouse.move(
    Math.round(artistSubmenuBox.x + 20),
    triggerCenterY,
    { steps: 12 }
  )
  await expect(artistSubmenu).toBeVisible()
  await expect(artistSubmenu.locator('[data-context-action="go-to-artist-playlist"]')).toHaveCount(3)
})

test('subscribed tracks can be added to an owned playlist via context menu', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  const subscribedCard = page.locator('.playlist-card[data-playlist-id="201"]')
  const firstRow = subscribedCard.locator('.track-row').first()
  const trackId = await firstRow.getAttribute('data-track-id')
  const trackName = await firstRow.locator('.track-name-label').textContent()

  await firstRow.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await expect(page.locator('#context-remove-track-btn')).toHaveCount(0)

  const moveTrigger = page.locator('#context-menu .context-menu-item--submenu-trigger')
  await moveTrigger.click()

  const submenu = page.locator('#context-menu .context-menu-submenu')
  const addButton = submenu.locator('[data-context-action="transfer-track"]:not([disabled])').first()
  await expect(addButton).toBeVisible()

  const targetPlaylistId = await addButton.getAttribute('data-target-playlist-id')
  await addButton.click()

  await page.click('#tab-owned')
  await page.fill('#search-input', trackName || '')
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  await expect(targetCard.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveCount(1)
})

test('explore tracks can be added to an owned playlist via context menu', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-explore')
  const exploreCard = page.locator('.playlist-card').first()
  const firstRow = exploreCard.locator('.track-row').first()
  const trackId = await firstRow.getAttribute('data-track-id')
  const trackName = await firstRow.locator('.track-name-label').textContent()

  await firstRow.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await expect(page.locator('#context-remove-track-btn')).toHaveCount(0)

  const moveTrigger = page.locator('#context-menu .context-menu-item--submenu-trigger')
  await moveTrigger.click()

  const submenu = page.locator('#context-menu .context-menu-submenu')
  const addButton = submenu.locator('[data-context-action="transfer-track"]:not([disabled])').first()
  await expect(addButton).toBeVisible()

  const targetPlaylistId = await addButton.getAttribute('data-target-playlist-id')
  await addButton.click()

  await page.click('#tab-owned')
  await page.fill('#search-input', trackName || '')
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  await expect(targetCard.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveCount(1)
})

test('recommended tracks support the context menu add flow', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#playlist-recommendations-toggle', true)
  await closeSettingsPanel(page)

  const recommendationSection = page.locator('.playlist-recommendations').first()
  await expect(recommendationSection).toBeVisible()

  const recommendationRow = recommendationSection.locator('.recommendation-row').first()
  const trackId = await recommendationRow.getAttribute('data-track-id')
  const trackLabel = await recommendationRow.locator('.recommendation-text').textContent()
  const trackName = (trackLabel || '').split('/')[0].trim()

  await recommendationRow.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  const targetPlaylistId = await page.evaluate(() => {
    const menu = document.getElementById('context-menu')
    if (!menu || menu.classList.contains('hidden')) {
      throw new Error('context menu is not open')
    }
    if (menu.querySelector('#context-remove-track-btn')) {
      throw new Error('recommendation context menu should not show remove action')
    }
    const button = menu.querySelector('[data-context-action="transfer-track"]:not([disabled])')
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('missing transfer target in recommendation context menu')
    }

    const playlistId = Number(button.dataset.targetPlaylistId || 0)
    if (playlistId <= 0) {
      throw new Error('invalid recommendation target playlist id')
    }

    button.click()
    return playlistId
  })
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  await page.fill('#search-input', trackName)
  await expect(targetCard.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveCount(1)
})

test('tracks support ctrl multi-select and shift range select', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const row1 = card.locator('.track-row[data-track-id="102001"]')
  const row2 = card.locator('.track-row[data-track-id="102002"]')
  const row3 = card.locator('.track-row[data-track-id="102003"]')

  await row1.click({ modifiers: ['Control'] })
  await row3.click({ modifiers: ['Control'] })
  await expect(card.locator('.track-row.is-selected')).toHaveCount(2)
  await expect(row1).toHaveClass(/is-selected/)
  await expect(row3).toHaveClass(/is-selected/)

  await page.keyboard.press('Escape')
  await expect(card.locator('.track-row.is-selected')).toHaveCount(0)

  await row1.click({ modifiers: ['Control'] })
  await row3.click({ modifiers: ['Shift'] })
  await expect(card.locator('.track-row.is-selected')).toHaveCount(3)
  await expect(row1).toHaveClass(/is-selected/)
  await expect(row2).toHaveClass(/is-selected/)
  await expect(row3).toHaveClass(/is-selected/)

  await page.keyboard.press('Escape')
  await expect(card.locator('.track-row.is-selected')).toHaveCount(0)

  await row1.click()
  await expect(card.locator('.track-row.is-selected')).toHaveCount(0)

  await row3.click({ modifiers: ['Shift'] })
  await expect(card.locator('.track-row.is-selected')).toHaveCount(3)
  await expect(row1).toHaveClass(/is-selected/)
  await expect(row2).toHaveClass(/is-selected/)
  await expect(row3).toHaveClass(/is-selected/)
})

test('owned tracks can be removed via context menu', async ({ page }) => {
  await waitForWall(page)

  const firstOwnedCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const firstRow = firstOwnedCard.locator('.track-row').first()
  const trackId = await firstRow.getAttribute('data-track-id')

  await firstRow.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await page.click('#context-remove-track-btn')

  await expect(page.locator('#context-menu')).toBeHidden()
  await expect(page.locator(`.track-row[data-track-id="${trackId}"]`)).toHaveCount(0)
})

test('owned tracks can be pinned to the top via context menu', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const row = card.locator('.track-row[data-track-id="102003"]')

  await row.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await expect(page.locator('#context-pin-track-btn')).toBeVisible()
  await page.click('#context-pin-track-btn')

  await expect(page.locator('#context-menu')).toBeHidden()
  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 3).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102003', '102001', '102002'])
})

test('selected owned tracks can be removed together via context menu', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const row1 = card.locator('.track-row[data-track-id="102001"]')
  const row2 = card.locator('.track-row[data-track-id="102002"]')

  await row1.click({ modifiers: ['Control'] })
  await row2.click({ modifiers: ['Control'] })
  await expect(card.locator('.track-row.is-selected')).toHaveCount(2)

  await row2.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await page.evaluate(() => {
    const button = document.getElementById('context-remove-track-btn')
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('missing remove button for selected owned tracks')
    }
    button.click()
  })

  await expect(card.locator('.track-row[data-track-id="102001"]')).toHaveCount(0)
  await expect(card.locator('.track-row[data-track-id="102002"]')).toHaveCount(0)
  await expect(card.locator('.track-row.is-selected')).toHaveCount(0)
})

test('selected subscribed tracks can be added together via context menu', async ({ page }) => {
  await waitForWall(page)

  await page.click('#tab-subscribed')
  const subscribedCard = page.locator('.playlist-card[data-playlist-id="201"]')
  const row1 = subscribedCard.locator('.track-row[data-track-id="201001"]')
  const row2 = subscribedCard.locator('.track-row[data-track-id="201002"]')
  const trackName1 = await row1.locator('.track-name-label').textContent()
  const trackName2 = await row2.locator('.track-name-label').textContent()

  await row1.click({ modifiers: ['Control'] })
  await row2.click({ modifiers: ['Control'] })
  await expect(subscribedCard.locator('.track-row.is-selected')).toHaveCount(2)

  await row2.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  const targetPlaylistId = await page.evaluate(() => {
    const menu = document.getElementById('context-menu')
    if (!menu || menu.classList.contains('hidden')) {
      throw new Error('context menu is not open')
    }

    const button = menu.querySelector('[data-context-action="transfer-track"]:not([disabled])')
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('missing transfer target for selected subscribed tracks')
    }

    const playlistId = Number(button.dataset.targetPlaylistId || 0)
    if (playlistId <= 0) {
      throw new Error('invalid transfer target playlist id')
    }

    button.click()
    return playlistId
  })

  await page.click('#tab-owned')
  const targetCard = page.locator(`.playlist-card[data-playlist-id="${targetPlaylistId}"]`)
  await page.fill('#search-input', trackName1 || '')
  await expect(targetCard.locator('.track-row[data-track-id="201001"]')).toHaveCount(1)
  await page.fill('#search-input', trackName2 || '')
  await expect(targetCard.locator('.track-row[data-track-id="201002"]')).toHaveCount(1)
})

test('selected owned tracks move together via context menu', async ({ page }) => {
  await waitForWall(page)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')
  const row1 = sourceCard.locator('.track-row[data-track-id="102001"]')
  const row2 = sourceCard.locator('.track-row[data-track-id="102002"]')

  await row1.click({ modifiers: ['Control'] })
  await row2.click({ modifiers: ['Control'] })
  await expect(sourceCard.locator('.track-row.is-selected')).toHaveCount(2)

  await row2.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()
  await page.locator('#context-menu .context-menu-item--submenu-trigger').first().click()
  const targetButton = page.locator(
    '#context-menu [data-context-action="transfer-track"][data-target-playlist-id="103"]'
  )
  await targetButton.click()

  await expect(sourceCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(0)
  await expect(sourceCard.locator('.track-row[data-track-id="102002"]')).toHaveCount(0)
  await expect(targetCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(1)
  await expect(targetCard.locator('.track-row[data-track-id="102002"]')).toHaveCount(1)
  await expect.poll(async () => page.evaluate(() => {
    const payloads = window.__mockTrackMovePayloads || []
    return payloads.at(-1)?.trackIds || []
  })).toEqual([102001, 102002])
})

test('context menu transfers place tracks below matching artists in the target playlist', async ({ page }) => {
  await waitForWall(page)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')
  const row = sourceCard.locator('.track-row[data-track-id="102002"]')

  await row.click({ button: 'right' })
  await expect(page.locator('#context-menu')).toBeVisible()

  const moveTrigger = page.locator('#context-menu .context-menu-item--submenu-trigger')
  await moveTrigger.click()

  const targetButton = page.locator(
    '#context-menu .context-menu-submenu [data-context-action="transfer-track"][data-target-playlist-id="103"]'
  )
  await expect(targetButton).toBeVisible()
  await targetButton.click()

  await expect.poll(async () => {
    return targetCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(-4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['103026', '103027', '102002', '103028'])

  await expect(sourceCard.locator('.track-row[data-track-id="102002"]')).toHaveCount(0)
})

test('tracks can be drag-sorted within the same playlist', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const beforeIds = await card.locator('.track-row').evaluateAll((nodes) => {
    return nodes.slice(0, 4).map((node) => node.getAttribute('data-track-id'))
  })

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102003"]',
    'after'
  )

  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual([beforeIds[1], beforeIds[2], beforeIds[0], beforeIds[3]])
})

test('selected tracks drag together within the same playlist', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const row1 = card.locator('.track-row[data-track-id="102001"]')
  const row3 = card.locator('.track-row[data-track-id="102003"]')
  await row1.click({ modifiers: ['Control'] })
  await row3.click({ modifiers: ['Control'] })
  await expect(card.locator('.track-row.is-selected')).toHaveCount(2)

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102003"]',
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102004"]',
    'after'
  )

  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102002', '102004', '102001', '102003'])
})

test('tracks can be dragged into another playlist at a chosen position', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&trackMoveDelay=500`)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')
  const sourceMetaBefore = await sourceCard.locator('.playlist-meta').textContent()
  const targetMetaBefore = await targetCard.locator('.playlist-meta').textContent()
  const sourceCountBefore = Number((sourceMetaBefore || '0').match(/\d+/)?.[0] || 0)
  const targetCountBefore = Number((targetMetaBefore || '0').match(/\d+/)?.[0] || 0)

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103002"]',
    'before'
  )

  await expect.poll(async () => {
    return targetCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(-5).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['103025', '103026', '102001', '103027', '103028'])

  await expect.poll(async () => {
    return sourceCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 3).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102002', '102003', '102004'])

  await expect(sourceCard.locator('.playlist-meta')).toContainText(String(sourceCountBefore - 1))
  await expect(targetCard.locator('.playlist-meta')).toContainText(String(targetCountBefore + 1))
})

test('moving the currently playing track to another playlist keeps playback alive', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&trackMoveDelay=80`)
  await mockPlayableSongUrl(page, 160)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')

  await sourceCard.locator('.track-row[data-track-id="102001"]').click()
  await expect.poll(async () => {
    return page.evaluate(() => document.getElementById('play-btn')?.dataset.state || '')
  }).toBe('playing')

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103002"]',
    'before'
  )

  await expect(targetCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(1)
  await expect(sourceCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(0)
  await expect(page.locator('#play-btn')).toHaveAttribute('data-state', 'playing')

  await expect.poll(async () => {
    return page.evaluate(() => {
      const audio = document.getElementById('audio')
      return {
        paused: audio?.paused,
        hasSrc: Boolean(audio?.getAttribute('src') || audio?.src),
      }
    })
  }).toEqual({
    paused: false,
    hasSrc: true,
  })
  await expect(targetCard).toHaveClass(/is-current/)
  await expect(sourceCard).not.toHaveClass(/is-current/)
  await expect(targetCard.locator('.track-row[data-track-id="102001"]')).toHaveClass(/is-playing/)
})

test('track drag move applies immediately before async commit finishes', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&trackMoveDelay=800`)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103002"]',
    'before'
  )

  await expect(targetCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(1)
  await expect(sourceCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(0)
})

test('failed track drag move rolls back without undoing later moves', async ({ page }) => {
  await waitForWall(page, `${PAGE_URL}&trackMoveDelay=80`)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')

  await page.evaluate(() => {
    window.__mockFailNextTrackMove = true
  })

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103002"]',
    'before'
  )
  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102002"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103003"]',
    'before'
  )

  await expect.poll(async () => {
    return sourceCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 3).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102001', '102003', '102004'])
  await expect(targetCard.locator('.track-row[data-track-id="102001"]')).toHaveCount(0)
  await expect(targetCard.locator('.track-row[data-track-id="102002"]')).toHaveCount(1)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockTrackMovePayloads?.length || 0)
  }).toBe(2)
  await expect.poll(async () => {
    return page.evaluate(() => window.__mockTrackMovePayloads?.[1]?.sourceTrackIds?.slice(0, 3) || [])
  }).toEqual(['102001', '102003', '102004'].map(Number))
  await expect(page.locator('#toast-wrap .toast.error')).toContainText('移动到歌单失败')
})

test('tracks dropped on another playlist card land below matching artists', async ({ page }) => {
  await waitForWall(page)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102002"]',
    '.playlist-card[data-playlist-id="103"]',
    'after'
  )

  await expect.poll(async () => {
    return targetCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(-4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['103026', '103027', '102002', '103028'])

  await expect(sourceCard.locator('.track-row[data-track-id="102002"]')).toHaveCount(0)
})

test('selected tracks drag together into another playlist', async ({ page }) => {
  await waitForWall(page)

  const sourceCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="103"]')
  const row1 = sourceCard.locator('.track-row[data-track-id="102001"]')
  const row2 = sourceCard.locator('.track-row[data-track-id="102002"]')
  const sourceMetaBefore = await sourceCard.locator('.playlist-meta').textContent()
  const targetMetaBefore = await targetCard.locator('.playlist-meta').textContent()
  const sourceCountBefore = Number((sourceMetaBefore || '0').match(/\d+/)?.[0] || 0)
  const targetCountBefore = Number((targetMetaBefore || '0').match(/\d+/)?.[0] || 0)

  await row1.click({ modifiers: ['Control'] })
  await row2.click({ modifiers: ['Control'] })
  await expect(sourceCard.locator('.track-row.is-selected')).toHaveCount(2)

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102002"]',
    '.playlist-card[data-playlist-id="103"] .track-row[data-track-id="103002"]',
    'before'
  )

  await expect.poll(async () => {
    return targetCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(-5).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['103026', '103027', '102001', '102002', '103028'])

  await expect.poll(async () => {
    return sourceCard.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 3).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102003', '102004', '102005'])

  await expect(sourceCard.locator('.playlist-meta')).toContainText(String(sourceCountBefore - 2))
  await expect(targetCard.locator('.playlist-meta')).toContainText(String(targetCountBefore + 2))
})

test('dragging from liked playlist copies the track instead of removing it', async ({ page }) => {
  await waitForWall(page)

  const likedCard = page.locator('.playlist-card[data-playlist-id="101"]')
  const targetCard = page.locator('.playlist-card[data-playlist-id="102"]')
  const likedMetaBefore = await likedCard.locator('.playlist-meta').textContent()
  const targetMetaBefore = await targetCard.locator('.playlist-meta').textContent()
  const likedCountBefore = Number((likedMetaBefore || '0').match(/\d+/)?.[0] || 0)
  const targetCountBefore = Number((targetMetaBefore || '0').match(/\d+/)?.[0] || 0)

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="101"] .track-row[data-track-id="101001"]',
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102002"]',
    'before'
  )

  await expect(likedCard.locator('.track-row[data-track-id="101001"]')).toHaveCount(1)
  await expect(targetCard.locator('.track-row[data-track-id="101001"]')).toHaveCount(1)
  await expect(likedCard.locator('.playlist-meta')).toContainText(String(likedCountBefore))
  await expect(targetCard.locator('.playlist-meta')).toContainText(String(targetCountBefore + 1))
})

test('drag state clears even when dragend only fires on the source row', async ({ page }) => {
  await waitForWall(page)

  const sourceSelector = '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]'

  await page.evaluate((selector) => {
    const source = document.querySelector(selector)
    if (!source) {
      throw new Error(`drag source missing: ${selector}`)
    }

    const dragSource = source.querySelector('[data-drag-track]') || source
    const rect = dragSource.getBoundingClientRect()
    const clientX = Math.round(rect.left + Math.min(24, Math.max(10, rect.width / 2)))
    const clientY = Math.round(rect.top + (rect.height / 2))
    const dataTransfer = new DataTransfer()

    dragSource.dispatchEvent(new DragEvent('dragstart', {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
    dragSource.dispatchEvent(new DragEvent('dragend', {
      bubbles: false,
      cancelable: true,
      clientX,
      clientY,
      dataTransfer,
    }))
  }, sourceSelector)

  await expect(page.locator(`${sourceSelector}.is-dragging`)).toHaveCount(0)

  await dragTrack(
    page,
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]',
    '.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102003"]',
    'after'
  )

  await expect.poll(async () => {
    return page.locator('.playlist-card[data-playlist-id="102"] .track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 3).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102002', '102003', '102001'])
})

test('native pointer drag can be repeated after drop', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const source1 = card.locator('.track-row[data-track-id="102001"] .track-drag-handle')
  const target1 = card.locator('.track-row[data-track-id="102003"]')
  await source1.dragTo(target1)

  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102002', '102003', '102001', '102004'])

  const source2 = card.locator('.track-row[data-track-id="102002"] .track-drag-handle')
  const target2 = card.locator('.track-row[data-track-id="102004"]')
  await source2.dragTo(target2)

  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((nodes) => {
      return nodes.slice(0, 4).map((node) => node.getAttribute('data-track-id'))
    })
  }).toEqual(['102003', '102001', '102004', '102002'])

  await expect(card.locator('.track-row.is-dragging')).toHaveCount(0)
})

test('clicking an owned track keeps the normal pointer cursor', async ({ page }) => {
  await waitForWall(page)

  const row = page.locator('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]')
  await row.hover()
  await expect.poll(async () => {
    return row.evaluate((node) => getComputedStyle(node).cursor)
  }).toBe('pointer')

  await row.click()

  await expect(row).not.toHaveClass(/is-dragging/)
  await expect.poll(async () => {
    return row.evaluate((node) => getComputedStyle(node).cursor)
  }).toBe('pointer')
})

test('tracks can be pointer-dragged from the full row', async ({ page }) => {
  await waitForWall(page)

  const card = page.locator('.playlist-card[data-playlist-id="102"]')
  const source = card.locator('.track-row[data-track-id="102001"]')
  const target = card.locator('.track-row[data-track-id="102003"]')
  const sourceBox = await source.boundingBox()
  const targetBox = await target.boundingBox()
  if (!sourceBox || !targetBox) {
    throw new Error('track pointer drag rows are not visible')
  }

  await page.mouse.move(sourceBox.x + 36, sourceBox.y + (sourceBox.height / 2))
  await page.mouse.down()
  await page.mouse.move(sourceBox.x + 48, sourceBox.y + (sourceBox.height / 2), { steps: 2 })
  await page.mouse.move(targetBox.x + 36, targetBox.y + targetBox.height - 2, { steps: 6 })
  await page.mouse.up()

  await expect.poll(async () => {
    return card.locator('.track-row').evaluateAll((rows) => rows.slice(0, 4).map((row) => row.getAttribute('data-track-id')))
  }).toEqual(['102002', '102003', '102001', '102004'])
})

test('small pointer movement on a track still switches playback instead of starting a drag', async ({ page }) => {
  await waitForWall(page)
  await mockPlayableSongUrl(page, 160)

  const row = page.locator('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102002"]')
  await expect(row).toHaveAttribute('draggable', 'false')
  await expect(row).toHaveAttribute('data-track-sortable', 'true')
  await expect(row.locator('.track-drag-handle')).toHaveAttribute('draggable', 'true')

  const box = await row.boundingBox()
  if (!box) {
    throw new Error('track row is not visible')
  }

  const x = Math.round(box.x + Math.max(16, box.width * 0.35))
  const y = Math.round(box.y + (box.height / 2))
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 6, y, { steps: 2 })
  await page.mouse.up()

  await expect.poll(async () => {
    return String(await page.evaluate(() => window.__mockLastSongUrlRequest?.songId || ''))
  }).toBe('102002')
})

test('compact single-line labels keep enough line height for descenders', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await page.locator('#ui-scale-range').evaluate((node) => {
    node.value = '125'
    node.dispatchEvent(new Event('input', { bubbles: true }))
    node.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await setCheckbox(page, '#playlist-recommendations-toggle', true)
  await closeSettingsPanel(page)

  await expect(page.locator('.playlist-recommendations').first()).toBeVisible()
  await expect(page.locator('.playlist-recommendations .recommendation-text').first()).toBeVisible()

  const metrics = await page.evaluate(() => {
    const readMetrics = (selector) => {
      const node = document.querySelector(selector)
      if (!(node instanceof HTMLElement)) {
        throw new Error(`missing node: ${selector}`)
      }
      const style = getComputedStyle(node)
      return {
        selector,
        fontSize: parseFloat(style.fontSize),
        lineHeight: parseFloat(style.lineHeight),
      }
    }

    return [
      readMetrics('.playlist-card[data-playlist-id="102"] .playlist-title'),
      readMetrics('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"] .track-name'),
      readMetrics('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"] .track-meta'),
      readMetrics('.playlist-recommendations .recommendation-text'),
    ]
  })

  for (const metric of metrics) {
    expect(metric.lineHeight, `${metric.selector} should leave room for descenders`).toBeGreaterThan(metric.fontSize * 1.1)
  }
})

test('wall can reach the bottom after recommendations expand', async ({ page }) => {
  await waitForWall(page, HUGE_PAGE_URL)

  await page.click('#settings-btn')
  await setCheckbox(page, '#playlist-recommendations-toggle', true)
  await closeSettingsPanel(page)

  await page.locator('#wall-scroll').evaluate((node) => {
    node.scrollTop = node.scrollHeight
  })
  await page.waitForTimeout(500)

  const overflow = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.playlist-card')).reduce((maxOverflow, card) => {
      const parent = card.parentElement
      if (!parent) {
        return maxOverflow
      }
      const overflowPx = Math.max(0, (card.offsetTop + card.offsetHeight) - parent.offsetHeight)
      return Math.max(maxOverflow, overflowPx)
    }, 0)
  })

  expect(overflow).toBeLessThanOrEqual(1)
})

test('huge datasets keep one card per playlist and bound row DOM size', async ({ page }) => {
  await page.goto(HUGE_PAGE_URL)
  await page.waitForSelector('.playlist-card')

  const stats = await page.evaluate(() => window.__mockStats)
  expect(stats.trackCount).toBeGreaterThan(7000)

  const initialRows = await page.locator('.track-row').count()
  expect(initialRows).toBeLessThan(1000)

  const initialPlaylistIds = await page.locator('.playlist-card').evaluateAll((nodes) => {
    return nodes.map((node) => node.getAttribute('data-playlist-id'))
  })
  expect(new Set(initialPlaylistIds).size).toBe(initialPlaylistIds.length)

  await page.locator('#wall-scroll').evaluate((node) => {
    node.scrollTop = Math.round((node.scrollHeight - node.clientHeight) * 0.5)
  })
  await page.waitForTimeout(300)

  const midRows = await page.locator('.track-row').count()
  expect(midRows).toBeLessThan(1000)

  const midPlaylistIds = await page.locator('.playlist-card').evaluateAll((nodes) => {
    return nodes.map((node) => node.getAttribute('data-playlist-id'))
  })
  expect(new Set(midPlaylistIds).size).toBe(midPlaylistIds.length)
})





test('settings show configurable cache directory outside updater-covered app folder', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await expect(page.locator('#settings-cache-directory-value')).toContainText('Playlist Wall Cache')
  await expect(page.locator('#settings-cache-directory-status')).toContainText('default')

  await page.click('#settings-cache-directory-choose-btn')
  await expect(page.locator('#settings-cache-directory-value')).toContainText('D:')
  await expect(page.locator('#settings-cache-directory-status')).toContainText('custom')
  await expect(page.locator('#settings-cache-directory-reset-btn')).toBeEnabled()

  await page.click('#settings-cache-directory-reset-btn')
  await expect(page.locator('#settings-cache-directory-value')).toContainText('C:')
  await expect(page.locator('#settings-cache-directory-status')).toContainText('default')
})

test('settings expose automatic playlist snapshots and additive restore', async ({ page }) => {
  await waitForWall(page)

  await page.click('#settings-btn')
  await expect(page.locator('#settings-playlist-snapshot-directory-value')).toContainText('playlist-snapshots')
  await expect(page.locator('#settings-playlist-snapshot-status')).toContainText('1 个快照')
  await expect(page.locator('#settings-playlist-snapshot-restore-btn')).toBeEnabled()

  await page.click('#settings-playlist-snapshot-restore-btn')
  await expect(page.locator('#settings-playlist-snapshot-status')).toContainText('歌单快照恢复完成')
  await expect(page.locator('#settings-playlist-snapshot-status')).toContainText('补回 12 首歌')
})

test('AI CLI detection button shows progress, restores label, and resets stale status', async ({ page }) => {
  await waitForWall(page, AUTH_PAGE_URL)
  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#ai-enabled-toggle', true)

  await page.evaluate(() => {
    let resolveDetect
    window.__mockDetectAiCliCalls = []
    window.__mockDetectAiCliResult = new Promise((resolve) => {
      resolveDetect = resolve
    })
    window.__resolveMockDetectAiCli = (payload) => resolveDetect(payload)
  })

  await page.click('#ai-detect-btn')
  await expect(page.locator('#ai-detect-btn')).toBeDisabled()
  await expect(page.locator('#ai-detect-btn')).toHaveText('\u68c0\u6d4b\u4e2d\u2026')
  await expect(page.locator('#ai-detect-status')).toContainText('\u6b63\u5728\u68c0\u6d4b')

  await page.evaluate(() => window.__resolveMockDetectAiCli({ available: true, version: 'codex-cli 0.139.0' }))
  await expect(page.locator('#ai-detect-btn')).toBeEnabled()
  await expect(page.locator('#ai-detect-btn')).toHaveText('\u68c0\u6d4b\u53ef\u7528\u6027')
  await expect(page.locator('#ai-detect-status')).toContainText('\u53ef\u7528\uff1acodex-cli 0.139.0')
  await expect(page.locator('#ai-detect-status')).toHaveClass(/is-ok/)

  await page.fill('#ai-cli-path-input', 'C:\\Tools\\codex.cmd')
  await expect(page.locator('#ai-detect-status')).toHaveText('\u5c1a\u672a\u68c0\u6d4b')
  await expect(page.locator('#ai-detect-status')).not.toHaveClass(/is-ok/)
})

test('AI playlist assignment analysis pins the recommended move target to the top', async ({ page }) => {
  await waitForWall(page, AUTH_PAGE_URL)
  await page.click('#settings-btn')
  await setCheckbox(page, '#ai-enabled-toggle', true)

  await page.click('#ai-analyze-assignments-btn')
  await expect(page.locator('#ai-analyze-assignments-btn')).toBeDisabled()
  await expect.poll(async () => page.evaluate(() => window.__mockAiChatStartCalls?.at(-1)?.task || '')).toBe('playlist-assignment-analysis')

  await page.evaluate(() => {
    window.__emitAiChatEvent({
      type: 'done',
      assignments: [{ trackId: 101001, playlistId: 103 }],
      text: '{"assignments":[{"trackId":101001,"playlistId":103}]}',
    })
  })
  await expect(page.locator('#ai-analyze-assignments-status')).toContainText('分析完成')

  await closeSettingsPanel(page)
  const row = page.locator('.playlist-card[data-playlist-id="101"] .track-row[data-track-id="101001"]')
  await row.click({ button: 'right' })
  await page.locator('#context-menu .context-menu-item--submenu-trigger').first().click()

  const firstTarget = page.locator('#context-menu .context-menu-submenu [data-context-action="transfer-track"]').first()
  await expect(firstTarget).toHaveAttribute('data-target-playlist-id', '103')
  await expect(firstTarget).toContainText('AI 推荐')
})

// 打开 AI 聊天面板（启用 AI 助手 + 已登录后入口才出现）。
async function openAiChatPanel(page) {
  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#ai-enabled-toggle', true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#ai-chat-btn')).toBeVisible()
  await page.click('#ai-chat-btn')
  await expect(page.locator('#ai-chat-panel')).not.toHaveClass(/hidden/)
}

test('AI chat shows a persistent running indicator with elapsed time', async ({ page }) => {
  await page.clock.install()
  await waitForWall(page, AUTH_PAGE_URL)
  await openAiChatPanel(page)

  // 发送消息 -> 立刻出现常驻运行指示器（转圈 + 已运行 0s + 启动文案）。
  await page.fill('#ai-chat-input', '帮我分析品味')
  await page.keyboard.press('Enter')

  const running = page.locator('#ai-running-line')
  await expect(running).toBeVisible()
  await expect(running.locator('.ai-status-line__spinner')).toBeVisible()
  await expect(running.locator('.ai-running__text')).toContainText('正在启动 AI')
  // 发送/停止按钮切换。
  await expect(page.locator('#ai-chat-send-btn')).toBeHidden()
  await expect(page.locator('#ai-chat-stop-btn')).toBeVisible()

  // 推进 3 秒 -> 计时增加。
  await page.clock.runFor(3000)
  await expect(running.locator('.ai-running__text')).toContainText('已运行 3s')

  // 长时间无任何事件（>8s）-> 出现「仍在处理中」。
  await page.clock.runFor(6000)
  await expect(running.locator('.ai-running__text')).toContainText('仍在处理中')

  // 后端心跳到达 -> 刷新活动时间，「仍在处理中」消失（但指示器仍在、仍在计时）。
  await page.evaluate(() => window.__emitAiChatEvent({ type: 'heartbeat' }))
  await expect(running.locator('.ai-running__text')).not.toContainText('仍在处理中')
  await expect(running).toBeVisible()

  // 工具事件 -> 阶段文案更新为该工具的中文描述。
  await page.evaluate(() => window.__emitAiChatEvent({ type: 'tool', name: 'get_taste_profile', input: {} }))
  await expect(running.locator('.ai-running__text')).toContainText('分析你的音乐品味')

  // token 事件 -> 阶段变「正在回复」，助手消息开始流式。
  await page.evaluate(() => window.__emitAiChatEvent({ type: 'token', text: '你好' }))
  await expect(running.locator('.ai-running__text')).toContainText('正在回复')
  await expect(page.locator('.ai-msg--assistant').last()).toContainText('你好')

  // done 事件 -> 运行指示器消失，发送按钮恢复。
  await page.evaluate(() => window.__emitAiChatEvent({ type: 'done', text: '你好，我来帮你' }))
  await expect(page.locator('#ai-running-line')).toHaveCount(0)
  await expect(page.locator('#ai-chat-send-btn')).toBeVisible()
  await expect(page.locator('#ai-chat-stop-btn')).toBeHidden()
})


test('AI generated playlist is pinned to front and flashes after refresh', async ({ page }) => {
  await waitForWall(page, AUTH_PAGE_URL)
  await openAiChatPanel(page)

  await page.evaluate(() => {
    window.__mockNextLibraryPlaylist = {
      id: 909,
      name: 'AI Generated Mix',
      trackCount: 2,
      creatorId: 1,
      creatorName: 'Mock User',
      tracks: [
        { id: 909001, name: 'AI Song 1', artists: ['AI Artist'], album: 'AI Album', position: 1 },
        { id: 909002, name: 'AI Song 2', artists: ['AI Artist'], album: 'AI Album', position: 2 },
      ],
      hydrated: true,
    }
  })

  await page.fill('#ai-chat-input', 'generate ai playlist')
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.__emitAiChatEvent({
    type: 'done',
    text: 'done',
    playlist: { id: 909, name: 'AI Generated Mix', trackCount: 2 },
  }))

  const firstCard = page.locator('.playlist-card[data-playlist-id]').first()
  await expect(firstCard).toHaveAttribute('data-playlist-id', '909')
  await expect(page.locator('.playlist-card[data-playlist-id="909"]')).toHaveClass(/is-playlist-focus-flash/)
  await expect.poll(async () => page.evaluate(() => window.__mockRefreshLibraryReasons)).toContain('ai-generated')
})

test('AI refresh keeps already loaded playlists visible while server hydration continues', async ({ page }) => {
  await waitForWall(page, AUTH_PAGE_URL)
  await openAiChatPanel(page)

  const loadedPlaylist = page.locator('.playlist-card[data-playlist-id="101"]')
  const loadedRowCount = await loadedPlaylist.locator('.track-row').count()
  expect(loadedRowCount).toBeGreaterThan(0)

  await page.evaluate(() => {
    window.__mockRefreshLibraryResult = {
      ok: true,
      playlists: [
        {
          id: 101,
          sourcePlaylistId: 101,
          name: '我喜欢的音乐',
          trackCount: 64,
          creatorId: 1,
          subscribed: false,
          tracks: [],
          hydrated: false,
          hydrating: true,
        },
        {
          id: 909,
          sourcePlaylistId: 909,
          name: 'AI Generated Mix',
          trackCount: 2,
          creatorId: 1,
          subscribed: false,
          tracks: [
            { id: 909001, name: 'AI Song 1', artists: ['AI Artist'], album: 'AI Album', position: 1 },
            { id: 909002, name: 'AI Song 2', artists: ['AI Artist'], album: 'AI Album', position: 2 },
          ],
          hydrated: true,
          hydrating: false,
        },
      ],
    }
  })

  await page.fill('#ai-chat-input', 'generate ai playlist without blanking loaded cards')
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.__emitAiChatEvent({
    type: 'done',
    text: 'done',
    playlist: { id: 909, name: 'AI Generated Mix', trackCount: 2 },
  }))

  await expect(page.locator('.playlist-card[data-playlist-id="909"]')).toBeVisible()
  await expect(loadedPlaylist.locator('.playlist-placeholder')).toHaveCount(0)
  await expect(loadedPlaylist.locator('.track-row')).toHaveCount(loadedRowCount)
})

test('track context menu can send a song to AI for similar recommendations', async ({ page }) => {
  await waitForWall(page, AUTH_PAGE_URL)
  await page.click('#settings-btn')
  await expect(page.locator('#settings-panel')).toHaveClass(/is-open/)
  await setCheckbox(page, '#ai-enabled-toggle', true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#ai-chat-btn')).toBeVisible()

  await page.locator('.playlist-card[data-playlist-id="102"] .track-row[data-track-id="102001"]').click({ button: 'right' })
  await expect(page.locator('#context-send-to-ai-similar-songs-btn')).toBeVisible()
  await page.click('#context-send-to-ai-similar-songs-btn')

  await expect(page.locator('#ai-chat-panel')).not.toHaveClass(/hidden/)
  await expect(page.locator('.ai-msg--user').last()).toContainText('\u63a8\u8350\u76f8\u4f3c')
  await expect(page.locator('.ai-msg--user').last()).toContainText('\u81ea\u5efa\u7535\u5b50 1')
  await expect(page.locator('#ai-running-line')).toBeVisible()
})

test.describe('playlist galaxy', () => {
  const settleGalaxy = async (page) => {
    await page.waitForFunction(() => galaxyRuntime.view && !galaxyRuntime.view.isAnimating(), null, { timeout: 30000 })
  }

  test('lays out playlists in 3D by similarity, styles planets by genre, plays from a spot and jumps back to the wall', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    // three.js 不在启动时加载
    expect(await page.evaluate(() => typeof window.THREE)).toBe('undefined')

    await page.click('#galaxy-btn')
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
    await expect(page.locator('#galaxy-btn')).toHaveAttribute('aria-pressed', 'true')
    await settleGalaxy(page)
    await expect(page.locator('#galaxy-hint')).toContainText('点星球飞过去')
    await expect(page.locator('#galaxy-empty')).toBeHidden()

    // 同一组的歌单挨着，不同组的离得远；整片星空有纵深
    const layout = await page.evaluate(() => {
      const positions = galaxyRuntime.view.getPositions()
      const between = (left, right) => {
        const a = positions.get(left)
        const b = positions.get(right)
        return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
      }
      const depths = [...positions.values()].map((point) => point.z)
      return {
        // 推荐来的未知星球（id 是负的）另算
        count: [...positions.keys()].filter((id) => id > 0).length,
        sameGroup: between(300, 301),
        otherGroup: between(300, 331),
        depth: Math.max(...depths) - Math.min(...depths),
      }
    })
    expect(layout.count).toBe(30)
    expect(layout.sameGroup).toBeLessThan(layout.otherGroup)
    expect(layout.depth).toBeGreaterThan(60)

    // 星球长什么样跟着歌单风格走
    expect(await page.evaluate(() => [300, 310, 320, 330, 340, 350].map((id) => galaxyRuntime.view.getStyle(id).id)))
      .toEqual(['jazz', 'classical', 'rock', 'electronic', 'folk', 'anime'])

    // 挑一颗没被别的星球挡住的爵士星球
    const planet = await page.evaluate(() => [300, 301, 302, 303, 304]
      .map((id) => ({ id, ...galaxyRuntime.view.getScreenPoint(id) }))
      .find((point) => !point.occluded))
    expect(planet).toBeTruthy()
    const planetName = `爵士 ${planet.id - 299}`

    // 悬停：说明它是什么星球、最像谁
    await page.mouse.move(planet.x, planet.y)
    await expect(page.locator('#galaxy-tooltip')).toBeVisible()
    await expect(page.locator('#galaxy-tooltip .galaxy-tip__name')).toHaveText(planetName)
    await expect(page.locator('#galaxy-tooltip .galaxy-tip__meta')).toContainText('爵士 · 唱片星球')
    await expect(page.locator('#galaxy-tooltip .galaxy-tip__peer').first()).toContainText('爵士')

    // 点星球飞过去
    await page.mouse.click(planet.x, planet.y)
    await settleGalaxy(page)
    await expect(page.locator('#galaxy-planet-bar')).toBeVisible()
    await expect(page.locator('#galaxy-planet-name')).toHaveText(planetName)
    await expect(page.locator('#galaxy-planet-meta')).toContainText('唱片星球')
    expect(await page.evaluate(() => galaxyRuntime.view.getEnteredId())).toBe(planet.id)
    await expect(page.locator('#galaxy-hint')).toContainText('隆起来的地貌')

    // 把一首歌转到正面，点它：从那首歌开始播，飞船落在这颗星球上
    const trackId = planet.id * 1000 + 3
    await page.evaluate(({ id, trackId }) => galaxyRuntime.view.faceSpot(id, trackId), { id: planet.id, trackId })
    await settleGalaxy(page)
    await page.waitForTimeout(900)
    const spot = await page.evaluate(({ id, trackId }) => galaxyRuntime.view.getSpotScreenPoint(id, trackId), { id: planet.id, trackId })
    expect(spot).toBeTruthy()
    await page.mouse.click(spot.x, spot.y)
    await page.waitForFunction(({ id, trackId }) => state.currentTrackId === trackId && state.queuePlaylistId === id, { id: planet.id, trackId })
    await settleGalaxy(page)
    expect(await page.evaluate(() => {
      const ship = galaxyRuntime.view.getShip()
      return { visible: ship.visible, playlistId: ship.playlistId, trackId: ship.trackId }
    })).toEqual({ visible: true, playlistId: planet.id, trackId })
    expect(await page.evaluate(() => getGalaxyUpcomingTrackIds().slice(0, 2))).toEqual([trackId + 1, trackId + 2])

    // 下一首：飞船飞到下一个地点
    const before = await page.evaluate(() => galaxyRuntime.view.getShip())
    await page.evaluate(() => nextTrack({ fromEnded: false }))
    await page.waitForFunction((trackId) => galaxyRuntime.view.getShip().trackId === trackId && !galaxyRuntime.view.isAnimating(), trackId + 1)
    const after = await page.evaluate(() => galaxyRuntime.view.getShip())
    expect(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z)).toBeGreaterThan(0.5)

    // 换一颗星球播：镜头跟着飞船过去
    await page.evaluate(() => void playFromPlaylist(331, 331002))
    await page.waitForFunction(() => galaxyRuntime.view.getEnteredId() === 331 && !galaxyRuntime.view.isAnimating(), null, { timeout: 30000 })
    await expect(page.locator('#galaxy-planet-name')).toHaveText('电子 2')
    await expect(page.locator('#galaxy-planet-meta')).toContainText('频谱星球')

    // Esc 先回星图
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => galaxyRuntime.view.getEnteredId() === null)
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
    await expect(page.locator('#galaxy-planet-bar')).toBeHidden()

    // 再进去，从星球跳回歌单墙
    await settleGalaxy(page)
    await page.evaluate(() => galaxyRuntime.view.enterPlanet(331))
    await settleGalaxy(page)
    await page.click('#galaxy-open-wall-btn')
    await expect(page.locator('#galaxy-view')).not.toHaveClass(/is-open/)
    await expect(page.locator('.playlist-card[data-playlist-id="331"]')).toBeInViewport()

    // 再按一次 Esc 关掉星图；切分区也会关
    await page.click('#galaxy-btn')
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
    // 重新打开回到刚才离开的地方：还停在那颗星球跟前，Esc 先回星图、再按一次才关
    await expect(page.locator('#galaxy-planet-name')).toHaveText('电子 2')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => galaxyRuntime.view.getEnteredId() === null)
    await page.keyboard.press('Escape')
    await expect(page.locator('#galaxy-view')).not.toHaveClass(/is-open/)
    await page.click('#galaxy-btn')
    await page.click('#tab-subscribed')
    await expect(page.locator('#galaxy-view')).not.toHaveClass(/is-open/)
    await expect(page.locator('#galaxy-btn')).toHaveAttribute('aria-pressed', 'false')
  })

  test('can hide playlist sources, and roaming picks a track from another planet', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    await page.click('#galaxy-btn')
    await settleGalaxy(page)

    const total = await page.evaluate(() => galaxyRuntime.view.getPositions().size)
    expect(total).toBeGreaterThan(2)
    const sourceChip = page.locator('[data-galaxy-source]')
    await expect(sourceChip).toHaveCount(4)
    for (const chip of await sourceChip.all()) {
      await expect(chip).toHaveAttribute('aria-pressed', 'true')
    }

    // 关掉演示歌单所在的来源：星球数变少；再打开回来
    const hidden = await page.evaluate(() => {
      const tabs = new Set(getGalaxyPlaylists().map((playlist) => getPlaylistTab(playlist)))
      return [...tabs][0]
    })
    await page.click(`[data-galaxy-source="${hidden}"]`)
    await expect(page.locator(`[data-galaxy-source="${hidden}"]`)).toHaveAttribute('aria-pressed', 'false')
    await page.waitForFunction((count) => galaxyRuntime.view.getPositions().size < count, total)
    await page.click(`[data-galaxy-source="${hidden}"]`)
    await page.waitForFunction((count) => galaxyRuntime.view.getPositions().size === count, total)

    // 漫游：换到另一颗星球，不会又选回当前这张
    await expect(page.locator('#galaxy-roam-btn')).toHaveAttribute('aria-pressed', 'false')
    await page.click('#galaxy-roam-btn')
    await expect(page.locator('#galaxy-roam-btn')).toHaveAttribute('aria-pressed', 'true')
    const picked = await page.evaluate(() => {
      state.queuePlaylistId = 300
      const seen = new Set()
      let ok = true
      for (let round = 0; round < 12; round += 1) {
        const calls = []
        const saved = playFromPlaylist
        // eslint-disable-next-line no-global-assign
        playFromPlaylist = (playlistId, trackId) => { calls.push({ playlistId, trackId }) }
        ok = playGalaxyRoamTrack() && ok
        playFromPlaylist = saved
        for (const call of calls) seen.add(call.playlistId)
      }
      return { ok, seen: [...seen] }
    })
    expect(picked.ok).toBe(true)
    expect(picked.seen.length).toBeGreaterThan(0)
    expect(picked.seen).not.toContain(300)
  })

  test('reopening keeps the last camera position, and right-clicking a spot opens the track menu', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    await page.click('#galaxy-btn')
    await settleGalaxy(page)

    const planet = await page.evaluate(() => [300, 301, 302, 303, 304]
      .map((id) => ({ id, ...galaxyRuntime.view.getScreenPoint(id) }))
      .find((point) => !point.occluded))
    expect(planet).toBeTruthy()
    await page.evaluate((id) => galaxyRuntime.view.enterPlanet(id), planet.id)
    await settleGalaxy(page)
    const trackId = planet.id * 1000 + 3
    await page.evaluate(({ id, trackId }) => galaxyRuntime.view.faceSpot(id, trackId), { id: planet.id, trackId })
    await settleGalaxy(page)
    await page.waitForTimeout(900)

    // 关掉再打开：还在这颗星球跟前，星球信息条也在
    await page.click('#galaxy-btn')
    await expect(page.locator('#galaxy-view')).not.toHaveClass(/is-open/)
    await page.click('#galaxy-btn')
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
    await settleGalaxy(page)
    expect(await page.evaluate(() => galaxyRuntime.view.getEnteredId())).toBe(planet.id)
    await expect(page.locator('#galaxy-planet-bar')).toBeVisible()
    await expect(page.locator('#galaxy-planet-name')).toHaveText(`爵士 ${planet.id - 299}`)

    // 右键一个地点：弹出歌单墙里那套菜单，有移出歌单
    await page.waitForTimeout(900)
    const spot = await page.evaluate(({ id, trackId }) => galaxyRuntime.view.getSpotScreenPoint(id, trackId), { id: planet.id, trackId })
    expect(spot).toBeTruthy()
    await page.mouse.move(spot.x, spot.y)
    await page.mouse.click(spot.x, spot.y, { button: 'right' })
    await expect(page.locator('#context-menu')).toBeVisible()
    await expect(page.locator('#context-remove-track-btn')).toBeVisible()
    await expect(page.locator('#context-menu')).toBeInViewport()
    // 右键没有顺手把歌播起来
    expect(await page.evaluate(() => state.currentTrackId)).not.toBe(trackId)

    // 点移出歌单：这首歌从歌单里没了
    await page.click('#context-remove-track-btn')
    await page.waitForFunction(({ id, trackId }) => !getPlaylistById(id).tracks.some((track) => track.id === trackId), { id: planet.id, trackId })
    await expect(page.locator('#context-menu')).toBeHidden()
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
  })

  test('shows unsaved similar songs as moons and recommended playlists as unknown planets', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    await page.click('#galaxy-btn')
    await settleGalaxy(page)

    // 推荐歌单变成未知星球：贴着爵士的落在爵士那一堆，自己的星球数量不变
    await page.waitForFunction(() => galaxyRuntime.view.isGuest(-951) && !galaxyRuntime.view.isAnimating(), null, { timeout: 30000 })
    const guests = await page.evaluate(() => {
      const positions = galaxyRuntime.view.getPositions()
      const between = (left, right) => {
        const a = positions.get(left)
        const b = positions.get(right)
        return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
      }
      const nearest = (id, group) => Math.min(...[0, 1, 2, 3, 4].map((slot) => between(id, group + slot)))
      return {
        own: [...positions.keys()].filter((id) => id > 0).length,
        unknown: [...positions.keys()].filter((id) => id < 0).length,
        jazzToJazz: nearest(-951, 300),
        jazzToElectronic: nearest(-951, 330),
        own300IsGuest: galaxyRuntime.view.isGuest(300),
      }
    })
    expect(guests).toMatchObject({ own: 30, unknown: 6, own300IsGuest: false })
    expect(guests.jazzToJazz).toBeLessThan(guests.jazzToElectronic)
    await expect(page.locator('#galaxy-hint')).toContainText('虚线圈着的是还没收的')

    // 飞到一颗自己的星球：它的相似推荐变成卫星
    await page.evaluate(() => galaxyRuntime.view.enterPlanet(300))
    await settleGalaxy(page)
    await page.waitForFunction(() => galaxyRuntime.view.getMoonTrackIds(300).length === 4, null, { timeout: 30000 })
    await expect(page.locator('#galaxy-hint')).toContainText('隆起来的地貌')
    const moonIds = await page.evaluate(() => galaxyRuntime.view.getMoonTrackIds(300))
    expect(await page.evaluate(() => state.recommendations.get(300).tracks.map((track) => track.id))).toEqual(moonIds)

    // 点一颗没被挡住的卫星：试听，飞船跟过去
    const findMoon = () => page.evaluate((ids) => {
      const rect = document.querySelector('#galaxy-overlay').getBoundingClientRect()
      for (const trackId of ids) {
        const point = galaxyRuntime.view.getMoonScreenPoint(300, trackId)
        if (point && !point.hidden && point.x > rect.left + 40 && point.x < rect.right - 40 && point.y > rect.top + 80 && point.y < rect.bottom - 90) {
          return { trackId, x: point.x, y: point.y }
        }
      }
      return null
    }, moonIds)
    await expect.poll(async () => Boolean(await findMoon()), { timeout: 60000 }).toBe(true)
    let moon = await findMoon()
    // 鼠标一指上去卫星就停住，再量一次位置才点得准
    await page.mouse.move(moon.x, moon.y)
    await page.waitForTimeout(1500)
    moon = await page.evaluate(({ trackId }) => ({ trackId, ...galaxyRuntime.view.getMoonScreenPoint(300, trackId) }), moon)
    await page.mouse.move(moon.x, moon.y)
    await page.waitForTimeout(800)
    moon = await page.evaluate(({ trackId }) => ({ trackId, ...galaxyRuntime.view.getMoonScreenPoint(300, trackId) }), moon)
    await page.mouse.click(moon.x, moon.y)
    await page.waitForFunction((trackId) => state.queueMode === 'recommendation' && state.currentTrackId === trackId, moon.trackId)
    expect(await page.evaluate(() => state.queuePlaylistId)).toBe(300)
    await expect(page.locator('#galaxy-moon-bar')).toBeVisible()
    await expect(page.locator('#galaxy-moon-text')).toContainText('正在试听卫星')
    await expect(page.locator('#galaxy-moon-add-btn')).toContainText('收进「爵士 1」')
    await page.waitForFunction((trackId) => galaxyRuntime.view.getShip().trackId === trackId, moon.trackId)

    // 收进歌单：卫星变成星球上的一个地点
    await page.click('#galaxy-moon-add-btn')
    await page.waitForFunction((trackId) => getPlaylistById(300).tracks.some((track) => track.id === trackId), moon.trackId)
    await page.waitForFunction((trackId) => !galaxyRuntime.view.getMoonTrackIds(300).includes(trackId), moon.trackId)
    await expect(page.locator('#galaxy-moon-bar')).toBeHidden()
    await settleGalaxy(page)
    expect(await page.evaluate((trackId) => Boolean(galaxyRuntime.view.getSpotScreenPoint(300, trackId) || getGalaxySurfaceTracks(300).some((track) => track.id === trackId)), moon.trackId)).toBe(true)

    // 飞到未知星球：没有卫星，顶上的按钮是收藏
    await page.evaluate(() => galaxyRuntime.view.enterPlanet(-951))
    await page.waitForFunction(() => galaxyRuntime.view.getEnteredId() === -951 && !galaxyRuntime.view.isAnimating(), null, { timeout: 30000 })
    await expect(page.locator('#galaxy-planet-name')).toHaveText('深夜小号')
    await expect(page.locator('#galaxy-planet-meta')).toContainText('未知星球，还没收藏')
    await expect(page.locator('#galaxy-open-wall-btn')).toHaveText('收藏这张歌单')
    expect(await page.evaluate(() => galaxyRuntime.view.getMoonTrackIds(-951))).toEqual([])

    // 收藏：变成自己的星球，镜头留在它身上
    await page.click('#galaxy-open-wall-btn')
    await page.waitForFunction(() => galaxyRuntime.view.getEnteredId() === 951 && !galaxyRuntime.view.isAnimating(), null, { timeout: 30000 })
    expect(await page.evaluate(() => ({
      stillUnknown: galaxyRuntime.view.getPositions().has(-951),
      guest: galaxyRuntime.view.isGuest(951),
      inLibrary: state.playlists.some((playlist) => playlist.id === 951),
    }))).toEqual({ stillUnknown: false, guest: false, inLibrary: true })
    await expect(page.locator('#galaxy-open-wall-btn')).toHaveText('在歌单墙里看')
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)
  })

  test('can be rotated by dragging and dims planets that do not match the search', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    await page.click('#galaxy-btn')
    await settleGalaxy(page)

    // 拖动是旋转：星球在屏幕上的位置变了，在星空里的位置没变
    const pick = () => page.evaluate(() => ({
      screen: galaxyRuntime.view.getScreenPoint(300),
      world: galaxyRuntime.view.getPositions().get(300),
    }))
    const beforeDrag = await pick()
    const box = await page.locator('#galaxy-overlay').boundingBox()
    await page.mouse.move(box.x + 8, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 208, box.y + box.height / 2 + 40, { steps: 6 })
    await page.mouse.up()
    const afterDrag = await pick()
    expect(Math.hypot(afterDrag.screen.x - beforeDrag.screen.x, afterDrag.screen.y - beforeDrag.screen.y)).toBeGreaterThan(10)
    expect(afterDrag.world).toEqual(beforeDrag.world)
    expect(await page.evaluate(() => galaxyRuntime.view.getEnteredId())).toBe(null)

    const calls = await page.evaluate(() => {
      const seen = []
      const original = galaxyRuntime.view.setHighlight
      galaxyRuntime.view.setHighlight = (ids) => {
        seen.push(ids ? [...ids].sort() : null)
        original(ids)
      }
      window.__galaxyHighlightCalls = seen
      return seen.length
    })
    expect(calls).toBe(0)

    await page.fill('#search-input', '爵士小品 2-')
    await page.waitForFunction(() => window.__galaxyHighlightCalls.some((ids) => ids && ids.length === 1 && ids[0] === 301))
    await expect(page.locator('#galaxy-view')).toHaveClass(/is-open/)

    await page.fill('#search-input', '')
    await page.waitForFunction(() => window.__galaxyHighlightCalls.at(-1) === null)
  })

  test('grows landforms where the most played tracks of a planet are, and they can still be clicked', async ({ page }) => {
    await waitForWall(page, GALAXY_PAGE_URL)
    await page.click('#galaxy-btn')
    await settleGalaxy(page)
    expect(await page.evaluate(() => galaxyRuntime.view.getLandmarkTrackIds(340))).toEqual([])

    // 听得多的排前面；只听过一两遍的不算常听
    const ids = await page.evaluate(() => {
      const tracks = getPlaylistById(340).tracks.map((track) => track.id)
      state.localPlayCounts = new Map([[tracks[2], 40], [tracks[5], 120], [tracks[7], 9], [tracks[9], 1]])
      rebuildTrackPlayTiers()
      return tracks
    })
    await page.waitForFunction(() => galaxyRuntime.view.getLandmarkTrackIds(340).length === 3, null, { timeout: 30000 })
    expect(await page.evaluate(() => galaxyRuntime.view.getLandmarkTrackIds(340))).toEqual([ids[5], ids[2], ids[7]])
    expect(await page.evaluate(() => galaxyRuntime.view.getLandmarkTrackIds(-951))).toEqual([])

    // 飞过去点听得最多的那首：从它开始播
    await page.evaluate(() => galaxyRuntime.view.enterPlanet(340))
    await settleGalaxy(page)
    await expect(page.locator('#galaxy-hint')).toContainText('听得越多越高')
    await page.evaluate((trackId) => galaxyRuntime.view.faceSpot(340, trackId), ids[5])
    await settleGalaxy(page)
    const spot = await page.evaluate((trackId) => galaxyRuntime.view.getSpotScreenPoint(340, trackId), ids[5])
    await page.mouse.move(spot.x, spot.y)
    await page.mouse.click(spot.x, spot.y)
    await page.waitForFunction((trackId) => state.currentTrackId === trackId, ids[5])
  })
})
