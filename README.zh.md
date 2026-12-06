# MAM（Multi-Agent Monitor）· 多任务监管器

<img src="icon.svg" alt="MAM（Multi-Agent Monitor）Logo" width="72" align="right" />

> **v1.2.5** · Author: **Yuze_Edward**
>
> [中文](README.zh.md) · [English](README.md)

A human-in-the-loop handoff monitor for multi-agent **DeepSeek Harness**.

## 本地优先

交接库默认保存在本机 `~/.dsh/handoff/handoff.sqlite`，插件不会把卡片正文或会话输出上传到云端。涉及敏感交接时，建议本地运行 DSH 和本插件。

本仓库只包含 DSH 插件，不包含独立的本地桌面程序。如果你要发布配套本地程序，请单独打包/单独仓库，并先移除本机路径、凭据、日志和真实交接数据。

## 两个版本

- **MAM-plugin**：本仓库的 DSH 插件版，在 DeepSeek Harness 里运行，交接数据保存在本机。
- **MAM-local**：独立的本地版，面向想要单独本地工作区的用户；不是插件的安装依赖，单独仓库维护。

两个版本都遵循本地优先：交接内容只留在用户机器上。拆成两个仓库，插件用户不需要被迫安装桌面程序，插件 Release 也不包含本地版文件。

多角色协作的“人肉监管层”：角色负责产出内容，你负责决定发给谁、什么时候发；插件只负责登记、提醒、复制和状态，不自动把角色串起来。

升级说明：旧版复制即标转发。升级后旧「已转发」卡一次性转为「已复制」，请核实实际发送情况后确认。每位收件人单独建卡。

### 截图（v1.2.5）

![v1.2.5 侧栏监管器](docs/handoff-preview.png)

![v1.2.5 弹窗](docs/handoff-dialog.png)

![v1.2.5 浮窗](docs/handoff-float.png)

[基础交接演示（v1.0，独立浏览器测试环境，虚构任务）](docs/handoff-demo.webm)

---

## 为什么做这个

多角色协作很强大，但**完全自动地让角色互相交接**有两个问题：

1. **贵**：每个角色都要持续运行、读上下文、生成内容，token 和费用会快速累积。
2. **容易钻牛角尖**：角色之间自动来回，可能陷入没有必要的循环。

这个插件不是自动编排器，也不是多 Agent 自治框架。它解决的是另一类需求：

> 我确实有多个角色要协同，但**只有人才能判断哪些任务值得执行**。  
> 我不需要所有角色一直自动对话，我只需要一个地方能看到“谁要发给谁、编号是什么、正文是什么”，然后由我复制、粘贴、决定下一步。

所以它的核心是 **human-in-the-loop**：

- 角色只在需要时产出 `handoff` 内容
- 监管器把多个角色的任务汇总到同一张面板
- 你点「一键复制」，粘贴给对方
- 你点「已阅」，或者点「回溯」撤销误触
- 不自动发消息、不自动执行、不自动串角色

未来它可以是一个可选插件：需要时用来监管，不需要时完全不用；它不会替你做决定。

### 适合谁

- 有 3–5 个 AI 角色（如 CTO / QAE / FSE / PM / OPS）需要协作
- 希望由人控制节奏，避免全自动烧 token
- 需要跨角色提醒“这个编号要发给谁”
- 想保留复制粘贴的手动确认

### 不适合谁

- 想要全自动多 Agent 编排、无需人介入的流水线
- 完全不需要角色编号和交接内容的场景

---

## 功能

- **顶部按钮 + 两种显示位置**：弹窗，或 DSH 右侧栏 Tab；右侧栏可浮窗、回侧栏，模式会记住
- **浮窗透明度**：点「透明度」弹出横向滑杆；文字/卡片/窗口一起变透明；0% 约 30% 不透明，10% 仍为 30%，之后递增到 100% 完全不透明
- **浮窗固定大窗**：从侧栏点「浮窗」时按 800×600（4:3）打开（随屏幕收敛），完整显示 3 个角色列和第二行
- **固定 6 个角色工作区**：大屏 3 列 × 2 行；超过 6 个角色时整页下拉，不再做任务分页
- **每个角色内部独立滚动**：任务卡多时只滚该角色列，页面高度不跳动；点“已阅”后空出的位置仍保留为工作区
- **悬停正文浮层**：鼠标停在任务卡上，浮层显示完整正文；正文只在本机读取
- **角色分组**：按发件角色分列，每列是卡片；支持 CTO、QAE、FSE、PM、OPS 以及自定义角色
- **角色独立配色**：所有角色都从 Apple 系统色板里随机分配颜色，分配结果保存在本机 handoff 库；没有角色名白名单，扫描和重启后颜色保持固定
- **卡片内容**：编号、`→ 收件人`、时间、状态
- **一键复制**：复制该卡的完整正文；如果正文里没有卡片来源编号/ref ID，会自动补在第一行。实际发送后点「我已转发」，拿到对方回执后点「已收到对方回执」
- **已阅**：归档；**回溯**：恢复最近 1 / 3 / 5 条已阅（底部可设，默认 3，最多 5）
- **清空**：两次确认清空所有角色的全部任务；保留角色列表和角色名
- **角色管理**：顶部「角色」扫描当前可见工作区会话；已归档、已隐藏、子会话和 agent preset 不进入候选；勾选保留角色；可手动添加、恢复自动
- **工作区标题为准**：不再维护角色名白名单，也不改写标题；左侧工作区/会话标题就是 MAM 里显示的角色名
- **显示身份**：`handoff_create` 的 `from` 归一化到工作区角色；模型自称 `lead` 也会落到正确列，但不改写模型 prompt
- **侧栏扫描**：侧栏「扫描」列出扫描到的所有角色并默认勾选有任务/会话/preset 证据的角色；旧配置角色显示为「仅配置」且不勾选；点「保留选中」后只保留勾选角色
- **自动记录工作**：已配置角色完成一轮回复后，助手输出自动写成一张待转发卡到董事长，不依赖 `handoff_create`；设 `DSH_HANDOFF_AUTO_RECORD=0` 可关闭
- **语言开关**：中文 / English；选择保存在本机，作用于侧栏、弹窗、扫描面板、角色管理和状态标签
- **角色身份**：工作区标题作为角色显示；`handoff_create` 的 `from` 会归一化到该角色，模型自称 lead 也会落到正确角色列；不改写模型 prompt
- **角色改名**：角色名旁小笔；只改显示名，工作区标题仍是规范键；改名会持久保存，扫描时显示别名和规范名，不会重复生成角色
- **直接移除角色**：角色名旁 ×；只移除列，任务保留，可在「角色」里勾回
- **董事长显示**：`to=董事长` 自动显示当前 DSH 用户名（如 `<user>`），取不到时显示“用户”
- **7 天 / 长期保留**：绿色 7 天，红色长期；正文随记录清理
- **跟随 DSH 主题**：浅色/深色都使用 DSH 的语义 token
- **零原生依赖**：使用 DSH 自带 Node 24 的 `node:sqlite`，不需要安装 SQLite、Node、Python

---

## 安装

在 DSH 里用 **Plugins → Add plugin** 选择本目录，或由 agent 用：

```text
plugin_manager install_bundle
target: <本目录绝对路径>
```

> **安装或更新后，请重启一次 DSH。**
> 刷新页面可能已经能看到面板，但 Host 侧的工具、协议、扫描和自动记录是在 DSH 启动时加载的。只刷新页面时，这些功能要等下一次 DSH 启动才生效。

Windows 跨盘注意：DSH profile 在 C: 而插件目录在别的盘时，pnpm 的跨盘链接会失效。可以建一个目录联接再从 C: 安装：

```bat
mklink /J C:\Users\<you>\dsh-handoff <你的工作区>\handoff-dsh
```

然后安装 `C:\Users\<you>\dsh-handoff`。

安装并重启 DSH、打开会话后，会话标题区应出现「多任务监管器」；工具列表里应出现 `handoff_create`。

---

## 角色交接协议

这是插件能工作的前提。协议默认启用；如确需关闭全局协议，在宿主启动环境设置 DSH_HANDOFF_PROTOCOL=0；详细说明见 [docs/PROTOCOL.md](docs/PROTOCOL.md)。

### 自动记录工作

已配置角色完成一轮回复后，插件用这一轮的助手文本自动生成一张“该角色 → 董事长”的待转发卡，不依赖 `handoff_create`。角色从 agent preset 或工作区会话标题识别；中止的轮次、空输出、已经调用过 `handoff_create` 的轮次会跳过。数据只保存在本机 handoff 库。角色是在这一轮结束后才加入的，不会补建这一轮的卡。宿主启动前设 `DSH_HANDOFF_AUTO_RECORD=0` 可关闭。

1. **每条回复第一行必须是本角色的消息编号**

   ```text
   <ROLE>-YYYYMMDD-NNN
   ```

   示例：`CTO-20260101-101`。当天递增，00:00 清零。

2. **给用户看的说明，和给其他角色看的内容分开**

3. **给其他角色的内容放在 `handoff` 代码块里**

   ````markdown
   ```handoff
   CTO → QAE · CTO-20260101-102
   这里是完整正文。
   可以是多行。
   ```
   ````

4. **调用 `handoff_create` 时把完整正文传给 `content`**

   ```json
   {
     "from": "CTO",
     "to": "QAE",
     "refId": "CTO-20260101-102",
     "content": "这里是 handoff 块内的完整正文，不要传摘要。",
     "source": "可选"
   }
   ```

5. 没有交接时不要调用 `handoff_create`
6. 给用户本人时 `to` 写 `董事长`（内部标记）；界面自动显示 DSH 用户名

> 应用能强制的是工具参数和系统提示；无法逐条审查角色的聊天记录。如果角色不按协议输出，就没有可复制的完整正文。

---

## 使用流程

1. 在 CTO 会话里让 CTO 按协议给 QAE 一条任务。
2. CTO 调用 `handoff_create`，监管器 CTO 列出现一张卡。
3. 打开多任务监管器，点「一键复制」。
4. 到 QAE 会话粘贴，发送。
5. 回来点「我已转发」。收到 QAE 的回复再点「已收到对方回执」归档；误触可以回溯。
6. QAE 完成后，再按协议给 CTO 或 FSE 生成下一条。

监管器**不会自动发送**，也不会自动让角色继续执行；复制粘贴这一步由你完成。这正是它省 token 的地方。

---

## 角色管理

- 顶部 **角色**：扫描已有任务、DSH 会话标题、agent preset，列出扫描到的角色
- 勾选要保留的角色 → **保存选择**：只显示这些角色
- **自动角色**：恢复成「固定 CTO/QAE/FSE + 有任务的角色」
- **手动添加**：扫描不到时输入角色名
- 角色名旁 **小笔**：改显示名
- 角色名旁 **×**：直接移除该列；任务数据保留
- 清空保留手选角色与别名，自动角色随当前数据重新计算

---

## 数据与隐私

- 默认数据库：`~/.dsh/handoff/handoff.sqlite`，可用 `DSH_HANDOFF_DB` 覆盖
- 表 `handoffs`：编号、发件角色、收件角色、正文、状态、误触前状态、来源、时间
- 表 `settings`：保留策略、回溯条数、角色显示名、保留角色列表
- 默认 **7 天**删除记录和正文；可开长期保留
- 正文只存在本机，不上传；数据库不进仓库
- 所有路由使用 DSH 宿主认证。写入须提交 application/json 和 X-Handoff-Request: 1。

---

## HTTP 接口

- `GET /x-handoff/list` → 任务、计数、设置、保留天数、DSH 用户名
- `GET /x-handoff/content?id=…` → 按需读正文；列表仅返回摘要字段，客户端内部拉取全部分页，不再显示翻页控件。
- `GET /x-handoff/roles` → 扫描角色
- `POST /x-handoff/roles` `{roles: string[] | null}`
- `POST /x-handoff/action` `{id, action: "copy" | "forward" | "receive" | "read"}`
- `POST /x-handoff/restore` `{count?: 1..5}`
- `POST /x-handoff/settings` `{keepForever?: boolean, historyDepth?: 1|3|5}`
- `POST /x-handoff/role` `{role, name}`
- `POST /x-handoff/clear` `{confirm: true}`

---

## 依赖

- **不需要**安装 Node、pnpm、SQLite、Python
- 使用 DSH Node 24 内置的 `node:sqlite`，没有 `better-sqlite3` 这类原生编译依赖
- 插件本身没有 npm 依赖，也没有构建步骤
- 未来 Tauri 小窗需要 Windows WebView2（Win10/11 通常自带）；SQLite 随应用静态链接

---

## 测试

```bash
npm test
```

`scripts/selftest.mjs` 使用临时 SQLite 验证：

- 建卡、计数、角色统计
- 已阅 → 回溯
- 角色保留 / 改名 / 清空
- 设置持久化

---

## 限制

- 目前只做 DSH，版本验证于 `0.2.3-alpha.2`
- 界面文案为中文；locale 已有中/英元数据
- 不自动发送、不自动执行；后续版本再考虑拖拽交接
- 插件面向已认证的本地 DSH 会话。
- 视觉验收依赖实际 DSH 页面；安装验证只能确认工具、槽位和接口

---

## Roadmap

- **1.x**：拖拽交接 —— 从角色 A 列拖到角色 C 列，C 回复“收到”，执行完再吐出新任务给 B
- 任务状态机：`pending → assigned → accepted → running → done → next`
- Codex / WorkBuddy 适配与 Tauri 小窗（可选）

---

## 作者

**Yuze_Edward**

## 联系方式

- 邮箱：**yuze_edward@163.com**
- 安全问题：见 `SECURITY.md`

## License

Community core: **Apache License 2.0** (see `LICENSE`).

商业授权可咨询：企业功能、支持、定制合作可另行沟通；交付范围与费用以单独书面协议为准。详见 `LICENSING.md` 和 `COMMERCIAL.md`。

The Apache-2.0 license permits commercial use of the community core; the commercial edition is a separate offer, not a restriction on Apache-2.0 rights. The project name and logo are not licensed for reuse; see `TRADEMARK.md`.

---

[中文](README.zh.md) · [English](README.md)
