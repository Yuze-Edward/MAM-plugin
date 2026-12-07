# MAM (Multi-Agent Monitor)

<img src="icon.svg" alt="MAM (Multi-Agent Monitor) logo" width="72" align="right" />

> **v1.2.6** · Author: **Yuze_Edward**
>
> [English](README.md) · [中文](README.zh.md)

A human-in-the-loop handoff monitor for multi-agent **DeepSeek Harness**.

## Local-first

The handoff database lives on this machine (`~/.dsh/handoff/handoff.sqlite` by default). The plugin does not upload card content or session output to a cloud service. For sensitive handoffs, run DSH and this plugin locally.

This repository ships the DSH plugin; it does not include a separate local desktop application. If you publish a companion program, keep it in its own package or repository and remove local paths, credentials, logs, and real handoff data first.

## Free edition and commercial license

The free Community edition supports up to **6 monitored work roles**. **6 is the recommended setup** for the plugin and the companion local edition.

If you need to monitor more than 6 roles, a commercial license is required. This is a paid feature; pricing and availability may evolve. Contact **Yuze_Edward** at **yuze_edward@163.com**.

Role counting is per machine and only covers active monitored work roles. The chairman destination and historical cards do not count. Existing cards are not deleted when a role is disabled.

Community source is **source-available** under `FSL-1.1-ALv2` (not OSI open source). The commercial edition is separately licensed. Earlier MIT/Apache-2.0 copies retain their original rights.

## Editions

- **MAM-plugin** — the DSH plugin in this repository. It stores handoffs locally and runs inside DeepSeek Harness.
- **MAM-local** — a separate local companion for users who want a standalone local workspace. It is not required by the plugin and is maintained as its own repository.

Both editions follow the same local-first rule: handoff content stays on the user's machine. The local edition is separate so plugin users are not forced to install a desktop app, and the plugin release does not ship local-only files.

It is the human supervision layer for multi-role work: roles produce content, you decide who receives it and when; the plugin only records, reminds, copies, and tracks status. It does not chain roles automatically.

Upgrade: older releases treated copies as forwarded. Those cards are migrated once to copied for manual confirmation. Create a separate card per recipient.

### Screenshots (v1.2.6)

![v1.2.6 sidebar monitor](docs/handoff-en-preview.png)

![v1.2.6 dialog](docs/handoff-en-dialog.png)

![v1.2.6 floating panel](docs/handoff-en-float.png)

[Basic handoff walkthrough (v1.0, isolated browser fixture, sample tasks)](docs/handoff-demo.webm)

---

## Why this exists

Multi-role collaboration is powerful, but **fully automatic role-to-role handoff** has two problems:

1. **Cost.** Every role keeps running, reading context, and generating content. Tokens and spend pile up quickly.
2. **Loops.** Roles can bounce work back and forth without making real progress.

This plugin is not an autonomous orchestrator. It is for a different need:

> I do have multiple roles collaborating, but **only a human can decide which tasks are worth executing**.  
> I do not need every role running all the time. I need one place that shows who should send what to whom, with the task id and the exact content, so I can copy, paste, and decide the next step.

So the core is **human-in-the-loop**:

- Roles emit a `handoff` block only when needed
- The monitor aggregates tasks from multiple roles in one panel
- You click **Copy**, paste into the target role
- You click **Read**, or **Undo** if you clicked by mistake
- No auto-send, no auto-execute, no automatic role chaining

It can be an optional plugin: use it when you need supervision, ignore it when you do not. It never decides for you.

### Who it is for

- Teams with 3–5 AI roles (CTO / QAE / FSE / PM / OPS, or custom roles) that collaborate
- People who want a human to control the pace and avoid unnecessary token spend
- Workflows that need a cross-role reminder: “this task id goes to that role”
- People who prefer explicit copy/paste confirmation

### Who it is not for

- Fully autonomous multi-agent pipelines with no human in the loop
- Workflows that do not need role message ids or handoff content

---

## Features

- **Header button + two display locations**: a dialog, or a DSH right-sidebar tab; the sidebar can float or dock back, and the choice is remembered
- **Floating opacity**: a horizontal slider popover fades the whole window, text included; 0% is about 30% opaque, 10% stays at 30%, then rises to 100% opaque
- **Fixed large float**: the 浮窗 button opens an 800×600 (4:3) panel (clamped to the viewport), fully showing three role columns and the second row
- **Fixed six-role work area**: 3 columns × 2 rows on wide screens; more roles scroll the page, with no task pagination
- **Per-role scrolling**: extra cards scroll inside their own role column; reading a card leaves the work area in place
- **Hover body panel**: hovering a task card shows the full body locally
- **Role columns** by sender: CTO / QAE / FSE / PM / OPS and custom roles
- **Distinct role colors**: every role is randomly assigned an Apple-system color and the assignment is stored in the local handoff database; no role-name whitelist, and the color stays stable across scans and restarts
- **Task card**: message id, `→ recipient`, time, status
- **Copy once**: copies the exact handoff body; if the card's source/ref ID is not already in the body, it is prepended automatically. Confirm forwarding after sending, then confirm receipt when the recipient replies
- **Read**: archive a card; **Undo**: restore the last 1 / 3 / 5 read cards (default 3, max 5)
- **Clear**: two-step confirmation; clears all roles' tasks while keeping the role list and names
- **Role manager**: scans visible workspace sessions; archived, hidden, and child subagent sessions are excluded; choose which roles to keep; add manually; restore automatic mode
- **Workspace title is authoritative**: no role-name whitelist and no title remapping; the left workspace/session title is the role name shown in MAM
- **Display identity**: `handoff_create` normalizes `from` to the workspace role, so a model that calls itself `lead` still lands in the correct column without rewriting the model's prompt
- **Sidebar scan**: lists every discovered role; roles with task/session/preset evidence are preselected, old configured-only roles show as “configured only” and stay unchecked; “Keep selected” saves only the checked roles
- **Automatic work record**: when a configured role completes a turn and its reply contains a `handoff` block, the plugin creates a pending card to the target named in that block — no `handoff_create` call required; a reply without a handoff block is not turned into a chairman card. `DSH_HANDOFF_AUTO_RECORD=0` disables it
- **Language switch**: 中文 / English; the choice is saved locally and applies to the sidebar, dialog, scan panel, role manager, and status labels
- **Role identity**: the session role is used for display and `handoff_create` is normalized to that role, so a model that calls itself `lead` still lands in the correct role column; the model prompt is not rewritten
- **Rename a role**: pencil next to the role name; only the display name changes. The workspace title remains the canonical key, the rename is persisted, and scan shows the alias together with the canonical name instead of creating a duplicate
- **Remove a role**: × next to the role name; hides the column, tasks are retained and can be restored
- **Chairman label**: `to=董事长` displays the current DSH user name (e.g. `<user>`); falls back to “用户”
- **Retention**: green = 7 days, red = keep forever; body is stored for copying and deleted with the record
- **Follows the DSH theme**: light and dark surfaces use DSH semantic tokens
- **No native dependencies**: uses the built-in `node:sqlite` in DSH's Node 24; no SQLite/Node/Python install

---

## Install

In DSH: **Plugins → Add plugin**, select this directory. Or ask an agent to run:

```text
plugin_manager install_bundle
target: <absolute path to this directory>
```

> **After installing or updating, restart DSH once.**
> A page refresh can show the panel, but the Host-side tool, protocol, scan, and auto-record features load at DSH startup. If you only refresh, they will not work until the next DSH launch.

Windows cross-drive note: when the DSH profile is on C: and the plugin lives on another drive, pnpm’s cross-drive link fails. Create a junction and install from C::

```bat
mklink /J C:\Users\<you>\dsh-handoff <your-workspace>\handoff-dsh
```

Then install `C:\Users\<you>\dsh-handoff`.

After restarting DSH and opening a session, the conversation header should show the **MAM handoff entry**, and the tool list should include `handoff_create`.

---

## Handoff protocol

This is required for copying to work. The protocol is enabled by default; set DSH_HANDOFF_PROTOCOL=0 before host startup only if you need to disable the global section. Full details: [docs/PROTOCOL.md](docs/PROTOCOL.md).

### Automatic work record

When a configured role completes a turn, the plugin creates one pending card to 董事长 from that role, using the turn's assistant text. This works without `handoff_create`. The role is inferred from the agent preset or workspace session title; aborted turns, empty output, and turns that already called `handoff_create` are skipped. Data stays in the local handoff database. A role added after a turn has completed does not backfill that turn. Set `DSH_HANDOFF_AUTO_RECORD=0` before host startup to disable it.

1. **The first line of every reply is the role message id**

   ```text
   <ROLE>-YYYYMMDD-NNN
   ```

   Example: `CTO-20260101-101`. Increment during the day; reset at 00:00.

2. **Separate user-facing explanation from role-facing content**

3. **Put role-facing content in a `handoff` code block**

   ````markdown
   ```handoff
   CTO → QAE · CTO-20260101-102
   The complete body goes here.
   It can span multiple lines.
   ```
   ````

4. **Call `handoff_create` with the exact body**

   ```json
   {
     "from": "CTO",
     "to": "QAE",
     "refId": "CTO-20260101-102",
     "content": "The exact body from the handoff block, never a summary.",
     "source": "optional"
   }
   ```

5. Do not call `handoff_create` when there is no handoff
6. For the user, write `to` as `董事长` (internal marker); the UI shows the DSH user name

> The app can enforce tool parameters and the system prompt. It cannot audit every chat reply. If a role ignores the protocol, there is no complete body to copy.

---

## Workflow

1. Ask CTO to hand off a task to QAE using the protocol.
2. CTO calls `handoff_create`; a card appears in the CTO column.
3. Open the monitor and click **Copy**.
4. Paste into QAE and send.
5. Confirm forwarding after sending. Archive only when the recipient acknowledges. Use Undo to reopen.
6. When QAE is done, it creates the next handoff to CTO or FSE.

The monitor **does not send or execute anything**. Copy/paste is yours. That is exactly where it avoids unnecessary token spend.

---

## Role management

- **Roles** in the header: scans existing tasks, DSH session titles, and agent presets
- Check the roles to keep → **Save selection**; only those columns are shown
- **Automatic roles**: fixed CTO/QAE/FSE + roles that have tasks
- **Add manually** when scanning finds nothing
- **Pencil** next to a role: rename the display name
- **×** next to a role: hide that column; task data is retained
- Clearing tasks keeps the current role list

---

## Data and privacy

- Default database: `~/.dsh/handoff/handoff.sqlite`; override with `DSH_HANDOFF_DB`
- `handoffs`: id, sender, recipient, body, status, previous status, source, timestamps
- `settings`: retention mode, undo depth, role display names, kept roles
- Default **7 days** deletion, including the body; long-term retention is optional
- Bodies stay on the local machine; the database is not committed
- All routes require host authentication. Writes require application/json and X-Handoff-Request: 1.

---

## HTTP API

- `GET /x-handoff/list` → tasks, counts, settings, retention days, DSH user name
- `GET /x-handoff/content?id=…` → read the body on demand. Lists return metadata only; the client fetches all pages internally and no longer shows pagination controls.
- `GET /x-handoff/roles` → role scan
- `POST /x-handoff/roles` `{roles: string[] | null}`
- `POST /x-handoff/action` `{id, action: "copy" | "forward" | "receive" | "read"}`
- `POST /x-handoff/restore` `{count?: 1..5}`
- `POST /x-handoff/settings` `{keepForever?: boolean, historyDepth?: 1|3|5}`
- `POST /x-handoff/role` `{role, name}`
- `POST /x-handoff/clear` `{confirm: true}`

---

## Dependencies

- **No** Node, pnpm, SQLite, or Python installation required
- Uses DSH Node 24’s built-in `node:sqlite`; no `better-sqlite3` or native build
- The plugin has no npm dependencies and no build step
- A future Tauri window would need Windows WebView2 (usually present on Windows 10/11); SQLite would be statically linked

---

## Testing

```bash
npm test
```

`scripts/selftest.mjs` uses a temporary SQLite database to verify:

- create, counts, role stats
- read → undo
- role selection / rename / clear
- settings persistence

---

## Limitations

- DSH only; verified against `0.2.3-alpha.2`
- UI copy is Chinese; locale metadata includes English
- No auto-send or auto-execute; drag-and-drop handoff is a roadmap item
- Use an authenticated local DSH session.
- Visual acceptance requires the actual DSH page; installation only proves tools, slots, and APIs

---

## Roadmap

- **1.x**: drag-and-drop handoff — drag a card from role A to role C; C acknowledges “received”; after execution, a new task is emitted for role B
- Task state machine: `pending → assigned → accepted → running → done → next`
- Optional Codex / WorkBuddy adapters and a Tauri companion window

---

## Author

**Yuze_Edward**

## Contact

- Email: **yuze_edward@163.com**
- Security reports: see `SECURITY.md`

## License

Community edition: **FSL-1.1-ALv2** (source-available; see `LICENSE`).

The free edition supports up to 6 monitored roles. More than 6 roles requires a separate commercial license. See `LICENSING.md` and `COMMERCIAL.md`.

---

[English](README.md) · [中文](README.zh.md)
