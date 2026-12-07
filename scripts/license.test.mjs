import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readLicense, roleLimitFor, publicLicenseInfo, FREE_ROLE_LIMIT } from '../license.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mam-license-test-'));
process.env.MAM_LICENSE_FILE = path.join(dir, 'missing.json');

const missing = readLicense();
assert.equal(missing.valid, false);
assert.equal(roleLimitFor(missing), FREE_ROLE_LIMIT);

fs.writeFileSync(process.env.MAM_LICENSE_FILE, JSON.stringify({ payload: { product: 'MAM', edition: 'pro', max_active_roles: null }, signature: 'bad' }));
const bad = readLicense();
assert.equal(bad.valid, false);
assert.equal(roleLimitFor(bad), FREE_ROLE_LIMIT);

assert.equal(roleLimitFor({ valid: true, roleLimit: null }), null);
assert.equal(roleLimitFor({ valid: true, roleLimit: 6 }), 6);
assert.equal(publicLicenseInfo(missing).free_role_limit, FREE_ROLE_LIMIT);

fs.rmSync(dir, { recursive: true, force: true });
console.log('license checks ok');
