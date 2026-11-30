/* Campaign page rendering (home). */
(() => {
  'use strict';
  const { S, $, $$, store, addXP, toast, share, copy, siteUrl, shareLinks, icon } = window.KOS;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const html = (sel, markup) => { const el = $(sel); if (el) el.innerHTML = markup; };

  /* sidebar labs */
  html('#labs', S.labs.map(l => `<a class="lab" href="lab.html?id=${l.id}"><div class="t" style="color:${l.color}">${esc(l.tag)}</div><div class="n">${esc(l.name)}</div><div class="s">open lab →</div></a>`).join(''));

  /* hero socials + id card */
  html('#socials', S.socials.map(s => `<a class="soc" href="${esc(s.url)}" target="_blank" rel="noopener">${icon(s.id)}${esc(s.label)}</a>`).join(''));
  const gh = S.socials.find(s => s.id === 'github');
  const liP = S.socials.find(s => s.id === 'linkedin');
  const waP = S.socials.find(s => s.id === 'whatsapp');
  html('#idcard', `
    <dt>name</dt><dd>${esc(S.name)}</dd>
    <dt>handle</dt><dd>@${esc(S.handle)}</dd>
    <dt>running for</dt><dd>${esc(S.running)}, ${esc(S.club)}</dd>
    <dt>stack</dt><dd>Python · JS · Claude · Streamlit</dd>
    <dt>shipping</dt><dd>AI agents, Claude skills, web apps</dd>
    <dt>code</dt><dd><a href="${esc(gh.url)}" target="_blank" rel="noopener">github.com/MAYANKKONTEY</a></dd>
    <dt>linkedin</dt><dd><a href="${esc(liP.url)}" target="_blank" rel="noopener">${esc(liP.short)}</a></dd>
    <dt>whatsapp</dt><dd><a href="${esc(waP.url)}" target="_blank" rel="noopener">${esc(waP.short)}</a></dd>
    <dt>status</dt><dd class="ok">● building in public</dd>`);

  /* countdown (only when a date is configured) */
  if (S.electionDate) {
    const end = new Date(S.electionDate).getTime();
    const box = $('#countdown');
    if (box && !isNaN(end)) {
      const tick = () => {
        const d = Math.max(0, end - Date.now());
        if (d === 0) { box.innerHTML = '<div style="flex:1"><b>VOTING DAY</b><span>GO VOTE</span></div>'; return false; }
        const parts = [[Math.floor(d / 864e5), 'DAYS'], [Math.floor(d / 36e5) % 24, 'HRS'], [Math.floor(d / 6e4) % 60, 'MIN'], [Math.floor(d / 1e3) % 60, 'SEC']];
        box.innerHTML = parts.map(([v, l]) => `<div><b>${String(v).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
        return true;
      };
      box.hidden = false; box.setAttribute('aria-label', 'Time until voting');
      if (tick()) { const iv = setInterval(() => { if (!tick()) clearInterval(iv); }, 1000); }
    }
  }

  /* stats */
  const appCount = S.claudeApps.length + S.moreApps.length;
  html('#stats', S.stats.map(s => {
    const v = s.value === 'auto:projects' ? S.projects.length : s.value === 'auto:apps' ? appCount : s.value;
    return `<div class="panel stat reveal"><b data-count="${v}" data-suffix="${esc(s.suffix || '')}">${v}${esc(s.suffix || '')}</b><span>${esc(s.label)}</span></div>`;
  }).join(''));

  /* plan, timeline */
  html('#planGrid', S.plan.map(p => `<article class="panel pl reveal"><div class="num">${p.n} / ${esc(p.k)}</div><h3>${esc(p.h)}</h3><p>${esc(p.p)}</p><div class="out">✓ result: ${esc(p.out)}</div></article>`).join(''));
  html('#timeline', S.timeline.map(t => `<div class="tl"><div class="when">${esc(t.when)}</div><h3>${esc(t.h)}</h3><p>${esc(t.p)}</p></div>`).join(''));

  /* projects */
  html('#projGrid', S.projects.map(p => {
    const cover = p.image
      ? `<div class="cover" style="${p.imageFit ? '--fit:' + p.imageFit + ';' : ''}${p.imagePos ? '--pos:' + p.imagePos + ';' : ''}${p.imageBg ? 'background:' + p.imageBg : ''}"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.name)}" loading="lazy" decoding="async"></div>`
      : `<div class="cover type" aria-hidden="true"><b>${esc(p.name)}</b><code>~/projects/${esc(p.id)}</code></div>`;
    const links = (p.play ? `<a class="lnk pri" href="${esc(p.play)}">▶ Play now</a>` : '') +
      `<a class="lnk${p.play ? '' : ' pri'}" href="${esc(p.repo)}" target="_blank" rel="noopener">View code ↗</a>`;
    return `<article class="panel pj reveal" style="--c:${p.color}">${cover}<div class="body">
      <span class="tag">${esc(p.tag)}</span><h3>${esc(p.name)}</h3><p>${esc(p.blurb)}</p>
      <div class="facts">${p.facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>
      <details><summary>how it works</summary><p>${esc(p.detail)}</p></details>
      <div class="stack">${p.stack.map(s => `<span>${esc(s)}</span>`).join('')}</div>
      <div class="links">${links}</div></div></article>`;
  }).join(''));

  html('#apps', S.claudeApps.map(a => `<div class="panel app reveal"><b>${esc(a.name)}</b><p>${esc(a.blurb)}</p>${a.url ? `<a class="go" href="${esc(a.url)}" target="_blank" rel="noopener">open ↗</a>` : '<span class="go">demo on request</span>'}</div>`).join(''));
  html('#moreApps', S.moreApps.map(n => `<span class="pill">${esc(n)}</span>`).join('') +
    (S.privateRepos || []).map(n => `<span class="pill" title="Private repo">🔒 ${esc(n)}</span>`).join(''));
  html('#content', (S.content || []).map(n => `<span class="pill">${esc(n)}</span>`).join(''));
  const cc = $('#contentCount'); if (cc) cc.textContent = (S.content || []).length;
  html('#learning', S.learning.map(l => `<a class="pill" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)} ↗</a>`).join(''));
  const ac = $('#appCount'); if (ac) ac.textContent = appCount;

  /* faq */
  html('#faqList', S.faq.map(f => `<details class="panel reveal"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(''));

  /* share buttons */
  const L = shareLinks();
  const wa = $('#waBtn'); if (wa) wa.href = L.whatsapp;
  const liS = $('#liShare'); if (liS) liS.href = L.linkedin;
  const waC = $('#waContact'); if (waC) { waC.href = waP.url; waC.textContent = waP.short; }
  const liC = $('#liContact'); if (liC) liC.href = liP.url;
  const xb = $('#xShare'); if (xb) xb.href = L.x;
  const sb = $('#shareBtn'); if (sb) sb.addEventListener('click', share);
  const cb = $('#copyBtn'); if (cb) cb.addEventListener('click', () => copy(siteUrl()));

  /* pledge */
  const pb = $('#pledgeBtn'), msg = $('#pledgeMsg');
  const showPledged = () => { if (pb) pb.textContent = '✓ Pledged. Now tell a friend.'; if (msg) msg.textContent = 'Saved on this device. Real votes happen in the official NIAT election.'; };
  if (window.KOS.state.done.has('vote')) showPledged();
  if (pb) pb.addEventListener('click', () => { window.KOS.pledge && window.KOS.pledge(); showPledged(); });
  document.addEventListener('kos:pledge', showPledged);

  /* reveal + count-up */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el) {
    if (reduce || el.dataset.counted) return;
    el.dataset.counted = '1';
    const t = +el.dataset.count, s = el.dataset.suffix || '';
    let n = 0; const step = Math.max(1, Math.ceil(t / 40));
    el.textContent = '0' + s;
    const iv = setInterval(() => { n = Math.min(t, n + step); el.textContent = n + s; if (n >= t) clearInterval(iv); }, 28);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      e.target.querySelectorAll('[data-count]').forEach(countUp);
    }), { threshold: .12 });
    $$('.reveal').forEach(el => io.observe(el));

    const tl = $('#timeline');
    if (tl) new IntersectionObserver((es, o) => es.forEach(e => {
      if (e.isIntersecting && !store.get('informed', false)) { store.set('informed', true); toast('ACHIEVEMENT', 'Informed Voter · you read the plan'); addXP(15); o.disconnect(); }
    }), { threshold: .4 }).observe(tl);
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* nav highlight */
  const secs = ['top', 'manifesto', 'plan', 'proof', 'faq', 'vote'];
  const navLinks = $$('.nav a[href^="#"]');
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      let cur = 'top';
      secs.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 160) cur = id; });
      navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
      ticking = false;
    });
  }, { passive: true });
})();
