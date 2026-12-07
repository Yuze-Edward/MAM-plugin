/*
 * Community-only license policy.
 *
 * The public Community build intentionally contains no signed-license verifier
 * and no commercial unlock path. The private Pro build replaces this module.
 * Copyright (c) 2026 Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
export const FREE_ROLE_LIMIT = 6;

export function readLicense() {
  return {
    file: '',
    valid: false,
    edition: 'community',
    roleLimit: FREE_ROLE_LIMIT,
    updatesUntil: '',
    reason: 'community',
    license: null,
  };
}

export function roleLimitFor() {
  return FREE_ROLE_LIMIT;
}

export function publicLicenseInfo() {
  return {
    valid: false,
    edition: 'community',
    role_limit: FREE_ROLE_LIMIT,
    free_role_limit: FREE_ROLE_LIMIT,
    updates_until: '',
    license_id: '',
  };
}
