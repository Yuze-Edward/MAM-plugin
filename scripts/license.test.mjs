import assert from 'node:assert/strict';
import { readLicense, roleLimitFor, publicLicenseInfo, FREE_ROLE_LIMIT } from '../license.js';

const missing = readLicense();
assert.equal(missing.valid, false);
assert.equal(roleLimitFor(missing), FREE_ROLE_LIMIT);
assert.equal(roleLimitFor({ valid: true, roleLimit: null }), FREE_ROLE_LIMIT);
assert.equal(publicLicenseInfo(missing).free_role_limit, FREE_ROLE_LIMIT);
assert.equal(publicLicenseInfo(missing).edition, 'community');

console.log('community license checks ok');
