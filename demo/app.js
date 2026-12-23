/* Memoir 记忆工作台 · Web Demo
 * Local-first: all data lives in this browser's localStorage. No server, no tracking.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- constants
  const STORAGE_KEY = 'memoir_demo_v1';
  const THEME_KEY = 'memoir_demo_theme';
  const BOOK_KEY = 'memoir_book_meta';
  const MOODS = [
    ['neutral', '平静'],
    ['joyful', '喜悦'],
    ['grateful', '感恩'],
    ['reflective', '沉思'],
    ['nostalgic', '怀念'],
  ];
  const MAX_MEDIA = 4;

  // ---------------------------------------------------------------- state
  const ui = { q: '', mood: '', tag: '', tlTag: '' };
  let draft = null;

  function uid() {
    return 'm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  function seedEntries() {
    return [
      {
        id: uid(),
        title: '第一次带父亲去看海',
        content:
          '那年夏天，父亲第一次坐长途车。他一路没说话，到了海边却站了很久。\n\n回来的路上他说：「原来海是这个声音。」我后来每次听到浪声都会想起这句话。',
        date: daysAgo(2),
        mood: 'nostalgic',
        tags: ['父亲', '旅行', '童年'],
        media: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uid(),
        title: '外婆的厨房',
        content:
          '灶台总是热的。她做红烧肉时会把糖先炒化，说「颜色是等出来的，不是加出来的」。\n\n我一直没学会她的火候，但记得厨房里永远有一盏小灯。',
        date: '2012-01-20',
        mood: 'grateful',
        tags: ['外婆', '家庭', '味觉'],
        media: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uid(),
        title: '一次失败的项目复盘',
        content:
          '我们花了三个月做的东西，上线一周就停了。现在看，问题不在技术，而在于我们从没问过：谁真的需要它。\n\n这次之后我给自己定了一条规矩：先找到愿意为它付时间的人，再写第一行代码。',
        date: '2024-06-30',
        mood: 'reflective',
        tags: ['工作', '复盘', '成长'],
        media: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = seedEntries();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const data = JSON.parse(raw);
      const list = Array.isArray(data) ? data.filter(isEntry) : [];
      // Trash retention: deleted entries auto-purge after 30 days.
      const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
      const kept = list.filter((e) => !e.deletedAt || e.deletedAt > cutoff);
      if (kept.length !== list.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
      return kept;
    } catch (e) {
      return [];
    }
  }

  function isEntry(e) {
    return e && typeof e === 'object' && typeof e.title === 'string' && typeof e.id === 'string';
  }

  let entries = load();

  function save(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      entries = next;
      return true;
    } catch (e) {
      toast('保存失败：浏览器存储空间不足（可删除旧照片或导出备份后清理）');
      return false;
    }
  }

  // ---------------------------------------------------------------- helpers
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function moodLabel(key) {
    const hit = MOODS.find((m) => m[0] === key);
    return hit ? hit[1] : '未标注';
  }

  function fmtDate(value) {
    if (!value) return '';
    const d = new Date(value + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return value;
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  function visible() {
    return entries.filter((e) => !e.deletedAt);
  }

  function trashEntries() {
    return entries.filter((e) => e.deletedAt).sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''));
  }

  function allTags() {
    const set = new Set();
    visible().forEach((e) => (e.tags || []).forEach((t) => set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b, 'zh'));
  }

  function sorted() {
    return [...visible()].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  function get(id) {
    return entries.find((e) => e.id === id) || null;
  }

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function statCounts() {
    const list = visible();
    const media = list.reduce((n, e) => n + (e.media || []).length, 0);
    return { entries: list.length, media, tags: allTags().length, trash: trashEntries().length };
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function storageKB() {
    return Math.round(new Blob([JSON.stringify(entries)]).size / 1024);
  }

  function safeDataUrl(value) {
    return typeof value === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value) ? value : '';
  }

  // ---------------------------------------------------------------- share / merge
  function bookMeta() {
    try {
      return Object.assign({ title: '我的人生故事', dedication: '', theme: 'archive' }, JSON.parse(localStorage.getItem(BOOK_KEY) || '{}'));
    } catch (e) {
      return { title: '我的人生故事', dedication: '', theme: 'archive' };
    }
  }

  function saveBookMeta(meta) {
    localStorage.setItem(BOOK_KEY, JSON.stringify(meta));
  }

  function b64(buf) {
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }

  function unb64(str) {
    return Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
  }

  async function deriveKey(passphrase, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  }

  async function encryptShare(payload, passphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload)));
    return {
      type: 'memoir-share-encrypted',
      version: 1,
      kdf: 'PBKDF2-SHA256-150000',
      salt: b64(salt),
      iv: b64(iv),
      ciphertext: b64(cipher),
    };
  }

  async function decryptShare(pkg, passphrase) {
    const key = await deriveKey(passphrase, unb64(pkg.salt));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(pkg.iv) }, key, unb64(pkg.ciphertext));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function cleanEntry(e) {
    const mood = MOODS.some((m) => m[0] === e.mood) ? e.mood : 'neutral';
    return {
      id: typeof e.id === 'string' && e.id ? e.id : uid(),
      title: String(e.title || '未命名').slice(0, 200),
      content: String(e.content || ''),
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')) ? e.date : daysAgo(0),
      mood,
      tags: Array.isArray(e.tags) ? e.tags.map(String).slice(0, 20) : [],
      media: (Array.isArray(e.media) ? e.media : []).filter((m) => m && safeDataUrl(m.dataUrl)).slice(0, MAX_MEDIA),
      createdAt: e.createdAt || new Date().toISOString(),
      updatedAt: e.updatedAt || new Date().toISOString(),
      deletedAt: typeof e.deletedAt === 'string' ? e.deletedAt : null,
      history: (Array.isArray(e.history) ? e.history : [])
        .filter((h) => h && typeof h === 'object')
        .slice(-5)
        .map((h) => ({
          at: String(h.at || ''),
          title: String(h.title || ''),
          content: String(h.content || ''),
          date: String(h.date || ''),
          mood: MOODS.some((m) => m[0] === h.mood) ? h.mood : 'neutral',
          tags: Array.isArray(h.tags) ? h.tags.map(String) : [],
        })),
    };
  }

  function mergeEntries(incoming, opts) {
    const restore = !!(opts && opts.restoreDeleted);
    const byId = new Map(entries.map((e) => [e.id, e]));
    const byKey = new Map(entries.map((e) => [e.title + '|' + e.date, e]));
    let added = 0, updated = 0, same = 0;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object' || typeof raw.title !== 'string') continue;
      const e = cleanEntry(raw);
      const hit = byId.get(e.id) || byKey.get(e.title + '|' + e.date);
      if (!hit) {
        byId.set(e.id, e);
        byKey.set(e.title + '|' + e.date, e);
        added += 1;
      } else if ((e.updatedAt || '') > (hit.updatedAt || '')) {
        e.id = hit.id;
        if (restore) e.deletedAt = null;
        byId.set(hit.id, e);
        byKey.set(e.title + '|' + e.date, e);
        updated += 1;
      } else if (restore && hit.deletedAt) {
        hit.deletedAt = null;
        updated += 1;
      } else {
        same += 1;
      }
    }
    return { list: [...byId.values()], added, updated, same };
  }

  function finalizeImport(list, opts) {
    const valid = (Array.isArray(list) ? list : []).filter((e) => e && typeof e === 'object' && typeof e.title === 'string');
    if (!valid.length) { toast('没有可导入的记忆'); return; }
    const merged = mergeEntries(valid, opts);
    if (!confirm(`新增 ${merged.added} 条，更新 ${merged.updated} 条，跳过 ${merged.same} 条。合并到当前数据？`)) return;
    if (save(merged.list)) {
      toast('已合并');
      location.hash = '#/';
      route();
    }
  }

  function openShareDialog(mode, onConfirm) {
    const dlg = document.getElementById('share-dialog');
    const input = document.getElementById('share-passphrase');
    const confirmBtn = document.getElementById('share-confirm');
    document.getElementById('share-dialog-title').textContent = mode === 'export' ? '导出分享包' : '解密分享包';
    document.getElementById('share-dialog-desc').textContent = mode === 'export'
      ? '可选口令加密（AES-GCM）。口令不会保存，请自行记牢并发给家人。'
      : '这个分享包已加密，请输入导出时的口令。';
    input.value = '';
    input.placeholder = mode === 'export' ? '加密口令；留空则不加密' : '输入口令';
    const handler = (ev) => {
      ev.preventDefault();
      const pass = input.value;
      confirmBtn.removeEventListener('click', handler);
      dlg.close();
      onConfirm(pass);
    };
    confirmBtn.addEventListener('click', handler);
    document.getElementById('share-cancel').onclick = () => dlg.close();
    dlg.showModal();
    input.focus();
  }

  // ---------------------------------------------------------------- routing
  const routes = [
    [/^\/$/, renderHome],
    [/^\/memories$/, renderMemories],
    [/^\/memory\/([\w-]+)$/, renderDetail],
    [/^\/edit(?:\/([\w-]+))?$/, renderEdit],
    [/^\/profile$/, renderProfile],
    [/^\/timeline$/, renderTimeline],
    [/^\/book$/, renderBook],
    [/^\/trash$/, renderTrash],
    [/^\/insights$/, renderInsights],
  ];

  function route() {
    const hash = location.hash.replace(/^#/, '') || '/';
    for (const [re, fn] of routes) {
      const m = hash.match(re);
      if (m) {
        fn(...m.slice(1));
        markNav(hash);
        return;
      }
    }
    location.replace('#/');
  }

  function markNav(hash) {
    const key = hash.startsWith('/memories') || hash.startsWith('/memory') ? 'memories'
      : hash.startsWith('/profile') ? 'profile'
      : hash.startsWith('/timeline') ? 'timeline'
      : hash.startsWith('/trash') ? 'profile'
      : hash.startsWith('/insights') ? 'home' : 'home';
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === key) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function view(html) {
    const el = document.getElementById('view');
    el.innerHTML = html;
    el.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  // ---------------------------------------------------------------- views
  function renderHome() {
    const s = statCounts();
    const recent = sorted().slice(0, 3);
    view(`
      <section class="hero">
        <p class="eyebrow">Memoir · Local-first</p>
        <h1>把零散的记忆，连成一个人生。</h1>
        <p class="lead">这是 Memoir 的本地优先 Web 版：无需服务器，数据只保存在你的浏览器。可以写、搜、贴照片、导出备份，也可以离线使用。</p>
      </section>

      <div class="stats" role="group" aria-label="统计">
        <div class="stat"><b>${s.entries}</b><span>记忆</span></div>
        <div class="stat"><b>${s.media}</b><span>照片</span></div>
        <div class="stat"><b>${s.tags}</b><span>标签</span></div>
        <div class="stat"><b>${daysSinceFirst()}</b><span>天跨度</span></div>
      </div>

      <section class="card">
        <div class="card-head"><h2>本周回顾</h2><span class="card-sub">最近 7 天</span></div>
        <p class="muted">${weekSummary()}</p>
        <ul class="prompts">
          <li>最近一次让你停下来的小事是什么？</li>
          <li>有谁的声音或习惯，你不想忘记？</li>
          <li>哪件旧事，现在想起来有了新的意思？</li>
        </ul>
        <p class="muted" style="margin-top:10px">回忆提示是固定模板，不是 AI 生成。</p>
      </section>

      <div class="btn-row" style="margin:-6px 0 20px">
        <a class="btn ghost" href="#/book">生成人生故事书</a>
        <a class="btn ghost" href="#/timeline">按时间轴回看</a>
        <a class="btn ghost" href="#/insights">查看洞察</a>
      </div>

      <h2>最近记忆</h2>
      ${recent.length ? recent.map(entryCard).join('') : emptyBlock('还没有记忆', '点右下角的 + 写下第一条。')}
    `);
  }

  function daysSinceFirst() {
    if (!entries.length) return 0;
    const dates = entries.map((e) => e.date).filter(Boolean).sort();
    if (!dates.length) return 0;
    const first = new Date(dates[0] + 'T00:00:00');
    return Math.max(0, Math.round((Date.now() - first.getTime()) / 86400000));
  }

  function weekSummary() {
    const cutoff = daysAgo(7);
    const week = entries.filter((e) => e.date >= cutoff);
    if (!week.length) return '最近 7 天没有新的记忆。翻一翻旧条目，也是整理的一种。';
    const moods = {};
    week.forEach((e) => { moods[e.mood] = (moods[e.mood] || 0) + 1; });
    const top = Object.entries(moods).sort((a, b) => b[1] - a[1])[0];
    return `最近 7 天写下 ${week.length} 条记忆，最多的心情是「${moodLabel(top[0])}」。`;
  }

  function entryCard(e) {
    return `
      <a class="entry-link" href="#/memory/${esc(e.id)}">
        <article class="card">
          <div class="card-head">
            <span class="card-title">${esc(e.title)}</span>
            <span class="card-sub">${fmtDate(e.date)}</span>
          </div>
          <p class="card-preview">${esc(e.content || '（无正文）')}</p>
          <div class="tags">
            <span class="tag sage">${esc(moodLabel(e.mood))}</span>
            ${(e.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            ${(e.media || []).length ? `<span class="tag sage">照片 ${e.media.length}</span>` : ''}
          </div>
        </article>
      </a>`;
  }

  function emptyBlock(title, text) {
    return `<div class="empty"><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
  }

  function renderMemories() {
    view(`
      <h1>记忆</h1>
      <div class="toolbar">
        <input class="input" id="search" type="search" placeholder="搜索标题、正文或标签…" value="${esc(ui.q)}" aria-label="搜索记忆" />
      </div>
      <div class="chips" id="mood-chips" role="group" aria-label="按心情筛选">
        <button class="chip" data-mood="" aria-pressed="${ui.mood === ''}">全部</button>
        ${MOODS.map(([k, label]) => `<button class="chip" data-mood="${k}" aria-pressed="${ui.mood === k}">${label}</button>`).join('')}
      </div>
      ${allTags().length ? `<div class="chips" id="tag-chips" role="group" aria-label="按标签筛选">
        <button class="chip" data-tag="" aria-pressed="${ui.tag === ''}">所有标签</button>
        ${allTags().map((t) => `<button class="chip" data-tag="${esc(t)}" aria-pressed="${ui.tag === t}">${esc(t)}</button>`).join('')}
      </div>` : ''}
      <div id="entry-list"></div>
    `);
    paintEntries();
    document.getElementById('search').addEventListener('input', (e) => { ui.q = e.target.value; paintEntries(); });
    document.getElementById('mood-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mood]'); if (!b) return;
      ui.mood = b.dataset.mood;
      document.querySelectorAll('#mood-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.mood === ui.mood)));
      paintEntries();
    });
    const tagChips = document.getElementById('tag-chips');
    if (tagChips) tagChips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tag]'); if (!b) return;
      ui.tag = b.dataset.tag;
      document.querySelectorAll('#tag-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.tag === ui.tag)));
      paintEntries();
    });
  }

  function paintEntries() {
    const q = ui.q.trim().toLowerCase();
    const list = sorted().filter((e) => {
      if (ui.mood && e.mood !== ui.mood) return false;
      if (ui.tag && !(e.tags || []).includes(ui.tag)) return false;
      if (!q) return true;
      return (e.title + ' ' + (e.content || '') + ' ' + (e.tags || []).join(' ')).toLowerCase().includes(q);
    });
    document.getElementById('entry-list').innerHTML = list.length
      ? list.map(entryCard).join('')
      : emptyBlock('没有匹配的记忆', '试试清空搜索或筛选条件。');
  }

  function relatedMemories(e) {
    const tags = e.tags || [];
    if (!tags.length) return [];
    return visible()
      .filter((x) => x.id !== e.id && (x.tags || []).some((t) => tags.includes(t)))
      .sort((a, b) => (b.tags || []).filter((t) => tags.includes(t)).length - (a.tags || []).filter((t) => tags.includes(t)).length)
      .slice(0, 3);
  }

  function renderDetail(id) {
    const e = get(id);
    if (!e) { view(emptyBlock('记忆不存在', '它可能已被删除。') + '<p style="text-align:center"><a href="#/memories">返回列表</a></p>'); return; }
    const deleted = !!e.deletedAt;
    const history = e.history || [];
    view(`
      <p class="muted"><a href="#/memories">← 返回记忆</a></p>
      ${deleted ? `<div class="notice">这条记忆在回收站中（${fmtDate((e.deletedAt || '').slice(0, 10))} 删除）。</div>` : ''}
      <article class="card">
        <div class="card-head"><h1 style="margin:0">${esc(e.title)}</h1></div>
        <div class="detail-meta">
          <span>${fmtDate(e.date)}</span>
          <span class="tag sage">${esc(moodLabel(e.mood))}</span>
          ${(e.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
        </div>
        <div class="prose">${esc(e.content || '（无正文）')}</div>
        ${(e.media || []).length ? `<div class="gallery">${e.media.map((m, i) => `
          <figure><button type="button" class="photo-btn" data-photo="${i}" aria-label="查看大图：${esc(m.name || '照片')}">
            <img src="${safeDataUrl(m.dataUrl)}" alt="${esc(m.name || '记忆照片')}" loading="lazy" /></button>
          <figcaption>${esc(m.name || '照片')}</figcaption></figure>`).join('')}</div>` : ''}

        ${relatedMemories(e).length ? `<div class="related">
          <h2 style="font-size:17px;margin:18px 0 8px">相关记忆</h2>
          ${relatedMemories(e).map((r) => `<a class="related-link" href="#/memory/${esc(r.id)}">
            <span>${esc(r.title)}</span><span class="muted">${fmtDate(r.date)}</span></a>`).join('')}
        </div>` : ''}

        ${history.length ? `<details class="history">
          <summary>历史版本（${history.length}）</summary>
          <ul>${history.slice().reverse().map((h, i) => `<li>
            <span class="muted">${esc((h.at || '').slice(0, 10))}</span> ${esc(h.title)}
            <button type="button" class="chip" data-restore-version="${history.length - 1 - i}">恢复</button>
          </li>`).join('')}</ul>
          <p class="muted">历史版本只含文字与元数据，不含照片。</p>
        </details>` : ''}

        <div class="btn-row">
          ${deleted
            ? '<button class="btn" id="restore-entry">恢复记忆</button><button class="btn danger" id="purge-entry">彻底删除</button>'
            : `<a class="btn ghost" href="#/edit/${esc(e.id)}">编辑</a><button class="btn danger" id="delete-entry">删除</button>`}
        </div>
      </article>
      <div id="lightbox" class="lightbox" hidden>
        <button type="button" class="lightbox-close" aria-label="关闭大图">×</button>
        <img alt="" />
      </div>
    `);

    const restCmd = () => {
      e.deletedAt = null;
      e.updatedAt = new Date().toISOString();
      save(entries.map((x) => (x.id === e.id ? e : x)));
      toast('已恢复');
      route();
    };
    const restoreBtn = document.getElementById('restore-entry');
    if (restoreBtn) restoreBtn.addEventListener('click', restCmd);

    const purgeBtn = document.getElementById('purge-entry');
    if (purgeBtn) purgeBtn.addEventListener('click', () => {
      if (!confirm('彻底删除后不可恢复，确定吗？')) return;
      save(entries.filter((x) => x.id !== e.id));
      toast('已彻底删除');
      location.hash = '#/trash';
    });

    const delBtn = document.getElementById('delete-entry');
    if (delBtn) delBtn.addEventListener('click', () => {
      e.deletedAt = new Date().toISOString();
      save(entries.map((x) => (x.id === e.id ? e : x)));
      toast('已移入回收站（30 天内可恢复）');
      location.hash = '#/memories';
    });

    document.querySelectorAll('[data-restore-version]').forEach((btn) => btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.restoreVersion);
      const h = history[idx];
      if (!h) return;
      if (!confirm('恢复此版本？当前内容会存入历史版本。')) return;
      const cur = { at: e.updatedAt, title: e.title, content: e.content, date: e.date, mood: e.mood, tags: e.tags };
      const next = {
        ...e, title: h.title, content: h.content, date: h.date, mood: h.mood, tags: h.tags,
        updatedAt: new Date().toISOString(),
        history: [...history, cur].slice(-5),
      };
      save(entries.map((x) => (x.id === e.id ? next : x)));
      toast('已恢复该版本');
      route();
    }));

    const lightbox = document.getElementById('lightbox');
    const lightboxImg = lightbox.querySelector('img');
    const closeLightbox = () => { lightbox.hidden = true; lightboxImg.removeAttribute('src'); };
    document.querySelectorAll('[data-photo]').forEach((btn) => btn.addEventListener('click', () => {
      const item = (e.media || [])[Number(btn.dataset.photo)];
      if (!item) return;
      lightboxImg.src = safeDataUrl(item.dataUrl);
      lightboxImg.alt = item.name || '记忆照片';
      lightbox.hidden = false;
      lightbox.querySelector('.lightbox-close').focus();
    }));
    lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (ev) => { if (ev.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', function onKey(ev) {
      if (ev.key === 'Escape' && !lightbox.hidden) { closeLightbox(); }
      if (lightbox.hidden) document.removeEventListener('keydown', onKey);
    });
  }

  function renderTrash() {
    const list = trashEntries();
    view(`
      <p class="muted"><a href="#/profile">← 返回我的</a></p>
      <h1>回收站</h1>
      <p class="lead">删除的记忆保留 30 天，之后自动清除。</p>
      ${list.length ? list.map((e) => `
        <div class="card">
          <div class="card-head"><span class="card-title">${esc(e.title)}</span><span class="card-sub">${fmtDate((e.deletedAt || '').slice(0, 10))} 删除</span></div>
          <div class="btn-row" style="margin-top:10px">
            <button type="button" class="btn ghost small" data-restore="${esc(e.id)}">恢复</button>
            <button type="button" class="btn danger small" data-purge="${esc(e.id)}">彻底删除</button>
          </div>
        </div>`).join('') + '<button class="btn danger" id="empty-trash" style="margin-top:8px">清空回收站</button>'
        : emptyBlock('回收站是空的', '删除的记忆会出现在这里，可恢复。')}
    `);
    document.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', () => {
      const item = get(b.dataset.restore);
      if (!item) return;
      item.deletedAt = null;
      item.updatedAt = new Date().toISOString();
      save(entries.map((x) => (x.id === item.id ? item : x)));
      toast('已恢复');
      renderTrash();
    }));
    document.querySelectorAll('[data-purge]').forEach((b) => b.addEventListener('click', () => {
      if (!confirm('彻底删除后不可恢复，确定吗？')) return;
      save(entries.filter((x) => x.id !== b.dataset.purge));
      toast('已彻底删除');
      renderTrash();
    }));
    const empty = document.getElementById('empty-trash');
    if (empty) empty.addEventListener('click', () => {
      if (!confirm(`彻底删除回收站中的 ${list.length} 条记忆？`)) return;
      save(entries.filter((x) => !x.deletedAt));
      toast('回收站已清空');
      renderTrash();
    });
  }

  function renderEdit(id) {
    const existing = id ? get(id) : null;
    if (id && !existing) { view(emptyBlock('记忆不存在', '无法编辑。')); return; }
    draft = existing
      ? JSON.parse(JSON.stringify(existing))
      : { id: uid(), title: '', content: '', date: daysAgo(0), mood: 'neutral', tags: [], media: [], createdAt: new Date().toISOString() };

    view(`
      <h1>${existing ? '编辑记忆' : '新的记忆'}</h1>
      <form id="entry-form" class="card" novalidate>
        <div class="field">
          <label class="label" for="f-title">标题</label>
          <input class="input" id="f-title" value="${esc(draft.title)}" placeholder="这段记忆的名字" required />
        </div>
        <div class="field">
          <label class="label" for="f-date">日期</label>
          <input class="input" id="f-date" type="date" value="${esc(draft.date)}" />
        </div>
        <div class="field">
          <label class="label" for="f-mood">心情</label>
          <select class="select" id="f-mood">
            ${MOODS.map(([k, label]) => `<option value="${k}" ${draft.mood === k ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="label" for="f-tags">标签（逗号分隔）</label>
          <input class="input" id="f-tags" value="${esc((draft.tags || []).join(', '))}" placeholder="家庭, 童年, 北京" />
        </div>
        <div class="field">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <label class="label" for="f-content">正文</label>
            ${voiceSupported() ? '<button type="button" class="chip" id="voice">语音口述</button>' : ''}
          </div>
          <textarea class="textarea" id="f-content" placeholder="写下这段记忆…">${esc(draft.content)}</textarea>
          ${voiceSupported() ? '<p class="muted" style="margin-top:6px">语音识别由浏览器提供，音频可能被发送到浏览器厂商的服务器；介意请手动输入。</p>' : ''}
        </div>
        <div class="field">
          <label class="label" for="f-media">照片（最多 ${MAX_MEDIA} 张，仅存本机）</label>
          <input class="input" id="f-media" type="file" accept="image/*" multiple />
          <div class="gallery" id="media-list"></div>
        </div>
        <div class="btn-row">
          <button class="btn" type="submit">保存</button>
          <a class="btn ghost" href="${existing ? '#/memory/' + esc(draft.id) : '#/'}">取消</a>
        </div>
      </form>
    `);
    paintMedia();

    const voiceBtn = document.getElementById('voice');
    if (voiceBtn) voiceBtn.addEventListener('click', startVoice);

    document.getElementById('f-media').addEventListener('change', async (ev) => {
      const files = [...ev.target.files].slice(0, MAX_MEDIA - (draft.media || []).length);
      if (!files.length) return;
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        try {
          const dataUrl = await compressImage(file);
          draft.media.push({ id: uid(), name: file.name, dataUrl });
        } catch (err) {
          toast(err.message || '图片读取失败');
        }
      }
      ev.target.value = '';
      paintMedia();
    });

    document.getElementById('entry-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const title = document.getElementById('f-title').value.trim();
      if (!title) { toast('请填写标题'); document.getElementById('f-title').focus(); return; }
      const next = {
        ...draft,
        title,
        date: document.getElementById('f-date').value || daysAgo(0),
        mood: document.getElementById('f-mood').value,
        content: document.getElementById('f-content').value,
        tags: document.getElementById('f-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
        updatedAt: new Date().toISOString(),
      };
      if (existing) {
        next.history = [
          ...(existing.history || []),
          { at: existing.updatedAt, title: existing.title, content: existing.content, date: existing.date, mood: existing.mood, tags: existing.tags },
        ].slice(-5);
      }
      const list = existing ? entries.map((x) => (x.id === next.id ? next : x)) : [next, ...entries];
      if (!save(list)) return;
      toast('已保存');
      draft = null;
      location.hash = '#/memory/' + next.id;
    });
  }

  function paintMedia() {
    const el = document.getElementById('media-list');
    if (!el) return;
    if (!(draft.media || []).length) { el.innerHTML = '<p class="muted">还没有照片。</p>'; return; }
    el.innerHTML = draft.media.map((m, i) => `
      <figure>
        <img src="${safeDataUrl(m.dataUrl)}" alt="${esc(m.name || '照片')}" />
        <figcaption>${esc(m.name || '照片')} · <button type="button" class="chip" data-remove="${i}" style="padding:0 8px">移除</button></figcaption>
      </figure>`).join('');
    el.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
      draft.media.splice(Number(b.dataset.remove), 1);
      paintMedia();
    }));
  }

  function voiceSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function startVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('当前浏览器不支持语音识别'); return; }
    const rec = new SR();
    rec.lang = 'zh-CN';
    rec.interimResults = false;
    rec.continuous = false;
    const btn = document.getElementById('voice');
    if (btn) btn.textContent = '聆听中…';
    rec.onresult = (event) => {
      const text = [...event.results].map((r) => r[0].transcript).join('').trim();
      if (!text) return;
      const ta = document.getElementById('f-content');
      ta.value = ta.value ? ta.value + (ta.value.endsWith('\n') ? '' : '\n') + text : text;
    };
    rec.onerror = (event) => toast('语音识别失败：' + (event.error || 'unknown'));
    rec.onend = () => { if (btn) btn.textContent = '语音口述'; };
    rec.start();
  }

  function compressImage(file, maxWidth = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片解析失败'));
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderInsights() {
    const list = visible();
    if (!list.length) { view(emptyBlock('还没有可分析的记忆', '写几条之后，这里会出现分布。')); return; }
    const s = statCounts();
    const moodCounts = MOODS.map(([k, label]) => [label, list.filter((e) => e.mood === k).length]);
    const moodMax = Math.max(1, ...moodCounts.map((x) => x[1]));
    const years = {};
    list.forEach((e) => { const y = (e.date || '').slice(0, 4) || '未标注'; years[y] = (years[y] || 0) + 1; });
    const yearKeys = Object.keys(years).sort((a, b) => b.localeCompare(a));
    const yearMax = Math.max(1, ...Object.values(years));
    const tagCounts = {};
    list.forEach((e) => (e.tags || []).forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const months = [];
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      months.push([key, list.filter((e) => (e.date || '').startsWith(key)).length]);
    }
    const monthMax = Math.max(1, ...months.map((m) => m[1]));
    const last30 = list.filter((e) => e.date >= daysAgo(30)).length;

    view(`
      <h1>洞察</h1>
      <p class="lead">只根据本机现有记忆计算。样本小的时候，分布只是描述，不是结论。</p>

      <div class="stats" role="group" aria-label="总览">
        <div class="stat"><b>${s.entries}</b><span>记忆</span></div>
        <div class="stat"><b>${s.media}</b><span>照片</span></div>
        <div class="stat"><b>${s.tags}</b><span>标签</span></div>
        <div class="stat"><b>${last30}</b><span>近 30 天</span></div>
      </div>

      <section class="card">
        <h2>心情分布</h2>
        ${moodCounts.map(([label, n]) => `
          <div class="bar-row">
            <span class="bar-label">${label}</span>
            <span class="bar" aria-hidden="true"><span style="width:${Math.round((n / moodMax) * 100)}%"></span></span>
            <span class="bar-num">${n}</span>
          </div>`).join('')}
      </section>

      <section class="card">
        <h2>近 12 个月</h2>
        <div class="month-grid" role="img" aria-label="近 12 个月每月记忆数">
          ${months.map(([k, n]) => `<div class="month"><span class="month-bar" style="height:${Math.max(4, Math.round((n / monthMax) * 72))}px" title="${k}: ${n}"></span><span class="month-label">${k.slice(2)}</span><span class="month-num">${n}</span></div>`).join('')}
        </div>
      </section>

      <section class="card">
        <h2>按年份</h2>
        ${yearKeys.map((y) => `
          <div class="bar-row">
            <span class="bar-label">${esc(y)}</span>
            <span class="bar" aria-hidden="true"><span style="width:${Math.round((years[y] / yearMax) * 100)}%"></span></span>
            <span class="bar-num">${years[y]}</span>
          </div>`).join('')}
      </section>

      <section class="card">
        <h2>常用标签</h2>
        <div class="tags">${topTags.map(([t, n]) => `<span class="tag">${esc(t)} · ${n}</span>`).join('') || '<span class="muted">还没有标签。</span>'}</div>
      </section>
    `);
  }

  function renderTimeline() {
    const tags = allTags();
    const list = entries.filter((e) => !ui.tlTag || (e.tags || []).includes(ui.tlTag));
    const years = {};
    [...list].sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach((e) => {
      const y = (e.date || '').slice(0, 4) || '未标注';
      (years[y] = years[y] || []).push(e);
    });
    const keys = Object.keys(years).sort((a, b) => b.localeCompare(a));
    view(`
      <h1>时间轴</h1>
      <p class="lead">按年份回看。每年是一条线索，不是一个结论。</p>
      ${tags.length ? `<div class="chips" id="tl-tags" role="group" aria-label="按标签筛选时间轴">
        <button class="chip" data-tag="" aria-pressed="${ui.tlTag === ''}">全部</button>
        ${tags.map((t) => `<button class="chip" data-tag="${esc(t)}" aria-pressed="${ui.tlTag === t}">${esc(t)}</button>`).join('')}
      </div>` : ''}
      ${keys.length ? keys.map((y) => `
        <section class="card">
          <div class="card-head"><h2 style="margin:0">${esc(y)}</h2><span class="card-sub">${years[y].length} 条</span></div>
          <ol class="timeline">
            ${years[y].map((e) => `<li>
              <a href="#/memory/${esc(e.id)}">
                <span class="t-date">${fmtDate(e.date)}</span>
                <span class="t-title">${esc(e.title)}</span>
                <span class="tag sage">${esc(moodLabel(e.mood))}</span>
              </a>
            </li>`).join('')}
          </ol>
        </section>`).join('') : emptyBlock('没有匹配的记忆', ui.tlTag ? '试试「全部」。' : '写第一条后，时间轴会自动出现。')}
    `);
    const chips = document.getElementById('tl-tags');
    if (chips) chips.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-tag]');
      if (!btn) return;
      ui.tlTag = btn.dataset.tag;
      renderTimeline();
    });
  }

  function groupedByYear() {
    const groups = {};
    [...visible()].sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach((e) => {
      const y = (e.date || '').slice(0, 4) || '未标注';
      (groups[y] = groups[y] || []).push(e);
    });
    return groups;
  }

  function renderBook() {
    const groups = groupedByYear();
    const years = Object.keys(groups).sort();
    if (!years.length) { view(emptyBlock('故事书是空的', '先写几条记忆，再回来生成。')); return; }
    const count = entries.length;
    const meta = bookMeta();
    view(`
      <div class="book-actions">
        <p class="muted" style="margin:0 0 8px">预览 · ${count} 段记忆 · ${years.length} 个年份</p>
        <div class="grid-2">
          <div class="field"><label class="label" for="book-title-input">书名</label>
            <input class="input" id="book-title-input" value="${esc(meta.title)}" maxlength="60" /></div>
          <div class="field"><label class="label" for="book-dedication-input">献词（可选）</label>
            <input class="input" id="book-dedication-input" value="${esc(meta.dedication)}" maxlength="120" placeholder="献给…" /></div>
          <div class="field"><label class="label" for="book-theme">封面</label>
            <select class="select" id="book-theme">
              <option value="archive" ${meta.theme === 'archive' ? 'selected' : ''}>档案（暖）</option>
              <option value="ivory" ${meta.theme === 'ivory' ? 'selected' : ''}>纸白（素）</option>
              <option value="ink" ${meta.theme === 'ink' ? 'selected' : ''}>墨色（深）</option>
            </select></div>
        </div>
        <div class="btn-row" style="margin:0 0 18px">
          <button class="btn" id="book-print">打印 / 存为 PDF</button>
          <button class="btn ghost" id="book-html">下载 HTML</button>
          <button class="btn ghost" id="book-md">下载 Markdown</button>
        </div>
      </div>
      <article class="book" id="book">
        <header class="book-cover theme-${esc(meta.theme)}">
          <p class="eyebrow">MEMOIR · 私人记忆档案</p>
          <h1 id="book-title">${esc(meta.title)}</h1>
          <p class="book-dedication muted" id="book-dedication">${esc(meta.dedication)}</p>
          <p class="muted">${count} 段记忆 · 生成于 ${fmtDate(daysAgo(0))}</p>
        </header>
        ${years.map((y) => `
          <section class="book-year">
            <h2>${esc(y)}</h2>
            ${groups[y].map((e) => `
              <div class="book-entry">
                <h3>${esc(e.title)}</h3>
                <p class="muted">${fmtDate(e.date)} · ${esc(moodLabel(e.mood))}${(e.tags || []).length ? ' · ' + (e.tags || []).map(esc).join(' / ') : ''}</p>
                <div class="prose">${esc(e.content || '')}</div>
                ${(e.media || []).map((m) => `<img src="${safeDataUrl(m.dataUrl)}" alt="${esc(m.name || '照片')}" loading="lazy" />`).join('')}
              </div>`).join('')}
          </section>`).join('')}
        <footer class="book-foot">由 Memoir 记忆工作台生成 · 数据仅在本机</footer>
      </article>
    `);

    document.getElementById('book-print').addEventListener('click', () => window.print());
    document.getElementById('book-html').addEventListener('click', () => {
      download('memoir-book-' + daysAgo(0) + '.html', buildBookHtml(), 'text/html');
      toast('故事书 HTML 已下载');
    });
    document.getElementById('book-md').addEventListener('click', () => {
      download('memoir-book-' + daysAgo(0) + '.md', buildBookMarkdown(), 'text/markdown');
      toast('故事书 Markdown 已下载');
    });
    document.getElementById('book-title-input').addEventListener('input', (ev) => {
      const m = bookMeta();
      m.title = ev.target.value;
      saveBookMeta(m);
      document.getElementById('book-title').textContent = m.title || '我的人生故事';
    });
    document.getElementById('book-dedication-input').addEventListener('input', (ev) => {
      const m = bookMeta();
      m.dedication = ev.target.value;
      saveBookMeta(m);
      document.getElementById('book-dedication').textContent = m.dedication;
    });
    document.getElementById('book-theme').addEventListener('change', (ev) => {
      const m = bookMeta();
      m.theme = ev.target.value;
      saveBookMeta(m);
      document.querySelector('.book-cover').className = 'book-cover theme-' + m.theme;
    });
  }

  function bookGroups() {
    return groupedByYear();
  }

  function buildBookMarkdown() {
    const groups = bookGroups();
    const meta = bookMeta();
    const lines = ['# ' + meta.title, '', meta.dedication ? '> ' + meta.dedication + '\n' : '', `> ${entries.length} 段记忆 · 生成于 ${daysAgo(0)} · Memoir 记忆工作台`, ''];
    Object.keys(groups).sort().forEach((y) => {
      lines.push(`## ${y}`, '');
      groups[y].forEach((e) => {
        lines.push(`### ${e.title}`, '', `- 日期：${e.date || '未标注'}`, `- 心情：${moodLabel(e.mood)}`, e.tags && e.tags.length ? `- 标签：${e.tags.join(' / ')}` : '', '', e.content || '', '');
      });
    });
    return lines.filter((l) => l !== undefined).join('\n');
  }

  function buildBookHtml() {
    const groups = bookGroups();
    const meta = bookMeta();
    const years = Object.keys(groups).sort();
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>我的人生故事 · Memoir</title>
<style>
  :root { --ink:#263841; --amber:#B77B50; --sage:#85958A; --mist:#CFC9BE; }
  body { max-width: 760px; margin: 0 auto; padding: 48px 24px; color: var(--ink); font-family: -apple-system, "PingFang SC", "Noto Serif SC", Georgia, serif; line-height: 1.8; }
  h1 { font-size: 38px; } h2 { border-bottom: 1px solid var(--mist); padding-bottom: 6px; margin-top: 48px; }
  h3 { margin-bottom: 2px; } .meta { color: var(--sage); font-size: 13px; margin: 0 0 10px; }
  .body { white-space: pre-wrap; } img { max-width: 100%; border-radius: 8px; margin: 10px 0; }
  .cover { text-align: center; padding: 80px 0 60px; border-bottom: 1px solid var(--mist); }
  .kicker { letter-spacing: .2em; color: var(--amber); font-size: 12px; }
  .dedication { color: var(--sage); font-style: italic; }
  .cover.theme-archive { background: rgba(183, 123, 80, 0.08); }
  .cover.theme-ivory { background: #fff; border: 1px solid var(--mist); }
  .cover.theme-ink { background: #192A33; color: #F5F0E7; }
  .cover.theme-ink .kicker { color: #D2B47A; }
  .entry { margin-bottom: 36px; page-break-inside: avoid; }
  footer { margin-top: 60px; color: var(--sage); font-size: 12px; text-align: center; }
  @media print { body { max-width: none; padding: 0; } .year { page-break-before: always; } }
</style></head><body>
<header class="cover theme-${esc(meta.theme)}"><p class="kicker">MEMOIR · 私人记忆档案</p><h1>${esc(meta.title)}</h1>${meta.dedication ? `<p class="dedication">${esc(meta.dedication)}</p>` : ''}<p>${entries.length} 段记忆 · 生成于 ${daysAgo(0)}</p></header>
${years.map((y) => `<section class="year"><h2>${y}</h2>${groups[y].map((e) => `<article class="entry"><h3>${esc(e.title)}</h3><p class="meta">${fmtDate(e.date)} · ${esc(moodLabel(e.mood))}${(e.tags || []).length ? ' · ' + (e.tags || []).map(esc).join(' / ') : ''}</p><div class="body">${esc(e.content || '')}</div>${(e.media || []).map((m) => `<img src="${safeDataUrl(m.dataUrl)}" alt="${esc(m.name || '照片')}">`).join('')}</article>`).join('')}</section>`).join('')}
<footer>由 Memoir 记忆工作台生成 · 数据仅在本机</footer></body></html>`;
  }

  function renderProfile() {
    const s = statCounts();
    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const canEncrypt = !!crypto.subtle;
    view(`
      <h1>我的</h1>
      <section class="card">
        <div class="card-head"><h2 style="margin:0">本地档案</h2><span class="card-sub">Demo 用户</span></div>
        <dl class="kv" style="margin-top:12px">
          <dt>记忆</dt><dd>${s.entries} 条</dd>
          <dt>照片</dt><dd>${s.media} 张</dd>
          <dt>标签</dt><dd>${s.tags} 个</dd>
          <dt>占用</dt><dd>${storageKB()} KB（localStorage）</dd>
          <dt>回收站</dt><dd>${s.trash} 条（30 天自动清除）</dd>
        </dl>
        <div class="meter" role="img" aria-label="本地存储占用 ${storageKB()} KB，建议上限 5,000 KB">
          <span style="width:${Math.min(100, Math.round((storageKB() / 5000) * 100))}%"></span>
        </div>
        <p class="muted" style="margin-top:6px">浏览器存储有限，建议保持在 5,000 KB 以下；照片最占空间。</p>
      </section>

      <section class="card">
        <h2>外观</h2>
        <p class="muted">当前：${theme === 'dark' ? '深色' : '浅色'}。跟随你的选择保存在本机。</p>
        <button class="btn ghost" id="toggle-theme">切换为${theme === 'dark' ? '浅色' : '深色'}</button>
      </section>

      <section class="card">
        <h2>数据与分享</h2>
        <p class="muted">数据只在本浏览器。换设备或给家人时，导出后导入（导入是合并，不会覆盖现有记忆）。</p>
        <div class="btn-row" style="margin-top:8px">
          <button class="btn" id="export">导出完整备份</button>
          <button class="btn ghost" id="export-share">导出分享包${canEncrypt ? '（可加密）' : ''}</button>
          <label class="btn ghost" for="import" style="cursor:pointer">导入备份 / 分享包</label>
          <input id="import" type="file" accept="application/json,.json" hidden />
          <button class="btn ghost" id="open-trash">回收站（${s.trash}）</button>
          <button class="btn danger" id="wipe">清空全部</button>
        </div>
      </section>

      <section class="card">
        <h2>关于</h2>
        <p class="muted">Memoir 记忆工作台 Web Demo v0.1 · 本地优先，无服务器、无追踪。完整产品（家庭空间、故事书、数字遗产）见 <a href="https://zhubao315.github.io/memoir/" target="_blank" rel="noopener">Memoir 首页</a>。</p>
      </section>
    `);

    document.getElementById('toggle-theme').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem(THEME_KEY, next);
      renderProfile();
      toast('已切换外观');
    });

    document.getElementById('export').addEventListener('click', () => {
      download('memoir-backup-' + daysAgo(0) + '.json', JSON.stringify(entries, null, 2));
      toast('备份已导出');
    });

    document.getElementById('export-share').addEventListener('click', () => {
      openShareDialog('export', async (pass) => {
        const shareable = entries.filter((e) => !e.deletedAt).map((e) => {
          const copy = { ...e };
          delete copy.history;
          return copy;
        });
        const payload = { type: 'memoir-share', version: 1, exportedAt: new Date().toISOString(), entries: shareable };
        try {
          const out = pass ? await encryptShare(payload, pass) : payload;
          download('memoir-share-' + daysAgo(0) + '.json', JSON.stringify(out, null, 2));
          toast(pass ? '加密分享包已导出' : '分享包已导出');
        } catch (err) {
          toast('导出失败：' + err.message);
        }
      });
    });

    document.getElementById('import').addEventListener('change', (ev) => {
      const file = ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (data && data.type === 'memoir-share-encrypted') {
            openShareDialog('import', async (pass) => {
              try {
                const plain = await decryptShare(data, pass);
                finalizeImport(plain.entries, { restoreDeleted: plain.type === 'memoir-share' });
              } catch (err) {
                toast('解密失败：口令错误或文件损坏');
              }
            });
            return;
          }
          const list = Array.isArray(data) ? data : Array.isArray(data.entries) ? data.entries : null;
          if (!list) throw new Error('格式不正确：需要记忆数组或分享包');
          finalizeImport(list, { restoreDeleted: data.type === 'memoir-share' });
        } catch (err) {
          toast('导入失败：' + err.message);
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('open-trash').addEventListener('click', () => { location.hash = '#/trash'; });

    document.getElementById('wipe').addEventListener('click', () => {
      if (!confirm('清空后无法恢复（除非你有备份）。确定吗？')) return;
      save([]);
      toast('已清空');
      location.hash = '#/';
      route();
    });
  }

  // ---------------------------------------------------------------- boot
  document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
