/* Shared runtime: progress (XP), toasts, sound, sharing, header controls. */
(() => {
  'use strict';
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.remove('no-js');

  /* ---------- storage (fails soft in private mode) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('kos_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kos_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  const op = store.get('op', 'guest-' + Math.floor(1000 + Math.random() * 9000));
  store.set('op', op);

  const state = {
    op,
    xp: store.get('xp', 0),
    done: new Set(store.get('done', [])),
    flags: new Set(store.get('flags', [])),
    labs: store.get('labs', {}),
    sound: store.get('sound', false)
  };

  const LEVELS = [[0, 'L1 · VIEWER'], [60, 'L2 · BUILDER'], [160, 'L3 · SHIPPER'], [320, 'L4 · CREATOR'], [520, "L5 · PRESIDENT'S SQUAD"]];
  function level() {
    let i = 0;
    LEVELS.forEach((l, k) => { if (state.xp >= l[0]) i = k; });
    return { cur: LEVELS[i], next: LEVELS[i + 1] || null };
  }

  function renderXP() {
    const { cur, next } = level();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('xp', state.xp); set('lvl', cur[1]); set('opname', op);
    const fill = document.getElementById('xpfill');
    if (fill) fill.style.width = next ? Math.min(100, (state.xp - cur[0]) / (next[0] - cur[0]) * 100) + '%' : '100%';
  }

  function addXP(n) {
    const before = level().cur;
    state.xp = Math.max(0, state.xp + n);
    store.set('xp', state.xp);
    renderXP();
    const after = level().cur;
    if (n > 0 && after !== before) toast('LEVEL UP', after[1]);
    document.dispatchEvent(new CustomEvent('kos:xp'));
  }

  /* ---------- toasts ---------- */
  function toast(title, body) {
    const box = document.getElementById('toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status');
    const b = document.createElement('b'); b.textContent = title;
    const s = document.createElement('span'); s.textContent = body;
    el.append(b, s); box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  /* ---------- sound ---------- */
  let ac;
  function beep(f = 600, d = .06) {
    if (!state.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f; o.type = 'square'; g.gain.value = .03;
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) { /* ignore */ }
  }

  /* ---------- sharing ---------- */
  const embedded = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const siteUrl = () => {
    if (embedded && S.artifactUrl) return S.artifactUrl;
    if (/^https?:$/.test(location.protocol)) return new URL('./', location.href).href;
    return S.url;
  };
  const shareText = `Build it. Ship it. Show it. Vote ${S.name} for ${S.club} President.`;
  const shareLinks = () => {
    const u = encodeURIComponent(siteUrl()), t = encodeURIComponent(shareText);
    return {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + siteUrl())}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      x: `https://x.com/intent/post?text=${t}&url=${u}`
    };
  };
  async function share() {
    const data = { title: `${S.name} for President`, text: shareText, url: siteUrl() };
    try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    copy(siteUrl());
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('COPIED', 'Link copied to clipboard'); }
    catch (e) { toast('SHARE THIS LINK', text); }
  }

  /* ---------- icons ---------- */
  const ICONS = {
    github: 'M12 .3a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.04c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.6-2.67-.3-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .3',
    linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z',
    instagram: 'M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.86 5.86 0 0 0-2.13 1.38A5.86 5.86 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.79.72 1.46 1.38 2.13a5.86 5.86 0 0 0 2.13 1.38c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.86 5.86 0 0 0 2.13-1.38 5.86 5.86 0 0 0 1.38-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.86 5.86 0 0 0-1.38-2.13A5.86 5.86 0 0 0 19.86.63C19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z',
    x: 'M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93zm-1.29 19.5h2.04L6.49 3.24H4.3z',
    youtube: 'M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z',
    whatsapp: 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.08-.12-.28-.2-.57-.34m-5.42 7.4a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41z'
  };
  const icon = (id) => ICONS[id] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id]}"/></svg>` : '';

  /* ---------- header controls ---------- */
  function initHeader() {
    const snd = document.getElementById('sndBtn');
    if (snd) {
      snd.setAttribute('aria-pressed', String(state.sound));
      snd.addEventListener('click', () => { state.sound = !state.sound; store.set('sound', state.sound); snd.setAttribute('aria-pressed', String(state.sound)); beep(700); });
    }
    const crt = document.getElementById('crtBtn');
    if (crt) crt.addEventListener('click', () => { const on = document.body.classList.toggle('crt'); crt.setAttribute('aria-pressed', String(on)); });
    const mb = document.getElementById('menuBtn'), mn = document.getElementById('mnav');
    if (mb && mn) {
      mb.addEventListener('click', () => { const open = mn.classList.toggle('open'); mb.setAttribute('aria-expanded', String(open)); });
      mn.addEventListener('click', (e) => { if (e.target.closest('a')) { mn.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });
    }
    const yr = document.getElementById('year'); if (yr) yr.textContent = new Date().getFullYear();
    $$('[data-social]').forEach(a => { const s = S.socials.find(x => x.id === a.dataset.social); if (s) a.href = s.url; });
    $$('[data-repo]').forEach(a => { a.href = S.repo; });
    renderXP();
  }

  window.KOS = { S, $, $$, embedded, store, state, level, renderXP, addXP, toast, beep, share, copy, siteUrl, shareLinks, shareText, icon };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHeader); else initHeader();
})();
