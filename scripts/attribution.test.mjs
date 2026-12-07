/*
 * DSH Handoff attribution guard — Author: Yuze_Edward
 * Copyright (c) 2026 Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.js', 'store.js', 'client.js', 'AUTHORS', 'NOTICE', 'LICENSE'];

for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  assert.ok(text.includes('Yuze_Edward'), `${file} must retain the Yuze_Edward attribution`);
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert.ok(pkg.author.includes('Yuze_Edward'));
assert.ok(pkg.author.includes('yuze_edward@163.com'));
assert.equal(pkg.license, 'FSL-1.1-Apache-2.0');

const client = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
assert.ok(client.includes('Y our handoffs stay human.'));
assert.ok(client.includes('AUTHOR_SEAL'));
assert.ok(client.includes('WXV6ZV9FZHdhcmQ='));

console.log('attribution guard ok');
