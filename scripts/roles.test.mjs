import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RoleSelection } from '../role-selection.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mam-roles-'));
const file = path.join(dir, 'roles.json');

const first = new RoleSelection(file);
assert.deepEqual(first.ensure(['A', 'B'], 6), ['A', 'B']);
assert.deepEqual(first.ensure(['A', 'B', 'C'], 6), ['A', 'B'], 'defaults must not grow on refresh');

const chairmanFile = path.join(dir, 'chairman.json');
fs.writeFileSync(chairmanFile, JSON.stringify(['董事长', 'A', 'B', 'C', 'D', 'E', 'F', 'G']));
const chairman = new RoleSelection(chairmanFile);
assert.deepEqual(chairman.ensure(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 6), ['A', 'B', 'C', 'D', 'E', 'F']);
assert.equal(chairman.isEnabled('G'), false);
assert.deepEqual(JSON.parse(fs.readFileSync(chairmanFile, 'utf8')), ['A', 'B', 'C', 'D', 'E', 'F']);
assert.deepEqual(new RoleSelection(chairmanFile).ensure(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 6), ['A', 'B', 'C', 'D', 'E', 'F']);

const onlyChairmanFile = path.join(dir, 'only-chairman.json');
fs.writeFileSync(onlyChairmanFile, JSON.stringify(['董事长']));
const onlyChairman = new RoleSelection(onlyChairmanFile);
assert.deepEqual(onlyChairman.ensure([], 6), []);
assert.deepEqual(JSON.parse(fs.readFileSync(onlyChairmanFile, 'utf8')), ['董事长'], 'legacy chairman-only file must not become explicit empty');
assert.deepEqual(onlyChairman.ensure(['C', 'D'], 6), ['C', 'D']);
assert.deepEqual(JSON.parse(fs.readFileSync(onlyChairmanFile, 'utf8')), ['C', 'D']);

const freshFile = path.join(dir, 'fresh-chairman.json');
const fresh = new RoleSelection(freshFile);
assert.deepEqual(fresh.ensure(['董事长', 'A', 'B', 'C', 'D', 'E', 'F'], 6), ['A', 'B', 'C', 'D', 'E', 'F']);
assert.deepEqual(new RoleSelection(freshFile).ensure(['董事长', 'A', 'B', 'C', 'D', 'E', 'F'], 6), ['A', 'B', 'C', 'D', 'E', 'F']);

first.select([], 6);
const empty = new RoleSelection(file);
assert.deepEqual(empty.ensure(['A', 'B', 'C'], 6), [], 'manual empty selection must survive restart');

empty.select(['A'], 6);
const one = new RoleSelection(file);
assert.deepEqual(one.ensure(['A', 'B', 'C'], 6), ['A'], 'manual one-role selection must survive refresh');
assert.equal(one.isEnabled('B'), false);

fs.rmSync(dir, { recursive: true, force: true });
console.log('local role selection checks ok');
