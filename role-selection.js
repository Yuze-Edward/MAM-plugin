/*
 * Local-only monitor role selection.
 * Never writes the shared DSH settings table.
 *
 * The file's existence is meaningful: an existing file, even `[]`, is an
 * explicit user choice and must survive refresh/restart.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_FILE = path.join(os.homedir(), '.mam', 'monitor-roles.json');
const CHAIRMAN = '董事长';

function clean(role) {
  return String(role || '').trim().slice(0, 80);
}

function workRoles(roles) {
  return (roles || []).map(clean).filter((role) => role && role !== CHAIRMAN);
}

function same(a, b) {
  return String(a).toLowerCase() === String(b).toLowerCase();
}

function validList(value) {
  if (!Array.isArray(value)) return null;
  return [...new Set(value.map(clean).filter(Boolean))];
}

export class RoleSelection {
  constructor(file = process.env.MAM_ROLES_FILE || DEFAULT_FILE) {
    this.file = file;
    this.initialized = false;
    this.legacyChairman = false;
    this.current = [];
    try {
      const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      const list = validList(parsed);
      if (list !== null) {
        this.initialized = true;
        this.current = list;
        this.legacyChairman = list.includes(CHAIRMAN);
      }
    } catch {
      /* no file yet, or corrupt file: treat as uninitialized */
    }
  }

  save(roles) {
    const next = [...new Set(workRoles(roles))];
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
    this.current = next;
    this.initialized = true;
    this.legacyChairman = false;
    return next;
  }

  clear() {
    try { fs.rmSync(this.file, { force: true }); } catch { /* ignore */ }
    this.current = [];
    this.initialized = false;
    this.legacyChairman = false;
  }

  ensure(available, limit) {
    const all = [...new Set(workRoles(available))];
    if (this.legacyChairman) {
      const work = [...new Set(workRoles(this.current))];
      if (work.length) {
        const next = Number.isInteger(limit) ? work.slice(0, limit) : work.slice();
        return this.save(next);
      }
      if (!all.length) {
        // Legacy file only held the chairman slot. Do not persist [] yet:
        // wait until a real available-role list exists.
        this.current = [];
        return [];
      }
      const next = Number.isInteger(limit) ? all.slice(0, limit) : all.slice();
      return this.save(next);
    }
    if (this.initialized) {
      const before = this.current.slice();
      const current = [...new Set(workRoles(before))];
      if (current.length !== before.length) {
        if (!current.length) {
          const defaults = Number.isInteger(limit) ? all.slice(0, limit) : all.slice();
          return this.save(defaults);
        }
        return this.save(current);
      }
      const next = Number.isInteger(limit) ? this.current.slice(0, limit) : this.current.slice();
      this.current = next;
      return next;
    }
    if (!all.length) return [];
    const next = Number.isInteger(limit) ? all.slice(0, limit) : all.slice();
    return this.save(next);
  }

  isEnabled(role) {
    return this.current.some((item) => same(item, role));
  }

  select(roles, limit) {
    let next = workRoles(roles);
    next = [...new Set(next)];
    if (Number.isInteger(limit)) next = next.slice(0, limit);
    return this.save(next);
  }
}
