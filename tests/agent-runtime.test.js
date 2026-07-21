const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const {
  buildCliInvocation,
  buildPromptText,
  parseCodexStreamLine,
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
    assert.equal(
      invocation.args.includes('mcp_servers.netease-music.default_tools_approval_mode="approve"'),
      true
    )
    assert.equal(invocation.args.includes('--dangerously-bypass-approvals-and-sandbox'), false)
    assert.deepEqual(
      invocation.args.slice(invocation.args.indexOf('--sandbox'), invocation.args.indexOf('--sandbox') + 2),
      ['--sandbox', 'read-only']
    )
    assert.equal(invocation.args.includes('approval_policy="never"'), true)
    assert.equal(invocation.args.at(-1), '-')
    assert.equal(invocation.args.filter((arg) => arg === '-c').length, mcp.configOverrides.length + 1)
  } finally {
    fs.rmSync(mcp.dir, { recursive: true, force: true })
  }
})

test('Codex 0.14x JSONL 可以提取助手回复和 MCP 工具调用', () => {
  const events = []
  const acc = { text: '' }

  parseCodexStreamLine(JSON.stringify({
    type: 'item.started',
    item: {
      id: 'tool-1',
      type: 'mcp_tool_call',
      server: 'netease-music',
      tool: 'list_my_playlists',
      arguments: {},
      status: 'in_progress',
    },
  }), (event) => events.push(event), acc)
  parseCodexStreamLine(JSON.stringify({
    type: 'item.completed',
    item: {
      id: 'tool-1',
      type: 'mcp_tool_call',
      server: 'netease-music',
      tool: 'list_my_playlists',
      arguments: {},
      result: { content: [{ type: 'text', text: '[]' }] },
      status: 'completed',
    },
  }), (event) => events.push(event), acc)
  parseCodexStreamLine(JSON.stringify({
    type: 'item.completed',
    item: {
      id: 'message-1',
      type: 'agent_message',
      text: '歌单读取完成。',
    },
  }), (event) => events.push(event), acc)

  assert.deepEqual(events, [
    { type: 'tool', name: 'list_my_playlists', input: {} },
    { type: 'token', text: '歌单读取完成。' },
  ])
  assert.equal(acc.text, '歌单读取完成。')
})

test('Codex JSONL 失败事件会保留真实错误原因', () => {
  const acc = { text: '' }

  parseCodexStreamLine(JSON.stringify({
    type: 'turn.failed',
    error: { message: '模型请求额度不足' },
  }), () => {}, acc)

  assert.equal(acc.error, '模型请求额度不足')
})

test('无需 MCP 的 Claude 任务不会传入空配置路径', () => {
  const invocation = buildCliInvocation({
    provider: 'claude',
    cliPath: 'claude',
    model: '',
    configPath: '',
  })

  assert.equal(invocation.args.includes('--mcp-config'), false)
  assert.equal(invocation.args.includes('--strict-mcp-config'), false)
})
