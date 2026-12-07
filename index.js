/*
 * DSH Handoff / 多任务监管器
 * Copyright (c) 2026 Yuze_Edward
 * Author: Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 *
 * This attribution notice is part of the source distribution.
 * Apache-2.0 requires retaining copyright and attribution notices
 * in redistributions; do not remove this notice.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HandoffStore, RETENTION_DAYS } from './store.js';
import { readLicense, roleLimitFor, publicLicenseInfo } from './license.js';
import { RoleSelection } from './role-selection.js';

export const inject = ['tools', 'webServer', 'systemPrompt'];

const CHAIRMAN = '董事长';
const ROLE_ORDER = ['CTO', 'QAE', 'FSE', 'PM', 'OPS', 'CEO', 'CFO', 'COO', 'CMO', 'QA', 'HR', 'SRE', 'DEV'];

function readWorkspaceTitles() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  const sessionFile = path.join(home, 'synapse', 'workspaces.json');
  const registryFile = path.join(home, 'storages', 'workspace.json');
  try {
    const sessionData = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
    const titles = new Map();
    const hidden = new Set(
      Array.isArray(sessionData.hiddenSessionIds) ? sessionData.hiddenSessionIds : []
    );
    const walk = (value) => {
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) {
        for (const item of value) walk(item);
        return;
      }
      if (
        typeof value.dshSessionId === 'string' &&
        typeof value.dshSessionTitle === 'string' &&
        value.parentId == null
      ) {
        titles.set(value.dshSessionId, value.dshSessionTitle);
      }
      for (const item of Object.values(value)) walk(item);
    };
    walk(sessionData);

    const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
    const global = registry.global || {};
    const tables = registry.tables?.workspaces || {};
    const workspaceIds = Array.isArray(global.workspaceIds)
      ? global.workspaceIds
      : Object.keys(tables);
    const archived = new Set(
      Array.isArray(global.archivedSessionIds) ? global.archivedSessionIds : []
    );
    const visible = [];
    for (const workspaceId of workspaceIds) {
      const workspace = tables[workspaceId];
      if (!workspace || !Array.isArray(workspace.sessionIds)) continue;
      for (const sessionId of workspace.sessionIds) {
        if (archived.has(sessionId) || hidden.has(sessionId)) continue;
        const title = titles.get(sessionId);
        if (title) visible.push(title);
      }
    }
    return [...new Set(visible)];
  } catch {
    return [];
  }
}

let workspaceTitleCache = { at: 0, map: new Map() };

function workspaceSessionTitles() {
  const now = Date.now();
  if (now - workspaceTitleCache.at < 5000) return workspaceTitleCache.map;
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  const file = path.join(home, 'synapse', 'workspaces.json');
  const map = new Map();
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const walk = (value) => {
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) {
        for (const item of value) walk(item);
        return;
      }
      if (typeof value.dshSessionId === 'string' && typeof value.dshSessionTitle === 'string') {
        map.set(value.dshSessionId, value.dshSessionTitle);
      }
      for (const item of Object.values(value)) walk(item);
    };
    walk(data);
  } catch {
    /* Workspace titles are optional. */
  }
  workspaceTitleCache = { at: now, map };
  return map;
}

function sessionTitleOf(session) {
  return workspaceSessionTitles().get(String(session?.id || '')) || '';
}

function assistantText(message) {
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block && block.type === 'text')
    .map((block) => String(block.text || ''))
    .join('\n');
}

function handoffTargetFromText(text) {
  const match = /```handoff\s*([\s\S]*?)```/i.exec(String(text || ''));
  if (!match) return null;
  const firstLine = match[1]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return null;
  const parts = firstLine.match(/^(.+?)\s*(?:→|->)\s*([^·\n]+?)(?:\s*·\s*(.+))?$/);
  if (!parts) return null;
  const to = String(parts[2] || '').trim();
  if (!to) return null;
  return {
    to,
    refId: String(parts[3] || '').trim(),
  };
}

async function scanRoles(store, ctx) {
  const roles = new Map();
  const add = (role, source, count = 0) => {
    const key = String(role || '').trim().slice(0, 40);
    if (!key || key === CHAIRMAN) return;
    const current = roles.get(key) || { role: key, count: 0, sources: new Set() };
    current.count = Math.max(current.count, Number(count) || 0);
    if (source) current.sources.add(source);
    roles.set(key, current);
  };
  const names = store.getRoleNames();

  for (const title of readWorkspaceTitles()) {
    const role = String(title || '').trim().slice(0, 40);
    if (role) add(role, '会话');
  }

  const order = new Map(ROLE_ORDER.map((role, index) => [role, index]));
  const colors = store.ensureRoleColors([...roles.keys()]);
  return [...roles.values()]
    .map((item) => ({
      role: item.role,
      count: item.count,
      sources: [...item.sources],
      name: names[item.role] || '',
      color: colors[item.role] || '',
    }))
    .sort((a, b) => {
      const left = order.has(a.role) ? order.get(a.role) : 100;
      const right = order.has(b.role) ? order.get(b.role) : 100;
      return left - right || a.role.localeCompare(b.role);
    });
}

const PROTOCOL = [
  '## 多任务监管器交接协议',
  '1. 每条回复第一行必须是本角色的消息编号：<ROLE>-YYYYMMDD-NNN（当天递增，00:00 清零）。',
  '2. 明确区分「给用户看的说明」和「给其他角色看的交接内容」。',
  '3. 给其他角色的内容必须放在 info string 为 handoff 的 fenced code block 中；块的第一行写 `<ROLE> → <TARGET> · <ID>`，后面是完整可复制正文。',
  '```handoff',
  'CTO → QAE · CTO-20260101-102',
  '这里是完整正文。',
  '```',
  '4. 需要交接时调用 handoff_create，传 from、to、refId、content；content 必须是 block 内的完整正文，不能是摘要。',
  '5. 没有交接时不要调用 handoff_create。',
  '6. 给用户本人时，to 写 `董事长`（内部标记）；界面会自动显示 DSH 用户名，不固定叫董事长。',
].join('\n');

function dbFile() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return process.env.DSH_HANDOFF_DB || path.join(home, 'handoff', 'handoff.sqlite');
}

function sendJson(res, data, status = 200) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req) {
  const maxBytes = 1024 * 1024;
  if (Number(req.headers?.['content-length']) > maxBytes) throw new Error('body too large');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > maxBytes) throw new Error('body too large');
    chunks.push(bytes);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('expected JSON object');
  return value;
}

function readString(value, name, max = 200000) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${name} is required`);
  }
  return value.trim().slice(0, max);
}

function canonicalRole(store, value) {
  const role = String(value || '').trim();
  if (!role || role === CHAIRMAN) return role;
  const configured = store.getSettings().roles;
  if (!Array.isArray(configured)) return role;
  return configured.find((item) => String(item).toLowerCase() === role.toLowerCase()) || role;
}

function publicRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    ref_id: row.ref_id,
    from_role: row.from_role,
    to_role: row.to_role,
    content: row.content,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function apply(ctx) {
  const store = new HandoffStore(dbFile());
  const license = readLicense();
  const roleLimit = roleLimitFor(license);
  const licenseInfo = publicLicenseInfo(license);
  const roleSelection = new RoleSelection();
  const configuredRoles = store.getSettings().roles;
  roleSelection.ensure(Array.isArray(configuredRoles) ? configuredRoles : [], roleLimit);
  const availableRoleNames = async () => {
    const settings = store.getSettings();
    const fixed = ['CTO', 'QAE', 'FSE'];
    const scanned = Array.isArray(settings.roles)
      ? settings.roles
      : (await scanRoles(store, ctx)).map((item) => item.role);
    return [...new Set([...fixed, ...scanned])];
  };
  const workspaceRoleForSession = (session) => {
    return String(sessionTitleOf(session) || '').trim().slice(0, 40);
  };
  const roleForSession = (session) => {
    const title = workspaceRoleForSession(session);
    if (!title) return '';
    const configured = store.getSettings().roles;
    if (!Array.isArray(configured)) return title;
    return (
      configured.find((item) => String(item).toLowerCase() === title.toLowerCase()) || ''
    );
  };
  const purge = () => {
    try {
      return store.purgeOld(RETENTION_DAYS);
    } catch {
      return 0;
    }
  };
  purge();
  const purgeTimer = setInterval(purge, 6 * 60 * 60 * 1000);
  ctx.effect(() => () => {
    clearInterval(purgeTimer);
    store.close();
  });

  let cachedUserName = null;
  let userCheckedAt = 0;
  const resolveUserName = async () => {
    if (cachedUserName) return cachedUserName;
    if (Date.now() - userCheckedAt < 5 * 60 * 1000) return null;
    userCheckedAt = Date.now();
    const account = ctx.get('deepseekAccount');
    if (!account || typeof account.getProfile !== 'function') return null;
    try {
      const profile = await account.getProfile({
        version: '0.2.3-alpha.2',
        locale: 'zh-CN',
        timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      });
      if (profile && profile.status === 'ready' && profile.value && profile.value.name) {
        cachedUserName = profile.value.name;
      }
    } catch {
      /* Signed out or profile unavailable; the UI falls back to 用户. */
    }
    return cachedUserName;
  };

  const tool = {
    name: 'handoff_create',
    description:
      'Create a handoff card when the current role has content that must be sent to another role or to the chairman. Pass the exact copyable content from the handoff block, never a summary.',
    parameters: {
      type: 'object',
      properties: {
        from: {
          type: 'string',
          description: 'Sender role, for example CTO, QAE, FSE.',
        },
        to: {
          type: 'string',
          description: `Recipient role, or ${CHAIRMAN} for the current DSH user (the UI shows their profile name).`,
        },
        refId: {
          type: 'string',
          description: 'Role message id such as CTO-20260101-60 or FSE-20260101-017.',
        },
        content: {
          type: 'string',
          description:
            'Exact copyable body from the handoff code block. It will be copied verbatim by the one-click copy action.',
        },
        source: {
          type: 'string',
          description: 'Optional source reference, such as the session or app name.',
        },
      },
      required: ['from', 'to', 'refId', 'content'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          to: { type: 'string' },
          pending: { type: 'integer' },
        },
        required: ['id', 'to', 'pending'],
        additionalProperties: false,
      },
      render(_args, value) {
        return [
          {
            type: 'text',
            text: `已生成交接 ${value.id} → ${value.to}，当前待转发 ${value.pending} 条。`,
          },
        ];
      },
    },
    async execute(args, exec) {
      if (!args || typeof args !== 'object') throw new Error('arguments are required');
      const sessionRole = exec?.agent?.id
        ? workspaceRoleForSession({ id: exec.agent.id, header: {} })
        : '';
      const from = canonicalRole(
        store,
        sessionRole || readString(args.from, 'from', 80)
      );
      const to = canonicalRole(store, readString(args.to, 'to', 80));
      const refId = readString(args.refId, 'refId', 120);
      const content = readString(args.content, 'content', 200000);
      const source = typeof args.source === 'string' ? args.source.trim().slice(0, 500) : '';
      const row = store.create({ from, to, refId, content, source });
      return { id: row.id, to: row.to_role, pending: store.counts().pending };
    },
  };

  ctx.effect(() => ctx.tools.register(tool));

  if (process.env.DSH_HANDOFF_PROTOCOL !== '0') {
    ctx.effect(() => ctx.systemPrompt.section({
      name: 'dsh-handoff-protocol', order: 900, text: PROTOCOL,
    }));
  }

  const autoSeen = new Set();
  const autoRecordTurn = (session, event) => {
    if (process.env.DSH_HANDOFF_AUTO_RECORD === '0') return;
    if (!event || event.type !== 'turn/end') return;
    const turn = Number(event.data?.turn);
    if (!Number.isFinite(turn) || event.data?.reason?.kind !== 'completed') return;

    const key = `${session.id}:${turn}`;
    if (autoSeen.has(key)) return;

    const title = sessionTitleOf(session);
    const role = roleForSession(session);
    if (!role || !roleSelection.isEnabled(role)) return;

    let events = [];
    try {
      events = session.snapshotEvents();
    } catch {
      return;
    }
    if (
      events.some(
        (item) =>
          item.type === 'tool/call' &&
          item.data?.turn === turn &&
          item.data?.name === 'handoff_create'
      )
    ) {
      return;
    }
    const text = events
      .filter((item) => item.type === 'assistant/message' && item.data?.turn === turn)
      .map((item) => assistantText(item.data?.message))
      .filter(Boolean)
      .join('\n\n')
      .trim();
    if (!text) return;

    const target = handoffTargetFromText(text);
    if (!target) return;
    const to = canonicalRole(store, target.to);
    if (!to || to === role) return;

    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const sessionTag = String(session.id || '')
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(-6);
    const generatedRefId = `${role}-${date}-AUTO-${turn}-${sessionTag}`.slice(0, 120);
    store.create({
      from: role,
      to,
      refId: target.refId || generatedRefId,
      content: text,
      source: `自动记录 · ${title || session.id}`,
    });
    autoSeen.add(key);
    if (autoSeen.size > 1000) {
      autoSeen.delete(autoSeen.values().next().value);
    }
  };

  if (typeof ctx.on === 'function' && process.env.DSH_HANDOFF_AUTO_RECORD !== '0') {
    ctx.on('session/event', (session, event) => {
      try {
        autoRecordTurn(session, event);
      } catch {
        /* Auto recording must never break the turn. */
      }
    });
  }

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: '/x-handoff',
      auth: 'required',
      async handler(req, res) {
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          if (req.method === 'POST') {
            const origin = req.headers.origin;
            if (req.headers['x-handoff-request'] !== '1' ||
                (origin && !['http:', 'https:'].some(protocol =>
                  origin === protocol + '//' + req.headers.host))) {
              return sendJson(res, { error: 'invalid-origin' }, 403);
            }
            if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
              return sendJson(res, { error: 'expected-json' }, 415);
            }
          }
          const pathname = url.pathname.replace(/\/+$/, '');

          if (
            req.method === 'GET' &&
            (pathname === '/x-handoff' || pathname === '/x-handoff/list')
          ) {
            const limit = Number(url.searchParams.get('limit')) || 50;
            const userName = await resolveUserName();
            const settings = store.getSettings();
            store.ensureRoleColors(settings.roles || []);
            const available = await availableRoleNames();
            const enabledRoles = roleSelection.ensure(available, roleLimit);
            const nextSettings = store.getSettings();
            const historyItems = [];
            for (let offset = 0; ; offset += 200) {
              const page = store.listAll(200, offset);
              for (const row of page) {
                if (!['pending', 'copied', 'forwarded'].includes(row.status)) {
                  historyItems.push(publicRow(row));
                }
              }
              if (page.length < 200) break;
            }
            sendJson(res, {
              items: store.list(limit, Number(url.searchParams.get('offset')) || 0),
              historyItems,
              counts: store.counts(),
              settings: nextSettings,
              enabledRoles,
              retentionDays: RETENTION_DAYS,
              userName,
              roleLimit,
              totalRoles: available.length,
              license: licenseInfo,
            });
            return;
          }

          if (req.method === 'GET' && pathname === '/x-handoff/content') {
            const row = store.get(url.searchParams.get('id'));
            return row ? sendJson(res, { content: row.content }) : sendJson(res, { error: 'not-found' }, 404);
          }

          if (req.method === 'GET' && pathname === '/x-handoff/export') {
            const items = [];
            for (let offset = 0; ; offset += 200) {
              const page = store.listAll(200, offset);
              for (const row of page) {
                const full = store.get(row.id);
                if (full) items.push({ ...publicRow(full), content: full.content });
              }
              if (page.length < 200) break;
            }
            sendJson(res, { exported_at: new Date().toISOString(), total: items.length, items });
            return;
          }

          if (req.method === 'GET' && pathname === '/x-handoff/settings') {
            sendJson(res, { settings: store.getSettings(), retentionDays: RETENTION_DAYS });
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/action') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch (error) {
              sendJson(
                res,
                { error: 'invalid-json', detail: String(error && error.message ? error.message : error) },
                400
              );
              return;
            }
            try {
              const row = store.action(String(body.id || ''), String(body.action || ''));
              sendJson(res, { ok: true, item: publicRow(row), counts: store.counts() });
            } catch (error) {
              const status = /not found/.test(String(error && error.message)) ? 404 : 400;
              sendJson(res, { error: String(error && error.message ? error.message : error) }, status);
            }
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/settings') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, { error: 'invalid-json' }, 400);
              return;
            }
            let purged = 0;
            if (Object.prototype.hasOwnProperty.call(body, 'keepForever')) {
              const keepForever = body.keepForever === true;
              store.setKeepForever(keepForever);
              purged = keepForever ? 0 : purge();
            }
            if (Object.prototype.hasOwnProperty.call(body, 'historyDepth')) {
              try {
                store.setHistoryDepth(Number(body.historyDepth));
              } catch (error) {
                sendJson(res, { error: String(error && error.message ? error.message : error) }, 400);
                return;
              }
            }
            sendJson(res, { ok: true, settings: store.getSettings(), purged });
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/restore') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, { error: 'invalid-json' }, 400);
              return;
            }
            const requested = Number(body.count);
            const restored = store.restoreLast(
              Number.isFinite(requested) ? requested : store.getSettings().historyDepth
            );
            sendJson(res, {
              ok: true,
              restored: restored.map(publicRow),
              counts: store.counts(),
            });
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/role') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, { error: 'invalid-json' }, 400);
              return;
            }
            try {
              const roleNames = store.setRoleName(String(body.role || ''), String(body.name || ''));
              sendJson(res, { ok: true, roleNames, settings: store.getSettings() });
            } catch (error) {
              sendJson(res, { error: String(error && error.message ? error.message : error) }, 400);
            }
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/clear') {
            let body = null;
            try {
              body = await readJsonBody(req);
            } catch {
              return sendJson(res, { error: 'invalid-json' }, 400);
            }
            if (body.confirm !== true) return sendJson(res, { error: 'confirmation-required' }, 400);
            const cleared = store.clearAll();
            sendJson(res, {
              ok: true,
              cleared,
              counts: store.counts(),
              settings: store.getSettings(),
            });
            return;
          }

          if (req.method === 'GET' && pathname === '/x-handoff/roles') {
            const roles = await scanRoles(store, ctx);
            const settings = store.getSettings();
            store.ensureRoleColors(settings.roles || []);
            const enabledRoles = roleSelection.ensure(roles.map((item) => item.role), roleLimit);
            sendJson(res, {
              roles,
              selected: enabledRoles,
              enabledRoles,
              auto: settings.roles === null,
              colors: store.getRoleColors(),
              roleLimit,
              totalRoles: roles.length,
              license: licenseInfo,
            });
            return;
          }

          if (req.method === 'POST' && pathname === '/x-handoff/roles') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, { error: 'invalid-json' }, 400);
              return;
            }
            if (!('roles' in body) || (body.roles !== null && !Array.isArray(body.roles))) {
              sendJson(res, { error: 'roles must be an array or null' }, 400);
              return;
            }
            try {
              const requested = Array.isArray(body.roles)
                ? [...new Set(body.roles.filter((role) => role !== '董事长'))]
                : null;
              if (requested && roleLimit !== null && requested.length > roleLimit) {
                sendJson(res, {
                  error: `免费版最多保留 ${roleLimit} 个监控角色；更多角色需要商业授权，请联系作者。 / Free edition supports up to ${roleLimit} roles; more roles require a commercial license.`,
                  roleLimit,
                }, 403);
                return;
              }
              const available = await availableRoleNames();
              if (requested === null) roleSelection.clear();
              const enabledRoles = requested === null
                ? roleSelection.ensure(available, roleLimit)
                : roleSelection.select(requested, roleLimit);
              sendJson(res, {
                ok: true,
                settings: store.getSettings(),
                selected: enabledRoles,
                enabledRoles,
                roleLimit,
                license: licenseInfo,
              });
            } catch (error) {
              sendJson(res, { error: String(error && error.message ? error.message : error) }, 400);
            }
            return;
          }

          sendJson(res, { error: 'not-found' }, 404);
        } catch (error) {
          sendJson(res, { error: String(error && error.message ? error.message : error) }, 500);
        }
      },
    })
  );
}
