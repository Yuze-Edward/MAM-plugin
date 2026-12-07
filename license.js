/*
 * MAM license verification (offline, signed JSON).
 * Community: no license -> free role limit.
 * Author / Pro: a valid signed license may remove the free role limit.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, verify } from 'node:crypto';

const PUBLIC_KEY = fs.readFileSync(new URL('./license-public.pem', import.meta.url));
const DEFAULT_FILE = path.join(os.homedir(), '.mam', 'license.json');
const FREE_ROLE_LIMIT = 6;

function machineId() {
  return createHash('sha256')
    .update(`${os.hostname()}|${os.platform()}|${os.arch()}|${process.env.USERNAME || ''}`)
    .digest('hex');
}

function canonical(payload) {
  return JSON.stringify(payload);
}

export function readLicense(file = process.env.MAM_LICENSE_FILE || DEFAULT_FILE) {
  const result = {
    file,
    valid: false,
    edition: 'community',
    roleLimit: FREE_ROLE_LIMIT,
    updatesUntil: '',
    reason: '',
    license: null,
  };
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    result.reason = 'not-found';
    return result;
  }
  if (!raw || typeof raw !== 'object' || !raw.payload || typeof raw.signature !== 'string') {
    result.reason = 'malformed';
    return result;
  }
  const payload = raw.payload;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    result.reason = 'malformed';
    return result;
  }
  try {
    if (!verify(null, Buffer.from(canonical(payload)), PUBLIC_KEY, Buffer.from(raw.signature, 'base64'))) {
      result.reason = 'bad-signature';
      return result;
    }
  } catch {
    result.reason = 'bad-signature';
    return result;
  }
  if (payload.product !== 'MAM' || !['author', 'pro'].includes(payload.edition)) {
    result.reason = 'wrong-product';
    return result;
  }
  if (payload.machine_id && payload.machine_id !== machineId()) {
    result.reason = 'wrong-machine';
    return result;
  }
  if (payload.max_active_roles !== null && payload.max_active_roles !== undefined) {
    if (!Number.isInteger(payload.max_active_roles) || payload.max_active_roles < 1) {
      result.reason = 'bad-limit';
      return result;
    }
  }
  result.valid = true;
  result.edition = payload.edition;
  result.roleLimit = payload.max_active_roles == null ? null : payload.max_active_roles;
  result.updatesUntil = String(payload.updates_until || '');
  result.license = {
    license_id: String(payload.license_id || ''),
    issued_to: String(payload.issued_to || ''),
    edition: payload.edition,
    max_active_roles: result.roleLimit,
    updates_until: result.updatesUntil,
  };
  result.reason = 'ok';
  return result;
}

export function roleLimitFor(license) {
  if (license && license.valid && license.roleLimit === null) return null;
  if (license && license.valid && Number.isInteger(license.roleLimit)) return license.roleLimit;
  return FREE_ROLE_LIMIT;
}

export function publicLicenseInfo(license) {
  return {
    valid: Boolean(license && license.valid),
    edition: license && license.valid ? license.edition : 'community',
    role_limit: roleLimitFor(license),
    free_role_limit: FREE_ROLE_LIMIT,
    updates_until: license && license.updatesUntil ? license.updatesUntil : '',
    license_id: license && license.license ? license.license.license_id : '',
  };
}

export { FREE_ROLE_LIMIT };
