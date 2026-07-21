/**
 * AI Agent 运行时：编排本地 Claude / Codex / Ollama CLI，连接网易云能力 MCP Server，
 * 把一次"和 AI 对话并交互式生成歌单"的过程跑起来，并以事件流的形式回吐给渲染层。
 *
 * 对外接口：
 *   startChat(sessionId, { provider, cliPath, model, prompt, history, permissions, context, onEvent })
 *   cancelChat(sessionId)
 *   isRunning(sessionId)
 *
 * onEvent(event) 推送的事件类型（event.type）：
 *   'status'     运行阶段提示（spawning / thinking / running-tool ...），含 message
 *   'token'      助手回复的增量文本，含 text
 *   'tool'       AI 调用了某个网易云工具，含 name、input、（可选）output
 *   'done'       本轮结束，含 text（完整回复，尽力而为）
 *   'error'      失败，含 message
 *
 * Claude / Codex 走原生 MCP（CLI 直接调工具）。Ollama CLI 不支持 MCP，
 * 这里不在本模块内消费——provider 为 ollama 时由 ollama-runtime.js 接管两段式流程。
 */

const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnCli } = require('./cli-spawn')

const MCP_SERVER_PATH = path.join(__dirname, 'netease-mcp-server.js')
const MCP_SERVER_NAME = 'netease-music'
const CODEX_SANDBOX_MODE = 'read-only'
const CODEX_APPROVAL_POLICY = 'never'
const CODEX_MCP_APPROVAL_MODE = 'approve'

// sessionId -> { child, cancelled, tempFiles: string[] }
const sessions = new Map()

function isRunning(sessionId) {
  return sessions.has(String(sessionId))
}

// 把 permissions 对象转成 MCP server 认识的逗号分隔权限串。
function buildPermsString(permissions = {}) {
  const granted = []
  if (permissions.generate !== false) {
    granted.push('generate')
  }
  if (permissions.modify) {
    granted.push('modify')
  }
  if (permissions.delete) {
    granted.push('delete')
  }
  return granted.join(',')
}

// 经环境变量把运行上下文注入 MCP 子进程（cookie / userId / userData / 权限）。
function buildMcpEnv(context = {}, permissions = {}) {
  return {
    ...process.env,
    NETEASE_COOKIE: String(context.cookie || ''),
    NETEASE_USER_ID: String(context.userId || 0),
    AI_USERDATA_DIR: String(context.userDataDir || ''),
    AI_PERMS: buildPermsString(permissions),
  }
}

// 用当前 Electron 自带的 node 运行 MCP server 脚本（打包后无系统 node 也能跑）。
function getNodeExecPath() {
  // Electron 主进程里 process.execPath 是 electron 可执行文件；配合 ELECTRON_RUN_AS_NODE=1
  // 可把它当纯 node 用来跑脚本。
  return process.execPath
}

// 生成一个临时 MCP 配置文件，返回其路径。Claude 与 Codex 的 mcp 配置格式不同，分别构建。
function writeMcpConfigFile(provider, mcpEnv) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-ai-mcp-'))
  const nodePath = getNodeExecPath()
  const serverEnv = {
    ...mcpEnv,
    ELECTRON_RUN_AS_NODE: '1',
  }

  let configPath
  let configOverrides = []
  if (provider === 'codex') {
    // Codex 读 TOML。mcp_servers.<name> 下声明 command/args/env。
    configPath = path.join(dir, 'mcp.toml')
    const envLines = Object.entries(serverEnv)
      .filter(([key]) => /^(NETEASE_|AI_|ELECTRON_RUN_AS_NODE)/.test(key))
      .map(([key, value]) => `${key} = ${JSON.stringify(String(value))}`)
      .join('\n')
    const toml = [
      `[mcp_servers.${MCP_SERVER_NAME}]`,
      `command = ${JSON.stringify(nodePath)}`,
      `args = [${JSON.stringify(MCP_SERVER_PATH)}]`,
      // 工具写权限已由应用设置和 MCP Server 双重过滤；Codex 子进程没有可交互的
      // 审批界面，因此明确批准当前专用 Server 的已暴露工具，避免调用被静默取消。
      `default_tools_approval_mode = ${JSON.stringify(CODEX_MCP_APPROVAL_MODE)}`,
      '',
      `[mcp_servers.${MCP_SERVER_NAME}.env]`,
      envLines,
      '',
    ].join('\n')
    fs.writeFileSync(configPath, toml, 'utf8')
    // Codex 的 -c 参数只能覆盖具体配置项，不能把一个外部 TOML 路径赋给
    // mcp_servers.config_file；后者会被当成名为 config_file 的 MCP server。
    // 直接逐项覆盖可兼容不同电脑上安装的 Codex CLI。
    const prefix = `mcp_servers.${MCP_SERVER_NAME}`
    configOverrides = [
      `${prefix}.command=${JSON.stringify(nodePath)}`,
      `${prefix}.args=[${JSON.stringify(MCP_SERVER_PATH)}]`,
      `${prefix}.default_tools_approval_mode=${JSON.stringify(CODEX_MCP_APPROVAL_MODE)}`,
      ...Object.entries(serverEnv)
        .filter(([key]) => /^(NETEASE_|AI_|ELECTRON_RUN_AS_NODE)/.test(key))
        .map(([key, value]) => `${prefix}.env.${key}=${JSON.stringify(String(value))}`),
    ]
  } else {
    // Claude 读 JSON（mcpServers.<name>）。
    configPath = path.join(dir, 'mcp.json')
    const json = {
      mcpServers: {
        [MCP_SERVER_NAME]: {
          command: nodePath,
          args: [MCP_SERVER_PATH],
          env: Object.fromEntries(
            Object.entries(serverEnv).filter(([key]) =>
              /^(NETEASE_|AI_|ELECTRON_RUN_AS_NODE)/.test(key)
            )
          ),
        },
      },
    }
    fs.writeFileSync(configPath, JSON.stringify(json, null, 2), 'utf8')
  }
  return { dir, configPath, configOverrides }
}

function buildPlaylistAssignmentPrompt(assignmentData = {}) {
  const playlists = Array.isArray(assignmentData.playlists) ? assignmentData.playlists : []
  const tracks = Array.isArray(assignmentData.tracks) ? assignmentData.tracks : []
  return [
    '你是音乐分类助手。请把下面每一首待分类歌曲分配到最适合的一张目标歌单。',
    '必须覆盖每个 trackId，playlistId 只能使用目标歌单中给出的 id。不要创建、修改或删除任何歌单。',
    '只输出 JSON，不要 Markdown、解释或额外文字。格式：{"assignments":[{"trackId":1,"playlistId":2}]}',
    '',
    `目标歌单：${JSON.stringify(playlists)}`,
    `待分类歌曲：${JSON.stringify(tracks)}`,
  ].join('\n')
}

// 组织发给 CLI 的提示词：系统指令 + 历史 + 本轮用户输入。
function buildPromptText({ prompt, history = [], context = {}, permissions = {} }) {
  if (context?.task === 'playlist-assignment-analysis') {
    return buildPlaylistAssignmentPrompt(context.assignmentData)
  }
  const allowed = []
  if (permissions.generate !== false) {
    allowed.push('新建歌单并加歌')
  }
  if (permissions.modify) {
    allowed.push('修改已有歌单（增删歌曲、重命名）')
  }
  if (permissions.delete) {
    allowed.push('删除歌单')
  }

  const targetCount = Number(context.playlistCount || 30)
  const lines = [
    '你是用户的网易云音乐品味分析与歌单生成助手。你可以调用 netease-music 工具集来读取用户曲库、分析品味、搜索并管理歌单。',
    '',
    '工作准则：',
    '1. 分析品味时优先调用 get_taste_profile，它已聚合用户全部歌单与每首歌的喜欢程度（播放次数）。',
    '2. 推荐"用户可能喜欢但尚未收藏"的新歌：自由联想契合其口味的歌曲，再用 search_songs 逐一核实存在并取得真实 trackId，只有核实通过的才可入选。',
    `3. 用户期望新歌单默认包含约 ${targetCount} 首歌（除非用户另行指定数量）。`,
    `4. 你当前被授予的写权限：${allowed.length ? allowed.join('、') : '（只读，不能新建/修改/删除歌单）'}。未授予的操作不要尝试。`,
    '5. 生成歌单后，用简洁中文向用户说明：歌单名、选曲思路、代表曲目。全程使用简体中文。',
    '',
  ]

  if (Array.isArray(history) && history.length) {
    lines.push('=== 对话历史 ===')
    for (const turn of history) {
      if (!turn || !turn.content) {
        continue
      }
      const role = turn.role === 'assistant' ? '助手' : '用户'
      lines.push(`${role}：${String(turn.content)}`)
    }
    lines.push('')
  }

  lines.push('=== 用户本轮输入 ===')
  lines.push(String(prompt || ''))
  return lines.join('\n')
}

function cleanupSession(sessionId) {
  const key = String(sessionId)
  const entry = sessions.get(key)
  if (!entry) {
    return
  }
  if (entry.heartbeat) {
    clearInterval(entry.heartbeat)
    entry.heartbeat = null
  }
  for (const file of entry.tempFiles || []) {
    try {
      fs.rmSync(file, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }
  sessions.delete(key)
}

// ---------- Claude / Codex 流式解析 ----------

// Claude --output-format=stream-json 每行一个 JSON 事件。提取助手文本增量与工具调用。
function parseClaudeStreamLine(line, onEvent, acc) {
  let msg
  try {
    msg = JSON.parse(line)
  } catch {
    return
  }
  const type = msg.type
  if (type === 'assistant' && msg.message?.content) {
    for (const block of msg.message.content) {
      if (block.type === 'text' && block.text) {
        acc.text += block.text
        onEvent({ type: 'token', text: block.text })
      } else if (block.type === 'tool_use') {
        onEvent({
          type: 'tool',
          name: String(block.name || '').replace(/^mcp__[^_]+__/, ''),
          input: block.input || {},
        })
      }
    }
  } else if (type === 'result') {
    if (typeof msg.result === 'string' && msg.result && !acc.text) {
      acc.text = msg.result
    }
  }
}

// Codex exec --json 输出 JSONL 事件。结构按 item/event 提取助手文本与工具调用。
function parseCodexStreamLine(line, onEvent, acc) {
  let msg
  try {
    msg = JSON.parse(line)
  } catch {
    return
  }
  const emitText = (value) => {
    const text = typeof value === 'string' ? value : ''
    if (!text) {
      return
    }
    acc.text += text
    onEvent({ type: 'token', text })
  }
  const normalizeToolInput = (value) => {
    if (value && typeof value === 'object') {
      return value
    }
    if (typeof value === 'string' && value.trim()) {
      try {
        const parsed = JSON.parse(value)
        return parsed && typeof parsed === 'object' ? parsed : {}
      } catch {
        return {}
      }
    }
    return {}
  }
  const emitTool = ({ id = '', name = '', input = {}, output } = {}) => {
    if (!name) {
      return
    }
    if (!acc.codexToolIds) {
      acc.codexToolIds = new Set()
    }
    const toolId = String(id || '')
    if (toolId && acc.codexToolIds.has(toolId)) {
      return
    }
    if (toolId) {
      acc.codexToolIds.add(toolId)
    }
    const event = {
      type: 'tool',
      name: String(name).replace(/^mcp__.+__/, ''),
      input: normalizeToolInput(input),
    }
    if (output !== undefined) {
      event.output = output
    }
    onEvent(event)
  }

  // Codex 0.14x 的 JSONL 形态：外层是 item.started / item.completed，
  // 具体类型在 item.type 中。旧版则可能直接把事件类型放在外层，二者都兼容。
  const item = msg.item || msg.msg?.item
  if (item && typeof item === 'object') {
    const itemType = String(item.type || '')
    if (/agent_message|assistant|message/.test(itemType)) {
      emitText(item.text || item.message || item.delta || '')
      return
    }
    if (/tool|function|mcp/.test(itemType)) {
      emitTool({
        id: item.id || item.call_id,
        name: item.tool || item.name,
        input: item.arguments || item.input,
        output: item.result,
      })
      return
    }
  }

  const t = String(msg.type || msg.msg?.type || '')
  if (/error|failed/.test(t)) {
    const detail = msg.error?.message
      || msg.msg?.error?.message
      || msg.message
      || msg.msg?.message
      || (typeof msg.error === 'string' ? msg.error : '')
    if (detail) {
      acc.error = String(detail)
    }
    return
  }
  if (/agent_message|assistant|message/.test(t)) {
    emitText(msg.text || msg.message || msg.msg?.message || msg.delta || '')
  } else if (/tool|function|mcp/.test(t)) {
    emitTool({
      id: msg.id || msg.call_id || msg.msg?.id,
      name: msg.name || msg.tool || msg.msg?.name,
      input: msg.arguments || msg.input || msg.msg?.arguments,
      output: msg.output || msg.result,
    })
  }
}

function buildCliInvocation({ provider, cliPath, model, configPath, configOverrides = [] }) {
  if (provider === 'codex') {
    const command = String(cliPath || '').trim() || 'codex'
    const args = [
      'exec',
      '--json',
      '--skip-git-repo-check',
      // 歌单助手只通过 MCP 访问网易云，不需要让 Codex 任意改写本机文件。
      // 不再使用 --dangerously-bypass-approvals-and-sandbox：该参数会强制
      // danger-full-access，在启用了 requirements.toml / 企业权限策略的电脑上
      // 会被 Codex 直接拒绝。保留 never 是因为这是隐藏的非交互子进程；如果使用
      // on-request，MCP 调用会等待一个应用内无法显示的 Codex 审批框并被取消。
      '--sandbox',
      CODEX_SANDBOX_MODE,
      '-c',
      `approval_policy=${JSON.stringify(CODEX_APPROVAL_POLICY)}`,
    ]
    for (const override of configOverrides) {
      args.push('-c', override)
    }
    if (model) {
      args.push('-m', model)
    }
    // 显式用 “-” 要求从 stdin 读取，避免不同 Codex CLI 版本把空位置参数
    // 误判成子命令或交互输入。
    args.push('-')
    return { command, args, configArg: configPath, useConfigFile: true }
  }

  // 默认 Claude。
  const command = String(cliPath || '').trim() || 'claude'
  const args = [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    '--permission-mode',
    'bypassPermissions',
  ]
  if (configPath) {
    args.push(
      '--mcp-config',
      configPath,
      '--strict-mcp-config',
      '--allowedTools',
      `mcp__${MCP_SERVER_NAME}`
    )
  }
  if (model) {
    args.push('--model', model)
  }
  return { command, args, useConfigFile: false }
}

/**
 * 启动一次对话。Claude / Codex 适用；返回后通过 onEvent 推送事件，结束时触发 done 或 error。
 */
async function startChat(sessionId, options = {}) {
  const key = String(sessionId)
  const {
    provider = 'claude',
    cliPath = '',
    model = '',
    prompt = '',
    history = [],
    permissions = {},
    context = {},
    onEvent = () => {},
  } = options

  if (sessions.has(key)) {
    onEvent({ type: 'error', message: '该会话已有正在进行的请求' })
    return
  }

  // 歌单归属预分析只做本地 JSON 分类，不调用网易云工具。跳过 MCP 配置可避免
  // 把较长的登录 Cookie 塞进 Windows 命令行，也减少无关启动项和敏感信息暴露。
  const needsMcp = context?.task !== 'playlist-assignment-analysis'
  let mcp = { dir: '', configPath: '', configOverrides: [] }
  if (needsMcp) {
    try {
      const mcpEnv = buildMcpEnv(context, permissions)
      mcp = writeMcpConfigFile(provider === 'codex' ? 'codex' : 'claude', mcpEnv)
    } catch (error) {
      onEvent({ type: 'error', message: `准备 MCP 配置失败：${error.message || String(error)}` })
      return
    }
  }

  const invocation = buildCliInvocation({
    provider,
    cliPath,
    model,
    configPath: mcp.configPath,
    configOverrides: mcp.configOverrides,
  })
  const promptText = buildPromptText({ prompt, history, context, permissions })

  onEvent({ type: 'status', message: '正在启动 AI…' })

  let child
  try {
    child = spawnCli(invocation.command, invocation.args, {
      env: { ...process.env },
    })
  } catch (error) {
    cleanupTemp(mcp.dir)
    onEvent({ type: 'error', message: `无法启动 ${provider} CLI：${error.message || String(error)}` })
    return
  }

  // CLI 长时间无输出（思考 / 调工具 / 跑子任务）时，定时发心跳证明进程还活着，
  // 前端据此更新「已运行 Xs」并区分「慢」与「僵死」。
  let lastChunkAt = Date.now()
  const heartbeat = setInterval(() => {
    if (Date.now() - lastChunkAt >= 5000) {
      onEvent({ type: 'heartbeat' })
    }
  }, 5000)

  const entry = { child, cancelled: false, tempFiles: mcp.dir ? [mcp.dir] : [], heartbeat }
  sessions.set(key, entry)

  const acc = { text: '' }
  let stderrBuf = ''
  let stdoutBuf = ''

  const parseLine = provider === 'codex' ? parseCodexStreamLine : parseClaudeStreamLine

  child.stdout?.setEncoding('utf8')
  child.stdout?.on('data', (chunk) => {
    lastChunkAt = Date.now()
    stdoutBuf += chunk
    let idx
    while ((idx = stdoutBuf.indexOf('\n')) >= 0) {
      const line = stdoutBuf.slice(0, idx).trim()
      stdoutBuf = stdoutBuf.slice(idx + 1)
      if (line) {
        parseLine(line, onEvent, acc)
      }
    }
  })

  child.stderr?.setEncoding('utf8')
  child.stderr?.on('data', (chunk) => {
    stderrBuf += chunk
  })

  child.on('error', (error) => {
    clearInterval(heartbeat)
    cleanupSession(key)
    onEvent({ type: 'error', message: `${provider} CLI 执行出错：${error.message || String(error)}` })
  })

  child.on('close', (code) => {
    clearInterval(heartbeat)
    const wasCancelled = entry.cancelled
    // 冲刷残余缓冲
    if (stdoutBuf.trim()) {
      parseLine(stdoutBuf.trim(), onEvent, acc)
    }
    cleanupSession(key)
    if (wasCancelled) {
      onEvent({ type: 'error', message: '已取消' })
      return
    }
    if (!acc.error && (code === 0 || acc.text)) {
      onEvent({ type: 'done', text: acc.text })
    } else {
      const stderrDetail = stderrBuf
        .trim()
        .split(/\r?\n/)
        .filter((line) => !/^Reading prompt from stdin\.?\.?.*$/i.test(line.trim()))
        .slice(-3)
        .join(' ')
      const detail = acc.error || stderrDetail || `退出码 ${code}`
      onEvent({ type: 'error', message: `AI 运行失败：${detail}` })
    }
  })

  // 提示词通过 stdin 传入。
  try {
    child.stdin?.write(promptText)
    child.stdin?.end()
  } catch (error) {
    onEvent({ type: 'status', message: `写入提示词失败：${error.message || String(error)}` })
  }
}

function cleanupTemp(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true })
  } catch {
    // ignore
  }
}

function cancelChat(sessionId) {
  const key = String(sessionId)
  const entry = sessions.get(key)
  if (!entry) {
    return false
  }
  entry.cancelled = true
  try {
    entry.child.kill()
  } catch {
    // ignore
  }
  return true
}

module.exports = {
  startChat,
  cancelChat,
  isRunning,
  MCP_SERVER_PATH,
  MCP_SERVER_NAME,
  buildCliInvocation,
  writeMcpConfigFile,
  buildPromptText,
  buildPlaylistAssignmentPrompt,
  parseCodexStreamLine,
}
