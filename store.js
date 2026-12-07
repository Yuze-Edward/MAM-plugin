/*
 * DSH Handoff / 多任务监管器 — storage and migration core
 * Copyright (c) 2026 Yuze_Edward
 * Author: Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const STATUS = new Set(['pending', 'copied', 'forwarded', 'received', 'read']);
const RETENTION_DAYS = 7;

export const APPLE_COLORS = [
  '#0A84FF',
  '#30D158',
  '#5E5CE6',
  '#FF9F0A',
  '#FF375F',
  '#BF5AF2',
  '#FF453A',
  '#40C8E0',
  '#FFD60A',
  '#63E6E2',
  '#32ADE6',
  '#AC8E68',
  '#8E8E93',
];

function text(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

/**
 * Handoff cards: who hands off to whom, which task id, and the exact copyable body.
 * Bodies are kept for the copy action and removed by the 7-day retention unless kept.
 */
export class HandoffStore {
  constructor(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.file = file;
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS handoffs (
        id TEXT PRIMARY KEY,
        ref_id TEXT NOT NULL DEFAULT '',
        from_role TEXT NOT NULL DEFAULT '',
        to_role TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        prev_status TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS handoffs_status_created
        ON handoffs(status, created_at DESC);
    `);
    const columns = this.db.prepare('PRAGMA table_info(handoffs)').all();
    if (!columns.some((column) => column.name === 'prev_status')) {
      this.db.exec("ALTER TABLE handoffs ADD COLUMN prev_status TEXT NOT NULL DEFAULT ''");
    }
    // The plugin does not use a title; body text is kept for one-click copy.
    this.db.exec("UPDATE handoffs SET title = '' WHERE title <> ''");
    // Earlier releases marked clipboard copies as forwarded. Reconfirm delivery.
    if (!this.db.prepare("SELECT 1 FROM settings WHERE key = 'explicitForward'").get()) {
      this.db.exec(`BEGIN IMMEDIATE;
        UPDATE handoffs SET status = 'copied' WHERE status = 'forwarded';
        UPDATE handoffs SET prev_status = 'copied' WHERE prev_status = 'forwarded';
        INSERT INTO settings(key,value) VALUES ('explicitForward','1');
        COMMIT;`);
    }
    this.insert = this.db.prepare(`
      INSERT INTO handoffs
        (id, ref_id, from_role, to_role, title, content, status, source, created_at, updated_at)
      VALUES (?, ?, ?, ?, '', ?, 'pending', ?, ?, ?)
    `);
    this.selectOne = this.db.prepare('SELECT * FROM handoffs WHERE id = ?');
    this.selectList = this.db.prepare(`
      SELECT id, ref_id, from_role, to_role, status, created_at, updated_at FROM handoffs
      WHERE status IN ('pending', 'copied', 'forwarded')
      ORDER BY CASE status WHEN 'forwarded' THEN 1 ELSE 0 END, created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `);
    this.selectAll = this.db.prepare(`
      SELECT id, ref_id, from_role, to_role, status, created_at, updated_at FROM handoffs
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `);
    this.updateStatus = this.db.prepare(
      'UPDATE handoffs SET status = ?, prev_status = ?, updated_at = ? WHERE id = ?'
    );
    this.readSetting = this.db.prepare('SELECT value FROM settings WHERE key = ?');
    this.writeSetting = this.db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
  }

  create(input) {
    const now = Date.now();
    const id = `h_${now}_${Math.random().toString(36).slice(2, 8)}`;
    this.insert.run(
      id,
      text(input.refId, 120),
      text(input.from, 80),
      text(input.to, 80),
      text(input.content, 200000),
      text(input.source, 500),
      now,
      now
    );
    return this.get(id);
  }

  get(id) {
    return this.selectOne.get(String(id)) || null;
  }

  list(limit = 50, offset = 0) {
    const n = Math.max(1, Math.min(200, Number(limit) || 50));
    return this.selectList.all(Math.trunc(n), Math.max(0, Math.trunc(Number(offset) || 0)));
  }

  listAll(limit = 200, offset = 0) {
    const n = Math.max(1, Math.min(200, Number(limit) || 200));
    return this.selectAll.all(Math.trunc(n), Math.max(0, Math.trunc(Number(offset) || 0)));
  }

  counts() {
    const rows = this.db
      .prepare('SELECT status, COUNT(*) AS n FROM handoffs GROUP BY status')
      .all();
    const out = { pending: 0, copied: 0, forwarded: 0, received: 0, read: 0 };
    for (const row of rows) {
      if (STATUS.has(row.status)) out[row.status] = Number(row.n) || 0;
    }
    return out;
  }

  action(id, action) {
    const next = { copy: 'copied', forward: 'forwarded', receive: 'received', read: 'read' }[action];
    if (!STATUS.has(next)) throw new Error('unknown action');
    const row = this.get(id);
    if (!row) throw new Error('handoff not found');
    if (row.status === next) return row;
    if (action === 'copy' && row.status !== 'pending') return row;
    if (row.to_role === '董事长') {
      if (!['copy', 'read'].includes(action)) throw new Error('personal card');
    } else if (action === 'read' || (action === 'receive' && row.status !== 'forwarded')) {
      throw new Error('confirm forwarding before receipt');
    }
    if (['read', 'received'].includes(row.status)) throw new Error('card is archived');
    this.updateStatus.run(next, row.status, Date.now(), row.id);
    return this.get(row.id);
  }

  getRoleNames() {
    const row = this.readSetting.get('roleNames');
    if (!row || !row.value) return {};
    try {
      const parsed = JSON.parse(row.value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const names = {};
      for (const [role, name] of Object.entries(parsed)) {
        if (typeof name === 'string' && name.trim()) names[role] = name.trim().slice(0, 40);
      }
      return names;
    } catch {
      return {};
    }
  }

  getRoleColors() {
    const row = this.readSetting.get('roleColors');
    if (!row || !row.value) return {};
    try {
      const parsed = JSON.parse(row.value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const colors = {};
      for (const [role, color] of Object.entries(parsed)) {
        if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) {
          colors[role.slice(0, 80)] = color.toUpperCase();
        }
      }
      return colors;
    } catch {
      return {};
    }
  }

  ensureRoleColors(roles = []) {
    const current = this.getRoleColors();
    const keys = [...new Set(
      roles
        .filter((role) => typeof role === 'string' && role.trim())
        .map((role) => role.trim().slice(0, 80))
    )];
    let changed = false;
    const used = new Set(Object.values(current));
    const pool = APPLE_COLORS.filter((color) => !used.has(color));
    for (const role of keys) {
      if (current[role]) continue;
      if (!pool.length) pool.push(...APPLE_COLORS);
      const index = randomInt(pool.length);
      const color = pool.splice(index, 1)[0];
      current[role] = color;
      changed = true;
    }
    if (changed) this.writeSetting.run('roleColors', JSON.stringify(current));
    return current;
  }

  getSettings() {
    const keep = this.readSetting.get('keepForever');
    const depth = this.readSetting.get('historyDepth');
    const roleRow = this.readSetting.get('roles');
    const depthValue = Number(depth && depth.value);
    let roles = null;
    if (roleRow) {
      try {
        const parsed = JSON.parse(roleRow.value);
        if (Array.isArray(parsed)) {
          roles = [...new Set(parsed.filter((role) => typeof role === 'string' && role.trim()).map((role) => role.trim().slice(0, 40)))].slice(0, 30);
        }
      } catch {
        roles = null;
      }
    }
    return {
      keepForever: Boolean(keep && keep.value === '1'),
      historyDepth: [1, 3, 5].includes(depthValue) ? depthValue : 3,
      roleNames: this.getRoleNames(),
      roleColors: this.getRoleColors(),
      roles,
    };
  }

  setKeepForever(value) {
    this.writeSetting.run('keepForever', value ? '1' : '0');
    return this.getSettings();
  }

  setRoles(roles) {
    if (roles === null) {
      this.db.prepare("DELETE FROM settings WHERE key = 'roles'").run();
      return this.getSettings();
    }
    if (!Array.isArray(roles)) throw new Error('roles must be an array or null');
    const list = [...new Set(roles.filter((role) => typeof role === 'string' && role.trim()).map((role) => role.trim().slice(0, 40)))].slice(0, 30);
    this.writeSetting.run('roles', JSON.stringify(list));
    return this.getSettings();
  }

  roleStats() {
    return this.db
      .prepare(`
        SELECT role, SUM(n) AS n FROM (
          SELECT from_role AS role, COUNT(*) AS n
          FROM handoffs WHERE from_role <> '' AND from_role <> '董事长'
          GROUP BY from_role
          UNION ALL
          SELECT to_role AS role, COUNT(*) AS n
          FROM handoffs WHERE to_role <> '' AND to_role <> '董事长'
          GROUP BY to_role
        ) GROUP BY role
      `)
      .all()
      .map((row) => ({ role: row.role, count: Number(row.n) || 0 }));
  }

  setHistoryDepth(value) {
    const depth = Number(value);
    if (![1, 3, 5].includes(depth)) throw new Error('historyDepth must be 1, 3 or 5');
    this.writeSetting.run('historyDepth', String(depth));
    return this.getSettings();
  }

  setRoleName(role, name) {
    const key = String(role || '').trim().slice(0, 80);
    if (!key) throw new Error('role is required');
    const value = String(name || '').trim().slice(0, 40);
    const names = this.getRoleNames();
    if (value) names[key] = value;
    else delete names[key];
    this.writeSetting.run('roleNames', JSON.stringify(names));
    return names;
  }

  clearAll() {
    const result = this.db.prepare('DELETE FROM handoffs').run();
    return Number(result.changes) || 0;
  }

  restoreLast(count = 3) {
    const limit = Math.max(1, Math.min(5, Number(count) || 3));
    const rows = this.db
      .prepare("SELECT * FROM handoffs WHERE status IN ('read','received') ORDER BY updated_at DESC, id DESC LIMIT ?")
      .all(limit);
    if (!rows.length) return [];
    const now = Date.now();
    const restore = this.db.prepare(
      "UPDATE handoffs SET status = ?, prev_status = '', updated_at = ? WHERE id = ?"
    );
    for (const row of rows) {
      const previous = ['copied', 'forwarded'].includes(row.prev_status) ? row.prev_status : 'pending';
      restore.run(previous, now, row.id);
    }
    return rows.map((row) => this.get(row.id));
  }

  purgeOld(days = RETENTION_DAYS) {
    if (this.getSettings().keepForever) return 0;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const result = this.db.prepare('DELETE FROM handoffs WHERE created_at < ?').run(cutoff);
    return Number(result.changes) || 0;
  }

  close() {
    try {
      this.db.close();
    } catch {
      /* already closed */
    }
  }
}

export { RETENTION_DAYS };
