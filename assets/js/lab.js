/* Lab page: lab.html?id=<lab> */
(() => {
  'use strict';
  const { S, $, store, state, addXP, toast } = window.KOS;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const id = new URLSearchParams(location.search).get('id');
  const lab = S.labs.find(l => l.id === id) || S.labs[0];
  if (id !== lab.id) history.replaceState(null, '', 'lab.html?id=' + lab.id);

  document.title = `${lab.name} Lab · Mayank Choudhary for President`;
  document.documentElement.style.setProperty('--lab', lab.color);

  const navHtml = S.labs.map(l => `<a href="lab.html?id=${l.id}"${l.id === lab.id ? ' class="on" aria-current="page"' : ''}>${esc(l.name)}</a>`).join('');
  $('#labNav').innerHTML = navHtml;
  $('#mnav').innerHTML = '<a href="index.html">← Home</a>' + navHtml;

  $('#crumb').textContent = lab.id;
  const tag = $('#labTag'); tag.textContent = lab.tag + ' LAB'; tag.style.color = lab.color;
  $('#labName').textContent = lab.name;
  $('#labPitch').textContent = lab.pitch;
  $('#starter').textContent = lab.starter;
  $('#labOut').textContent = lab.output;
  $('#labTools').innerHTML = lab.tools.map(t => `<span class="pill">${esc(t)}</span>`).join('');
  $('#totalCount').textContent = lab.missions.length;

  const done = new Set(state.labs[lab.id] || []);
  function save() { state.labs[lab.id] = [...done]; store.set('labs', state.labs); }
  function progress() {
    $('#doneCount').textContent = done.size;
    $('#progFill').style.width = (done.size / lab.missions.length * 100) + '%';
  }

  $('#missionList').innerHTML = lab.missions.map((m, i) => `
    <label class="lm${done.has(i) ? ' done' : ''}" for="m${i}">
      <input type="checkbox" id="m${i}" data-i="${i}"${done.has(i) ? ' checked' : ''}>
      <span><span class="mt">${esc(m.t)}</span><span class="md" style="display:block">${esc(m.d)}</span></span>
      <span class="mx">+${m.xp} XP</span>
    </label>`).join('');

  $('#missionList').addEventListener('change', e => {
    const cb = e.target.closest('input[type=checkbox]'); if (!cb) return;
    const i = +cb.dataset.i, m = lab.missions[i];
    cb.closest('.lm').classList.toggle('done', cb.checked);
    if (cb.checked) { done.add(i); addXP(m.xp); toast('MISSION COMPLETE', `${m.t} · +${m.xp} XP`); }
    else { done.delete(i); addXP(-m.xp); }
    save(); progress();
    if (cb.checked && done.size === lab.missions.length) toast('LAB CLEARED', `${lab.name} · you're ready for Demo Day`);
  });

  $('#others').innerHTML = S.labs.filter(l => l.id !== lab.id).map(l => {
    const n = (state.labs[l.id] || []).length;
    return `<a class="lab" href="lab.html?id=${l.id}"><div class="t" style="color:${l.color}">${esc(l.tag)}</div><div class="n">${esc(l.name)}</div><div class="s">${n}/${l.missions.length} done →</div></a>`;
  }).join('');

  progress();
})();
