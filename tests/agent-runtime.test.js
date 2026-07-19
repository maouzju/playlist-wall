const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const {
  buildCliInvocation,
  buildPromptText,
  writeMcpConfigFile,
} = require('../src/main/ai/agent-runtime')

test('playlist assignment task asks AI for strict track to playlist JSON', () => {
  const prompt = buildPromptText({
    context: {
      task: 'playlist-assignment-analysis',
      assignmentData: {
        playlists: [{ id: 103, name: '纯音乐' }],
        tracks: [{ id: 101001, name: 'Song' }],
      },
    },
  })
  assert.match(prompt, /"trackId":1/)
  assert.match(prompt, /"id":103/)
  assert.match(prompt, /"id":101001/)
  assert.doesNotMatch(prompt, /新建歌单并加歌/)
})

test('Codex MCP 配置通过具体 -c 项传入，而不是错误的 config_file 字符串', () => {
  const mcp = writeMcpConfigFile('codex', {
    NETEASE_COOKIE: 'cookie value',
    NETEASE_USER_ID: '123',
    AI_USERDATA_DIR: 'C:\\Users\\A B\\data',
    AI_PERMS: 'generate',
  })

  try {
    const invocation = buildCliInvocation({
      provider: 'codex',
      cliPath: 'codex',
      model: '',
      configPath: mcp.configPath,
      configOverrides: mcp.configOverrides,
    })

    assert.equal(invocation.args.some((arg) => arg.includes('mcp_servers.config_file')), false)
    assert.equal(
      invocation.args.some((arg) => arg.startsWith('mcp_servers.netease-music.command=')),
      true
    )
    assert.equal(
      invocation.args.some((arg) => arg === 'mcp_servers.netease-music.env.NETEASE_COOKIE="cookie value"'),
      true
    )
    assert.equal(invocation.args.filter((arg) => arg === '-c').length, mcp.configOverrides.length)
  } finally {
    fs.rmSync(mcp.dir, { recursive: true, force: true })
  }
})
