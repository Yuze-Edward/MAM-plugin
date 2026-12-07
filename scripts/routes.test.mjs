/*
 * DSH Handoff routes test — Author: Yuze_Edward
 * Copyright (c) 2026 Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.MAM_LICENSE_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mam-routes-')), 'missing.json');
process.env.MAM_ROLES_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mam-routes-')), 'roles.json');
const { apply } = await import('../index.js');

process.env.DSH_HANDOFF_DB = ':memory:';
delete process.env.DSH_HANDOFF_PROTOCOL;
let route, tool, dispose, protocol = false;
apply({
  get: () => null,
  tools: { register(value) { tool = value; } },
  systemPrompt: { section() { protocol = true; } },
  webServer: { register(value) { route = value; } },
  effect(callback) { const cleanup = callback(); if (typeof cleanup === 'function') dispose = cleanup; },
});

assert.equal(protocol, true, 'global protocol is enabled by default');

async function request(method, url, body, extra = {}) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
  Object.assign(req, { method, url, headers: {
    host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json',
    'x-handoff-request': '1', ...extra,
  } });
  let status, data;
  await route.handler(req, {
    writeHead(code) { status = code; },
    end(text) { data = JSON.parse(text); },
  });
  return { status, data };
}

try {
  assert.equal(route.auth, 'required');
  const roleInfo = (await request('GET', '/x-handoff/roles')).data;
  assert.equal(roleInfo.roleLimit, 6, 'free edition role limit is 6');
  const tooMany = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const rejected = await request('POST', '/x-handoff/roles', JSON.stringify({ roles: tooMany }));
  assert.equal(rejected.status, 403, 'free edition rejects more than 6 roles');
  const sixPlusChairman = ['A', 'B', 'C', 'D', 'E', 'F', '董事长'];
  const accepted = await request('POST', '/x-handoff/roles', JSON.stringify({ roles: sixPlusChairman }));
  assert.equal(accepted.status, 200, 'chairman does not count toward the six-role quota');
  assert.equal(accepted.data.enabledRoles.length, 6);
  assert.ok(!accepted.data.enabledRoles.includes('董事长'));
  const afterSelection = (await request('GET', '/x-handoff/list')).data;
  assert.deepEqual(afterSelection.enabledRoles, accepted.data.enabledRoles);
  assert.equal(afterSelection.settings.roles, null, 'manual selection must not write shared roles');
  await request('POST', '/x-handoff/roles', '{"roles":[]}');
  assert.deepEqual((await request('GET', '/x-handoff/list')).data.enabledRoles, []);
  await request('POST', '/x-handoff/roles', '{"roles":["A"]}');
  assert.deepEqual((await request('GET', '/x-handoff/list')).data.enabledRoles, ['A']);
  for (const recipient of ['QAE', 'OPS']) {
    await tool.execute({ from: 'CTO', to: recipient, refId: 'example', content: 'sample' });
  }
  const list = () => request('GET', '/x-handoff/list');
  const [a,b] = (await list()).data.items;
  const exported = (await request('GET', '/x-handoff/export')).data;
  assert.equal(exported.items.length, 2);
  assert.equal(exported.items.find((item) => item.id === a.id).content, 'sample');
  assert.equal(a.content, undefined);
  assert.equal((await request('GET', '/x-handoff/content?id=' + a.id)).data.content, 'sample');
  const action = (id, action) => request('POST', '/x-handoff/action', JSON.stringify({ id, action }));
  await action(a.id,'copy');
  assert.equal((await list()).data.counts.copied, 1);
  assert.equal((await action(a.id,'receive')).status, 400);
  await action(a.id,'forward');
  await action(a.id,'receive');
  const exportAfterReceive = (await request('GET', '/x-handoff/export')).data;
  assert.equal(exportAfterReceive.total, 2, 'received cards must still be exported');
  assert.equal(exportAfterReceive.items.find((item) => item.id === a.id).status, 'received');
  const historyAfterReceive = (await list()).data.historyItems;
  assert.ok(historyAfterReceive.some((item) => item.id === a.id), 'received cards must remain available in history');
  assert.equal((await list()).data.items[0].id, b.id);
  assert.equal((await list()).data.counts.received, 1);
  await request('POST','/x-handoff/restore','{"count":1}');
  for (const body of ['', '{}', '{', 'null', '{"confirm":false}']) {
    assert.equal((await request('POST','/x-handoff/clear',body)).status, 400);
  }
  assert.equal((await request('POST','/x-handoff/clear','{"confirm":true}',{origin:'null'})).status,403);
  assert.equal((await list()).data.items.length, 2);
  assert.equal((await request('POST','/x-handoff/clear','{"confirm":true}')).data.cleared, 2);
  console.log('route and handoff checks ok');
} finally {
  dispose();
}
