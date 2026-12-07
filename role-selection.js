/*
 * Local-only monitor role selection.
 * Never writes the shared DSH settings table.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_FILE = path.join(os.homedir(), '.mam', 'monitor-roles.json');

function clean(role) {
  return String(role || '').trim().slice(0, 80);
}

function same(a, b) {
  return String(a).toLowerCase() === String(b).toLowerCase();
}

export class RoleSelection {
  constructor(file = process.env.MAM_ROLES_FILE || DEFAULT_FILE) {
    this.file = file;
    this.current = this.read();
  }

  read() {
    try {
      const data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (!Array.isArray(data)) return [];
      return [...new Set(data.map(clean).filter(Boolean))];
    } catch {
      return [];
    }
  }

  save(roles) {
    const next = [...new Set((roles || []).map(clean).filter(Boolean))];
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
    this.current = next;
    return next;
  }

  clear() {
    try { fs.rmSync(this.file, { force: true }); } catch { /* ignore */ }
    this.current = [];
  }

  ensure(available, limit) {
    const all = [...new Set((available || []).map(clean).filter(Boolean))];
    const next = [...this.current];
    for (const role of all) {
      if (!next.some((item) => same(item, role))) next.push(role);
    }
    if (!next.length) next.push(...all);
    if (limit === null) {
      this.current = next;
      return next;
    }
    const capped = Number.isInteger(limit) ? next.slice(0, limit) : next;
    this.current = capped;
    return capped;
  }

  isEnabled(role) {
    return this.current.some((item) => same(item, role));
  }

  select(roles, available, limit) {
    let next = (roles || []).map(clean).filter((role) => role && role !== '董事长');
    next = [...new Set(next)];
    if (Number.isInteger(limit)) next = next.slice(0, limit);
    return this.save(next);
  }
}
