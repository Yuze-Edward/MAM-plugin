# 发布与开源清单

## 1. 依赖有多重

当前 DSH 插件是**零额外安装**：

| 项 | 需要装吗 | 说明 |
|---|---|---|
| Node.js | 不要 | DSH 自带 Node 24 |
| pnpm | 不要（终端用户） | 只有 DSH 安装本地 bundle 时内部用 |
| SQLite | 不要 | 用 Node 24 内置 `node:sqlite`，不是 `better-sqlite3` |
| Python / 编译器 | 不要 | 没有原生模块、没有构建步骤 |
| 数据库服务 | 不要 | 单文件 SQLite，位于 `~/.dsh/handoff/handoff.sqlite` |

未来如果做 Tauri 跨宿主小窗：

- Windows 需要 **WebView2**（Win10/11 通常自带；安装包可以带 bootstrapper）
- SQLite 会随 Tauri 应用静态链接，仍然不需要用户单独装数据库
- 用户不需要 Node、pnpm、Python

## 2. 上传 GitHub 前

- **只上传 `handoff-dsh/` 这个 bundle**，不要上传 `your-project/userdata`、DSH session 日志、`~/.dsh` 目录。
- `.gitignore` 已排除：`node_modules/`、`*.sqlite`、`*.db`、`*.log`、`.env`、`dist/`、`userdata/`。
- 检查 README / docs / 截图里有没有：
  - `C:\Users\<user>`、`X:\...` 这类个人绝对路径
  - 真实项目名、真实角色对话、真实编号
  - token、API key、cookie、session id
- 本仓库的 README 已用 `<you>` / `<你的工作区>` 占位；本地安装说明里的实际路径不要提交。
- `LICENSE` 是 **FSL-1.1-Apache-2.0**，版权人是 **Yuze_Edward**；商业企业版另见 `LICENSING.md` / `COMMERCIAL.md`。
- 如果之前的提交里已经带过个人文件，**删掉文件不等于删掉历史**；用 `git filter-repo` / BFG 清理历史，泄露过的密钥要轮换。
- `package.json` 里：

```json
"private": true,
"repository": { "type": "git", "url": "https://github.com/<you>/dsh-handoff.git" },
"homepage": "https://github.com/<you>/dsh-handoff#readme",
"bugs": { "url": "https://github.com/<you>/dsh-handoff/issues" }
```

`private: true` 会阻止 `npm publish`；只发 GitHub 时保留没问题，要发 npm 就删掉。

## 3. 在 DSH 里发布

DSH 的插件单位是 **bundle 包**，发布前检查：

1. `package.json`
   - `name` 用唯一 scope，例如 `@yourname/dsh-handoff`
   - `version` 语义化版本
   - `dsh.bundle.patch` 指向 `cordis.patch.yml`
   - `dsh.client.platform/inject`
   - `exports` 包含 `./client`、`./locale/*.json`、`./icon`、`./package.json`
   - `files` 包含全部运行时文件、locale、docs、icon
   - `engines.dsh` 写明兼容范围，例如 `>=0.2.3-alpha.2`
2. 展示资源
   - `locale/zh.json` / `locale/en.json` 的 `meta.title`、`meta.description`、`meta.detail`
   - `icon.svg/png`（≤256 KiB）
   - `docs/DETAIL.md` 只写已实现和已验证行为
3. 内容隔离
   - 不把 `~/.dsh/handoff/handoff.sqlite`、日志、截图里的真实数据打进包
   - 不把个人绝对路径写进 README / DETAIL
4. 验证
   - 在干净 profile 里 `plugin_manager install_bundle` 安装
   - 确认工具 `handoff_create`、弹框按钮、7 天开关
   - 检查 DSH 版本兼容；不兼容时不要靠改版本硬装
5. 分发方式
   - **本地/GitHub**：`plugin_manager install_bundle` 指向包目录
   - **npm**：发布后安装 `@yourname/dsh-handoff`
   - **插件市场**：market 是索引方维护的，当前工具只有 list/install，没有 publish API；提交给索引维护者，按其要求提供包名、版本、图标、详情
6. 安全
   - 核对 /x-handoff 使用宿主认证，未认证的请求应被拒绝
   - 不要把 DSH 端口暴露到公网
   - 长期保留开启后会保留正文；默认 7 天删除

## 4. 隐私设计

- 工具接收 `content`，正文用于「一键复制」和本机悬停预览；列表响应不返回正文，不上传
- `title` 始终为空
- 读取 DSH 账号 profile 的显示名用于目标标签，不写入数据库
- 默认 7 天删除正文和记录，可关掉自动清理
- 数据库在用户本机 `~/.dsh/handoff/`，不进仓库
- 安装后角色要遵守 [PROTOCOL.md](docs/PROTOCOL.md)：每条回复有编号，对外内容放 `handoff` 块

## 5. v1.2.6 发布前检查

- [x] `package.json` version `1.2.5`、author `Yuze_Edward`、FSL-1.1-Apache-2.0
- [x] `README.md` / `README.zh.md` 说明用途、适用/不适用、协议、角色管理、数据/API
- [x] `CHANGELOG.md`
- [x] `npm test` 通过（临时 SQLite 的建卡/回溯/角色/清空）
- [ ] GitHub 仓库地址（`repository` / `homepage` / `bugs`）
- [ ] 一张实际运行截图（浅色或深色）
- [ ] 在干净 profile 安装一次并目视确认
- [ ] 提交给插件市场（索引方维护，无 publish API）

## 6. 下一版

- Tauri + WebView2 跨宿主小窗
- Codex MCP 适配
- 弹框里的角色竖列拖拽：A 把任务拖到 C → C 收到 → 执行 → 产出下一步给 B
