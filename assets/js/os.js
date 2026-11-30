/* CHOUDHARY OS terminal + mission tracker (home page). */
(() => {
  'use strict';
  const { S, $, store, state, addXP, toast, beep, share, icon } = window.KOS;
  const out = $('#out');
  if (!out) return;

  const MISSIONS = [
    { id: 'help', name: 'Boot up', pts: 10 },
    { id: 'whoami', name: 'Meet the candidate', pts: 20 },
    { id: 'manifesto', name: 'Read the manifesto', pts: 30 },
    { id: 'projects', name: 'Inspect the proof', pts: 30 },
    { id: 'plan', name: 'See the 90-day plan', pts: 40 },
    { id: 'vote', name: 'Cast your pledge', pts: 60 }
  ];
  const FLAGS = ['CHOUDHARY{read_the_dotfiles}', 'CHOUDHARY{democracy_has_no_root}', 'CHOUDHARY{follow_the_orange_rabbit}'];

  function renderMissions() {
    const box = $('#missions');
    if (box) {
      box.innerHTML = MISSIONS.map((m, i) => {
        const d = state.done.has(m.id);
        const open = !d && MISSIONS.slice(0, i).every(x => state.done.has(x.id));
        return `<div class="mission ${d ? 'done' : open ? 'open' : ''}"><span>${d ? '✓' : open ? '○' : '·'} ${m.name}</span><span class="pts">+${m.pts}</span></div>`;
      }).join('');
    }
    const f = $('#flags'); if (f) f.textContent = state.flags.size;
  }

  function complete(id) {
    if (state.done.has(id)) return;
    const m = MISSIONS.find(x => x.id === id);
    state.done.add(id); store.set('done', [...state.done]);
    addXP(m.pts); renderMissions();
    toast('MISSION COMPLETE', `${m.name} · +${m.pts} XP`); beep(880);
  }

  function pledge() {
    const first = !state.done.has('vote');
    complete('vote');
    if (first) toast('ACHIEVEMENT', "Builder's Pledge · thanks for the support");
    document.dispatchEvent(new CustomEvent('kos:pledge'));
  }

  /* ---------- output ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inputRow = document.createElement('div');
  inputRow.className = 'inrow';
  inputRow.innerHTML = `<label class="prompt" for="cmd">${esc(state.op)}@choudhary-os:~$</label><input id="cmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Terminal command">`;
  out.appendChild(inputRow);
  const cmd = $('#cmd');

  function line(html) {
    const d = document.createElement('div');
    d.className = 'ln'; d.innerHTML = html;
    inputRow.before(d); out.scrollTop = out.scrollHeight;
    return d;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function type(lines) { for (const l of lines) { line(l); await wait(45); } }

  const link = (href, text, ext = true) => `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(text)}</a>`;
  const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length));
  const findProject = q => {
    q = q.toLowerCase().replace(/\s+/g, '');
    return S.projects.find(p => p.id === q || p.name.toLowerCase().replace(/\s+/g, '').startsWith(q));
  };

  /* ---------- commands ---------- */
  const C = {
    help() {
      complete('help');
      return [
        '<span class="t-w">AVAILABLE COMMANDS</span>',
        '  <span class="t-o">whoami</span>                who is running',
        '  <span class="t-o">cat manifesto.md</span>      why I\'m running',
        '  <span class="t-o">ls projects</span>           what I\'ve already shipped',
        '  <span class="t-o">open &lt;project&gt;</span>        details + code link (e.g. open issuelens)',
        '  <span class="t-o">plan --first-90-days</span>  the roadmap',
        '  <span class="t-o">labs</span> · <span class="t-o">lab &lt;name&gt;</span>         ai · dev · create · hack · open · career',
        '  <span class="t-o">play</span>                  play a game I built',
        '  <span class="t-o">why</span>                   why vote for me, in 10 seconds',
        '  <span class="t-o">contact</span>               WhatsApp + LinkedIn',
        '  <span class="t-o">socials</span> · <span class="t-o">share</span> · <span class="t-o">qr</span>   spread the word',
        '  <span class="t-o">vote</span>                  make your pledge',
        '  <span class="t-o">neofetch</span> · <span class="t-o">clear</span> · <span class="t-o">theme</span> · <span class="t-o">matrix</span> · <span class="t-o">history</span>',
        '<span class="t-d">psst… there are 3 hidden flags. format: CHOUDHARY{...} → submit &lt;flag&gt;</span>'
      ];
    },
    whoami() {
      complete('whoami');
      return [
        `<span class="t-w">${esc(S.name.toUpperCase())}</span> <span class="t-d">— candidate for ${esc(S.running)}, ${esc(S.club)}</span>`,
        `<span class="t-m">├─</span> ${esc(S.batch)} · ${esc(S.campus)}`,
        '<span class="t-m">├─</span> AI builder: agents, Claude skills, LLM apps, OS-style web apps',
        '<span class="t-m">├─</span> Creator: Creation100x — carousels, scripts and posts about AI and building',
        '<span class="t-m">├─</span> Building in public on a 365-day GitHub challenge',
        `<span class="t-m">├─</span> GitHub: ${link(S.socials.find(s => s.id === 'github').url, '@MAYANKKONTEY')}`,
        `<span class="t-m">└─</span> Motto: <span class="t-o">"${esc(S.motto)}"</span>`
      ];
    },
    'cat manifesto.md'() {
      complete('manifesto');
      return [
        '<span class="t-p"># MANIFESTO</span>', '',
        'Most of us learn to build. Very few of us learn to <span class="t-o">ship</span>,',
        'and almost nobody learns to <span class="t-o">show</span> what they shipped.', '',
        'That\'s why good projects die in private repos,',
        'and why good students get passed over for internships.', '',
        'As President, I\'ll run the club on three words:',
        '  <span class="t-w">BUILD</span>  → weekly AI Build Nights, real code every time',
        '  <span class="t-w">SHIP</span>   → every project deployed with a live link',
        '  <span class="t-w">SHOW</span>   → every project posted, demoed, and on your portfolio', '',
        '<span class="t-d">full plan below ↓  or run</span> <span class="t-o">plan</span>'
      ];
    },
    'ls projects'() {
      complete('projects');
      return [
        '<span class="t-d">drwxr-xr-x  mayank  ~/projects</span>',
        ...S.projects.map(p => `  <span class="t-c">${esc(pad(p.id, 18))}</span><span class="t-m">${esc(p.tag)}</span>`),
        `<span class="t-d">+ ${S.claudeApps.length + S.moreApps.length} apps built with Claude · run</span> <span class="t-o">open &lt;name&gt;</span> <span class="t-d">for details</span>`
      ];
    },
    'plan --first-90-days'() {
      complete('plan');
      return [
        ...S.timeline.map(t => `<span class="t-o">[${esc(t.when.toLowerCase())}]</span> ${esc(t.h)} · ${esc(t.p)}`),
        '<span class="t-g">status: ready to execute on day one</span>'
      ];
    },
    labs() {
      return [
        '<span class="t-w">LABS</span> <span class="t-d">— pick one, switch any time</span>',
        ...S.labs.map(l => `  <span style="color:${l.color}">${esc(pad(l.id, 8))}</span>${esc(pad(l.name, 14))}${link('lab.html?id=' + l.id, 'open →', false)}`)
      ];
    },
    why() {
      return [
        '<span class="t-w">3 reasons, 10 seconds:</span>',
        '1. I already build: an AI hackathon app, a daily-posting AI agent, a game, open-source Claude skills.',
        '2. I already show: I grow an audience by explaining what I build.',
        '3. I\'ll teach both, so the club\'s work actually gets seen.'
      ];
    },
    socials() {
      return S.socials.map(s => `${esc(pad(s.id, 10))}→ ${link(s.url, s.short)}`);
    },
    contact() {
      const wa = S.socials.find(s => s.id === 'whatsapp'), li = S.socials.find(s => s.id === 'linkedin');
      return ['<span class="t-w">talk to me directly</span>', `whatsapp  → ${link(wa.url, wa.short)}`, `linkedin  → ${link(li.url, li.short)}`, '<span class="t-d">ideas for the club, questions, or want to help? message me.</span>'];
    },
    share() { share(); return ['<span class="t-g">share sheet opened.</span> <span class="t-d">one share = one more builder in the club.</span>']; },
    qr() { setTimeout(() => { location.href = 'qr.html'; }, 500); return ['<span class="t-d">opening printable QR poster…</span>']; },
    play() { setTimeout(() => { location.href = 'play/ganesha/index.html'; }, 700); return ['<span class="t-g">launching ganesha: the divine quest…</span>', '<span class="t-d">every obstacle hides a lesson.</span>']; },
    github() { return [`→ ${link(S.socials.find(s => s.id === 'github').url, 'github.com/MAYANKKONTEY')}`, `<span class="t-d">this site's source:</span> ${link(S.repo, S.repo.replace('https://', ''))}`]; },
    vote() { pledge(); return ['<span class="t-g">✓ pledge recorded on this device.</span>', 'Real voting happens through the official NIAT club election.', `Vote <span class="t-o">${esc(S.name)}</span> for ${esc(S.running)}. Let's ship.`]; },
    neofetch() {
      const art = ['  ▄▀▀▄  ▄▀▀▄  ', ' █  █▀▀█  █  ', ' █  ▀  ▀  █  ', ' ▀        ▀  ', '              ', '              ', '              ', '              '];
      const info = [
        `<span class="t-w">${esc(state.op)}@choudhary-os</span>`,
        '<span class="t-d">────────────────────────</span>',
        '<span class="t-o">os</span>       CHOUDHARY OS v2.0',
        '<span class="t-o">kernel</span>   build · ship · show',
        `<span class="t-o">projects</span> ${S.projects.length} shipped + ${S.claudeApps.length + S.moreApps.length} Claude apps`,
        `<span class="t-o">labs</span>     ${S.labs.map(l => l.id).join(' · ')}`,
        `<span class="t-o">xp</span>       ${state.xp}`,
        '<span class="t-o">uptime</span>   365-day streak in progress'
      ];
      return info.map((t, i) => `<span class="${i < 2 ? 't-p' : 't-o'}">${art[i]}</span>${t}`);
    },
    ls() { return ['<span class="t-c">manifesto.md</span>  <span class="t-c">plan.md</span>  <span class="t-p">projects/</span>  <span class="t-p">labs/</span>']; },
    'ls -a'() { return ['<span class="t-d">.</span>  <span class="t-d">..</span>  <span class="t-d">.secret</span>  <span class="t-c">manifesto.md</span>  <span class="t-c">plan.md</span>  <span class="t-p">projects/</span>  <span class="t-p">labs/</span>']; },
    'cat .secret'() { return ['<span class="t-d">nice. hidden files are where the good stuff is.</span>', 'flag: <span class="t-o">CHOUDHARY{read_the_dotfiles}</span>']; },
    'sudo make me president'() { return ['<span class="t-r">[sudo] permission denied:</span> presidents are elected, not sudo\'d.', '<span class="t-d">…but here\'s a flag for trying:</span> <span class="t-o">CHOUDHARY{democracy_has_no_root}</span>']; },
    history() { return hist.length ? hist.map((h, i) => `  ${i + 1}  ${esc(h)}`) : ['<span class="t-d">empty</span>']; },
    theme() { const on = document.body.classList.toggle('crt'); return [`<span class="t-d">CRT scanlines ${on ? 'on' : 'off'}.</span>`]; },
    matrix() { runMatrix(); return ['<span class="t-g">wake up, operator…</span>', '<span class="t-d">flag: CHOUDHARY{follow_the_orange_rabbit}</span>']; },
    date() { return [esc(new Date().toString())]; },
    pwd() { return ['/home/mayank/campaign/president']; },
    exit() { return ['<span class="t-d">there is no exit. only shipping.</span>']; }
  };
  const ALIAS = {
    manifesto: 'cat manifesto.md', 'cat manifesto': 'cat manifesto.md',
    projects: 'ls projects', 'ls ~/projects': 'ls projects',
    plan: 'plan --first-90-days', 'cat plan.md': 'plan --first-90-days',
    whatsapp: 'contact', linkedin: 'contact', 'cat contact': 'contact', 'sudo vote': 'vote', 'sudo vote --president': 'vote', 'ls -la': 'ls -a', 'ls labs': 'labs', game: 'play', 'play ganesha': 'play'
  };

  let hist = [], hi = 0;
  const labsSeen = new Set(store.get('labsSeen', []));

  async function run(raw) {
    const c = raw.trim();
    line(`<span class="prompt">${esc(state.op)}@choudhary-os:~$</span> ${esc(c)}`);
    if (!c) return;
    hist.push(c); hi = hist.length; beep(520, .03);
    const lc = c.toLowerCase().replace(/\s+/g, ' ');

    if (lc === 'clear') { [...out.querySelectorAll('.ln')].forEach(n => n.remove()); return; }
    if (lc.startsWith('echo ')) { line(esc(c.slice(5))); return; }

    if (lc.startsWith('submit')) {
      const f = c.slice(6).trim();
      if (!f) { line('usage: submit CHOUDHARY{…}'); return; }
      if (FLAGS.includes(f)) {
        if (state.flags.has(f)) { line('<span class="t-d">already captured.</span>'); return; }
        state.flags.add(f); store.set('flags', [...state.flags]); addXP(30); renderMissions();
        line(`<span class="t-g">✓ flag accepted (+30 XP) · ${state.flags.size}/3</span>`);
        toast('FLAG CAPTURED', `${state.flags.size}/3 secret flags`);
        if (state.flags.size === 3) toast('ACHIEVEMENT', 'Root Access · you found everything');
      } else line('<span class="t-r">✕ invalid flag</span> <span class="t-d">(flags are case-sensitive)</span>');
      return;
    }

    if (lc.startsWith('open ')) {
      const q = lc.slice(5).trim();
      const p = findProject(q);
      if (p) {
        complete('projects');
        const rows = [`<span class="t-w">${esc(p.name)}</span> <span class="t-d">— ${esc(p.tag)}</span>`, esc(p.blurb), `<span class="t-d">${esc(p.stack.join(' · '))}</span>`, `code → ${link(p.repo, p.repo.replace('https://', ''))}`];
        if (p.play) rows.push(`play → ${link(p.play, 'run it in your browser', false)}`);
        await type(rows); return;
      }
      const a = S.claudeApps.find(x => x.name.toLowerCase().replace(/\s+/g, '').startsWith(q.replace(/\s+/g, '')));
      if (a) { await type([`<span class="t-w">${esc(a.name)}</span> <span class="t-d">— built with Claude</span>`, esc(a.blurb), a.url ? `open → ${link(a.url, 'live demo')}` : '<span class="t-d">demo on request</span>']); return; }
      line(`<span class="t-r">no such project:</span> ${esc(q)} <span class="t-d">— try</span> <span class="t-o">ls projects</span>`); return;
    }

    if (lc === 'lab' || lc.startsWith('lab ')) {
      const k = lc.split(' ')[1];
      const l = S.labs.find(x => x.id === k);
      if (!l) { line('usage: lab ai | dev | create | hack | open | career'); return; }
      await type([
        `<span style="color:${l.color};font-weight:700">${esc(l.name.toUpperCase())} LAB</span> · ${esc(l.pitch)}`,
        `<span class="t-g">output:</span> ${esc(l.output)}`,
        `<span class="t-d">${l.missions.length} missions inside →</span> ${link('lab.html?id=' + l.id, 'open the ' + l.tag.toLowerCase() + ' lab', false)}`
      ]);
      if (!labsSeen.has(l.id)) { labsSeen.add(l.id); store.set('labsSeen', [...labsSeen]); addXP(5); }
      return;
    }

    const fn = C[lc] || C[ALIAS[lc]];
    if (fn) { await type(fn()); return; }
    line(`<span class="t-r">command not found:</span> ${esc(c)} <span class="t-d">— type</span> <span class="t-o">help</span>`);
  }

  const COMPLETIONS = [...Object.keys(C), ...Object.keys(ALIAS), 'lab ', 'open ', 'submit ', 'echo ', 'clear', ...S.labs.map(l => 'lab ' + l.id), ...S.projects.map(p => 'open ' + p.id)];
  cmd.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const v = cmd.value; cmd.value = ''; run(v); }
    else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; cmd.value = hist[hi]; } e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hi < hist.length - 1) { hi++; cmd.value = hist[hi]; } else { hi = hist.length; cmd.value = ''; } e.preventDefault(); }
    else if (e.key === 'Tab') {
      const v = cmd.value.toLowerCase();
      if (!v) return; // let Tab move focus when the input is empty
      e.preventDefault();
      const opts = [...new Set(COMPLETIONS.filter(k => k.startsWith(v)))];
      if (opts.length === 1) cmd.value = opts[0];
      else if (opts.length > 1) line(`<span class="t-d">${opts.map(esc).join('   ')}</span>`);
    }
    else if (e.key.toLowerCase() === 'l' && e.ctrlKey) { e.preventDefault(); run('clear'); }
  });
  out.addEventListener('click', e => { if (!e.target.closest('a') && !window.getSelection().toString()) cmd.focus({ preventScroll: true }); });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-c]');
    if (!t) return;
    e.preventDefault();
    const term = $('#top');
    if (term && term.getBoundingClientRect().top < -40) window.scrollTo({ top: 0, behavior: 'smooth' });
    run(t.dataset.c);
  });

  /* ---------- matrix ---------- */
  function runMatrix() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('#matrix'), x = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight; cv.style.display = 'block';
    const cols = Math.floor(cv.width / 16), y = Array(cols).fill(0), chars = '01MCアイウエオカキクケコ';
    let f = 0;
    const iv = setInterval(() => {
      x.fillStyle = 'rgba(7,6,13,.12)'; x.fillRect(0, 0, cv.width, cv.height); x.font = '14px JetBrains Mono, monospace';
      y.forEach((v, i) => { x.fillStyle = Math.random() > .92 ? '#ff7a1a' : '#8b5cf6'; x.fillText(chars[Math.floor(Math.random() * chars.length)], i * 16, v); y[i] = v > cv.height && Math.random() > .975 ? 0 : v + 16; });
      if (++f > 180) { clearInterval(iv); cv.style.display = 'none'; x.clearRect(0, 0, cv.width, cv.height); }
    }, 33);
  }

  /* ---------- boot ---------- */
  (async () => {
    const boot = [
      '<span class="t-p t-w">CHOUDHARY OS v2.0</span> <span class="t-d">— campaign build for the Advanced Tech Club</span>',
      '<span class="t-m">booting…</span>',
      'loading ai modules…………………………… <span class="ok">[ OK ]</span>',
      `mounting ~/projects (${S.projects.length})………………… <span class="ok">[ OK ]</span>`,
      'syncing build-in-public streak……… <span class="ok">[ OK ]</span>',
      'connecting creator network…………… <span class="ok">[ OK ]</span>',
      'certificates.exe………………………………… <span class="t-r">[ REMOVED ]</span>',
      '', '<span class="t-o t-w">ACCESS GRANTED.</span>', '',
      `Welcome, <span class="t-c">${esc(state.op)}</span>. Type <span class="t-o">help</span> or tap a button below.`
    ];
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const b of boot) { line(b); if (!fast) await wait(120); }
    if (window.matchMedia('(min-width:1000px) and (pointer:fine)').matches) cmd.focus({ preventScroll: true });
  })();

  window.KOS.pledge = pledge;
  renderMissions();
})();
