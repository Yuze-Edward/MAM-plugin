/*
 * Auto-record test — Author: Yuze_Edward
 * Copyright (c) 2026 Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';

process.env.MAM_ROLES_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mam-auto-roles-')), 'roles.json');
const { apply } = await import('../index.js');

process.env.DSH_HANDOFF_DB = ':memory:';
delete process.env.DSH_HANDOFF_AUTO_RECORD;
delete process.env.DSH_HANDOFF_PROTOCOL;

let route;
let onSessionEvent;
let tool;
let dispose;

apply({
  get(name) {
    if (name === 'agentPresets') {
      return { presetForSession: () => 'FSE' };
    }
    return null;
  },
  on(name, listener) {
    if (name === 'session/event') onSessionEvent = listener;
    return () => {};
  },
  tools: { register(value) { tool = value; } },
  systemPrompt: { section() {} },
  webServer: { register(value) { route = value; } },
  effect(callback) {
    const cleanup = callback();
    if (typeof cleanup === 'function') dispose = cleanup;
  },
});

async function request(method, url, body) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
  Object.assign(req, {
    method,
    url,
    headers: {
      host: 'localhost',
      origin: 'http://localhost',
      'content-type': 'application/json',
      'x-handoff-request': '1',
    },
  });
  let status;
  let data;
  await route.handler(req, {
    writeHead(code) { status = code; },
    end(text) { data = JSON.parse(text); },
  });
  return { status, data };
}

function fakeSession(id, events, agentPreset = 'FSE') {
  return {
    id,
    header: { agentPreset },
    snapshotEvents: () => events,
  };
}

function turnEvents(turn, text, extra = []) {
  return [
    {
      type: 'assistant/message',
      data: {
        turn,
        step: 1,
        message: { content: [{ type: 'text', text }] },
      },
    },
    ...extra,
    { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } },
  ];
}

try {
  assert.equal(typeof onSessionEvent, 'function', 'auto-record listener must be registered');
  assert.equal((await request('POST', '/x-handoff/roles', '{"roles":["FSE"]}')).status, 200);

  const oldHome = process.env.DSH_HOME;
  const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-handoff-home-'));
  try {
    fs.mkdirSync(path.join(tempHome, 'synapse'), { recursive: true });
    fs.mkdirSync(path.join(tempHome, 'storages'), { recursive: true });
    fs.writeFileSync(
      path.join(tempHome, 'synapse', 'workspaces.json'),
      JSON.stringify({
        hiddenSessionIds: ['session-hidden'],
        threads: [
          {
            dshSessionId: 'session-mamop',
            dshSessionTitle: 'MAMOP',
            parentId: null,
          },
          {
            dshSessionId: 'session-ops',
            dshSessionTitle: '运营支持',
            parentId: null,
          },
          {
            dshSessionId: 'session-fse',
            dshSessionTitle: 'AIxM_FSE',
            parentId: null,
          },
          {
            dshSessionId: 'session-archived',
            dshSessionTitle: '已归档角色',
            parentId: null,
          },
          {
            dshSessionId: 'session-hidden',
            dshSessionTitle: '隐藏角色',
            parentId: null,
          },
          {
            dshSessionId: 'session-child',
            dshSessionTitle: '子角色',
            parentId: 'parent-thread',
          },
          {
            dshSessionId: 'session-auto-1',
            dshSessionTitle: 'FSE',
            parentId: 'parent-auto',
          },
          {
            dshSessionId: 'session-auto-2',
            dshSessionTitle: 'FSE',
            parentId: 'parent-auto',
          },
          {
            dshSessionId: 'session-auto-3',
            dshSessionTitle: 'FSE',
            parentId: 'parent-auto',
          },
        ],
      }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(tempHome, 'storages', 'workspace.json'),
      JSON.stringify({
        global: {
          workspaceIds: ['ws-1'],
          archivedSessionIds: ['session-archived'],
        },
        tables: {
          workspaces: {
            'ws-1': {
              sessionIds: [
                'session-mamop',
                'session-ops',
                'session-fse',
                'session-archived',
                'session-hidden',
                'session-child',
              ],
            },
          },
        },
      }),
      'utf8'
    );
    process.env.DSH_HOME = tempHome;
    const roleResponse = await request('GET', '/x-handoff/roles');
    const roles = (roleResponse.data.roles || []).map((item) => item.role);
    assert.ok(
      roleResponse.data.roles.every((item) => /^#[0-9A-F]{6}$/.test(item.color)),
      'every scanned role must have an Apple palette color'
    );
    const firstColors = Object.fromEntries(
      roleResponse.data.roles.map((item) => [item.role, item.color])
    );
    const secondScan = await request('GET', '/x-handoff/roles');
    const secondColors = Object.fromEntries(
      secondScan.data.roles.map((item) => [item.role, item.color])
    );
    assert.deepEqual(secondColors, firstColors, 'role colors must persist across scans');
    assert.equal(new Set(Object.values(firstColors)).size, Object.keys(firstColors).length,
      'role colors must be distinct while the palette lasts');
    assert.ok(roles.includes('MAMOP'), 'custom uppercase session role MAMOP must be scanned');
    assert.ok(roles.includes('运营支持'), 'ordinary non-uppercase session role must be scanned');
    assert.ok(roles.includes('AIxM_FSE'), 'workspace title must be used verbatim');
    assert.ok(!roles.includes('FSE'), 'titles must not be remapped through a role whitelist');
    assert.ok(!roles.includes('已归档角色'), 'archived sessions must not be scanned');
    assert.ok(!roles.includes('隐藏角色'), 'hidden sessions must not be scanned');
    assert.ok(!roles.includes('子角色'), 'child sessions must not be scanned');

    await request('POST', '/x-handoff/role', '{"role":"MAMOP","name":"迎宾"}');
    const renamed = (await request('GET', '/x-handoff/roles')).data.roles;
    assert.equal(
      renamed.find((item) => item.role === 'MAMOP')?.name,
      '迎宾',
      'scan must keep the role rename mapping'
    );
    await request('POST', '/x-handoff/role', '{"role":"MAMOP","name":""}');

    await request('POST', '/x-handoff/roles', '{"roles":["运营支持","MAMOP"]}');
    await tool.execute(
      { from: 'lead', to: 'FSE', refId: 'ROLE-TEST', content: '身份覆盖测试' },
      { agent: { id: 'session-ops' } }
    );
    const identityList = (await request('GET', '/x-handoff/list')).data;
    assert.equal(identityList.items[0].from_role, '运营支持', 'tool from must use the session role');
    await request('POST', '/x-handoff/clear', '{"confirm":true}');

  await request('POST', '/x-handoff/roles', '{"roles":["FSE"]}');

  const hiddenSession = fakeSession('session-ops', turnEvents(1, 'hidden output'), 'MAMOP');
  onSessionEvent(hiddenSession, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } });
  let hiddenList = (await request('GET', '/x-handoff/list')).data;
  assert.equal(hiddenList.items.length, 0, 'disabled roles must not auto-create cards');

  const autoText = [
    'FSE 完成了登录页改造，结果已放在 dist。',
    '',
    '```handoff',
    'FSE → QAE · FSE-20261207-AUTO-1',
    '请 QA 验证登录页。',
    '```',
  ].join('\n');
  const events = turnEvents(1, autoText);
  const session = fakeSession('session-auto-1', events);
  onSessionEvent(session, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } });

  let list = (await request('GET', '/x-handoff/list')).data;
  assert.equal(list.items.length, 1);
  assert.equal(list.items[0].from_role, 'FSE');
  assert.equal(list.items[0].to_role, 'QAE');
  assert.equal((await request('GET', '/x-handoff/content?id=' + list.items[0].id)).data.content,
    autoText);

  const noTarget = fakeSession('session-auto-no-target', turnEvents(2, '没有交接块的工作记录'));
  onSessionEvent(noTarget, { type: 'turn/end', data: { turn: 2, reason: { kind: 'completed' } } });
  list = (await request('GET', '/x-handoff/list')).data;
  assert.equal(list.items.length, 1, 'plain output without a handoff block must not create a chairman card');

  onSessionEvent(session, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } });
  list = (await request('GET', '/x-handoff/list')).data;
  assert.equal(list.items.length, 1, 'same turn must not be recorded twice');

  const manual = fakeSession('session-auto-2', turnEvents(2, '手动建卡结果', [
    {
      type: 'tool/call',
      data: { turn: 2, step: 1, name: 'handoff_create', callId: 'c1', arguments: '{}' },
    },
  ]));
  onSessionEvent(manual, { type: 'turn/end', data: { turn: 2, reason: { kind: 'completed' } } });
  list = (await request('GET', '/x-handoff/list')).data;
  assert.equal(list.items.length, 1, 'a turn that already called handoff_create must be skipped');

  const aborted = fakeSession('session-auto-3', turnEvents(3, '不应记录'));
  onSessionEvent(aborted, { type: 'turn/end', data: { turn: 3, reason: { kind: 'aborted', reason: { kind: 'user' } } } });
  list = (await request('GET', '/x-handoff/list')).data;
  assert.equal(list.items.length, 1, 'aborted turns must be skipped');

  } finally {
    if (oldHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = oldHome;
    fs.rmSync(tempHome, { recursive: true, force: true });
  }

  console.log('auto-record checks ok');
} finally {
  dispose?.();
}
