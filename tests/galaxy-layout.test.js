const test = require('node:test')
const assert = require('node:assert/strict')

const { buildGalaxy, buildSignature, surfacePoint, surfaceSpacing } = require('../src/renderer/galaxy-layout.js')

function makePlaylist(id, name, artistNames, { trackCount = 24, sharedTrackIds = [], trackName = '', album = '', description = '' } = {}) {
  const tracks = Array.from({ length: trackCount }, (_, index) => {
    const artist = artistNames[index % artistNames.length]
    return {
      id: sharedTrackIds[index] || id * 1000 + index + 1,
      name: trackName ? `${trackName} ${index + 1}` : `${name} ${index + 1}`,
      artists: [artist],
      artistEntries: [{ id: 0, name: artist }],
      album: album || `${artist} 精选`,
      albumId: 0,
    }
  })
  return { id, name, description, trackCount, tracks }
}

function makeLibrary() {
  const jazz = ['Miles', 'Evans', 'Baker', 'Hancock', 'Getz']
  const baroque = ['Bach', 'Handel', 'Vivaldi', 'Telemann', 'Scarlatti']
  const rock = ['CHON', 'LITE', 'toe', 'Covet', 'Elephant Gym']
  return [
    makePlaylist(1, 'jazz', jazz),
    makePlaylist(2, 'jazz modern', [...jazz.slice(1), 'Glasper']),
    makePlaylist(3, 'jazz night', [...jazz.slice(0, 4), 'Coltrane']),
    makePlaylist(4, 'baroque', baroque),
    makePlaylist(5, 'bach works', [...baroque.slice(0, 3), 'Gould']),
    makePlaylist(6, 'harpsichord', [...baroque.slice(1), 'Couperin']),
    makePlaylist(7, 'math rock', rock),
    makePlaylist(8, 'rock picks', [...rock.slice(0, 4), 'American Football']),
    makePlaylist(9, 'empty one', [], { trackCount: 0 }),
  ]
}

const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const nodeOf = (galaxy, id) => galaxy.nodes.find((node) => node.id === id)
const distance = (galaxy, leftId, rightId) => between(nodeOf(galaxy, leftId), nodeOf(galaxy, rightId))
const spanOf = (galaxy) => Math.max(...['x', 'y', 'z'].map((axis) => (
  Math.max(...galaxy.nodes.map((node) => node[axis])) - Math.min(...galaxy.nodes.map((node) => node[axis]))
)))
const styleOf = (playlists, id) => nodeOf(buildGalaxy(playlists), id).style

test('buildGalaxy 把歌手重合的歌单排得更近', () => {
  const galaxy = buildGalaxy(makeLibrary())

  assert.equal(galaxy.nodes.length, 9)
  assert.ok(distance(galaxy, 1, 2) < distance(galaxy, 1, 4))
  assert.ok(distance(galaxy, 1, 3) < distance(galaxy, 1, 7))
  assert.ok(distance(galaxy, 4, 5) < distance(galaxy, 4, 8))
  assert.ok(distance(galaxy, 7, 8) < distance(galaxy, 7, 2))
})

test('buildGalaxy 排出来的是一片立体的星空', () => {
  const galaxy = buildGalaxy(makeLibrary())
  const depth = Math.max(...galaxy.nodes.map((node) => node.z)) - Math.min(...galaxy.nodes.map((node) => node.z))

  assert.ok(galaxy.nodes.every((node) => [node.x, node.y, node.z].every(Number.isFinite)))
  assert.ok(depth > 40, `纵深只有 ${depth.toFixed(1)}`)
})

test('buildGalaxy 给出最像的歌单和共同歌手', () => {
  const galaxy = buildGalaxy(makeLibrary())
  const jazz = nodeOf(galaxy, 1)

  assert.deepEqual(jazz.neighbors.map((neighbor) => neighbor.id).sort(), [2, 3])
  assert.ok(jazz.neighbors[0].sharedArtists.length > 0)
  assert.ok(jazz.neighbors[0].sharedArtistCount >= 4)
  assert.ok(galaxy.links.some((link) => [link.a, link.b].sort().join() === '1,2' || [link.a, link.b].sort().join() === '1,3'))
  assert.deepEqual(nodeOf(galaxy, 9).neighbors, [])
})

test('buildGalaxy 认得同一首歌', () => {
  const sharedTrackIds = [9001, 9002, 9003, 9004, 9005, 9006]
  const galaxy = buildGalaxy([
    makePlaylist(1, 'alpha', ['A1', 'A2'], { trackCount: 6, sharedTrackIds }),
    makePlaylist(2, 'beta', ['A1', 'A2'], { trackCount: 6, sharedTrackIds }),
    makePlaylist(3, 'gamma', ['C1', 'C2'], { trackCount: 6 }),
  ])
  const alpha = nodeOf(galaxy, 1)

  assert.equal(alpha.neighbors[0].id, 2)
  assert.equal(alpha.neighbors[0].sharedTrackCount, 6)
})

test('buildGalaxy 星球互不重叠，同样的输入得到同样的图', () => {
  const first = buildGalaxy(makeLibrary())
  const second = buildGalaxy(makeLibrary())

  assert.deepEqual(
    first.nodes.map((node) => [node.id, node.x, node.y, node.z]),
    second.nodes.map((node) => [node.id, node.x, node.y, node.z])
  )

  for (let i = 0; i < first.nodes.length; i += 1) {
    for (let j = i + 1; j < first.nodes.length; j += 1) {
      const a = first.nodes[i]
      const b = first.nodes[j]
      assert.ok(between(a, b) >= a.r + b.r, `${a.name} 和 ${b.name} 叠在一起了`)
    }
  }
})

test('buildGalaxy 接着上次的位置排，加一张歌单不会让整片星空换样', () => {
  const library = makeLibrary()
  const first = buildGalaxy(library)
  const previousPositions = new Map(first.nodes.map((node) => [node.id, { x: node.x, y: node.y, z: node.z }]))
  const span = spanOf(first)

  const again = buildGalaxy(library, { previousPositions })
  for (const node of again.nodes) {
    assert.ok(between(node, previousPositions.get(node.id)) < span * 0.06, `${node.name} 无缘无故挪了位置`)
  }

  const settled = buildGalaxy(library, { previousPositions, settled: true })
  for (const node of settled.nodes) {
    assert.ok(between(node, previousPositions.get(node.id)) < 1e-6, `${node.name} 歌单没变却挪了位置`)
  }

  const grown = buildGalaxy(
    [...library, makePlaylist(10, 'jazz extra', ['Miles', 'Evans', 'Baker', 'Mingus'])],
    { previousPositions }
  )
  for (const node of grown.nodes) {
    const before = previousPositions.get(node.id)
    if (before) assert.ok(between(node, before) < span * 0.25, `${node.name} 被新歌单挤走了`)
  }
  assert.ok(distance(grown, 10, 1) < distance(grown, 10, 4))
})

test('buildGalaxy 旧版只存了平面坐标时重新排一遍', () => {
  const library = makeLibrary()
  const flat = new Map(library.map((playlist, index) => [playlist.id, { x: index * 10, y: 0 }]))
  const galaxy = buildGalaxy(library, { previousPositions: flat, settled: true })
  const depth = Math.max(...galaxy.nodes.map((node) => node.z)) - Math.min(...galaxy.nodes.map((node) => node.z))

  assert.ok(depth > 40)
})

test('buildGalaxy 处理空输入和单张歌单', () => {
  assert.deepEqual(buildGalaxy([]).nodes, [])
  const single = buildGalaxy([makePlaylist(1, 'solo', ['A'])])
  assert.equal(single.nodes.length, 1)
  assert.ok(Number.isFinite(single.nodes[0].x))
})

test('buildGalaxy 从歌单名认风格', () => {
  const names = {
    classical: ['Classical', '巴赫作品目录', '【钢琴】新古典先驱'],
    jazz: ['jazz hip-hop', 'bossanova', '爵士标准曲'],
    rock: ['math rock', 'postrock', '太空后摇', '摇滚女声'],
    electronic: ['Synth', '赛博朋克', 'breakcore'],
    folk: ['folk', '民谣小调'],
    ambient: ['dreamy chill', '助眠辑', 'nostalgia'],
    anime: ['j-music', 'touhou', '初音未来排行榜', 'city pop'],
    hiphop: ['hip-hop 精选', '说唱'],
    ost: ['combat bgm', '游戏原声'],
    pop: ['kpop', '华语流行'],
  }
  let id = 1
  const expected = new Map()
  const playlists = []
  for (const [style, list] of Object.entries(names)) {
    for (const name of list) {
      expected.set(id, style)
      playlists.push(makePlaylist(id, name, [`artist ${id} a`, `artist ${id} b`], { trackCount: 8, trackName: 'track' }))
      id += 1
    }
  }

  const galaxy = buildGalaxy(playlists)
  for (const node of galaxy.nodes) {
    assert.equal(node.style.id, expected.get(node.id), `「${node.name}」认成了 ${node.style.id}`)
    assert.equal(node.style.guessed, false)
    assert.ok(node.style.planet)
  }
})

test('buildGalaxy 歌单名看不出来时看歌名、专辑名和语种', () => {
  assert.equal(styleOf([
    makePlaylist(1, '1', ['Gould', 'Richter'], { trackName: 'Sonata No. 3 in C major, BWV' }),
    makePlaylist(2, '2', ['X', 'Y']),
  ], 1).id, 'classical')

  assert.equal(styleOf([
    makePlaylist(1, '一', ['A', 'B'], { trackName: 'theme', album: 'Some Game Original Soundtrack' }),
    makePlaylist(2, '二', ['X', 'Y']),
  ], 1).id, 'ost')

  assert.equal(styleOf([
    makePlaylist(1, '一', ['ずっと真夜中でいいのに。', 'ヨルシカ'], { trackName: 'うた' }),
    makePlaylist(2, '二', ['X', 'Y']),
  ], 1).id, 'anime')
})

test('buildGalaxy 自己认不出风格的歌单跟最像的邻居走', () => {
  const jazz = ['Miles', 'Evans', 'Baker', 'Hancock', 'Getz']
  const galaxy = buildGalaxy([
    makePlaylist(1, 'jazz', jazz),
    makePlaylist(2, 'jazz night', jazz),
    makePlaylist(3, 'untitled', jazz, { trackName: 'take' }),
    makePlaylist(4, 'whatever', ['Nobody 1', 'Nobody 2'], { trackName: 'take' }),
  ])

  assert.equal(nodeOf(galaxy, 3).style.id, 'jazz')
  assert.equal(nodeOf(galaxy, 3).style.guessed, true)
  assert.equal(nodeOf(galaxy, 4).style.id, 'unknown')
  assert.equal(nodeOf(galaxy, 4).style.planet, '荒月')
})

test('buildGalaxy 把还没收藏的推荐歌单排到最像它的星球旁边，自己的星球一颗不挪', () => {
  const library = makeLibrary()
  const guests = [
    makePlaylist(-101, 'late trumpet', ['Miles', 'Baker', 'Getz', 'Rollins']),
    makePlaylist(-102, 'keys and fugues', ['Bach', 'Scarlatti', 'Rameau']),
    makePlaylist(-103, 'strangers', ['Nobody A', 'Nobody B']),
    makePlaylist(1, '已经收藏过的不算', ['Miles']),
  ]
  const plain = buildGalaxy(library)
  const galaxy = buildGalaxy(library, { guests })

  assert.equal(galaxy.nodes.length, 12)
  for (const node of plain.nodes) {
    assert.deepEqual(
      [nodeOf(galaxy, node.id).x, nodeOf(galaxy, node.id).y, nodeOf(galaxy, node.id).z],
      [node.x, node.y, node.z]
    )
    assert.ok(!nodeOf(galaxy, node.id).guest)
    assert.ok(node.neighbors.every((neighbor) => neighbor.id > 0))
  }
  assert.deepEqual(galaxy.nodes.filter((node) => node.guest).map((node) => node.id), [-101, -102, -103])

  // 爵士的落在爵士那一堆里，巴洛克的落在巴洛克那一堆里
  assert.ok(distance(galaxy, -101, 1) < distance(galaxy, -101, 4))
  assert.ok(distance(galaxy, -101, 1) < distance(galaxy, -101, 7))
  assert.ok(distance(galaxy, -102, 4) < distance(galaxy, -102, 1))
  assert.equal(nodeOf(galaxy, -101).neighbors[0].sharedArtists.includes('Miles'), true)
  assert.equal(nodeOf(galaxy, -101).style.id, 'jazz')

  // 跟谁都不像的排在星图外沿
  const farthestOwn = Math.max(...plain.nodes.map((node) => Math.hypot(node.x, node.y, node.z)))
  const stranger = nodeOf(galaxy, -103)
  assert.deepEqual(stranger.neighbors, [])
  assert.ok(Math.hypot(stranger.x, stranger.y, stranger.z) > farthestOwn * 0.6)

  // 谁也不压着谁
  for (let i = 0; i < galaxy.nodes.length; i += 1) {
    for (let j = i + 1; j < galaxy.nodes.length; j += 1) {
      const a = galaxy.nodes[i]
      const b = galaxy.nodes[j]
      assert.ok(between(a, b) > a.r + b.r, `${a.id} 和 ${b.id} 叠在一起了`)
    }
  }

  assert.deepEqual(buildGalaxy(library, { guests }), galaxy)
})

test('buildSignature 只在歌单内容变了的时候变', () => {
  const library = makeLibrary()
  const signature = buildSignature(library)

  assert.equal(buildSignature(makeLibrary()), signature)
  const changed = makeLibrary()
  changed[0].tracks.pop()
  assert.notEqual(buildSignature(changed), signature)
})

test('surfacePoint 把歌沿螺旋一站挨一站排满整颗星球', () => {
  const total = 300
  const spacing = surfaceSpacing(total)
  let previous = surfacePoint(0, total)
  let minY = previous.y
  let maxY = previous.y
  for (let index = 1; index < total; index += 1) {
    const point = surfacePoint(index, total)
    assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - 1) < 1e-9, '地点不在球面上')
    const step = between(point, previous)
    // 两极附近螺旋收得紧，放宽一点
    const polar = index < 6 || index > total - 6
    assert.ok(step > spacing * (polar ? 0.3 : 0.7) && step < spacing * 1.5, `第 ${index} 站离上一站 ${(step / spacing).toFixed(2)} 个间隔`)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
    previous = point
  }
  assert.ok(maxY > 0.98 && minY < -0.98)

  // 任意两个地点都不挤在一起
  for (let i = 0; i < total; i += 1) {
    for (let j = i + 2; j < total; j += 1) {
      assert.ok(between(surfacePoint(i, total), surfacePoint(j, total)) > spacing * 0.5, `第 ${i} 站和第 ${j} 站挤在一起`)
    }
  }
  // 起点在北纬 35° 左右，不在极点上
  const start = surfacePoint(0, 1)
  assert.ok(Math.abs(Math.hypot(start.x, start.y, start.z) - 1) < 1e-9)
  assert.ok(start.y > 0.45 && start.y < 0.7, `起点的高度是 ${start.y.toFixed(2)}`)
  assert.ok(between(start, surfacePoint(0, total)) < spacing * 1.2)
})
