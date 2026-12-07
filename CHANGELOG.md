# Changelog

## [1.2.6] - 2026-12-07

### Added

- Community edition is source-available under `FSL-1.1-Apache-2.0`; the commercial edition is separately licensed.
- Free Community edition monitors up to **6 active work roles**; 6 is the recommended configuration. More roles require a commercial license.
- Role selection is stored locally; saving a selection does not modify the shared DSH role settings.
- Disabled roles keep their history in a separate History lane; cards remain viewable and copyable.
- The public Community build contains **no signed-license verifier and no commercial unlock path**; the private commercial build is separate.
- In-app free-limit notice in the sidebar and dialog, with a contact address for more roles.

### Changed

- Version 1.2.6.
- Role counting ignores the chairman destination and historical cards.
- Existing cards are not deleted or migrated when the free role limit applies.
- Prior MIT/Apache-2.0 releases retain their original license rights.

## [Unreleased]

### Changed

- Contact email changed to **yuze_edward@163.com**.
- New GPG key created with only `Yuze_Edward <yuze_edward@163.com>`; fingerprint `0DB574FAA30C920A8BB009DD712B32177862F0EC`. The previous key is retained only for verifying older release signatures.

## [1.2.5] - 2026-12-06

### Added

- Automatic work recording: when a configured role completes a turn, the assistant output is written as a pending handoff card to 董事长 — no `handoff_create` call required.
- Role is inferred from the session’s agent preset or workspace session title; only configured roles are recorded.
- A role added after a turn has completed does not backfill that turn.
- Scan now uses the visible workspace registry: archived sessions, hidden sessions, child subagent sessions, agent presets, task-only roles, and stale configured-only roles are excluded. The workspace title is used verbatim; there is no role-name whitelist or remapping.
- Card roles compare case-insensitively, so `greeting` and `Greeting` share one lane.
- Global handoff protocol is now enabled by default; set `DSH_HANDOFF_PROTOCOL=0` to disable.
- `handoff_create` overrides `from` with the workspace role so internal names such as `lead` cannot create a hidden lane; the model prompt is not rewritten.
- Added a persisted 中文 / English UI switch for the sidebar, dialog, scan panel, role manager, and status labels.
- Copy now prepends the card's source/ref ID when it is missing from the body, so copied handoffs always carry a traceable source number.
- Role colors now come from an Apple-system palette: each role is randomly assigned an unused color once, persisted in the local database, and reused on later scans/restarts. No role-name whitelist and no HSL fallback.
- User role renames are preserved as display aliases; scan keeps the workspace title as the canonical key and shows the alias without creating a duplicate role.
- Skips aborted turns, empty output, and turns that already called `handoff_create`; de-duplicates by session + turn.
- Set `DSH_HANDOFF_AUTO_RECORD=0` to disable automatic recording.

## [1.2.4] - 2026-12-06

### Added

- Sidebar **扫描** button: scans tasks, DSH session titles, and agent presets; shows every discovered role with checkboxes.
- Roles with real evidence (task/session/preset/rename) are preselected; stale configured-only roles (for example old 角色A/B/C) are shown unchecked and removed when the selection is saved.
- User chooses exactly which roles remain; supports select all / select none; no automatic union.
- Empty role lanes now say “暂无交接卡” instead of looking blank.

## [1.2.3] - 2026-12-06

Documentation/name patch; no functional changes.

### Changed

- English project name corrected from the leftover **Multi-task Monitor** to **MAM (Multi-Agent Monitor)**.
- `README.md` title/alt/install text, `README.zh.md` title, and `locale/en.json` + `locale/zh.json` titles updated.
- Version bump to `1.2.3`.

## [1.2.2] - 2026-12-06

Patch release for the floating-panel geometry.

### Changed

- Floating panel opens at **800 × 600** (4:3, viewport-clamped) instead of the cascade default; the full second row of roles is visible.
- Package, HUD, and docs version bump to `1.2.2`.
- Community core relicensed from MIT to **Apache-2.0**; commercial enterprise edition is a separate license. Added `LICENSING.md`, `COMMERCIAL.md`, `CLA.md`, `TRADEMARK.md`, and `NOTICE`.
- Added **Yuze_Edward** copyright/author headers to `index.js`, `store.js`, and `client.js`; added `AUTHORS`, hidden `data-author` marks, and an attribution test guard.
- Added an acrostic in `client.js` (`YUZEEDWARD`), a base64 author seal, and `SIGNING.md`; GPG signing is pending a public identity/key.
- Added `SECURITY.md`, `PUBLIC-KEY.asc`, and GPG-signed release commit/tag support for `Yuze_Edward <yuze_edward@163.com>`.

## [1.2.0] - 2026-12-06

Second feature release: the monitor can now live in the DSH right sidebar or a floating panel.

### Added

- Display-location selector: dialog or DSH right-sidebar tab; choice is remembered.
- Right-sidebar tab + float/dock controls; sidebar auto-opens in sidebar mode.
- 3-column role work area in the sidebar and float, matching the dialog; role chips removed.
- Per-role rename and direct remove controls in the sidebar.
- 7-day / long-term retention switch in the sidebar.
- Undo depth 1/3/5 + undo button in the sidebar.
- Floating-panel opacity: click-to-open horizontal slider; whole panel (text included) fades; 0–10% maps to 30% opacity, 100% is opaque.
- Project logo applied to the app, plugin, README, and preview.

### Changed

- Sidebar/floating fonts and cards compacted to align with the dialog.
- Sidebar time labels hidden in narrow columns; short status/action labels.
- No task pagination; the client fetches all pages internally.

- Float and dock act on the monitor’s own tab and pane. Hidden sidebar tabs pause polling.
- First-time floating windows are opaque. An explicitly empty role list stays empty.

### Notes

- 8 roles × 6 tasks = 48 fictional cards were used for local visual testing; they are not part of the package.
- No release to GitHub/DSH has been performed yet.

## [1.0.0] - 2026-12-05

First stable release.

### Features

- Header **多任务监管器** button + centered native dialog.
- Single **分组** view: 3 columns on large screens, 2 on small, 1 on very small.
- Header/footer show **waiting receipt** counts; the trigger badge counts all active cards (pending, copied, forwarded).
- Fixed 3×2 work area on wide screens; extra roles scroll the page and extra cards scroll inside each role column.
- Hovering a task card shows the full body in a floating local panel; no task pagination.
- Role columns for multiple AI roles, with role color, count, and task cards.
- Task cards: role message id, recipient, time, status.
- **一键复制** the exact handoff content; a copy records clipboard activity only. Confirm forwarding after sending, then confirm receipt when the recipient replies.
- **已阅** to archive; **回溯** restores the last 1/3/5 read cards.
- **清空** all roles' tasks with two-step confirmation; keeps the role list.
- **角色** manager: scan existing tasks, DSH session titles, and agent presets; choose which roles to keep; manual add; automatic mode.
- Role display-name editing with a pencil; direct role removal with × (tasks retained).
- Recipient `董事长` is displayed as the current DSH profile name (e.g. `<user>`), with fallback “用户”.
- Follows the DSH light/dark theme.
- 7-day retention (green switch) or long-term retention (red switch).
- Optional global protocol (DSH_HANDOFF_PROTOCOL=1): role message id + `handoff` code block + exact `content`.
- Local SQLite storage; no native dependencies.

### Author

Yuze_Edward
