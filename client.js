/*
 * DSH Handoff / 多任务监管器 — client UI
 * Copyright (c) 2026 Yuze_Edward
 * Author: Yuze_Edward
 * SPDX-License-Identifier: FSL-1.1-Apache-2.0
 *
 * Key UI: header entry, handoff board, right-sidebar monitor, floating panel.
 * This notice is part of the source distribution; Apache-2.0 requires
 * retaining copyright and attribution notices in redistributions.
 *
 * A small acrostic for the way this plugin should behave:
 * Y our handoffs stay human.
 * U nattended agents never auto-forward.
 * Z ero tasks leave this machine.
 * E very copy is deliberate.
 * E ach role stays supervised.
 * D ata remains local.
 * W aiting for approval is a feature.
 * A udit history is one click away.
 * R eal receipts, not assumptions.
 * D o not automate the chairman.
 */
window.__ModuleLoader__.load({
  id: 'dsh-handoff',
  factory(require) {
    const React = require('react');
    const { useCallback, useEffect, useRef, useState } = React;
    const hRaw = React.createElement;
    const h = (type, props, ...children) => {
      const nextProps = props ? { ...props } : props;
      if (nextProps) {
        for (const key of ['title', 'placeholder', 'aria-label', 'alt']) {
          if (typeof nextProps[key] === 'string') {
            nextProps[key] = translateText(nextProps[key]);
          }
        }
      }
      const mapChild = (child) => {
        if (typeof child === 'string') return translateText(child);
        if (Array.isArray(child)) return child.map(mapChild);
        return child;
      };
      return hRaw(type, nextProps, ...children.map(mapChild));
    };
    const AUTHOR = 'Yuze_Edward';
    const AUTHOR_SEAL = 'WXV6ZV9FZHdhcmQ=';

    const APPLE_PALETTE = [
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
    const CLIENT_COLORS_KEY = 'dsh-handoff-role-colors';

    const readClientColors = () => {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(CLIENT_COLORS_KEY) || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const colors = {};
        for (const [role, color] of Object.entries(parsed)) {
          if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) {
            colors[role] = color.toUpperCase();
          }
        }
        return colors;
      } catch {
        return {};
      }
    };
    const persistClientColors = (colors) => {
      try {
        window.localStorage.setItem(CLIENT_COLORS_KEY, JSON.stringify(colors));
      } catch {
        /* localStorage may be unavailable. */
      }
    };

    let roleColorMap = readClientColors();

    const ensureClientRoleColors = (roles) => {
      const used = new Set(Object.values(roleColorMap));
      let changed = false;
      for (const rawRole of roles || []) {
        const role = String(rawRole || '').trim();
        if (!role || roleColorMap[role]) continue;
        const available = APPLE_PALETTE.filter((color) => !used.has(color));
        const pool = available.length ? available : APPLE_PALETTE;
        const color = pool[Math.floor(Math.random() * pool.length)];
        roleColorMap[role] = color;
        used.add(color);
        changed = true;
      }
      if (changed) persistClientColors(roleColorMap);
    };

    const setRoleColors = (colors) => {
      if (!colors || typeof colors !== 'object' || Array.isArray(colors)) return;
      const next = {};
      for (const [role, color] of Object.entries(colors)) {
        if (typeof role === 'string' && typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) {
          next[role] = color.toUpperCase();
        }
      }
      roleColorMap = { ...roleColorMap, ...next };
      persistClientColors(roleColorMap);
    };

    const roleColor = (role) => {
      const key = String(role || '').trim();
      if (!key) return '#8E8E93';
      if (roleColorMap[key]) return roleColorMap[key];
      const known = Object.keys(roleColorMap).find(
        (name) => name.toLowerCase() === key.toLowerCase()
      );
      return known ? roleColorMap[known] : '#8E8E93';
    };
    const sameRole = (left, right) =>
      String(left || '').toLowerCase() === String(right || '').toLowerCase();

    const LANG_KEY = 'dsh-handoff-language';
    const NOTICE_KEY = 'dsh-handoff-install-notice-version';
    const PLUGIN_VERSION = '1.2.6';
    function readLang() {
      try {
        return window.localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh';
      } catch {
        return 'zh';
      }
    }
    let currentLang = readLang();
    const langListeners = new Set();
    const setLanguage = (next) => {
      const value = next === 'en' ? 'en' : 'zh';
      currentLang = value;
      try {
        window.localStorage.setItem(LANG_KEY, value);
      } catch {
        /* localStorage may be unavailable. */
      }
      for (const listener of langListeners) listener(value);
    };
    const useLang = () => {
      const [lang, setLangState] = useState(currentLang);
      useEffect(() => {
        langListeners.add(setLangState);
        return () => langListeners.delete(setLangState);
      }, []);
      return [lang];
    };

    function readInstallNotice() {
      try {
        return window.localStorage.getItem(NOTICE_KEY) !== PLUGIN_VERSION;
      } catch {
        return true;
      }
    }
    let installNoticeVisible = readInstallNotice();
    const noticeListeners = new Set();
    const dismissInstallNotice = () => {
      installNoticeVisible = false;
      try {
        window.localStorage.setItem(NOTICE_KEY, PLUGIN_VERSION);
      } catch {
        /* localStorage may be unavailable. */
      }
      for (const listener of noticeListeners) listener(false);
    };
    const useInstallNotice = () => {
      const [visible, setVisible] = useState(installNoticeVisible);
      useEffect(() => {
        noticeListeners.add(setVisible);
        return () => noticeListeners.delete(setVisible);
      }, []);
      return [visible, dismissInstallNotice];
    };

    const UI_EN = {
      '多任务监管器': 'Multi-Agent Monitor',
      '读取失败：': 'Read failed: ',
      '已转发，等待对方回执': 'Forwarded; waiting for receipt',
      '已登记对方实收': 'Receipt recorded',
      '已归档': 'Archived',
      '复制失败，请手动选择内容': 'Copy failed; select the text manually',
      '已复制': 'Copied',
      '正文读取失败': 'Failed to read body',
      '没有可回溯的已阅记录': 'No read cards to restore',
      '角色名已更新': 'Role name updated',
      '已恢复默认角色名': 'Default role name restored',
      '手动': 'Manual',
      '已恢复自动角色': 'Automatic roles restored',
      '再点一次确认清空全部任务': 'Click again to clear all tasks',
      '已开启长期保留': 'Keep forever enabled',
      '董事长': 'Chairman',
      '未知': 'Unknown',
      '用户': 'User',
      '未指定': 'Unspecified',
      '已转发 · 待实收': 'Forwarded · waiting receipt',
      '待阅': 'To read',
      '已复制 · 待确认转发': 'Copied · confirm forwarding',
      '待转发': 'To forward',
      '角色管理': 'Role manager',
      '扫描中…': 'Scanning…',
      '重新扫描': 'Rescan',
      '返回': 'Back',
      '没有扫描到角色，可以手动添加': 'No roles found; add one manually',
      '添加角色，如 CTO': 'Add a role, e.g. CTO',
      '添加': 'Add',
      '自动角色': 'Automatic roles',
      '勾选要保留的角色；未勾选的不显示': 'Check roles to keep; unchecked roles are hidden',
      '保存中…': 'Saving…',
      '保存选择': 'Save selection',
      '回溯': 'Undo',
      '刷新': 'Refresh',
      '扫描和管理角色': 'Scan and manage roles',
      '角色': 'Roles',
      '清空所有角色的全部任务': 'Clear all tasks for all roles',
      '确认清空': 'Confirm clear',
      '清空': 'Clear',
      '关闭': 'Close',
      '未选择角色 · 点顶部「角色」管理': 'No roles selected · use Roles above',
      '保存': 'Save',
      '取消': 'Cancel',
      '重命名角色': 'Rename role',
      '发件': 'Sender',
      '未编号': 'No ID',
      '复制中…': 'Copying…',
      '一键复制': 'Copy',
      '已阅': 'Read',
      '已收到对方回执': 'Mark received',
      '我已转发': 'I forwarded',
      '工作区空闲': 'Workspace idle',
      '该角色暂时没有新的交接': 'No new handoffs for this role',
      '选择显示位置': 'Choose display location',
      '显示': 'Display',
      '弹窗': 'Dialog',
      '右侧栏': 'Right sidebar',
      '回溯最近多少条已阅': 'How many read cards to restore',
      '长期保留': 'Keep forever',
      '任务正文': 'Task body',
      '读取正文…': 'Reading body…',
      '（空正文）': '(empty body)',
      '待实收': 'Waiting receipt',
      '没有扫描到角色；保留当前工作区': 'No roles found; current workspace kept',
      '已选': 'selected',
      '只扫描到当前配置的角色，没有发现新角色': 'Only configured roles found; no new roles',
      '至少保留一个角色': 'Keep at least one role',
      '复制': 'Copy',
      '实收': 'Receipt',
      '转发': 'Forward',
      '浮窗透明度：0% 约 30% 不透明，100% 完全不透明': 'Float opacity: 0% (about 30% opaque) to 100%',
      '浮窗透明度': 'Float opacity',
      '0% 约 30% 不透明；10% 起继续增加': '0% (about 30% opaque); increases from 10%',
      '0% 约30%': '0% ~30%',
      '100% 不透明': '100% opaque',
      '扫描任务、会话标题和 agent preset 中的角色，勾选后保存': 'Scan tasks, session titles, and agent presets; choose roles to keep',
      '扫描': 'Scan',
      '浮窗': 'Float',
      '回侧栏': 'Dock',
      '仅配置': 'Configured only',
      '全选': 'Select all',
      '全不选': 'Select none',
      '保留选中': 'Keep selected',
      '移除角色（任务保留）': 'Remove role (keep tasks)',
      '角色完成工作并调用 handoff_create 后才会出现卡片': 'Cards appear after the role completes work and calls handoff_create',
      '暂无交接卡': 'No handoff cards',
      '7 天清理 / 长期保留': '7-day cleanup / keep forever',
      '长期': 'Forever',
      '回溯中…': 'Restoring…',
      '移除角色': 'Remove role',
      '任务': 'Task',
      '会话': 'Session',
      '预设': 'Preset',
      '改名': 'Renamed',
      '待处理': 'Pending',
      '如刚安装或更新，请重启 DSH 以启用工具、协议和自动记录。': 'If you just installed or updated, restart DSH to enable tools, protocol, and automatic recording.',
      '知道了': 'Got it',
    };

    const UI_PATTERNS = [
      [/^读取失败：(.*)$/, (_, value) => `Read failed: ${value}`],
      [/^操作失败：(.*)$/, (_, value) => `Action failed: ${value}`],
      [/^复制失败：(.*)$/, (_, value) => `Copy failed: ${value}`],
      [/^已复制，状态保存失败：(.*)$/, (_, value) => `Copied; failed to save status: ${value}`],
      [/^已回溯 (\d+) 条$/, (_, n) => `Restored ${n}`],
      [/^回溯失败：(.*)$/, (_, value) => `Restore failed: ${value}`],
      [/^回溯范围：最近 (\d+) 条$/, (_, n) => `Restore range: last ${n}`],
      [/^设置失败：(.*)$/, (_, value) => `Setting failed: ${value}`],
      [/^改名失败：(.*)$/, (_, value) => `Rename failed: ${value}`],
      [/^扫描失败：(.*)$/, (_, value) => `Scan failed: ${value}`],
      [/^已保留 (\d+) 个角色$/, (_, n) => `Kept ${n} roles`],
      [/^保存失败：(.*)$/, (_, value) => `Save failed: ${value}`],
      [/^已清空 (\d+) 条$/, (_, n) => `Cleared ${n} items`],
      [/^清空失败：(.*)$/, (_, value) => `Clear failed: ${value}`],
      [/^已恢复 (\d+) 天清理$/, (_, n) => `Restored ${n}-day cleanup`],
      [/^共 (\d+) 条待转发 · (\d+) 条待实收 · (\d+) 条待阅 · (\d+) 个角色$/, (_, a, b, c, d) => `${a} to forward · ${b} waiting receipt · ${c} to read · ${d} roles`],
      [/^共 · (\d+) 条待转发 · (\d+) 条待实收 · (\d+) 条待阅 · (\d+) 列$/, (_, a, b, c, d) => `${a} to forward · ${b} waiting receipt · ${c} to read · ${d} columns`],
      [/^(\d+) 待转发 · (\d+) 待实收 · (\d+) 待阅$/, (_, a, b, c) => `${a} to forward · ${b} waiting receipt · ${c} to read`],
      [/^已移除角色 (.*)（任务保留）$/, (_, role) => `Removed role ${role} (tasks kept)`],
      [/^移除失败：(.*)$/, (_, value) => `Remove failed: ${value}`],
      [/^扫描到 (\d+) 个角色$/, (_, n) => `Scanned ${n} roles`],
      [/^已选 (\d+)$/, (_, n) => `${n} selected`],
      [/^(\d+) 条$/, (_, n) => `${n} items`],
      [/^(\d+) 条待处理$/, (_, n) => `${n} pending`],
      [/^回溯最近 (\d+) 条已阅$/, (_, n) => `Restore last ${n} read cards`],
      [/^重命名 (.*)$/, (_, role) => `Rename ${role}`],
      [/^移除角色 (.*)（任务保留）$/, (_, role) => `Remove role ${role} (tasks kept)`],
      [/^移除角色 (.*)$/, (_, role) => `Remove role ${role}`],
      [/^移除 (.*)$/, (_, role) => `Remove ${role}`],
      [/^活动 (\d+) · 角色 (\d+)$/, (_, active, roles) => `Active ${active} · Roles ${roles}`],
      [/^(\d+) 天$/, (_, n) => `${n} days`],
      [/^默认 (\d+) 天后清理$/, (_, n) => `Cleanup after ${n} days`],
      [/^透明度 (\d+)%$/, (_, n) => `Opacity ${n}%`],
    ];

    function translateText(value) {
      if (currentLang !== 'en' || typeof value !== 'string') return value;
      if (UI_EN[value]) return UI_EN[value];
      for (const [pattern, format] of UI_PATTERNS) {
        const match = value.match(pattern);
        if (match) return format(...match);
      }
      return value;
    }

    function LanguageToggle() {
      const [lang] = useLang();
      return h(
        'button',
        {
          type: 'button',
          className: 'dsh-handoff-lang',
          title: 'Switch language / 切换语言',
          onClick: () => setLanguage(lang === 'en' ? 'zh' : 'en'),
        },
        lang === 'en' ? '中文' : 'EN'
      );
    }

    function InstallNotice() {
      const [visible, dismiss] = useInstallNotice();
      if (!visible) return null;
      return h(
        'div',
        { className: 'dsh-handoff-install-notice' },
        h('span', null, '如刚安装或更新，请重启 DSH 以启用工具、协议和自动记录。'),
        h('button', { type: 'button', onClick: dismiss }, '知道了')
      );
    }

    const DISPLAY_MODE_KEY = 'dsh-handoff-display-mode';
    const OPEN_DIALOG_EVENT = 'dsh-handoff-open-dialog';
    const displayModeListeners = new Set();
    const readDisplayMode = () => {
      try {
        return window.localStorage.getItem(DISPLAY_MODE_KEY) === 'sidebar'
          ? 'sidebar'
          : 'dialog';
      } catch {
        return 'dialog';
      }
    };
    const writeDisplayMode = (mode) => {
      const next = mode === 'sidebar' ? 'sidebar' : 'dialog';
      try {
        window.localStorage.setItem(DISPLAY_MODE_KEY, next);
      } catch {
        /* storage may be unavailable */
      }
      for (const listener of displayModeListeners) listener(next);
      return next;
    };
    const useDisplayMode = () => {
      const [mode, setMode] = useState(readDisplayMode);
      useEffect(() => {
        const listener = (next) => setMode(next);
        displayModeListeners.add(listener);
        return () => displayModeListeners.delete(listener);
      }, []);
      return [mode, writeDisplayMode];
    };

    const FLOAT_OPACITY_KEY = 'dsh-handoff-float-opacity';
    const readFloatOpacity = () => {
      try {
        const saved = window.localStorage.getItem(FLOAT_OPACITY_KEY);
        if (saved === null || saved.trim() === '') return 100;
        const value = Number(saved);
        if (!Number.isFinite(value)) return 100;
        return Math.min(100, Math.max(0, Math.round(value)));
      } catch {
        return 100;
      }
    };
    const writeFloatOpacity = (value) => {
      const numeric = Number(value);
      const next = Math.min(
        100,
        Math.max(0, Math.round(Number.isFinite(numeric) ? numeric : 100))
      );
      try {
        window.localStorage.setItem(FLOAT_OPACITY_KEY, String(next));
      } catch {
        /* storage may be unavailable */
      }
      return next;
    };

    const CSS = `
      /* Author: Yuze_Edward — DSH Handoff visual system */
      .dsh-handoff-trigger {
        height: 28px; padding: 0 9px;
        display: inline-flex; align-items: center; gap: 6px;
        border: 1px solid transparent; border-radius: 7px;
        background: transparent;
        color: var(--dsw-alias-text-secondary, #a7b0c0);
        font: inherit; font-size: 11px; line-height: 1;
        white-space: nowrap; cursor: pointer;
        transition: background .12s ease, color .12s ease, border-color .12s ease;
      }
      .dsh-handoff-trigger:hover {
        color: var(--dsw-alias-text-primary, #f5f7fb);
        background: rgba(255,255,255,.06);
        border-color: var(--dsw-alias-border-base, rgba(255,255,255,.1));
      }
      .dsh-handoff-trigger-badge {
        min-width: 17px; height: 17px; padding: 0 5px;
        display: inline-flex; align-items: center; justify-content: center;
        border-radius: 999px;
        background: var(--dsw-alias-brand-primary, #6f9bff);
        color: #08101f; font-size: 10px; font-weight: 700;
      }
      .dsh-handoff-dialog {
        width: min(1240px, 94vw);
        height: min(760px, 88vh);
        max-width: none; max-height: none;
        padding: 0; margin: auto;
        border: 1px solid var(--dsw-alias-border-base, rgba(255,255,255,.12));
        border-radius: 18px;
        background: var(--dsw-alias-bg-elevated, #171b24);
        color: var(--dsw-alias-text-primary, #f5f7fb);
        box-shadow: 0 32px 100px rgba(0,0,0,.55);
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
          "Segoe UI Variable", "Microsoft YaHei UI", sans-serif;
        -webkit-font-smoothing: antialiased;
        --text: var(--dsw-alias-text-primary, #f5f7fb);
        --text-2: var(--dsw-alias-text-secondary, #a7b0c0);
        --text-3: var(--dsw-alias-text-tertiary, #7f8899);
        --line: var(--dsw-alias-border-base, rgba(255,255,255,.09));
        --card: var(--dsw-alias-bg-base, #10141c);
        --accent: var(--dsw-alias-brand-primary, #6f9bff);
        --handoff-author: "Yuze_Edward";
      }
      .dsh-handoff-dialog[open] {
        animation: dsh-handoff-in 180ms cubic-bezier(.2,.8,.2,1);
      }
      .dsh-handoff-dialog::backdrop {
        background: rgba(0,0,0,.5);
        backdrop-filter: blur(8px);
      }
      @keyframes dsh-handoff-in {
        from { opacity: 0; transform: translateY(10px) scale(.985); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }
      .dsh-handoff-sheet {
        height: 100%; min-height: 0;
        display: flex; flex-direction: column;
        background:
          linear-gradient(180deg, rgba(255,255,255,.025), transparent 140px),
          var(--dsw-alias-bg-elevated, #171b24);
      }
      .dsh-handoff-topbar {
        display: flex; align-items: flex-start; gap: 14px;
        padding: 22px 24px 16px;
        border-bottom: 1px solid var(--line);
      }
      .dsh-handoff-brand { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
      .dsh-handoff-appicon {
        width: 36px; height: 36px; flex: none;
        border-radius: 10px;
        box-shadow: 0 5px 16px rgba(31,111,235,.32);
      }
      .dsh-handoff-appicon svg { display: block; width: 36px; height: 36px; }
      .dsh-handoff-appicon-img {
        display: block; width: 100%; height: 100%;
        border-radius: 10px;
        object-fit: cover;
      }
      .dsh-handoff-brandtext { min-width: 0; }
      .dsh-handoff-titleline { display: flex; align-items: baseline; gap: 8px; }
      .dsh-handoff-title {
        margin: 0;
        font-size: 20px; font-weight: 650; line-height: 1.15;
        letter-spacing: -.02em; color: var(--text);
      }
      .dsh-handoff-version { font-size: 10px; color: var(--text-3); }
      .dsh-handoff-stats {
        margin-top: 5px;
        font-size: 11.5px; color: var(--text-2);
        font-variant-numeric: tabular-nums;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .dsh-handoff-tools {
        margin-left: auto; flex: none;
        display: flex; align-items: center; gap: 6px;
      }
      .dsh-handoff-tool {
        height: 28px; padding: 0 9px;
        display: inline-flex; align-items: center; gap: 5px;
        border: 1px solid transparent; border-radius: 7px;
        background: transparent; color: var(--text-2);
        font: inherit; font-size: 11px; cursor: pointer;
      }
      .dsh-handoff-tool:hover {
        color: var(--text); background: rgba(255,255,255,.06);
        border-color: var(--line);
      }
      .dsh-handoff-close {
        width: 30px; height: 30px;
        display: inline-flex; align-items: center; justify-content: center;
        border: 1px solid transparent; border-radius: 7px;
        background: transparent; color: var(--text-2);
        font: 18px/1 "Segoe UI", sans-serif; cursor: pointer;
      }
      .dsh-handoff-close:hover {
        color: var(--text); background: rgba(255,255,255,.07);
        border-color: var(--line);
      }
      .dsh-handoff-content {
        flex: 1; min-height: 0; overflow: auto;
        padding: 18px 24px;
      }
      .dsh-handoff-content::-webkit-scrollbar { width: 9px; }
      .dsh-handoff-content::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,.12);
        border-radius: 999px;
        border: 2px solid transparent;
        background-clip: padding-box;
      }
      .dsh-handoff-license-banner {
        margin: 0 0 12px;
        padding: 9px 12px;
        border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--line));
        border-radius: 10px;
        background: color-mix(in srgb, var(--accent) 10%, transparent);
        color: var(--text-2);
        font-size: 11px;
        line-height: 1.5;
        grid-column: 1 / -1;
      }
      .dsh-handoff-lanes {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
        align-items: start;
      }
      .dsh-handoff-lane { min-width: 0; }
      .dsh-handoff-lane-head {
        display: flex; align-items: center; gap: 7px;
        padding: 0 2px 10px;
      }
      .dsh-handoff-lane-dot {
        width: 8px; height: 8px; flex: none;
        border-radius: 50%;
        background: var(--lane);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--lane) 16%, transparent);
      }
      .dsh-handoff-lane-name {
        font-size: 12.5px; font-weight: 600; color: var(--text);
      }
      .dsh-handoff-lane-count {
        min-width: 18px; height: 18px; padding: 0 6px;
        display: inline-flex; align-items: center; justify-content: center;
        border-radius: 999px;
        background: rgba(255,255,255,.06);
        color: var(--text-2);
        font-size: 10px; font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .dsh-handoff-lane-sub {
        margin-left: auto;
        font-size: 10px; color: var(--text-3);
      }
      .dsh-handoff-lane-list { display: flex; flex-direction: column; gap: 8px; }
      .dsh-handoff-card {
        padding: 11px 12px 10px;
        border: 1px solid var(--line);
        border-left: 3px solid var(--lane);
        border-radius: 12px;
        background: var(--card);
        box-shadow: 0 1px 2px rgba(0,0,0,.18);
      }
      .dsh-handoff-card.is-forwarded { opacity: .55; }
      .dsh-handoff-card-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .dsh-handoff-ref {
        max-width: 64%;
        padding: 1px 6px;
        border: 1px solid color-mix(in srgb, var(--lane) 26%, transparent);
        border-radius: 5px;
        background: color-mix(in srgb, var(--lane) 13%, transparent);
        color: var(--lane);
        font: 10.5px/1.55 "SF Mono", "Cascadia Mono", Consolas, monospace;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .dsh-handoff-time {
        margin-left: auto; flex: none;
        font-size: 10px; color: var(--text-3);
        font-variant-numeric: tabular-nums;
      }
      .dsh-handoff-target {
        display: flex; align-items: center; gap: 6px;
        margin-top: 9px;
      }
      .dsh-handoff-arrow { font-size: 12px; color: var(--text-3); }
      .dsh-handoff-target-name {
        font-size: 12.5px; font-weight: 600;
        letter-spacing: -.01em;
      }
      .dsh-handoff-status {
        margin-left: auto;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 10px; font-weight: 500;
        white-space: nowrap;
      }
      .dsh-handoff-status.pending { color: #9db9ff; background: rgba(111,155,255,.12); }
      .dsh-handoff-status.waiting { color: #e8c983; background: rgba(230,196,122,.12); }
      .dsh-handoff-status.done { color: #6ddfb2; background: rgba(82,214,166,.1); }
      .dsh-handoff-actions { display: flex; align-items: center; gap: 6px; margin-top: 9px; }
      .dsh-handoff-btn {
        height: 27px; padding: 0 11px;
        border: 1px solid var(--line);
        border-radius: 7px;
        background: transparent; color: var(--text-2);
        font: inherit; font-size: 10.5px; cursor: pointer;
        transition: background .12s ease, color .12s ease, border-color .12s ease;
      }
      .dsh-handoff-btn:hover {
        color: var(--text);
        background: rgba(255,255,255,.05);
        border-color: rgba(255,255,255,.24);
      }
      .dsh-handoff-btn.primary {
        color: var(--lane);
        border-color: color-mix(in srgb, var(--lane) 35%, transparent);
        background: color-mix(in srgb, var(--lane) 14%, transparent);
      }
      .dsh-handoff-btn.primary:hover {
        background: color-mix(in srgb, var(--lane) 22%, transparent);
      }
      .dsh-handoff-card.is-chairman .dsh-handoff-btn.primary {
        color: #e6c47a;
        border-color: rgba(230,196,122,.34);
        background: rgba(230,196,122,.09);
      }
      .dsh-handoff-card.is-chairman .dsh-handoff-btn.primary:hover {
        background: rgba(230,196,122,.16);
      }
      .dsh-handoff-btn:disabled { opacity: .45; cursor: default; }
      .dsh-handoff-empty {
        min-height: 178px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 7px;
        border: 1px dashed var(--line);
        border-radius: 12px;
        color: var(--text-3);
      }
      .dsh-handoff-empty-icon { opacity: .55; }
      .dsh-handoff-empty-title { font-size: 11.5px; color: var(--text-2); }
      .dsh-handoff-empty-sub { font-size: 10.5px; color: var(--text-3); }
      .dsh-handoff-bottombar {
        display: flex; align-items: center; gap: 12px;
        padding: 12px 24px;
        border-top: 1px solid var(--line);
        background: rgba(255,255,255,.015);
      }
      .dsh-handoff-live {
        display: flex; align-items: center; gap: 7px;
        font-size: 10.5px; color: var(--text-2);
        font-variant-numeric: tabular-nums;
        min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .dsh-handoff-live-dot {
        width: 7px; height: 7px; flex: none;
        border-radius: 50%; background: #52d6a6;
        box-shadow: 0 0 0 3px rgba(82,214,166,.12);
      }
      .dsh-handoff-retention {
        margin-left: auto; flex: none;
        display: flex; align-items: center; gap: 8px;
        font-size: 10.5px; color: var(--text-2);
      }
      .dsh-handoff-switch {
        position: relative;
        width: 36px; height: 20px; padding: 0;
        border: 0; border-radius: 999px;
        background: rgba(255,255,255,.14);
        cursor: pointer;
        transition: background .16s ease;
      }
      .dsh-handoff-switch[aria-checked="true"] {
        background: var(--accent);
      }
      .dsh-handoff-switch-thumb {
        position: absolute; top: 2px; left: 2px;
        width: 16px; height: 16px; border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 3px rgba(0,0,0,.32);
        transition: transform .16s cubic-bezier(.2,.8,.2,1);
      }
      .dsh-handoff-switch[aria-checked="true"] .dsh-handoff-switch-thumb {
        transform: translateX(16px);
      }
      .dsh-handoff-toast {
        position: absolute; left: 50%; bottom: 56px;
        transform: translateX(-50%);
        padding: 6px 11px;
        border: 1px solid rgba(255,255,255,.14);
        border-radius: 8px;
        background: #212938;
        color: #e7ebf3;
        font-size: 10.5px; white-space: nowrap;
        box-shadow: 0 8px 24px rgba(0,0,0,.35);
      }
      .dsh-handoff-dialog button:focus-visible,
      .dsh-handoff-dialog [role="switch"]:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }
      .dsh-handoff-toolbar {
        display: flex; align-items: center; gap: 12px;
        padding: 9px 24px;
        border-bottom: 1px solid var(--line);
      }
      .dsh-handoff-segmented {
        display: inline-flex; padding: 2px; gap: 2px;
        border-radius: 9px;
        background: rgba(255,255,255,.06);
      }
      .dsh-handoff-segment {
        height: 28px; padding: 0 13px;
        border: 0; border-radius: 7px;
        background: transparent;
        color: var(--text-2);
        font: inherit; font-size: 11px; cursor: pointer;
      }
      .dsh-handoff-segment:hover { color: var(--text); }
      .dsh-handoff-segment[aria-selected="true"] {
        background: rgba(255,255,255,.12);
        color: var(--text);
        box-shadow: 0 1px 2px rgba(0,0,0,.2);
      }
      .dsh-handoff-toolbar-note {
        margin-left: auto;
        font-size: 10.5px; color: var(--text-3);
        font-variant-numeric: tabular-nums;
      }

      /* 卡片：更轻、更圆、更留白 */
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-content { padding: 22px 26px; }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-lanes { gap: 18px; }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-card {
        border: 0;
        border-left: 0;
        border-radius: 14px;
        padding: 14px;
        background: rgba(255,255,255,.045);
        box-shadow: 0 1px 0 rgba(255,255,255,.04) inset;
      }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-ref {
        border: 0;
        background: transparent;
        padding: 0;
        color: var(--text-2);
        font-size: 10.5px;
      }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-target-name { font-size: 13.5px; }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-btn {
        height: 30px;
        border-radius: 999px;
        padding: 0 13px;
      }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-card.is-forwarded { opacity: .5; }
      .dsh-handoff-sheet[data-variant="cards"] .dsh-handoff-lane-count {
        background: rgba(255,255,255,.08);
      }

      /* 分组：大屏 3 列、小屏 2 列、极窄 1 列 */
      .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-content { padding: 18px 24px; }
      .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-lanes {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
      }
      .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-lane {
        padding: 14px;
        border: 1px solid var(--line);
        border-radius: 14px;
        background: rgba(255,255,255,.025);
      }
      .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-lane-list { gap: 8px; }
      .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-card {
        border-left-width: 2px;
      }
      @media (max-width: 1100px) {
        .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-lanes {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 760px) {
        .dsh-handoff-sheet[data-variant="group"] .dsh-handoff-lanes {
          grid-template-columns: 1fr;
        }
      }

      /* DSH 主题别名：跟随系统/DSH 的明暗主题 */
      .dsh-handoff-dialog {
        --dsw-alias-bg-elevated: var(--dsw-alias-bg-layer-1);
        --dsw-alias-bg-base: var(--dsw-alias-bg-layer-2);
        --dsw-alias-text-primary: var(--dsw-alias-label-primary);
        --dsw-alias-text-secondary: var(--dsw-alias-label-secondary);
        --dsw-alias-text-tertiary: var(--dsw-alias-state-idle-primary);
        --dsw-alias-border-base: var(--dsw-alias-border-l1);
      }
      .dsh-handoff-trigger {
        color: var(--dsw-alias-label-secondary, #a7b0c0);
      }
      .dsh-handoff-trigger:hover {
        color: var(--dsw-alias-label-primary, #f5f7fb);
        background: color-mix(in srgb, var(--dsw-alias-label-primary, #f5f7fb) 6%, transparent);
        border-color: var(--dsw-alias-border-l1, rgba(255,255,255,.1));
      }

      /* 唯一视图：分组。大屏 3 列、小屏 2 列、极窄 1 列 */
      .dsh-handoff-content { padding: 18px 24px; }
      .dsh-handoff-lanes {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        align-items: start;
      }
      .dsh-handoff-lane {
        padding: 14px;
        border: 1px solid var(--line);
        border-radius: 14px;
        background: color-mix(in srgb, var(--text) 3%, transparent);
      }
      .dsh-handoff-lane-list { gap: 8px; }
      .dsh-handoff-card { border-left-width: 2px; }
      @media (max-width: 1100px) {
        .dsh-handoff-lanes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 760px) {
        .dsh-handoff-lanes { grid-template-columns: 1fr; }
      }

      /* 角色色文字在明暗主题下都保持对比 */
      .dsh-handoff-ref {
        color: color-mix(in srgb, var(--lane) 65%, var(--text));
        border-color: color-mix(in srgb, var(--lane) 30%, transparent);
        background: color-mix(in srgb, var(--lane) 12%, transparent);
      }
      .dsh-handoff-target-name {
        color: color-mix(in srgb, var(--target, var(--lane)) 65%, var(--text));
      }
      .dsh-handoff-btn.primary {
        color: color-mix(in srgb, var(--lane) 65%, var(--text));
        border-color: color-mix(in srgb, var(--lane) 35%, transparent);
        background: color-mix(in srgb, var(--lane) 14%, transparent);
      }
      .dsh-handoff-btn.primary:hover {
        background: color-mix(in srgb, var(--lane) 22%, transparent);
      }
      .dsh-handoff-card.is-chairman .dsh-handoff-btn.primary {
        color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6c47a) 65%, var(--text));
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6c47a) 35%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6c47a) 12%, transparent);
      }

      /* 状态使用语义色 */
      .dsh-handoff-status.pending {
        color: var(--dsw-alias-brand-primary, #6f9bff);
        background: color-mix(in srgb, var(--dsw-alias-brand-primary, #6f9bff) 12%, transparent);
      }
      .dsh-handoff-status.waiting {
        color: var(--dsw-alias-state-warn-primary, #e6c47a);
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6c47a) 12%, transparent);
      }
      .dsh-handoff-status.done {
        color: var(--dsw-alias-state-success-primary, #30d158);
        background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #30d158) 12%, transparent);
      }

      .dsh-handoff-tool:disabled { opacity: .4; cursor: default; }
      .dsh-handoff-tool.is-danger {
        color: var(--dsw-alias-state-error-primary, #ff453a);
        border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ff453a) 35%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ff453a) 12%, transparent);
      }
      .dsh-handoff-lane-edit {
        width: 20px; height: 20px; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        flex: none;
        border: 0; border-radius: 5px;
        background: transparent;
        color: var(--text-3);
        font: inherit; font-size: 11px; line-height: 1;
        cursor: pointer;
      }
      .dsh-handoff-lane-edit:hover {
        color: var(--text);
        background: color-mix(in srgb, var(--text) 8%, transparent);
      }
      .dsh-handoff-lane-edit.is-remove:hover {
        color: var(--dsw-alias-state-error-primary, #ff453a);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ff453a) 12%, transparent);
      }
      .dsh-handoff-lane-edit-input {
        width: 112px; height: 22px;
        padding: 0 6px;
        border: 1px solid var(--line);
        border-radius: 5px;
        background: var(--card);
        color: var(--text);
        font: inherit; font-size: 11px;
      }
      .dsh-handoff-lane-edit-input:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
      .dsh-handoff-depth {
        display: flex; align-items: center; gap: 5px;
        flex: none;
        font-size: 10.5px; color: var(--text-2);
      }
      .dsh-handoff-depth select {
        height: 24px;
        padding: 0 6px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--card);
        color: var(--text);
        font: inherit; font-size: 10.5px;
      }
      .dsh-handoff-depth select:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }

      /* 7 天=绿，长期保留=红 */
      .dsh-handoff-switch {
        background: var(--dsw-alias-state-success-primary, #30d158);
      }
      .dsh-handoff-switch[aria-checked="true"] {
        background: var(--dsw-alias-state-error-primary, #ff453a);
      }

      /* 跟随主题的浮层与滚动条 */
      .dsh-handoff-toast {
        background: var(--dsw-alias-bg-overlay, #212938);
        color: var(--dsw-alias-label-primary, #f5f7fb);
        border-color: var(--line);
      }
      .dsh-handoff-content::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--text) 14%, transparent);
      }

      .dsh-handoff-roles {
        height: 100%; min-height: 0;
        display: flex; flex-direction: column; gap: 12px;
      }
      .dsh-handoff-roles-head {
        display: flex; align-items: flex-start; gap: 12px;
      }
      .dsh-handoff-roles-title { font-size: 14px; font-weight: 650; color: var(--text); }
      .dsh-handoff-roles-sub { margin-top: 3px; font-size: 10.5px; color: var(--text-3); }
      .dsh-handoff-roles-tools { margin-left: auto; display: flex; gap: 6px; }
      .dsh-handoff-role-list {
        flex: 1; min-height: 0; overflow: auto;
        display: flex; flex-direction: column; gap: 6px;
        padding-right: 4px;
      }
      .dsh-handoff-role-row {
        display: flex; align-items: center; gap: 8px;
        padding: 8px 10px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: transparent;
        cursor: pointer;
      }
      .dsh-handoff-role-row.is-checked {
        background: color-mix(in srgb, var(--text) 3%, transparent);
      }
      .dsh-handoff-role-row input {
        width: 14px; height: 14px; margin: 0;
        accent-color: var(--accent);
        flex: none;
      }
      .dsh-handoff-role-dot {
        width: 8px; height: 8px; flex: none;
        border-radius: 50%;
        background: var(--lane);
      }
      .dsh-handoff-role-main { display: flex; flex-direction: column; min-width: 0; }
      .dsh-handoff-role-name { font-size: 12px; font-weight: 600; color: var(--text); }
      .dsh-handoff-role-key {
        font: 9.5px/1.5 "SF Mono", "Cascadia Mono", Consolas, monospace;
        color: var(--text-3);
      }
      .dsh-handoff-role-count {
        margin-left: auto; flex: none;
        font-size: 10px; color: var(--text-2);
        font-variant-numeric: tabular-nums;
      }
      .dsh-handoff-role-sources {
        flex: none; min-width: 90px; text-align: right;
        font-size: 9.5px; color: var(--text-3);
      }
      .dsh-handoff-role-add { display: flex; gap: 6px; }
      .dsh-handoff-role-add input {
        flex: 1; height: 28px;
        padding: 0 8px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--card);
        color: var(--text);
        font: inherit; font-size: 11px;
      }
      .dsh-handoff-role-add input:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
      .dsh-handoff-roles-foot {
        display: flex; align-items: center; gap: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--line);
      }
      .dsh-handoff-roles-hint {
        margin-left: 6px;
        font-size: 9.5px; color: var(--text-3);
      }
      .dsh-handoff-role-empty {
        padding: 22px; text-align: center;
        font-size: 11px; color: var(--text-3);
      }
      @media (max-width: 760px) {
        .dsh-handoff-role-sources { display: none; }
      }

      /* 固定 6 个角色工作区：3 列 × 2 行；更多角色时整页滚动，列内卡片滚动 */
      .dsh-handoff-lanes {
        grid-auto-rows: 280px;
        align-items: stretch;
      }
      .dsh-handoff-lane {
        height: 280px;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }
      .dsh-handoff-lane-head { flex: none; }
      .dsh-handoff-lane-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding-right: 2px;
      }
      .dsh-handoff-lane-list::-webkit-scrollbar { width: 6px; }
      .dsh-handoff-lane-list::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,.12);
        border-radius: 3px;
      }
      .dsh-handoff-lane-list > .dsh-handoff-empty {
        flex: 1;
        min-height: 0;
      }
      .dsh-handoff-empty-title { font-size: 10.5px; }
      .dsh-handoff-empty-sub { font-size: 9.5px; }

      /* 字体略小 */
      .dsh-handoff-title { font-size: 18px; }
      .dsh-handoff-stats { font-size: 10.5px; }
      .dsh-handoff-lane-name { font-size: 11.5px; }
      .dsh-handoff-lane-sub { font-size: 9.5px; }
      .dsh-handoff-lane-count { min-width: 16px; height: 16px; font-size: 9px; }
      .dsh-handoff-card { padding: 9px 10px 8px; }
      .dsh-handoff-ref { font-size: 9.5px; }
      .dsh-handoff-time { font-size: 9px; }
      .dsh-handoff-target-name { font-size: 11.5px; }
      .dsh-handoff-status { font-size: 9px; }
      .dsh-handoff-actions { margin-top: 7px; gap: 5px; }
      .dsh-handoff-btn { height: 24px; padding: 0 9px; font-size: 9.5px; }
      .dsh-handoff-live { font-size: 9.5px; }

      /* 每张任务卡的悬浮工作面板 */
      .dsh-handoff-card {
        position: relative;
        z-index: 1;
        transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
      }
      .dsh-handoff-card:hover {
        z-index: 3;
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--lane) 45%, var(--line));
        box-shadow: 0 8px 22px rgba(0,0,0,.28);
      }
      .dsh-handoff-hover {
        position: fixed;
        z-index: 80;
        width: min(360px, calc(100vw - 24px));
        max-height: 290px;
        overflow: hidden;
        padding: 11px 12px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--card);
        color: var(--text);
        box-shadow: 0 16px 40px rgba(0,0,0,.48);
        pointer-events: none;
      }
      .dsh-handoff-hover-head {
        display: flex; align-items: center; gap: 8px;
      }
      .dsh-handoff-hover-ref {
        max-width: 70%;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        font: 9px/1.5 "SF Mono", "Cascadia Mono", Consolas, monospace;
        color: var(--accent);
      }
      .dsh-handoff-hover-title {
        margin-left: auto;
        font-size: 9.5px; color: var(--text-3);
      }
      .dsh-handoff-hover-meta {
        margin-top: 5px;
        font-size: 9.5px; color: var(--text-2);
      }
      .dsh-handoff-hover-content {
        margin: 8px 0 0;
        max-height: 180px;
        overflow: hidden;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font: 10px/1.55 "SF Mono", "Cascadia Mono", Consolas, monospace;
        color: var(--text);
      }
      .dsh-handoff-hover-empty {
        margin-top: 8px;
        font-size: 10px; color: var(--text-3);
      }

      /* 右侧栏 / 浮窗里的紧凑监管器 */
      .dsh-handoff-sidebar {
        position: relative;
        height: 100%;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: var(--dsw-alias-bg-layer-1, #171b24);
        color: var(--dsw-alias-label-primary, #f5f7fb);
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
          "Segoe UI Variable", "Microsoft YaHei UI", sans-serif;
        -webkit-font-smoothing: antialiased;
        --text: var(--dsw-alias-label-primary, #f5f7fb);
        --text-2: var(--dsw-alias-label-secondary, #a7b0c0);
        --text-3: var(--dsw-alias-label-tertiary, #7f8899);
        --line: var(--dsw-alias-border-l1, rgba(255,255,255,.09));
        --card: var(--dsw-alias-bg-layer-2, #10141c);
        --accent: var(--dsw-alias-brand-primary, #6f9bff);
        --handoff-author: "Yuze_Edward";
      }
      .dsh-handoff-sidebar-head {
        flex: none;
        display: flex; align-items: center; gap: 9px;
        padding: 11px 12px;
        border-bottom: 1px solid var(--line);
      }
      .dsh-handoff-sidebar-brand {
        display: flex; align-items: center; gap: 8px;
        min-width: 0;
      }
      .dsh-handoff-sidebar-logo {
        width: 26px; height: 26px; flex: none;
        border-radius: 7px;
        box-shadow: 0 3px 10px rgba(0,0,0,.25);
      }
      .dsh-handoff-sidebar-brandtext { min-width: 0; }
      .dsh-handoff-sidebar-titleline { display: flex; align-items: baseline; gap: 6px; }
      .dsh-handoff-sidebar-title {
        font-size: 12px; font-weight: 650; white-space: nowrap;
        letter-spacing: -.01em;
      }
      .dsh-handoff-sidebar-version { font-size: 8px; color: var(--text-3); }
      .dsh-handoff-sidebar-stats {
        margin-top: 2px;
        font-size: 8.5px; color: var(--text-2);
        font-variant-numeric: tabular-nums;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .dsh-handoff-sidebar-tools {
        margin-left: auto;
        display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px;
        flex: none;
      }
      .dsh-handoff-sidebar-tool {
        height: 22px; padding: 0 6px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: transparent;
        color: var(--text-2);
        font: inherit; font-size: 8.5px;
        cursor: pointer;
      }
      .dsh-handoff-sidebar-tool:hover {
        color: var(--text);
        background: color-mix(in srgb, var(--text) 7%, transparent);
      }
      .dsh-handoff-lang {
        height: 22px; padding: 0 7px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: transparent;
        color: var(--text-2);
        font: inherit; font-size: 8.5px;
        cursor: pointer;
      }
      .dsh-handoff-lang:hover {
        color: var(--text);
        background: color-mix(in srgb, var(--text) 7%, transparent);
      }
      .dsh-handoff-install-notice {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin: 8px 9px 0; padding: 7px 9px;
        border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line));
        border-radius: 7px;
        background: color-mix(in srgb, var(--accent) 10%, transparent);
        color: var(--text-2);
        font-size: 8.5px;
        line-height: 1.4;
      }
      .dsh-handoff-install-notice button {
        flex: none; height: 22px; padding: 0 7px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: transparent;
        color: var(--text-2);
        font: inherit; font-size: 8.5px;
        cursor: pointer;
      }
      .dsh-handoff-scan-panel {
        margin: 7px 9px 0;
        padding: 8px 9px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--card) 88%, var(--bg));
      }
      .dsh-handoff-scan-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin-bottom: 6px;
        font-size: 9px; color: var(--text-2);
      }
      .dsh-handoff-scan-head strong { color: var(--text); font-weight: 600; }
      .dsh-handoff-scan-list {
        display: flex; flex-wrap: wrap; gap: 5px 10px;
        max-height: 130px; overflow-y: auto;
        padding: 2px 0 6px;
      }
      .dsh-handoff-scan-item {
        display: inline-flex; align-items: center; gap: 4px;
        font-size: 9px; color: var(--text);
        cursor: pointer;
      }
      .dsh-handoff-scan-item input { width: 11px; height: 11px; margin: 0; accent-color: var(--accent); }
      .dsh-handoff-scan-role { color: var(--text); }
      .dsh-handoff-scan-source { font-size: 8px; color: var(--text-3); }
      .dsh-handoff-scan-actions {
        display: flex; justify-content: flex-end; gap: 5px;
      }
      .dsh-handoff-scan-actions button {
        height: 22px; padding: 0 7px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: transparent;
        color: var(--text-2);
        font: inherit; font-size: 8.5px;
        cursor: pointer;
      }
      .dsh-handoff-scan-actions button:hover:not(:disabled) { color: var(--text); }
      .dsh-handoff-scan-actions button:disabled { opacity: .45; cursor: default; }
      .dsh-handoff-scan-actions button.primary {
        color: var(--accent);
        border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
      }
      .dsh-handoff-sidebar-opacity {
        position: relative;
        height: 22px;
        display: none;
        align-items: center;
        color: var(--text-3);
        font-size: 8.5px;
        white-space: nowrap;
      }
      [data-dockkit-float] .dsh-handoff-sidebar-opacity {
        display: inline-flex;
      }
      .dsh-handoff-opacity-popover {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        z-index: 30;
        width: 210px;
        padding: 9px 10px;
        border: 1px solid var(--line);
        border-radius: 9px;
        background: var(--card);
        box-shadow: 0 12px 28px rgba(0,0,0,.38);
      }
      .dsh-handoff-opacity-title {
        margin-bottom: 4px;
        font-size: 9px;
        color: var(--text-2);
      }
      .dsh-handoff-opacity-hint {
        margin-bottom: 7px;
        font-size: 8px;
        color: var(--text-3);
      }
      .dsh-handoff-opacity-popover input[type="range"] {
        display: block;
        width: 100%;
        height: 14px;
        margin: 0;
        accent-color: var(--accent);
        cursor: pointer;
      }
      .dsh-handoff-opacity-scale {
        display: flex; align-items: center; justify-content: space-between;
        margin-top: 3px;
        font-size: 8px;
        color: var(--text-3);
      }
      .dsh-handoff-opacity-scale span:nth-child(2) {
        color: var(--text);
        font-variant-numeric: tabular-nums;
      }
      .dsh-handoff-role-chips {
        display: none;
      }
      .dsh-handoff-sidebar-board {
        flex: 1; min-height: 0;
        overflow-y: auto;
        padding: 9px;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-auto-rows: 220px;
        gap: 7px;
        align-content: start;
      }
      .dsh-handoff-sidebar-lane {
        min-width: 0;
        height: 220px;
        min-height: 0;
        display: flex;
        flex-direction: column;
        padding: 7px 6px;
        border: 1px solid var(--line);
        border-radius: 10px;
        background: color-mix(in srgb, var(--text) 3%, transparent);
      }
      .dsh-handoff-sidebar-lane-head {
        flex: none;
        display: flex; align-items: center; gap: 4px;
        padding: 0 1px 6px;
      }
      .dsh-handoff-sidebar-lane-dot {
        width: 6px; height: 6px; flex: none;
        border-radius: 50%;
        background: var(--lane);
      }
      .dsh-handoff-sidebar-lane-name {
        min-width: 0;
        flex: 1;
        font-size: 10px; font-weight: 600;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .dsh-handoff-sidebar-lane-count {
        margin-left: 1px;
        font-size: 8px; color: var(--text-3);
        font-variant-numeric: tabular-nums;
      }
      .dsh-handoff-sidebar-lane-action {
        width: 16px; height: 16px; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        flex: none;
        border: 0; border-radius: 4px;
        background: transparent;
        color: var(--text-3);
        font: inherit; font-size: 10px;
        cursor: pointer;
      }
      .dsh-handoff-sidebar-lane-action:hover {
        color: var(--text);
        background: color-mix(in srgb, var(--text) 9%, transparent);
      }
      .dsh-handoff-sidebar-lane-action.is-remove:hover {
        color: var(--dsw-alias-state-error-primary, #ff453a);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ff453a) 13%, transparent);
      }
      .dsh-handoff-sidebar-lane-edit {
        display: flex; align-items: center; gap: 3px;
        padding: 0 1px 6px;
      }
      .dsh-handoff-sidebar-lane-edit input {
        flex: 1; min-width: 0; height: 19px;
        padding: 0 4px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--card);
        color: var(--text);
        font: inherit; font-size: 8.5px;
      }
      .dsh-handoff-sidebar-lane-list {
        flex: 1; min-height: 0;
        overflow-y: auto;
        display: flex; flex-direction: column; gap: 5px;
        padding-right: 1px;
      }
      .dsh-handoff-sidebar-lane-list::-webkit-scrollbar { width: 4px; }
      .dsh-handoff-sidebar-lane-list::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,.12);
        border-radius: 2px;
      }
      .dsh-handoff-sidebar .dsh-handoff-card {
        padding: 6px 6px 5px;
        border-left-width: 2px;
        border-radius: 8px;
        box-shadow: none;
      }
      .dsh-handoff-sidebar .dsh-handoff-card-top { gap: 3px; }
      .dsh-handoff-sidebar .dsh-handoff-time { display: none; }
      .dsh-handoff-sidebar .dsh-handoff-ref {
        max-width: 100%;
        font-size: 8.5px; line-height: 1.35;
      }
      .dsh-handoff-sidebar .dsh-handoff-target {
        margin-top: 5px; gap: 3px;
      }
      .dsh-handoff-sidebar .dsh-handoff-arrow { font-size: 9px; }
      .dsh-handoff-sidebar .dsh-handoff-target-name {
        min-width: 0;
        font-size: 10px;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .dsh-handoff-sidebar .dsh-handoff-status {
        margin-left: auto;
        padding: 1px 4px;
        font-size: 7.5px;
      }
      .dsh-handoff-sidebar .dsh-handoff-actions {
        margin-top: 5px; gap: 3px;
      }
      .dsh-handoff-sidebar .dsh-handoff-btn {
        height: 19px; padding: 0 5px;
        font-size: 7.5px; border-radius: 5px;
      }
      .dsh-handoff-sidebar-empty {
        flex: 1;
        display: flex; align-items: center; justify-content: center;
        color: var(--text-3);
        font-size: 9px;
        text-align: center;
      }
      .dsh-handoff-sidebar-foot {
        flex: none;
        display: flex; flex-direction: column; align-items: stretch; gap: 5px;
        padding: 7px 10px;
        border-top: 1px solid var(--line);
      }
      .dsh-handoff-sidebar-foot-row {
        display: flex; align-items: center; gap: 6px;
        min-width: 0;
      }
      .dsh-handoff-sidebar-foot-row .dsh-handoff-live {
        flex: 1;
        font-size: 8.5px;
      }
      .dsh-handoff-sidebar-retention {
        display: inline-flex; align-items: center; gap: 4px;
        margin-left: auto;
        color: var(--text-3);
        font-size: 8.5px;
        white-space: nowrap;
      }
      .dsh-handoff-sidebar-retention .dsh-handoff-switch {
        transform: scale(.82);
        transform-origin: right center;
      }
      .dsh-handoff-sidebar-depth {
        display: inline-flex; align-items: center; gap: 3px;
        color: var(--text-3);
        font-size: 8.5px;
        white-space: nowrap;
      }
      .dsh-handoff-sidebar-depth select {
        height: 20px; padding: 0 3px;
        border: 1px solid var(--line);
        border-radius: 5px;
        background: var(--card);
        color: var(--text-2);
        font: inherit; font-size: 8.5px;
      }
      .dsh-handoff-sidebar-foot .dsh-handoff-btn {
        height: 23px; padding: 0 7px; font-size: 9px;
      }
      .dsh-handoff-sidebar-toast {
        position: absolute;
        left: 50%; bottom: 46px;
        transform: translateX(-50%);
        max-width: calc(100% - 24px);
        padding: 6px 10px;
        border: 1px solid var(--line);
        border-radius: 7px;
        background: var(--card);
        color: var(--text);
        box-shadow: 0 8px 22px rgba(0,0,0,.35);
        font-size: 9.5px;
        white-space: nowrap;
        z-index: 5;
      }

      @media (prefers-reduced-motion: reduce) {
        .dsh-handoff-dialog[open], .dsh-handoff-switch,
        .dsh-handoff-switch-thumb, .dsh-handoff-btn,
        .dsh-handoff-trigger { animation: none; transition: none; }
      }
      @media (prefers-reduced-transparency: reduce) {
        .dsh-handoff-dialog::backdrop {
          backdrop-filter: none;
          background: rgba(0,0,0,.72);
        }
      }
    `;

    async function requestJson(url, options) {
      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        headers: { ...options?.headers, 'x-handoff-request': '1' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }

    function timeOf(value) {
      const date = new Date(Number(value) || Date.now());
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
      }
    }

    function copyBodyWithRef(item, content) {
      const ref = String(item?.ref_id || '').trim();
      const body = String(content || '');
      if (!ref || body.includes(ref)) return body;
      return `${ref}\n${body}`;
    }

    const APP_ICON = 'data:image/png;base64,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';

    const AppIcon = () =>
      h('img', {
        className: 'dsh-handoff-appicon-img',
        src: APP_ICON,
        alt: '',
        'aria-hidden': true,
      });

    const RefreshIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 13,
          height: 13,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M13 8a5 5 0 1 1-1.46-3.54' }),
        h('path', { d: 'M13 2.5V6h-3.5' })
      );

    const UndoIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 13,
          height: 13,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M3 8a5 5 0 1 0 1.46-3.54' }),
        h('path', { d: 'M3 2.5V6h3.5' })
      );

    const PencilIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M10.5 2.5l3 3L6 13H3v-3z' }),
        h('path', { d: 'M9 4l3 3' })
      );

    const TrashIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M3 4h10M6 4V2.5h4V4M4.5 4l.7 9h5.6l.7-9M6.5 6.5v4M9.5 6.5v4' })
      );

    const UsersIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 13,
          height: 13,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('circle', { cx: 6, cy: 5, r: 2 }),
        h('path', { d: 'M2.5 13c.5-2.5 2-4 3.5-4s3 1.5 3.5 4' }),
        h('circle', { cx: 11.5, cy: 5.5, r: 1.5 }),
        h('path', { d: 'M10.8 9.2c1.6.2 2.5 1.4 2.9 3.1' })
      );

    const EmptyIcon = () =>
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 22,
          height: 22,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4 13.5L6.5 6h11L20 13.5V19H4z' }),
        h('path', { d: 'M4 13.5h4.5l1.2 2h4.6l1.2-2H20' })
      );

    /* Author: Yuze_Edward — header entry, badge, display-mode switch, dialog board */
    function HandoffHeader({ openSidebar, sidebarAvailable = false } = {}) {
      const [lang] = useLang();
      const [items, setItems] = useState([]);
      const [displayMode, setDisplayMode] = useDisplayMode();
      const [counts, setCounts] = useState({ pending: 0, forwarded: 0, read: 0 });
      const [keepForever, setKeepForever] = useState(false);
      const [retentionDays, setRetentionDays] = useState(7);
      const [busy, setBusy] = useState('');
      const [toast, setToast] = useState('');
      const [userName, setUserName] = useState('');
      const [historyDepth, setHistoryDepth] = useState(3);
      const [roleNames, setRoleNames] = useState({});
      const [configuredRoles, setConfiguredRoles] = useState(null);
      const [enabledRoles, setEnabledRoles] = useState(null);
      const [roleLimit, setRoleLimit] = useState(6);
      const [totalRoles, setTotalRoles] = useState(null);
      const [rolePanel, setRolePanel] = useState(false);
      const [scanRoles, setScanRoles] = useState([]);
      const [roleDraft, setRoleDraft] = useState([]);
      const [scanning, setScanning] = useState(false);
      const [newRole, setNewRole] = useState('');
      const [editingRole, setEditingRole] = useState(null);
      const [editingName, setEditingName] = useState('');
      const [confirmClear, setConfirmClear] = useState(false);
      const toastTimer = useRef(null);
      const clearTimer = useRef(null);
      const dialogRef = useRef(null);
      const hoverContentCache = useRef(new Map());
      const hoverIdRef = useRef(null);
      const [hoverCard, setHoverCard] = useState(null);

      const [loadError, setLoadError] = useState('');
      const refresh = useCallback(async () => {
        try {
          let offset = 0;
          let allItems = [];
          let last = null;
          for (let round = 0; round < 25; round += 1) {
            const data = await requestJson(
              `/x-handoff/list?limit=200&offset=${offset}`
            );
            last = data;
            const batch = Array.isArray(data.items) ? data.items : [];
            allItems = allItems.concat(batch);
            if (batch.length < 200) break;
            offset += batch.length;
          }
          if (!last) return;
          if (Array.isArray(last.historyItems)) allItems = allItems.concat(last.historyItems);
          setLoadError('');
          setItems(allItems);
          setCounts(last.counts || { pending: 0, forwarded: 0, read: 0 });
          setKeepForever(Boolean(last.settings && last.settings.keepForever));
          setUserName(typeof last.userName === 'string' ? last.userName : '');
          setRoleNames(
            last.settings && last.settings.roleNames && typeof last.settings.roleNames === 'object'
              ? last.settings.roleNames
              : {}
          );
          setRoleColors(last.settings?.roleColors);
          setConfiguredRoles(
            last.settings && Array.isArray(last.settings.roles) ? last.settings.roles : null
          );
          setEnabledRoles(Array.isArray(last.enabledRoles) ? last.enabledRoles : null);
          setRoleLimit(last.roleLimit === null ? null : (Number.isInteger(last.roleLimit) ? last.roleLimit : 6));
          setTotalRoles(Number.isInteger(last.totalRoles) ? last.totalRoles : null);
          if (last.settings && [1, 3, 5].includes(Number(last.settings.historyDepth))) {
            setHistoryDepth(Number(last.settings.historyDepth));
          }
          if (Number(last.retentionDays) > 0) setRetentionDays(Number(last.retentionDays));
        } catch (error) {
          setLoadError('读取失败：' + error.message);
        }
      }, []);

      useEffect(() => {
        refresh();
        const timer = setInterval(refresh, 3000);
        return () => clearInterval(timer);
      }, [refresh]);

      useEffect(
        () => () => {
          clearTimeout(toastTimer.current);
          clearTimeout(clearTimer.current);
        },
        []
      );

      const flash = (message) => {
        setToast(message);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(''), 1800);
      };

      const showDialog = () => {
        const dialog = dialogRef.current;
        if (!dialog || dialog.open) return;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      };

      const closeDialog = () => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      };

      const changeDisplayMode = (next) => {
        setDisplayMode(next);
        if (next === 'sidebar' && sidebarAvailable && typeof openSidebar === 'function') {
          if (openSidebar()) closeDialog();
        }
      };

      useEffect(() => {
        const openDialog = () => showDialog();
        window.addEventListener(OPEN_DIALOG_EVENT, openDialog);
        return () => window.removeEventListener(OPEN_DIALOG_EVENT, openDialog);
      }, []);

      useEffect(() => {
        if (
          displayMode === 'sidebar' &&
          sidebarAvailable &&
          typeof openSidebar === 'function'
        ) {
          openSidebar();
        }
      }, [displayMode, sidebarAvailable]);

      const act = async (item, action) => {
        setHoverCard(null);
        hoverIdRef.current = null;
        setBusy(`${item.id}:${action}`);
        try {
          await requestJson('/x-handoff/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: item.id, action }),
          });
          flash(action === 'forward' ? '已转发，等待对方回执' : action === 'receive' ? '已登记对方实收' : '已归档');
          await refresh();
        } catch (error) {
          flash(`操作失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const copyItem = async (item) => {
        setBusy(`${item.id}:copy`);
        let clipboardDone = false;
        try {
          const { content } = await requestJson('/x-handoff/content?id=' + encodeURIComponent(item.id));
          const copied = await copyText(copyBodyWithRef(item, content));
          if (!copied) {
            flash('复制失败，请手动选择内容');
            return;
          }
          clipboardDone = true;
          await requestJson('/x-handoff/action', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: item.id, action: 'copy' }),
          });
          flash('已复制');
          await refresh();
        } catch (error) {
          flash((clipboardDone ? '已复制，状态保存失败：' : '复制失败：') + error.message);
        } finally {
          setBusy('');
        }
      };

      const showCardPreview = async (item, event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const below = rect.top < 300;
        const cached = hoverContentCache.current.get(item.id);
        hoverIdRef.current = item.id;
        setHoverCard({
          item,
          content: cached ?? '',
          loading: cached === undefined,
          error: '',
          left: Math.max(12, Math.min(rect.left, Math.max(12, window.innerWidth - 372))),
          top: below ? rect.bottom + 8 : rect.top - 8,
          below,
        });
        if (cached !== undefined) return;
        try {
          const data = await requestJson(
            '/x-handoff/content?id=' + encodeURIComponent(item.id)
          );
          const content = typeof data.content === 'string' ? data.content : '';
          hoverContentCache.current.set(item.id, content);
          if (hoverIdRef.current === item.id) {
            setHoverCard((current) =>
              current && current.item.id === item.id
                ? { ...current, content, loading: false }
                : current
            );
          }
        } catch (error) {
          if (hoverIdRef.current === item.id) {
            setHoverCard((current) =>
              current && current.item.id === item.id
                ? { ...current, error: '正文读取失败', loading: false }
                : current
            );
          }
        }
      };

      const hideCardPreview = () => {
        hoverIdRef.current = null;
        setHoverCard(null);
      };

      const restoreHistory = async () => {
        setBusy('restore');
        try {
          const data = await requestJson('/x-handoff/restore', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ count: historyDepth }),
          });
          const restored = Array.isArray(data.restored) ? data.restored.length : 0;
          flash(restored ? `已回溯 ${restored} 条` : '没有可回溯的已阅记录');
          await refresh();
        } catch (error) {
          flash(`回溯失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const changeHistoryDepth = async (next) => {
        setBusy('depth');
        try {
          const data = await requestJson('/x-handoff/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ historyDepth: next }),
          });
          const depth = Number(data.settings && data.settings.historyDepth);
          setHistoryDepth([1, 3, 5].includes(depth) ? depth : next);
          flash(`回溯范围：最近 ${next} 条`);
          await refresh();
        } catch (error) {
          flash(`设置失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const startEditRole = (lane) => {
        setEditingRole(lane.role);
        setEditingName(lane.label);
      };

      const cancelEditRole = () => {
        setEditingRole(null);
        setEditingName('');
      };

      const saveRoleName = async () => {
        if (!editingRole) return;
        const role = editingRole;
        const name = editingName.trim();
        setBusy('role');
        try {
          const data = await requestJson('/x-handoff/role', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ role, name }),
          });
          setRoleNames(data.roleNames || {});
          setEditingRole(null);
          setEditingName('');
          flash(name ? '角色名已更新' : '已恢复默认角色名');
          await refresh();
        } catch (error) {
          flash(`改名失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const loadRoleScan = async () => {
        setScanning(true);
        try {
          const data = await requestJson('/x-handoff/roles');
          const list = Array.isArray(data.roles) ? data.roles : [];
          setScanRoles(list);
          setRoleColors(data.colors);
          const selected = Array.isArray(data.selected)
            ? data.selected
            : list.map((item) => item.role);
          setRoleDraft(selected);
        } catch (error) {
          flash(`扫描失败：${error.message}`);
        } finally {
          setScanning(false);
        }
      };

      const exportCards = async () => {
        try {
          const data = await requestJson('/x-handoff/export');
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `mam-handoff-export-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          flash(lang === 'en' ? 'Handoff cards exported' : '已导出交接卡');
        } catch (error) {
          flash(`${lang === 'en' ? 'Export failed' : '导出失败'}：${error.message}`);
        }
      };

      const openRolePanel = async () => {
        setRolePanel(true);
        await loadRoleScan();
      };

      const closeRolePanel = () => {
        setRolePanel(false);
        setNewRole('');
      };

      const toggleRole = (role) => {
        setRoleDraft((current) =>
          current.includes(role) ? current.filter((item) => item !== role) : [...current, role]
        );
      };

      const addRole = () => {
        const role = newRole.trim().slice(0, 40);
        if (!role) return;
        if (!scanRoles.some((item) => item.role === role)) {
          setScanRoles((current) => [
            ...current,
            {
              role,
              count: 0,
              sources: ['手动'],
              name: roleNames[role] || '',
            },
          ]);
        }
        setRoleDraft((current) => (current.includes(role) ? current : [...current, role]));
        setNewRole('');
      };

      const saveRoles = async () => {
        setBusy('roles');
        try {
          const data = await requestJson('/x-handoff/roles', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roles: roleDraft }),
          });
          setConfiguredRoles(
            data.settings && Array.isArray(data.settings.roles) ? data.settings.roles : roleDraft
          );
          setEnabledRoles(Array.isArray(data.enabledRoles) ? data.enabledRoles : roleDraft);
          setRolePanel(false);
          flash(`已保留 ${roleDraft.length} 个角色`);
          await refresh();
        } catch (error) {
          flash(`保存失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const autoRoles = async () => {
        setBusy('roles');
        try {
          await requestJson('/x-handoff/roles', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roles: null }),
          });
          setConfiguredRoles(null);
          setEnabledRoles(Array.isArray(data.enabledRoles) ? data.enabledRoles : null);
          setRolePanel(false);
          flash('已恢复自动角色');
          await refresh();
        } catch (error) {
          flash(`设置失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const requestClear = async () => {
        if (!confirmClear) {
          setConfirmClear(true);
          flash('再点一次确认清空全部任务');
          clearTimeout(clearTimer.current);
          clearTimer.current = setTimeout(() => setConfirmClear(false), 4000);
          return;
        }
        clearTimeout(clearTimer.current);
        setBusy('clear');
        try {
          const data = await requestJson('/x-handoff/clear', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ confirm: true }),
          });
          flash(`已清空 ${data.cleared || 0} 条`);
          setConfirmClear(false);
          await refresh();
        } catch (error) {
          flash(`清空失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const toggleRetention = async (next) => {
        setBusy('retention');
        try {
          const data = await requestJson('/x-handoff/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ keepForever: next }),
          });
          setKeepForever(Boolean(data.settings && data.settings.keepForever));
          flash(next ? '已开启长期保留' : `已恢复 ${retentionDays} 天清理`);
          await refresh();
        } catch (error) {
          flash(`设置失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const FIXED_ROLES = ['CTO', 'QAE', 'FSE'];
      const KNOWN_ROLES = ['PM', 'OPS', '董事长'];
      const present = new Set(items.map((item) => item.from_role || '未知'));
      let roles;
      if (Array.isArray(enabledRoles)) {
        roles = enabledRoles;
      } else if (Array.isArray(configuredRoles)) {
        roles = configuredRoles;
      } else {
        roles = [...FIXED_ROLES];
        for (const role of KNOWN_ROLES) {
          if (present.has(role)) roles.push(role);
        }
        for (const role of present) {
          if (!roles.includes(role)) roles.push(role);
        }
      }
      const allRoleCount = Array.isArray(configuredRoles)
        ? (Number.isInteger(totalRoles) ? totalRoles : configuredRoles.length)
        : roles.length;
      if (Number.isInteger(roleLimit)) roles = roles.slice(0, roleLimit);
      const limitHit = Number.isInteger(roleLimit) && allRoleCount > roleLimit;
      ensureClientRoleColors(roles);
      const lanes = roles.map((role) => ({
        role,
        label: roleNames[role] || (role === '董事长' ? userName || '用户' : role),
        color: roleColor(role),
        items: items.filter((item) => sameRole(item.from_role || '未知', role)),
      }));
      const historyItems = items.filter(
        (item) => !roles.some((role) => sameRole(role, item.from_role || '未知'))
      );
      if (historyItems.length) {
        lanes.push({
          role: '__history__',
          label: '历史',
          color: '#8E8E93',
          items: historyItems,
          history: true,
        });
      }

      const visibleItems = items;

      const rolePending = visibleItems.filter(
        (item) => ['pending', 'copied'].includes(item.status) && item.to_role !== '董事长'
      ).length;
      const waitingReceipt = visibleItems.filter((item) => item.status === 'forwarded').length;
      const chairmanPending = visibleItems.filter(
        (item) => ['pending', 'copied'].includes(item.status) && item.to_role === '董事长'
      ).length;
      const activeCount =
        (counts.pending || 0) + (counts.copied || 0) + (counts.forwarded || 0);
      const archivedCount = counts.read + (counts.received || 0);
      const summary = `共 ${rolePending} 条待转发 · ${waitingReceipt} 条待实收 · ${chairmanPending} 条待阅 · ${lanes.length} 个角色`;

      const hoverTargetLabel = hoverCard
        ? hoverCard.item.to_role === '董事长'
          ? roleNames['董事长'] || userName || '用户'
          : roleNames[hoverCard.item.to_role] || hoverCard.item.to_role || '未指定'
        : '';
      const hoverStatusLabel = hoverCard
        ? hoverCard.item.status === 'forwarded'
          ? '已转发 · 待实收'
          : hoverCard.item.to_role === '董事长'
            ? '待阅'
            : hoverCard.item.status === 'copied'
              ? '已复制 · 待确认转发'
              : '待转发'
        : '';

      const removeRole = async (role, label) => {
        const next = lanes.map((lane) => lane.role).filter((item) => item !== role);
        setBusy(`remove:${role}`);
        try {
          const data = await requestJson('/x-handoff/roles', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roles: next }),
          });
          setConfiguredRoles(
            data.settings && Array.isArray(data.settings.roles) ? data.settings.roles : next
          );
          setEnabledRoles(Array.isArray(data.enabledRoles) ? data.enabledRoles : next);
          flash(`已移除角色 ${label}（任务保留）`);
          await refresh();
        } catch (error) {
          flash(`移除失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const rolePanelView = () =>
        h(
          'div',
          { className: 'dsh-handoff-roles' },
          h(
            'div',
            { className: 'dsh-handoff-roles-head' },
            h(
              'div',
              null,
              h('div', { className: 'dsh-handoff-roles-title' }, '角色管理'),
              h(
                'div',
                { className: 'dsh-handoff-roles-sub' },
                scanning ? '扫描中…' : `扫描到 ${scanRoles.length} 个角色`
              )
            ),
            h(
              'div',
              { className: 'dsh-handoff-roles-tools' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-handoff-btn',
                  onClick: loadRoleScan,
                  disabled: scanning,
                },
                '重新扫描'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-handoff-btn',
                  onClick: closeRolePanel,
                },
                '返回'
              )
            )
          ),
          h(
            'div',
            { className: 'dsh-handoff-role-list' },
            scanRoles.length
              ? scanRoles.map((item) => {
                  const checked = roleDraft.includes(item.role);
                  const label =
                    item.name || (item.role === '董事长' ? userName || '用户' : item.role);
                  return h(
                    'label',
                    {
                      key: item.role,
                      className: `dsh-handoff-role-row${checked ? ' is-checked' : ''}`,
                    },
                    h('input', {
                      type: 'checkbox',
                      checked,
                      onChange: () => toggleRole(item.role),
                    }),
                    h('span', {
                      className: 'dsh-handoff-role-dot',
                      style: { '--lane': roleColor(item.role) },
                    }),
                    h(
                      'span',
                      { className: 'dsh-handoff-role-main' },
                      h('span', { className: 'dsh-handoff-role-name' }, label),
                      h('span', { className: 'dsh-handoff-role-key' }, item.role)
                    ),
                    h('span', { className: 'dsh-handoff-role-count' }, `${item.count} 条`),
                    h(
                      'span',
                      { className: 'dsh-handoff-role-sources' },
                      (item.sources || []).join(' · ')
                    )
                  );
                })
              : h('div', { className: 'dsh-handoff-role-empty' }, '没有扫描到角色，可以手动添加')
          ),
          h(
            'div',
            { className: 'dsh-handoff-role-add' },
            h('input', {
              type: 'text',
              value: newRole,
              placeholder: '添加角色，如 CTO',
              onChange: (event) => setNewRole(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addRole();
                }
              },
            }),
            h('button', { type: 'button', className: 'dsh-handoff-btn', onClick: addRole }, '添加')
          ),
          h(
            'div',
            { className: 'dsh-handoff-roles-foot' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-btn',
                onClick: autoRoles,
                disabled: busy === 'roles',
              },
              '自动角色'
            ),
            h(
              'span',
              { className: 'dsh-handoff-roles-hint' },
              '勾选要保留的角色；未勾选的不显示'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-btn primary',
                onClick: saveRoles,
                disabled: busy === 'roles',
              },
              busy === 'roles' ? '保存中…' : '保存选择'
            )
          )
        );

      return h(
        React.Fragment,
        null,
        h('style', null, CSS),
        h(
          'button',
          {
            type: 'button',
            className: 'dsh-handoff-trigger',
            onClick: () => {
              if (displayMode === 'sidebar' && sidebarAvailable && typeof openSidebar === 'function') {
                if (openSidebar()) return;
              }
              showDialog();
            },
            title: '多任务监管器',
          },
          h('span', null, '多任务监管器'),
          (counts.pending || counts.copied || counts.forwarded)
            ? h(
                'span',
                {
                  className: 'dsh-handoff-trigger-badge',
                  title: `${activeCount} 条待处理`,
                },
                activeCount
              )
            : null
        ),
        h(
          'dialog',
          {
            ref: dialogRef,
            className: 'dsh-handoff-dialog',
            'data-author': AUTHOR,
            'data-author-seal': AUTHOR_SEAL,
            'aria-label': '多任务监管器',
            onClick: (event) => {
              if (event.target === event.currentTarget) closeDialog();
            },
          },
          h(
            'div',
            { className: 'dsh-handoff-sheet' },
            h(InstallNotice),
            h(
              'header',
              { className: 'dsh-handoff-topbar' },
              h(
                'div',
                { className: 'dsh-handoff-brand' },
                h('div', { className: 'dsh-handoff-appicon' }, h(AppIcon)),
                h(
                  'div',
                  { className: 'dsh-handoff-brandtext' },
                  h(
                    'div',
                    { className: 'dsh-handoff-titleline' },
                    h('span', { className: 'dsh-handoff-title' }, '多任务监管器'),
                    h('span', { className: 'dsh-handoff-version' }, `v${PLUGIN_VERSION}`)
                  ),
                  h('div', { className: 'dsh-handoff-stats' }, summary)
                )
              ),
              h(
                'div',
                { className: 'dsh-handoff-tools' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-handoff-tool',
                    onClick: restoreHistory,
                    disabled: busy === 'restore' || archivedCount === 0,
                    title: archivedCount
                      ? `回溯最近 ${historyDepth} 条已阅`
                      : '没有可回溯的已阅记录',
                  },
                  h(UndoIcon),
                  h('span', null, '回溯')
                ),
                h(
                  'button',
                  { type: 'button', className: 'dsh-handoff-tool', onClick: refresh },
                  h(RefreshIcon),
                  h('span', null, '刷新')
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-handoff-tool',
                    onClick: exportCards,
                    title: '导出全部交接卡（含停用角色）',
                  },
                  h('span', null, '导出')
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-handoff-tool',
                    onClick: openRolePanel,
                    disabled: scanning,
                    title: '扫描和管理角色',
                  },
                  h(UsersIcon),
                  h('span', null, '角色')
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: `dsh-handoff-tool${confirmClear ? ' is-danger' : ''}`,
                    onClick: requestClear,
                    disabled:
                      busy === 'clear' ||
                      counts.pending + (counts.copied || 0) + counts.forwarded + archivedCount === 0,
                    title: confirmClear
                      ? '再点一次确认清空全部任务'
                      : '清空所有角色的全部任务',
                  },
                  h(TrashIcon),
                  h('span', null, confirmClear ? '确认清空' : '清空')
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-handoff-close',
                    onClick: closeDialog,
                    title: '关闭',
                    'aria-label': '关闭',
                  },
                  '×'
                )
              )
            ),
            h(
              'div',
              { className: 'dsh-handoff-content' },
              limitHit
                ? h(
                    'div',
                    { className: 'dsh-handoff-license-banner' },
                    lang === 'en'
                      ? `Free edition supports up to ${roleLimit} monitored roles. ${roleLimit} is the recommended setup. More roles require a commercial license; contact the author.`
                      : `免费版最多监控 ${roleLimit} 个角色，${roleLimit} 个是推荐配置。更多角色需要商业授权，请联系作者。`
                  )
                : null,
              rolePanel ? rolePanelView() : null,
              !rolePanel && lanes.length === 0
                ? h(
                    'div',
                    { className: 'dsh-handoff-empty' },
                    '未选择角色 · 点顶部「角色」管理'
                  )
                : null,
              h(
                'div',
                {
                  className: 'dsh-handoff-lanes',
                  style: rolePanel ? { display: 'none' } : null,
                },
                lanes.map((lane) =>
                  h(
                    'section',
                    {
                      key: lane.role,
                      className: 'dsh-handoff-lane',
                      style: { '--lane': lane.color },
                    },
                    h(
                      'div',
                      { className: 'dsh-handoff-lane-head' },
                      h('span', { className: 'dsh-handoff-lane-dot' }),
                      editingRole === lane.role
                        ? [
                            h('input', {
                              key: 'name',
                              className: 'dsh-handoff-lane-edit-input',
                              value: editingName,
                              maxLength: 40,
                              autoFocus: true,
                              'aria-label': `重命名 ${lane.role}`,
                              onChange: (event) => setEditingName(event.target.value),
                              onKeyDown: (event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  saveRoleName();
                                } else if (event.key === 'Escape') {
                                  event.preventDefault();
                                  cancelEditRole();
                                }
                              },
                            }),
                            h(
                              'button',
                              {
                                key: 'save',
                                type: 'button',
                                className: 'dsh-handoff-lane-edit',
                                title: '保存',
                                disabled: busy === 'role',
                                onClick: saveRoleName,
                              },
                              '✓'
                            ),
                            h(
                              'button',
                              {
                                key: 'cancel',
                                type: 'button',
                                className: 'dsh-handoff-lane-edit',
                                title: '取消',
                                onClick: cancelEditRole,
                              },
                              '×'
                            ),
                          ]
                        : lane.history
                          ? [
                              h(
                                'span',
                                { key: 'name', className: 'dsh-handoff-lane-name' },
                                lane.label
                              ),
                            ]
                          : [
                            h(
                              'span',
                              { key: 'name', className: 'dsh-handoff-lane-name' },
                              lane.label
                            ),
                            h(
                              'button',
                              {
                                key: 'edit',
                                type: 'button',
                                className: 'dsh-handoff-lane-edit',
                                title: '重命名角色',
                                'aria-label': `重命名 ${lane.role}`,
                                onClick: () => startEditRole(lane),
                              },
                              h(PencilIcon)
                            ),
                            h(
                              'button',
                              {
                                key: 'remove',
                                type: 'button',
                                className: 'dsh-handoff-lane-edit is-remove',
                                title: `移除角色 ${lane.label}（任务保留）`,
                                'aria-label': `移除角色 ${lane.label}`,
                                disabled: busy === `remove:${lane.role}`,
                                onClick: () => removeRole(lane.role, lane.label),
                              },
                              '×'
                            ),
                          ],
                      h(
                        'span',
                        { className: 'dsh-handoff-lane-count' },
                        String(lane.items.length)
                      ),
                      h('span', { className: 'dsh-handoff-lane-sub' }, '发件')
                    ),
                    h(
                      'div',
                      { className: 'dsh-handoff-lane-list' },
                      lane.items.length
                        ? lane.items.map((item) => {
                            const chairman = item.to_role === '董事长';
                            const forwarded = item.status === 'forwarded';
                            const status = forwarded
                              ? '已转发 · 待实收'
                              : chairman
                                ? '待阅'
                                : item.status === 'copied' ? '已复制 · 待确认转发' : '待转发';
                            const targetColor = chairman
                              ? roleColor('董事长')
                              : roleColor(item.to_role);
                            const targetLabel = chairman
                              ? roleNames['董事长'] || userName || '用户'
                              : roleNames[item.to_role] || item.to_role || '未指定';
                            return h(
                              'article',
                              {
                                key: item.id,
                                className: `dsh-handoff-card${
                                  chairman ? ' is-chairman' : ''
                                }${forwarded ? ' is-forwarded' : ''}`,
                                onMouseEnter: (event) => showCardPreview(item, event),
                                onMouseLeave: hideCardPreview,
                              },
                              h(
                                'div',
                                { className: 'dsh-handoff-card-top' },
                                h(
                                  'span',
                                  { className: 'dsh-handoff-ref', title: item.ref_id || '' },
                                  item.ref_id || '未编号'
                                ),
                                h(
                                  'span',
                                  { className: 'dsh-handoff-time' },
                                  timeOf(item.created_at)
                                )
                              ),
                              h(
                                'div',
                                { className: 'dsh-handoff-target' },
                                h('span', { className: 'dsh-handoff-arrow' }, '→'),
                                h(
                                  'span',
                                  {
                                    className: 'dsh-handoff-target-name',
                                    style: { '--target': targetColor },
                                  },
                                  targetLabel
                                ),
                                h(
                                  'span',
                                  {
                                    className: `dsh-handoff-status ${
                                      forwarded ? 'done' : chairman ? 'waiting' : 'pending'
                                    }`,
                                  },
                                  status
                                )
                              ),
                              h(
                                'div',
                                { className: 'dsh-handoff-actions' },
                                h(
                                  'button',
                                  {
                                    key: 'copy',
                                    type: 'button',
                                    className: 'dsh-handoff-btn primary',
                                    disabled: busy === `${item.id}:copy`,
                                    onClick: () => copyItem(item),
                                  },
                                  busy === `${item.id}:copy` ? '复制中…' : '一键复制'
                                ),
                                h(
                                  'button',
                                  {
                                    key: 'confirm',
                                    type: 'button',
                                    className: 'dsh-handoff-btn',
                                    disabled: Boolean(busy),
                                    onClick: () => act(item, chairman ? 'read' : forwarded ? 'receive' : 'forward'),
                                  },
                                  chairman ? '已阅' : forwarded ? '已收到对方回执' : '我已转发'
                                )
                              )
                            );
                          })
                        : h(
                            'div',
                            { className: 'dsh-handoff-empty' },
                            h('div', { className: 'dsh-handoff-empty-icon' }, h(EmptyIcon)),
                            h('div', { className: 'dsh-handoff-empty-title' }, '工作区空闲'),
                            h(
                              'div',
                              { className: 'dsh-handoff-empty-sub' },
                              '该角色暂时没有新的交接'
                            )
                          )
                    )
                  )
                )
              )
            ),
            h(
              'footer',
              { className: 'dsh-handoff-bottombar' },
              h(
                'div',
                { className: 'dsh-handoff-live' },
                h('span', { className: 'dsh-handoff-live-dot' }),
                h(
                  'span',
                  null,
                  `共 · ${rolePending} 条待转发 · ${waitingReceipt} 条待实收 · ${chairmanPending} 条待阅 · ${lanes.length} 列`
                )
              ),
              loadError && h('span', { role: 'alert' }, loadError),
              h(
                'label',
                { className: 'dsh-handoff-depth', title: '选择显示位置' },
                h('span', null, '显示'),
                h(
                  'select',
                  {
                    value: displayMode,
                    disabled: !sidebarAvailable,
                    onChange: (event) => changeDisplayMode(event.target.value),
                  },
                  h('option', { value: 'dialog' }, '弹窗'),
                  h('option', { value: 'sidebar' }, '右侧栏')
                )
              ),
              h(
                'label',
                { className: 'dsh-handoff-depth', title: '回溯最近多少条已阅' },
                h('span', null, '回溯'),
                h(
                  'select',
                  {
                    value: historyDepth,
                    disabled: busy === 'depth',
                    onChange: (event) => changeHistoryDepth(Number(event.target.value)),
                  },
                  [1, 3, 5].map((value) =>
                    h('option', { key: value, value }, `${value} 条`)
                  )
                )
              ),
              h(
                'div',
                { className: 'dsh-handoff-retention' },
                h(
                  'span',
                  null,
                  keepForever ? '长期保留' : `默认 ${retentionDays} 天后清理`
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'switch',
                    'aria-checked': keepForever,
                    'aria-label': '长期保留',
                    className: 'dsh-handoff-switch',
                    disabled: busy === 'retention',
                    onClick: () => toggleRetention(!keepForever),
                  },
                  h('span', { className: 'dsh-handoff-switch-thumb' })
                )
              ),
              h(LanguageToggle)
            ),
            hoverCard &&
              h(
                'div',
                {
                  className: 'dsh-handoff-hover',
                  style: {
                    left: hoverCard.left,
                    top: hoverCard.top,
                    transform: hoverCard.below ? 'none' : 'translateY(-100%)',
                  },
                },
                h(
                  'div',
                  { className: 'dsh-handoff-hover-head' },
                  h(
                    'span',
                    { className: 'dsh-handoff-hover-ref' },
                    hoverCard.item.ref_id || '未编号'
                  ),
                  h('span', { className: 'dsh-handoff-hover-title' }, '任务正文')
                ),
                h(
                  'div',
                  { className: 'dsh-handoff-hover-meta' },
                  `→ ${hoverTargetLabel} · ${hoverStatusLabel}`
                ),
                hoverCard.loading
                  ? h('div', { className: 'dsh-handoff-hover-empty' }, '读取正文…')
                  : hoverCard.error
                    ? h('div', { className: 'dsh-handoff-hover-empty' }, hoverCard.error)
                    : h(
                        'pre',
                        { className: 'dsh-handoff-hover-content' },
                        hoverCard.content || '（空正文）'
                      )
              ),
            toast ? h('div', { className: 'dsh-handoff-toast' }, toast) : null
          )
        )
      );
    }

    /* Author: Yuze_Edward — right-sidebar / floating 3-column monitor */
    function SidebarMonitor({ useTabInfo, openDialog, sidebarRight }) {
      const [lang] = useLang();
      const { tab, panel } = useTabInfo();
      const [items, setItems] = useState([]);
      const [counts, setCounts] = useState({
        pending: 0,
        copied: 0,
        forwarded: 0,
        received: 0,
        read: 0,
      });
      const [roleNames, setRoleNames] = useState({});
      const [configuredRoles, setConfiguredRoles] = useState(null);
      const [enabledRoles, setEnabledRoles] = useState(null);
      const [roleLimit, setRoleLimit] = useState(6);
      const [totalRoles, setTotalRoles] = useState(null);
      const [userName, setUserName] = useState('');
      const [historyDepth, setHistoryDepth] = useState(3);
      const [keepForever, setKeepForever] = useState(false);
      const [retentionDays, setRetentionDays] = useState(7);
      const [editingRole, setEditingRole] = useState(null);
      const [editingName, setEditingName] = useState('');
      const [floatOpacity, setFloatOpacity] = useState(readFloatOpacity);
      const [opacityPanelOpen, setOpacityPanelOpen] = useState(false);
      const [busy, setBusy] = useState('');
      const [scanOpen, setScanOpen] = useState(false);
      const [scanCandidates, setScanCandidates] = useState([]);
      const [scanPick, setScanPick] = useState([]);
      const [toast, setToast] = useState('');
      const [loadError, setLoadError] = useState('');
      const toastTimer = useRef(null);
      const opacityWrapRef = useRef(null);

      const flash = (message) => {
        setToast(message);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(''), 1800);
      };

      useEffect(
        () => () => {
          clearTimeout(toastTimer.current);
        },
        []
      );

      useEffect(() => {
        if (!opacityPanelOpen) return undefined;
        const close = (event) => {
          if (!opacityWrapRef.current?.contains(event.target)) {
            setOpacityPanelOpen(false);
          }
        };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
      }, [opacityPanelOpen]);

      const load = useCallback(async () => {
        try {
          let offset = 0;
          let allItems = [];
          let last = null;
          for (let round = 0; round < 25; round += 1) {
            const data = await requestJson(
              `/x-handoff/list?limit=200&offset=${offset}`
            );
            last = data;
            const batch = Array.isArray(data.items) ? data.items : [];
            allItems = allItems.concat(batch);
            if (batch.length < 200) break;
            offset += batch.length;
          }
          if (!last) return;
          if (Array.isArray(last.historyItems)) allItems = allItems.concat(last.historyItems);
          setLoadError('');
          setItems(allItems);
          setCounts(last.counts || {});
          setRoleNames(
            last.settings && last.settings.roleNames && typeof last.settings.roleNames === 'object'
              ? last.settings.roleNames
              : {}
          );
          setRoleColors(last.settings?.roleColors);
          setConfiguredRoles(
            last.settings && Array.isArray(last.settings.roles) ? last.settings.roles : null
          );
          setEnabledRoles(Array.isArray(last.enabledRoles) ? last.enabledRoles : null);
          setRoleLimit(last.roleLimit === null ? null : (Number.isInteger(last.roleLimit) ? last.roleLimit : 6));
          setTotalRoles(Number.isInteger(last.totalRoles) ? last.totalRoles : null);
          setUserName(typeof last.userName === 'string' ? last.userName : '');
          setKeepForever(Boolean(last.settings && last.settings.keepForever));
          if (Number(last.retentionDays) > 0) setRetentionDays(Number(last.retentionDays));
          if (last.settings && [1, 3, 5].includes(Number(last.settings.historyDepth))) {
            setHistoryDepth(Number(last.settings.historyDepth));
          }
        } catch (error) {
          setLoadError('读取失败：' + error.message);
        }
      }, []);

      useEffect(() => {
        if (!tab.visible) return;
        load();
        const timer = setInterval(load, 3000);
        return () => clearInterval(timer);
      }, [load, tab.visible]);

      const present = [...new Set(items.map((item) => item.from_role || '未知'))];
      let roles =
        Array.isArray(enabledRoles)
          ? enabledRoles
          : Array.isArray(configuredRoles)
            ? configuredRoles
            : ['CTO', 'QAE', 'FSE', ...present.filter((role) => !['CTO', 'QAE', 'FSE'].includes(role))];
      const allRoleCount = Array.isArray(configuredRoles)
        ? (Number.isInteger(totalRoles) ? totalRoles : configuredRoles.length)
        : roles.length;
      if (Number.isInteger(roleLimit)) roles = roles.slice(0, roleLimit);
      const limitHit = Number.isInteger(roleLimit) && allRoleCount > roleLimit;
      ensureClientRoleColors(roles);
      const lanes = roles.map((role) => ({
        role,
        color: roleColor(role),
        items: items.filter((item) => sameRole(item.from_role || '未知', role)),
      }));
      const historyItems = items.filter(
        (item) => !roles.some((role) => sameRole(role, item.from_role || '未知'))
      );
      if (historyItems.length) {
        lanes.push({
          role: '__history__',
          label: lang === 'en' ? 'History' : '历史',
          color: '#8E8E93',
          items: historyItems,
          history: true,
        });
      }
      const rolePending = items.filter(
        (item) => ['pending', 'copied'].includes(item.status) && item.to_role !== '董事长'
      ).length;
      const waitingReceipt = items.filter((item) => item.status === 'forwarded').length;
      const chairmanPending = items.filter(
        (item) => ['pending', 'copied'].includes(item.status) && item.to_role === '董事长'
      ).length;
      const activeCount =
        (counts.pending || 0) + (counts.copied || 0) + (counts.forwarded || 0);
      const floatAlpha =
        floatOpacity <= 10
          ? 0.3
          : 0.3 + ((floatOpacity - 10) / 90) * 0.7;

      const targetLabel = (item) =>
        item.to_role === '董事长'
          ? roleNames['董事长'] || userName || '用户'
          : roleNames[item.to_role] || item.to_role || '未指定';
      const statusLabel = (item) =>
        item.status === 'forwarded'
          ? '待实收'
          : item.to_role === '董事长'
            ? '待阅'
            : item.status === 'copied'
              ? '已复制'
              : '待转发';

      const switchToDialog = () => {
        if (typeof openDialog === 'function') {
          openDialog();
        } else {
          writeDisplayMode('dialog');
          window.dispatchEvent(new Event(OPEN_DIALOG_EVENT));
        }
      };

      const changeFloatOpacity = (value) => {
        setFloatOpacity(writeFloatOpacity(value));
      };

      const exportCards = async () => {
        try {
          const data = await requestJson('/x-handoff/export');
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `mam-handoff-export-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          flash(lang === 'en' ? 'Handoff cards exported' : '已导出交接卡');
        } catch (error) {
          flash(`${lang === 'en' ? 'Export failed' : '导出失败'}：${error.message}`);
        }
      };

      const openScanPanel = async () => {
        setBusy('scan');
        try {
          const data = await requestJson('/x-handoff/roles');
          const found = Array.isArray(data.roles) ? data.roles : [];
          if (!found.length) {
            flash('没有扫描到角色；保留当前工作区');
            return;
          }
          const active = found.filter((item) =>
            (item.sources || []).some((source) => source !== '已选')
          );
          if (!active.length) {
            flash('只扫描到当前配置的角色，没有发现新角色');
            return;
          }
          setScanCandidates(found);
          setRoleColors(data.colors);
          setScanPick(active.map((item) => item.role));
          setScanOpen(true);
        } catch (error) {
          flash(`扫描失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const toggleScanRole = (role) => {
        setScanPick((current) =>
          current.includes(role) ? current.filter((item) => item !== role) : [...current, role]
        );
      };

      const saveScanRoles = async () => {
        if (!scanPick.length) {
          flash('至少保留一个角色');
          return;
        }
        setBusy('roles');
        try {
          const saved = await requestJson('/x-handoff/roles', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roles: scanPick }),
          });
          setConfiguredRoles(
            saved.settings && Array.isArray(saved.settings.roles) ? saved.settings.roles : scanPick
          );
          setEnabledRoles(Array.isArray(saved.enabledRoles) ? saved.enabledRoles : scanPick);
          setScanOpen(false);
          flash(`已保留 ${scanPick.length} 个角色`);
          await load();
        } catch (error) {
          flash(`保存失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const openFloating = () => {
        if (!sidebarRight || typeof sidebarRight.float !== 'function') return;
        const width = Math.min(800, Math.max(600, window.innerWidth - 80));
        const height = Math.min(600, Math.max(440, window.innerHeight - 80));
        const x = Math.max(16, Math.round((window.innerWidth - width) / 2));
        const y = Math.max(44, Math.round((window.innerHeight - height) / 2));
        try {
          sidebarRight.float(tab.id, { x, y, width, height });
        } catch {
          sidebarRight.float(tab.id);
        }
      };

      const startEditRole = (lane) => {
        setEditingRole(lane.role);
        setEditingName(roleNames[lane.role] || lane.role);
      };

      const cancelEditRole = () => {
        setEditingRole(null);
        setEditingName('');
      };

      const saveRoleName = async () => {
        if (!editingRole) return;
        const role = editingRole;
        const name = editingName.trim();
        setBusy('role');
        try {
          const data = await requestJson('/x-handoff/role', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ role, name }),
          });
          setRoleNames(data.roleNames || {});
          setEditingRole(null);
          setEditingName('');
          flash(name ? '角色名已更新' : '已恢复默认角色名');
          await load();
        } catch (error) {
          flash(`改名失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const removeRole = async (role) => {
        const nextRoles = roles.filter((item) => item !== role);
        setBusy(`remove:${role}`);
        try {
          const data = await requestJson('/x-handoff/roles', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roles: nextRoles }),
          });
          setConfiguredRoles(
            data.settings && Array.isArray(data.settings.roles)
              ? data.settings.roles
              : nextRoles
          );
          setEnabledRoles(Array.isArray(data.enabledRoles) ? data.enabledRoles : nextRoles);
          if (editingRole === role) cancelEditRole();
          flash(`已移除角色 ${roleNames[role] || role}（任务保留）`);
          await load();
        } catch (error) {
          flash(`移除失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const toggleRetention = async () => {
        setBusy('retention');
        try {
          const data = await requestJson('/x-handoff/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ keepForever: !keepForever }),
          });
          setKeepForever(Boolean(data.settings && data.settings.keepForever));
          flash(
            !keepForever
              ? '已开启长期保留'
              : `已恢复 ${retentionDays} 天清理`
          );
          await load();
        } catch (error) {
          flash(`设置失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const changeHistoryDepth = async (next) => {
        setBusy('depth');
        try {
          const data = await requestJson('/x-handoff/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ historyDepth: next }),
          });
          const depth = Number(data.settings && data.settings.historyDepth);
          setHistoryDepth([1, 3, 5].includes(depth) ? depth : next);
          flash(`回溯范围：最近 ${next} 条`);
        } catch (error) {
          flash(`设置失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const act = async (item, action) => {
        setBusy(`${item.id}:${action}`);
        try {
          await requestJson('/x-handoff/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: item.id, action }),
          });
          flash(
            action === 'forward'
              ? '已转发，等待对方回执'
              : action === 'receive'
                ? '已登记对方实收'
                : '已归档'
          );
          await load();
        } catch (error) {
          flash(`操作失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const copyItem = async (item) => {
        setBusy(`${item.id}:copy`);
        try {
          const { content } = await requestJson(
            '/x-handoff/content?id=' + encodeURIComponent(item.id)
          );
          const copied = await copyText(copyBodyWithRef(item, content));
          if (!copied) {
            flash('复制失败，请手动选择内容');
            return;
          }
          await requestJson('/x-handoff/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: item.id, action: 'copy' }),
          });
          flash('已复制');
          await load();
        } catch (error) {
          flash(`复制失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const restoreHistory = async () => {
        setBusy('restore');
        try {
          const data = await requestJson('/x-handoff/restore', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ count: historyDepth }),
          });
          const restored = Array.isArray(data.restored) ? data.restored.length : 0;
          flash(restored ? `已回溯 ${restored} 条` : '没有可回溯的已阅记录');
          await load();
        } catch (error) {
          flash(`回溯失败：${error.message}`);
        } finally {
          setBusy('');
        }
      };

      const card = (item) => {
        const chairman = item.to_role === '董事长';
        const forwarded = item.status === 'forwarded';
        const lane = roleColor(item.from_role);
        const target = targetLabel(item);
        const status = statusLabel(item);
        return h(
          'article',
          {
            key: item.id,
            className: `dsh-handoff-card${chairman ? ' is-chairman' : ''}${
              forwarded ? ' is-forwarded' : ''
            }`,
            style: { '--lane': lane },
          },
          h(
            'div',
            { className: 'dsh-handoff-card-top' },
            h(
              'span',
              { className: 'dsh-handoff-ref', title: item.ref_id || '' },
              item.ref_id || '未编号'
            ),
            h('span', { className: 'dsh-handoff-time' }, timeOf(item.created_at))
          ),
          h(
            'div',
            { className: 'dsh-handoff-target' },
            h('span', { className: 'dsh-handoff-arrow' }, '→'),
            h(
              'span',
              {
                className: 'dsh-handoff-target-name',
                style: { '--target': roleColor(item.to_role) },
              },
              target
            ),
            h(
              'span',
              {
                className: `dsh-handoff-status ${
                  forwarded ? 'done' : chairman ? 'waiting' : 'pending'
                }`,
              },
              status
            )
          ),
          h(
            'div',
            { className: 'dsh-handoff-actions' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-btn primary',
                disabled: busy === `${item.id}:copy`,
                onClick: () => copyItem(item),
              },
              busy === `${item.id}:copy` ? '复制中…' : '复制'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-btn',
                disabled: Boolean(busy),
                onClick: () => act(item, chairman ? 'read' : forwarded ? 'receive' : 'forward'),
              },
              chairman ? '已阅' : forwarded ? '实收' : '转发'
            )
          )
        );
      };

      return h(
        'div',
        { className: 'dsh-handoff-sidebar', 'data-author': AUTHOR, 'data-author-seal': AUTHOR_SEAL },
        h('style', null, CSS),
        panel.isFloating && tab.visible && floatOpacity < 100
          ? h(
              'style',
              null,
              `[data-dockkit-float="${window.CSS.escape(panel.id)}"] {
                opacity: ${floatAlpha.toFixed(3)} !important;
              }`
            )
          : null,
        h(
          'div',
          { className: 'dsh-handoff-sidebar-head' },
          h(
            'div',
            { className: 'dsh-handoff-sidebar-brand' },
            h('img', {
              className: 'dsh-handoff-sidebar-logo',
              src: APP_ICON,
              alt: '',
              'aria-hidden': true,
            }),
            h(
              'div',
              { className: 'dsh-handoff-sidebar-brandtext' },
              h(
                'div',
                { className: 'dsh-handoff-sidebar-titleline' },
                h('span', { className: 'dsh-handoff-sidebar-title' }, '多任务监管器'),
                h('span', { className: 'dsh-handoff-sidebar-version' }, `v${PLUGIN_VERSION}`)
              ),
              h(
                'div',
                { className: 'dsh-handoff-sidebar-stats' },
                `${rolePending} 待转发 · ${waitingReceipt} 待实收 · ${chairmanPending} 待阅`
              )
            )
          ),
          h(
            'div',
            { className: 'dsh-handoff-sidebar-tools' },
            h(
              'div',
              { className: 'dsh-handoff-sidebar-opacity', ref: opacityWrapRef },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-handoff-sidebar-tool',
                  title: '浮窗透明度：0% 约 30% 不透明，100% 完全不透明',
                  onClick: () => setOpacityPanelOpen((open) => !open),
                },
                `透明度 ${floatOpacity}%`
              ),
              opacityPanelOpen
                ? h(
                    'div',
                    { className: 'dsh-handoff-opacity-popover' },
                    h(
                      'div',
                      { className: 'dsh-handoff-opacity-title' },
                      '浮窗透明度'
                    ),
                    h(
                      'div',
                      { className: 'dsh-handoff-opacity-hint' },
                      '0% 约 30% 不透明；10% 起继续增加'
                    ),
                    h('input', {
                      type: 'range',
                      min: 0,
                      max: 100,
                      step: 1,
                      value: floatOpacity,
                      'aria-label': '浮窗透明度',
                      onChange: (event) => changeFloatOpacity(event.target.value),
                    }),
                    h(
                      'div',
                      { className: 'dsh-handoff-opacity-scale' },
                      h('span', null, '0% 约30%'),
                      h('span', null, `${floatOpacity}%`),
                      h('span', null, '100% 不透明')
                    )
                  )
                : null
            ),
            h(
              'button',
              { type: 'button', className: 'dsh-handoff-sidebar-tool', onClick: switchToDialog },
              '弹窗'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-sidebar-tool',
                disabled: busy === 'scan',
                onClick: openScanPanel,
                title: '扫描任务、会话标题和 agent preset 中的角色，勾选后保存',
              },
              busy === 'scan' ? '扫描中…' : '扫描'
            ),
            !panel.isFloating && typeof sidebarRight.float === 'function'
              ? h(
                  'button',
                  { type: 'button', className: 'dsh-handoff-sidebar-tool', onClick: openFloating },
                  '浮窗'
                )
              : null,
            panel.isFloating && typeof sidebarRight.dock === 'function'
              ? h(
                  'button',
                  { type: 'button', className: 'dsh-handoff-sidebar-tool', onClick: () => sidebarRight.dock(panel.id) },
                  '回侧栏'
                )
              : null,
            h(
              'button',
              { type: 'button', className: 'dsh-handoff-sidebar-tool', onClick: load },
              '刷新'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-sidebar-tool',
                onClick: exportCards,
                title: '导出全部交接卡（含停用角色）',
              },
              '导出'
            )
          )
        ),
        h(InstallNotice),
        scanOpen
          ? h(
              'div',
              { className: 'dsh-handoff-scan-panel' },
              h(
                'div',
                { className: 'dsh-handoff-scan-head' },
                h('strong', null, `扫描到 ${scanCandidates.length} 个角色`),
                h('span', null, `已选 ${scanPick.length}`)
              ),
              h(
                'div',
                { className: 'dsh-handoff-scan-list' },
                scanCandidates.map((item) =>
                  h(
                    'label',
                    { key: item.role, className: 'dsh-handoff-scan-item' },
                    h('input', {
                      type: 'checkbox',
                      checked: scanPick.includes(item.role),
                      onChange: () => toggleScanRole(item.role),
                    }),
                    h(
                      'span',
                      { className: 'dsh-handoff-scan-role' },
                      item.name || item.role
                    ),
                    h(
                      'span',
                      { className: 'dsh-handoff-scan-source' },
                      [
                        item.name && item.name !== item.role ? `(${item.role})` : '',
                        (item.sources || []).filter((source) => source !== '已选').join('/') || '仅配置',
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    )
                  )
                )
              ),
              h(
                'div',
                { className: 'dsh-handoff-scan-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => setScanPick(scanCandidates.map((item) => item.role)),
                  },
                  '全选'
                ),
                h(
                  'button',
                  { type: 'button', onClick: () => setScanPick([]) },
                  '全不选'
                ),
                h(
                  'button',
                  { type: 'button', onClick: () => setScanOpen(false) },
                  '取消'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'primary',
                    disabled: !scanPick.length || busy === 'roles',
                    onClick: saveScanRoles,
                  },
                  busy === 'roles' ? '保存中…' : '保留选中'
                )
              )
            )
          : null,
        h(
          'div',
          { className: 'dsh-handoff-sidebar-board' },
          limitHit
            ? h(
                'div',
                { className: 'dsh-handoff-license-banner' },
                lang === 'en'
                  ? `Free edition supports up to ${roleLimit} monitored roles. ${roleLimit} is the recommended setup. More roles require a commercial license; contact the author.`
                  : `免费版最多监控 ${roleLimit} 个角色，${roleLimit} 个是推荐配置。更多角色需要商业授权，请联系作者。`
              )
            : null,
          loadError
            ? h('div', { className: 'dsh-handoff-sidebar-empty' }, loadError)
            : lanes.map((lane) =>
                h(
                  'section',
                  {
                    key: lane.role,
                    className: 'dsh-handoff-sidebar-lane',
                    style: { '--lane': lane.color },
                  },
                  h(
                    'div',
                    { className: 'dsh-handoff-sidebar-lane-head' },
                    h('span', { className: 'dsh-handoff-sidebar-lane-dot' }),
                    h(
                      'span',
                      { className: 'dsh-handoff-sidebar-lane-name' },
                      lane.history ? lane.label : (roleNames[lane.role] || lane.role)
                    ),
                    h(
                      'span',
                      { className: 'dsh-handoff-sidebar-lane-count' },
                      String(lane.items.length)
                    ),
                    lane.history
                      ? null
                      : [
                          h(
                            'button',
                            {
                              key: 'edit',
                              type: 'button',
                              className: 'dsh-handoff-sidebar-lane-action',
                              title: '重命名角色',
                              'aria-label': `重命名 ${lane.role}`,
                              onClick: () => startEditRole(lane),
                            },
                            h(PencilIcon)
                          ),
                          h(
                            'button',
                            {
                              key: 'remove',
                              type: 'button',
                              className: 'dsh-handoff-sidebar-lane-action is-remove',
                              title: '移除角色（任务保留）',
                              'aria-label': `移除 ${lane.role}`,
                              disabled: busy === `remove:${lane.role}`,
                              onClick: () => removeRole(lane.role),
                            },
                            '×'
                          ),
                        ]
                  ),
                  editingRole === lane.role && !lane.history
                    ? h(
                        'div',
                        { className: 'dsh-handoff-sidebar-lane-edit' },
                        h('input', {
                          value: editingName,
                          maxLength: 40,
                          autoFocus: true,
                          'aria-label': `重命名 ${lane.role}`,
                          onChange: (event) => setEditingName(event.target.value),
                          onKeyDown: (event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              saveRoleName();
                            } else if (event.key === 'Escape') {
                              event.preventDefault();
                              cancelEditRole();
                            }
                          },
                        }),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsh-handoff-sidebar-lane-action',
                            title: '保存',
                            disabled: busy === 'role',
                            onClick: saveRoleName,
                          },
                          '✓'
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsh-handoff-sidebar-lane-action',
                            title: '取消',
                            onClick: cancelEditRole,
                          },
                          '×'
                        )
                      )
                    : null,
                  h(
                    'div',
                    { className: 'dsh-handoff-sidebar-lane-list' },
                    lane.items.length
                      ? lane.items.map(card)
                      : h(
                          'div',
                          {
                            className: 'dsh-handoff-sidebar-empty',
                            title: '角色完成工作并调用 handoff_create 后才会出现卡片',
                          },
                          '暂无交接卡'
                        )
                  )
                )
              )
        ),
        h(
          'div',
          { className: 'dsh-handoff-sidebar-foot' },
          h(
            'div',
            { className: 'dsh-handoff-sidebar-foot-row' },
            h(
              'div',
              { className: 'dsh-handoff-live' },
              h('span', { className: 'dsh-handoff-live-dot' }),
              h('span', null, `活动 ${activeCount} · 角色 ${roles.length}`)
            ),
            h(
              'label',
              { className: 'dsh-handoff-sidebar-retention', title: '7 天清理 / 长期保留' },
              h(
                'span',
                null,
                keepForever ? '长期' : `${retentionDays} 天`
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': keepForever,
                  'aria-label': '长期保留',
                  className: 'dsh-handoff-switch',
                  disabled: busy === 'retention',
                  onClick: toggleRetention,
                },
                h('span', { className: 'dsh-handoff-switch-thumb' })
              )
            )
          ),
          h(
            'div',
            { className: 'dsh-handoff-sidebar-foot-row' },
            h(
              'label',
              { className: 'dsh-handoff-sidebar-depth', title: '回溯最近多少条已阅' },
              h('span', null, '回溯'),
              h(
                'select',
                {
                  value: historyDepth,
                  disabled: busy === 'depth',
                  onChange: (event) => changeHistoryDepth(Number(event.target.value)),
                },
                [1, 3, 5].map((value) =>
                  h('option', { key: value, value }, `${value} 条`)
                )
              )
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-handoff-sidebar-tool',
                disabled: busy === 'restore',
                onClick: restoreHistory,
              },
              busy === 'restore' ? '回溯中…' : '回溯'
            ),
            h(LanguageToggle)
          )
        ),
        toast ? h('div', { className: 'dsh-handoff-sidebar-toast' }, toast) : null
      );
    }

    return {
      inject: ['slots', 'sidebarRight', 'sidebarRightTabs'],
      /* Author: Yuze_Edward — Cordis registration, tab type, sidebar body */
      apply(ctx) {
        const sidebarRight = ctx.sidebarRight;
        const sidebarRightTabs = ctx.sidebarRightTabs;
        const sidebarAvailable = Boolean(
          sidebarRight &&
            typeof sidebarRight.openTab === 'function' &&
            sidebarRightTabs &&
            typeof sidebarRightTabs.register === 'function'
        );

        const openSidebar = () => {
          if (!sidebarAvailable) return false;
          try {
            sidebarRight.openTab('dsh-handoff');
            return true;
          } catch {
            return false;
          }
        };

        const openDialog = () => {
          writeDisplayMode('dialog');
          window.dispatchEvent(new Event(OPEN_DIALOG_EVENT));
        };

        ctx.slots.inject('conversation.session.header.actions', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.header.actions',
              id: 'dsh-handoff',
              order: 60,
              label: 'MAM',
            },
            () =>
              h(HandoffHeader, {
                openSidebar,
                sidebarAvailable,
              })
          )
        );

        if (sidebarAvailable) {
          ctx.effect(() =>
            sidebarRightTabs.register({
              id: 'dsh-handoff',
              kind: 'dsh-handoff',
              title: () => 'MAM',
              keepMounted: true,
            })
          );

          ctx.slots.inject('sidebar.right.pane.tab', () =>
            ctx.slots.register(
              {
                name: 'sidebar.right.pane.tab',
                key: 'dsh-handoff',
              },
              ({ useTabInfo }) => h(SidebarMonitor, { useTabInfo, openDialog, sidebarRight })
            )
          );
        }
      },
    };
  },
});
