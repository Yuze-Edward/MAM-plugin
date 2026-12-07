/*
 * DSH Handoff self-test — Author: Yuze_Edward
 * Copyright (c) 2026 Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HandoffStore } from '../store.js';

const file = path.join(os.tmpdir(), `dsh-handoff-selftest-${process.pid}.sqlite`);
const cleanup = () => {
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(`${file}${suffix}`, { force: true });
  }
};

cleanup();
try {
  const store = new HandoffStore(file);
  const row = store.create({
    from: 'CTO',
    to: 'QAE',
    refId: 'CTO-20260101-001',
    content: 'hello from selftest',
  });

  assert.equal(store.counts().pending, 1);
  const stats = store.roleStats();
  assert.equal(stats.find((item) => item.role === 'CTO').count, 1);
  assert.equal(stats.find((item) => item.role === 'QAE').count, 1);

  assert.equal(store.action(row.id, 'copy').status, 'copied');
  assert.throws(() => store.action(row.id, 'receive'));
  store.action(row.id, 'forward');
  assert.equal(store.action(row.id, 'copy').status, 'forwarded');
  store.action(row.id, 'receive');
  assert.equal(store.counts().received, 1);
  const restored = store.restoreLast(1);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].status, 'forwarded');
  assert.equal(restored[0].content, 'hello from selftest');

  assert.deepEqual(store.setRoles(['CTO', 'QAE']).roles, ['CTO', 'QAE']);
  assert.equal(store.setRoleName('CTO', '技术负责人').CTO, '技术负责人');
  assert.equal(store.setHistoryDepth(5).historyDepth, 5);
  assert.equal(store.setKeepForever(true).keepForever, true);

  assert.equal(store.clearAll(), 1);
  assert.equal(store.counts().pending, 0);
  assert.deepEqual(store.getSettings().roles, ['CTO', 'QAE']);
  assert.equal(store.getSettings().roleNames.CTO, '技术负责人');

  assert.equal(store.setRoles(null).roles, null);
  // Simulate an older database whose copy handler automatically marked cards forwarded.
  const legacy = store.create({ from: 'CTO', to: 'OPS', refId: 'legacy', content: 'example' });
  store.action(legacy.id, 'forward');
  store.db.prepare("DELETE FROM settings WHERE key = 'explicitForward'").run();
  store.close();
  const upgraded = new HandoffStore(file);
  assert.equal(upgraded.get(legacy.id).status, 'copied');
  upgraded.action(legacy.id, 'forward');
  upgraded.close();
  const reopened = new HandoffStore(file);
  assert.equal(reopened.get(legacy.id).status, 'forwarded');
  for (let i = 0; i < 52; i++) {
    reopened.create({ from: 'OPS', to: 'QAE', refId: String(i), content: 'example' });
  }
  const pages = [...reopened.list(50), ...reopened.list(50, 50)];
  assert.equal(new Set(pages.map(card => card.id)).size, 53);
  reopened.close();
  console.log('selftest ok');
} finally {
  cleanup();
}
