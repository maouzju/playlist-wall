const test = require('node:test')
const assert = require('node:assert/strict')

const { buildGalaxy, buildSignature, surfacePoint, surfaceSpacing } = require('../src/renderer/galaxy-layout.js')

function makePlaylist(id, name, artistNames, { trackCount = 24, sharedTrackIds = [] } = {}) {
  const tracks = Array.from({ length: trackCount }, (_, index) => {
    const artist = artistNames[index % artistNames.length]
    return {
      id: sharedTrackIds[index] || id * 1000 + index + 1,
      name: `${name} ${index + 1}`,
      artists: [artist],
      artistEntries: [{ id: 0, name: artist }],
      album: `${artist} 精选`,
      albumId: 0,
    }
  })
  return { id, name, trackCount, tracks }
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

function distance(galaxy, leftId, rightId) {
  const left = galaxy.nodes.find((node) => node.id === leftId)
  const right = galaxy.nodes.find((node) => node.id === rightId)
  return Math.hypot(left.x - right.x, left.y - right.y)
}

test('buildGalaxy 把歌手重合的歌单排得更近', () => {
  const galaxy = buildGalaxy(makeLibrary())

  assert.equal(galaxy.nodes.length, 9)
  assert.ok(distance(galaxy, 1, 2) < distance(galaxy, 1, 4))
  assert.ok(distance(galaxy, 1, 3) < distance(galaxy, 1, 7))
  assert.ok(distance(galaxy, 4, 5) < distance(galaxy, 4, 8))
  assert.ok(distance(galaxy, 7, 8) < distance(galaxy, 7, 2))
})

test('buildGalaxy 给出最像的歌单和共同歌手', () => {
  const galaxy = buildGalaxy(makeLibrary())
  const jazz = galaxy.nodes.find((node) => node.id === 1)

  assert.deepEqual(jazz.neighbors.map((neighbor) => neighbor.id).sort(), [2, 3])
  assert.ok(jazz.neighbors[0].sharedArtists.length > 0)
  assert.ok(jazz.neighbors[0].sharedArtistCount >= 4)
  assert.ok(galaxy.links.some((link) => [link.a, link.b].sort().join() === '1,2' || [link.a, link.b].sort().join() === '1,3'))

  const empty = galaxy.nodes.find((node) => node.id === 9)
  assert.deepEqual(empty.neighbors, [])
})

test('buildGalaxy 认得同一首歌', () => {
  const sharedTrackIds = [9001, 9002, 9003, 9004, 9005, 9006]
  const galaxy = buildGalaxy([
    makePlaylist(1, 'alpha', ['A1', 'A2'], { trackCount: 6, sharedTrackIds }),
    makePlaylist(2, 'beta', ['A1', 'A2'], { trackCount: 6, sharedTrackIds }),
    makePlaylist(3, 'gamma', ['C1', 'C2'], { trackCount: 6 }),
  ])
  const alpha = galaxy.nodes.find((node) => node.id === 1)

  assert.equal(alpha.neighbors[0].id, 2)
  assert.equal(alpha.neighbors[0].sharedTrackCount, 6)
})

test('buildGalaxy 星球互不重叠，同样的输入得到同样的图', () => {
  const first = buildGalaxy(makeLibrary())
  const second = buildGalaxy(makeLibrary())

  assert.deepEqual(
    first.nodes.map((node) => [node.id, node.x, node.y]),
    second.nodes.map((node) => [node.id, node.x, node.y])
  )

  for (let i = 0; i < first.nodes.length; i += 1) {
    for (let j = i + 1; j < first.nodes.length; j += 1) {
      const a = first.nodes[i]
      const b = first.nodes[j]
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${a.name} 和 ${b.name} 叠在一起了`)
    }
  }
})

test('buildGalaxy 接着上次的位置排，加一张歌单不会让整张图换样', () => {
  const library = makeLibrary()
  const first = buildGalaxy(library)
  const previousPositions = new Map(first.nodes.map((node) => [node.id, { x: node.x, y: node.y }]))
  const span = Math.max(first.bounds.maxX - first.bounds.minX, first.bounds.maxY - first.bounds.minY)

  const again = buildGalaxy(library, { previousPositions })
  for (const node of again.nodes) {
    const before = previousPositions.get(node.id)
    assert.ok(Math.hypot(node.x - before.x, node.y - before.y) < span * 0.05, `${node.name} 无缘无故挪了位置`)
  }

  const grown = buildGalaxy(
    [...library, makePlaylist(10, 'jazz extra', ['Miles', 'Evans', 'Baker', 'Mingus'])],
    { previousPositions }
  )
  let moved = 0
  for (const node of grown.nodes) {
    const before = previousPositions.get(node.id)
    if (before && Math.hypot(node.x - before.x, node.y - before.y) > span * 0.25) moved += 1
  }
  assert.equal(moved, 0)
  assert.ok(distance(grown, 10, 1) < distance(grown, 10, 4))
})

test('buildGalaxy 处理空输入和单张歌单', () => {
  assert.deepEqual(buildGalaxy([]).nodes, [])
  const single = buildGalaxy([makePlaylist(1, 'solo', ['A'])])
  assert.equal(single.nodes.length, 1)
  assert.ok(Number.isFinite(single.nodes[0].x))
})

test('buildSignature 只在歌单内容变了的时候变', () => {
  const library = makeLibrary()
  const signature = buildSignature(library)

  assert.equal(buildSignature(makeLibrary()), signature)
  const changed = makeLibrary()
  changed[0].tracks.pop()
  assert.notEqual(buildSignature(changed), signature)
})

test('surfacePoint 把歌沿螺旋一站挨一站排在星球里', () => {
  const total = 300
  const spacing = surfaceSpacing(total)
  let previous = surfacePoint(0, total)
  for (let index = 1; index < total; index += 1) {
    const point = surfacePoint(index, total)
    assert.ok(Math.hypot(point.x, point.y) < 1)
    const step = Math.hypot(point.x - previous.x, point.y - previous.y)
    assert.ok(step > spacing * 0.6 && step < spacing * 1.4, `第 ${index} 站离上一站 ${step.toFixed(3)}`)
    previous = point
  }
  assert.deepEqual(surfacePoint(0, 1), { x: 0, y: 0 })
})
