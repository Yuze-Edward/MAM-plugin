import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { HandoffStore } from '../store.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mam-startup-quota-'));
const db = path.join(dir, 'handoff.sqlite');
const rolesFile = path.join(dir, 'monitor-roles.json');
const shared = ['董事长', 'A', 'B', 'C', 'D', 'E', 'F'];

const seed = new HandoffStore(db);
seed.setRoles(shared);
seed.db.close();

process.env.DSH_HANDOFF_DB = db;
process.env.MAM_ROLES_FILE = rolesFile;
process.env.MAM_LICENSE_FILE = path.join(dir, 'missing-license.json');
const { apply } = await import('../index.js');

async function boot() {
  let route;
  let dispose;
  apply({
    get: () => null,
    tools: { register() {} },
    systemPrompt: { section() {} },
    webServer: { register(value) { route = value; } },
    effect(callback) { const cleanup = callback(); if (typeof cleanup === 'function') dispose = cleanup; },
  });
  return { route, dispose };
}

async function request(route, url) {
  const req = Readable.from([]);
  Object.assign(req, {
    method: 'GET',
    url,
    headers: { host: 'localhost', origin: 'http://localhost', 'x-handoff-request': '1' },
  });
  let data;
  await route.handler(req, { writeHead() {}, end(text) { data = JSON.parse(text); } });
  return data;
}

const first = await boot();
const roles1 = await request(first.route, '/x-handoff/roles');
assert.deepEqual(roles1.enabledRoles, ['A', 'B', 'C', 'D', 'E', 'F']);
const list1 = await request(first.route, '/x-handoff/list');
assert.deepEqual(list1.enabledRoles, ['A', 'B', 'C', 'D', 'E', 'F']);
assert.deepEqual(list1.settings.roles, shared, 'shared settings must not be rewritten');
first.dispose();

const second = await boot();
const roles2 = await request(second.route, '/x-handoff/roles');
assert.deepEqual(roles2.enabledRoles, ['A', 'B', 'C', 'D', 'E', 'F']);
second.dispose();

// Legacy chairman-only file with no shared role configuration must wait for
// available roles, then migrate without persisting a manual empty selection.
const db2 = path.join(dir, 'handoff-null.sqlite');
const legacyRoles = path.join(dir, 'legacy-chairman-only.json');
const emptySeed = new HandoffStore(db2);
emptySeed.db.close();
fs.writeFileSync(legacyRoles, JSON.stringify(['董事长']));
process.env.DSH_HANDOFF_DB = db2;
process.env.MAM_ROLES_FILE = legacyRoles;
const third = await boot();
const list3 = await request(third.route, '/x-handoff/list');
assert.ok(list3.enabledRoles.length > 0, 'legacy chairman-only file must initialize once roles are available');
assert.deepEqual(list3.settings.roles, null);
assert.notDeepEqual(JSON.parse(fs.readFileSync(legacyRoles, 'utf8')), []);
third.dispose();

fs.rmSync(dir, { recursive: true, force: true });
console.log('startup quota checks ok');
