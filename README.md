# 歌单墙 / Playlist Wall

歌单墙是一个面向网易云音乐的**非官方 Windows 桌面客户端**。

它既能承担日常播放，也能把分散、难翻、难搜的歌单摊成一整面适合搜索、拖拽、归类和持续整理的“歌单墙”。核心目标不是再做一个普通播放器，而是让**找歌和整理歌单更舒服**。

<img width="3334" height="1888" alt="歌单墙界面" src="https://github.com/user-attachments/assets/d3b6b936-7297-4428-b092-82e6db2533d5" />

[![最新版本](https://img.shields.io/github/v/release/maouzju/playlist-wall?display_name=tag&label=最新版本)](https://github.com/maouzju/playlist-wall/releases/latest)

## 当前版本能力

当前版本已经不只是旧 README 中的基础歌单墙，主要能力包括：

- **AI 歌单助手**：接入本机 Claude CLI、Codex CLI 或 Ollama，可分析收藏、推荐相似歌曲并生成歌单
- **自动歌单快照**：登录后在本地备份网易云歌单库，可补回丢失的收藏、自建歌单和歌曲
- **完整歌单管理**：新建、编辑、删除自建歌单，修改名称、简介和封面
- **更完整的播放体验**：桌面歌词、歌曲评论、音质选择、弱网自动降档和音量辅助调节
- **探索与演出**：每日推荐、社区精选、远程搜索、艺人聚合，以及可选的演出日历
- **应用内更新**：自动检查 GitHub Releases，支持一键下载并重启更新

## 下载

- Windows 发布版：<https://github.com/maouzju/playlist-wall/releases>
- 最新版本：<https://github.com/maouzju/playlist-wall/releases/latest>
- 发布物是可直接解压运行的 `.zip`，暂不提供安装器；解压后运行 `Playlist Wall.exe`
- 后续版本可在“设置 → 版本更新”中检查并一键更新

## 功能

### 歌单整理

- 高密度瀑布流展示全库歌单，按“自己创建 / 收藏订阅 / 探索歌单 / 艺人歌单”分区
- 支持拖动歌单卡片调整顺序，并持久保存自建歌单的排列和折叠状态
- 支持歌单内拖拽排序、跨歌单拖拽移动，以及“我喜欢的音乐”复制式拖拽
- 支持 `Ctrl` 多选、`Shift` 范围选择，对多首歌曲批量移动、添加或移除
- 可将歌曲置顶，或按相同艺人位置智能插入目标歌单
- 删除订阅歌单后提供 20 秒撤销入口
- 可新建、编辑和删除自建歌单，并修改歌单名称、简介及封面

### 搜索与发现

- 全局搜索歌单、歌曲、专辑和歌手，也可直接远程查找歌曲
- 探索分区支持每日推荐、社区精选和远程歌单搜索
- 可直接收藏探索歌单，或把其中歌曲加入自己的歌单
- 艺人分区按艺人聚合曲库，可从歌曲右键菜单快速跳转
- 可为歌单请求相似推荐曲目，也可把某首歌发送给 AI 继续推荐
- 可选开启演出分区，按城市或场馆筛选相关演出

### 播放与互动

- 二维码登录网易云音乐，不依赖本机网易云客户端
- 支持播放、暂停、切歌、进度跳转、音量调节和当前歌曲定位
- 支持标准、极高、无损和“最佳可用”音质，并可根据网络状况自动调整
- 支持独立桌面歌词窗口
- 可选开启歌曲评论入口，查看、点赞、回复和发布网易云评论
- 可设置“按住热键 + 鼠标滚轮”调节应用音量或系统音量

### 性能与数据安全

- 优先使用本地缓存秒开歌单墙，再在后台渐进补全曲目和云端变化
- 缓存目录可自行修改，默认放在程序目录旁的 `Playlist Wall Cache`
- 每次登录完成后自动生成歌单快照；恢复采用**只补不删**策略，不会删除当前已有内容
- 登录态优先使用 Electron `safeStorage` 做系统级保护

## AI 歌单助手（可选）

AI 助手默认关闭，需要先在设置中启用，并确保本机已经安装以下任一 CLI：

- [Claude CLI](https://docs.anthropic.com/en/docs/claude-code)
- [Codex CLI](https://github.com/openai/codex)
- [Ollama](https://ollama.com/)

Claude / Codex 通过应用内置的 MCP 工具读取歌单、搜索歌曲并执行获准操作；Ollama 使用本地模型完成分析和推荐。

AI 权限可分别控制：

- 生成新歌单：默认开启
- 修改已有歌单：默认关闭
- 删除歌单：默认关闭

> 使用云端 AI CLI 时，提示词及必要的音乐偏好信息可能会发送给对应服务商；Ollama 的模型推理在本机进行，但歌曲检索和歌单操作仍需访问网易云相关接口。

## 快速开始

需要 Node.js 和 npm。

```bash
npm install
npm start
```

首次启动后使用网易云音乐 App 扫码登录，即可进入歌单墙。

## 测试与打包

```bash
npm run test:node
npm run test:ui
npm run dist:win
```

- `test:node`：运行主进程、偏好、更新、缓存、快照、网易云服务和 AI CLI 等单元测试
- `test:ui`：运行 Playwright Electron UI 测试
- `dist:win`：生成 Windows x64 解压版及发布用 `.zip`

## 快捷操作

| 按键 | 功能 |
|------|------|
| `/` | 聚焦搜索框 |
| `Space` | 播放 / 暂停 |
| `1` / `2` / `3` / `4` | 切换“自己创建 / 收藏订阅 / 探索歌单 / 艺人歌单” |
| `P` / `N` | 上一首 / 下一首 |
| `Esc` | 关闭菜单、面板或提示，也可清空当前选择 |

## 项目结构

```text
src/main/       Electron 主进程、网易云接口、更新、缓存、登录态与歌单快照
src/main/ai/    Claude / Codex / Ollama 运行时及网易云 MCP 工具
src/renderer/   歌单墙界面、搜索、播放、歌词、评论、AI、拖拽与设置
tests/          Node.js 单元测试与 Playwright Electron UI 测试
scripts/        启动、第三方许可、Windows 打包与发布辅助脚本
assets/         应用图标资源
docs/           接口集成与兼容性记录
```

## 技术栈

- Electron
- NeteaseCloudMusicApi
- Playwright
- MCP（AI 工具调用）

网易云接口实现与调研记录见 [docs/netease-integration-notes.md](docs/netease-integration-notes.md)。

## 本地数据与登录态

- 登录态、偏好设置、窗口状态和播放统计写入 Electron 的 `userData` 目录
- 歌单缓存与快照默认写入程序旁的 `Playlist Wall Cache`，可在设置中更改缓存目录
- 登录 cookie 保存在 `userData/session.json`；支持时会先使用 Electron `safeStorage` 加密
- 不支持 `safeStorage` 时会退回明文持久化，并在应用内给出警告
- 旧版本留下的明文登录态会在条件允许时自动迁移到受保护存储
- 在共享设备上使用时，建议退出登录，或手动清理本地缓存及登录态文件

## 注意事项

- 需要可用的网易云音乐账号和网络连接
- 项目依赖社区维护的非官方接口，接口变化可能导致部分功能暂时不可用
- 某些私密歌单、歌曲或音质会受到账号权限和版权限制
- 歌单快照恢复只会恢复快照中已经完整保存的内容，并且仅允许恢复到同一个网易云账号

## 非官方声明

- 本项目是独立第三方客户端，与网易云音乐、NetEase Cloud Music 及其关联方不存在隶属、赞助或官方合作关系
- “网易云音乐”、“NetEase Cloud Music”及相关名称、标识和界面素材的权利归各自权利人所有
- 本项目为个人兴趣开发，主要用于学习与技术交流
- 开源代码不代表对第三方服务、品牌、音乐内容、专辑封面或接口返回数据拥有任何权利

完整说明见 [DISCLAIMER.md](DISCLAIMER.md)。

## 开源合规

- 第三方 npm 依赖许可证清单见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- 依赖变更后运行 `npm run third-party:notices` 重新生成清单

## License

MIT，见 [LICENSE](LICENSE)。
