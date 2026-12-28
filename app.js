'use strict';
const $app = document.getElementById('app');

/* ---------- yardımcılar ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const svg = s => { const d = document.createElement('div'); d.innerHTML = s; return d.firstElementChild; };
function show(...kids) { $app.replaceChildren(...kids.flat().filter(Boolean)); }
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('agac:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('agac:' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('agac:' + k); } catch {} },
};
const uuid = () => crypto.randomUUID ? crypto.randomUUID() :
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const ERR = {
  YETKI_YOK: 'Bu yönetim linki geçerli değil. Linki eksiksiz kopyaladığından emin ol.',
  ISIM_GECERSIZ: 'İsim boş veya çok uzun.', SORU_SAYISI: 'En az 3, en fazla 15 soru olabilir.',
  SORU_GECERSIZ: 'Sorulardan biri boş veya çok uzun.', SIK_GECERSIZ: 'Şıkları kontrol et: boş veya birbirinin aynısı olamaz.',
  AGAC_YOK: 'Bu ağaç bulunamadı. Silinmiş olabilir.', ZATEN_COZDU: 'Bu testi daha önce çözmüşsün.',
  AGAC_DOLU: 'Bu ağaçta yer kalmadı.', EKSIK_CEVAP: 'Cevaplanmamış soru var.', YOGUNLUK: 'Şu an çok fazla ağaç kuruluyor. Biraz sonra tekrar dene.',
};
async function rpc(fn, args) {
  let r;
  try {
    r = await fetch(`${CFG.url}/rest/v1/rpc/agac_${fn}`, { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  } catch { throw new Error('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'); }
  const t = await r.text();
  if (!r.ok) { let m = ''; try { m = JSON.parse(t).message; } catch {} const e = new Error(ERR[m] || 'Bir şeyler ters gitti. Tekrar dene.'); e.code = m; throw e; }
  return t ? JSON.parse(t) : null;
}
function genitive(name) {
  const m = name.toLocaleLowerCase('tr').match(/[aeıioöuü]/g), last = m ? m[m.length - 1] : 'i';
  const v = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[last];
  return `${name}'${/[aeıioöuü]$/i.test(name.toLocaleLowerCase('tr')) ? 'n' : ''}${v}n`;
}
const pct = (e, t) => Math.round(e.right / t * 100);
const base = () => location.href.split('#')[0];
async function share(url, text, btn) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ url, text }); } catch {} return; }
  copy(url, btn);
}
async function copy(url, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(url); btn.textContent = 'Kopyalandı'; setTimeout(() => btn.textContent = old, 1800); }
  catch { prompt('Linki kopyala:', url); }
}
const errBox = m => h('p', { class: 'err', role: 'alert' }, m);

/* ---------- süsler (48x56) ---------- */
const HOOK = '<path d="M24 0v8" stroke="#1d3a30" stroke-width="1.6"/>';
const ORN = {
  nar: ['Nar', '<path d="M18 14l1-7 5 4 5-4 1 7z" fill="#8c1a2d"/><circle cx="24" cy="32" r="19" fill="#c22f45"/><path d="M12 32c0-9 8-13 14-11 7 2 10 8 9 14s-7 11-13 9-10-6-10-12z" fill="#fbe3b8"/><g fill="#a01c35"><circle cx="19" cy="28" r="3.4"/><circle cx="27" cy="27" r="3.4"/><circle cx="17" cy="35" r="3.2"/><circle cx="24" cy="34" r="3.4"/><circle cx="31" cy="33" r="3.2"/><circle cx="26" cy="40" r="3"/></g>'],
  mandalina: ['Mandalina', '<circle cx="24" cy="33" r="19" fill="#e9731c"/><path d="M10 27c3-7 9-10 14-10" stroke="#f9a85c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 15c4-8 12-8 16-5-3 6-10 8-16 5z" fill="#2f7d4f"/><path d="M24 15c-4-5-9-5-12-3 2 4 7 6 12 3z" fill="#1f6b4f"/><g fill="#c4570c"><circle cx="30" cy="38" r="1.3"/><circle cx="22" cy="42" r="1.3"/><circle cx="34" cy="31" r="1.3"/><circle cx="17" cy="35" r="1.3"/></g>'],
  cay: ['Çay', '<ellipse cx="24" cy="49" rx="19" ry="5" fill="#fff"/><ellipse cx="24" cy="48" rx="13" ry="3" fill="#c22f45"/><path d="M13 8h22c1 9-5 12-5 19 0 6 5 8 4 14-1 5-5 7-10 7s-9-2-10-7c-1-6 4-8 4-14 0-7-6-10-5-19z" fill="#fdf3e0"/><path d="M14.500 14h19c-1 5-5 8-5 13 0 6 4.500 8 3.500 14-1 3.500-4 5-8 5s-7-1.500-8-5c-1-6 3.500-8 3.500-14 0-5-4-8-5-13z" fill="#a8320f"/><path d="M19 17c1 4 3 6 3 10" stroke="#e07a3c" stroke-width="2.500" fill="none" stroke-linecap="round"/>'],
  simit: ['Simit', '<circle cx="24" cy="31" r="15" fill="none" stroke="#8a4a16" stroke-width="13"/><circle cx="24" cy="31" r="15" fill="none" stroke="#c47a2c" stroke-width="9.500"/><g fill="#fff0c9"><ellipse cx="24" cy="15" rx="2.200" ry="1.300"/><ellipse cx="34" cy="20" rx="2.200" ry="1.300" transform="rotate(50 34 20)"/><ellipse cx="39" cy="30" rx="1.300" ry="2.200"/><ellipse cx="35" cy="41" rx="2.200" ry="1.300" transform="rotate(-40 35 41)"/><ellipse cx="25" cy="46" rx="2.200" ry="1.300"/><ellipse cx="13" cy="41" rx="2.200" ry="1.300" transform="rotate(40 13 41)"/><ellipse cx="9" cy="31" rx="1.300" ry="2.200"/><ellipse cx="14" cy="20" rx="2.200" ry="1.300" transform="rotate(-50 14 20)"/></g>'],
  kestane: ['Kestane', '<path d="M24 9c3 6 20 10 20 25 0 10-9 17-20 17S4 44 4 34C4 19 21 15 24 9z" fill="#6b3216"/><path d="M6 39c5-5 31-5 36 0-3 8-10 12-18 12S9 47 6 39z" fill="#dcb37c"/><path d="M14 28c1-4 4-7 7-8" stroke="#b06a3b" stroke-width="3.500" fill="none" stroke-linecap="round"/>'],
  kedi: ['Kedi', '<path d="M7 11l11 7h12l11-7v23c0 10-8 17-17 17S7 44 7 34z" fill="#3b3a44"/><path d="M10 17l6 4-6 5zM38 17l-6 4 6 5z" fill="#e79aa0"/><ellipse cx="17" cy="32" rx="4" ry="4.500" fill="#f6d64a"/><ellipse cx="31" cy="32" rx="4" ry="4.500" fill="#f6d64a"/><path d="M17 28.500v7M31 28.500v7" stroke="#1b1a20" stroke-width="2.400"/><path d="M22 39h4l-2 2.500z" fill="#e79aa0"/><path d="M24 41.500c-1 3-4 3-5 1.500M24 41.500c1 3 4 3 5 1.500" stroke="#f3e9dc" stroke-width="1.500" fill="none"/>'],
  kure: ['Kar küresi', '<circle cx="24" cy="28" r="20" fill="#bfe0e6"/><path d="M6 36a20 20 0 0 0 36 0c-9-5-27-5-36 0z" fill="#fff"/><path d="M24 15l7 10h-3l5 9H15l5-9h-3z" fill="#1f6b4f"/><g fill="#fff"><circle cx="13" cy="22" r="1.800"/><circle cx="35" cy="20" r="1.800"/><circle cx="17" cy="14" r="1.500"/><circle cx="37" cy="29" r="1.500"/><circle cx="11" cy="30" r="1.500"/></g><path d="M10 44h28l3 9H7z" fill="#c22f45"/>'],
  tombala: ['Tombala', '<circle cx="24" cy="31" r="21" fill="#d9992b"/><circle cx="24" cy="31" r="17" fill="#fff6e3"/><circle cx="24" cy="31" r="14.500" fill="none" stroke="#c22f45" stroke-width="1.500"/><text x="24" y="38" text-anchor="middle" font-size="19" font-weight="800" fill="#c22f45">27</text>'],
};
const ornG = k => HOOK + (ORN[k] || ORN.nar)[1];
const ornSvg = k => svg(`<svg viewBox="0 0 48 56" aria-hidden="true">${ornG(k)}</svg>`);

/* ---------- ağaç ---------- */
const ROWS = [1, 2, 3, 4];
const BULB = ['#ffd35c', '#ff8a5c', '#fff3cf', '#f2607a'];
function layout(n) { const rows = []; let i = 0; while (i < n || rows.length < 4) { const c = ROWS[rows.length] || 4; rows.push(Math.max(0, Math.min(c, n - i))); i += c; } return rows; }
function tier(w, y, H) {
  // kavisli yanlar + dilimli etek
  const x0 = 210 - w / 2, n = Math.max(4, Math.round(w / 52)), s = w / n, by = y + H;
  let d = `M210 ${y}C${210 + w * .14} ${y + H * .45} ${210 + w * .36} ${y + H * .72} ${210 + w / 2} ${by}`;
  const pts = [];
  for (let i = 0; i < n; i++) { const xa = 210 + w / 2 - i * s, xb = xa - s; d += `Q${(xa + xb) / 2} ${by + 26} ${xb} ${by}`; pts.push([(xa + xb) / 2, by + 13]); }
  d += `C${210 - w * .36} ${y + H * .72} ${210 - w * .14} ${y + H * .45} 210 ${y}Z`;
  return { d, pts, x0 };
}
function treeSvg(t, mine) {
  const rows = layout(t.entries.length), STEP = 112, H = 150, top = 58;
  const width = i => [220, 306, 374, 414][Math.min(i, 3)];
  const bottom = top + (rows.length - 1) * STEP + H, total = bottom + 118;
  let g = '';
  // zemin: kilim, saksı, gövde
  g += `<ellipse cx="210" cy="${bottom + 88}" rx="206" ry="24" fill="#8c1a2d"/><ellipse cx="210" cy="${bottom + 86}" rx="184" ry="18" fill="none" stroke="#f3c98b" stroke-width="3" stroke-dasharray="9 7"/>`;
  g += `<path d="M194 ${bottom}h32v52h-32z" fill="#7a4426"/><path d="M162 ${bottom + 40}h96l-11 50h-74z" fill="#fff6e3"/><path d="M165.500 ${bottom + 56}h89l-3 13h-83z" fill="#c22f45"/>`;
  for (let i = rows.length - 1; i >= 0; i--) {
    const y = top + i * STEP, p = tier(width(i), i ? y - 12 : y, i ? H + 12 : H);
    g += `<path d="${p.d}" transform="translate(0 7)" fill="#0f4532"/><path d="${p.d}" fill="${i % 2 ? '#257857' : '#1f6b4f'}"/>`;
    p.pts.forEach(([x, by], j) => g += `<circle cx="${x}" cy="${by}" r="4.600" fill="${BULB[(i + j) % 4]}"/>`);
  }
  g += `<path d="M210 8l11 22 24 3-17 17 4 24-22-11-22 11 4-24-17-17 24-3z" fill="#ffd35c" stroke="#d9992b" stroke-width="3" stroke-linejoin="round"/>`;
  let k = 0;
  rows.forEach((c, i) => {
    const gap = c === 4 ? 97 : 92, oy = top + i * STEP + (i ? 60 : 58);
    for (let j = 0; j < c; j++, k++) {
      const e = t.entries[k], x = 210 + (j - (c - 1) / 2) * gap;
      let nm = [...e.name]; nm = nm.length > 10 ? nm.slice(0, 9).join('') + '…' : e.name;
      const tw = Math.min(94, Math.max(46, [...nm].length * 8.400 + 16)), p = '%' + pct(e, t.total);
      g += `<g transform="translate(${x} ${oy})"><g class="${e.id === mine ? 'mine' : ''}"><g transform="translate(-24 0)">${ornG(e.ornament)}</g>` +
        `<rect x="${-tw / 2}" y="54" width="${tw}" height="21" rx="5" fill="${e.id === mine ? '#ffd35c' : '#fff6e3'}"/><text y="69.500" text-anchor="middle" font-size="14" font-weight="700" fill="#1d3a30">${esc(nm)}</text>` +
        `<rect x="8" y="-3" width="${p.length * 8 + 12}" height="19" rx="5" fill="#1d3a30"/><text x="${8 + (p.length * 8 + 12) / 2}" y="11" text-anchor="middle" font-size="13" font-weight="800" fill="#ffe9a8">${p}</text></g></g>`;
    }
  });
  return svg(`<svg class="tree" viewBox="0 0 420 ${total}" role="img" aria-label="Yılbaşı ağacı, ${t.entries.length} süs">${g}</svg>`);
}
/* ışık dizisi: her cevapta bir ampul yanar */
function lights(n, done, cur) {
  let g = `<path d="M0 6`; const s = 400 / n;
  for (let i = 0; i < n; i++) g += `Q${i * s + s / 2} 26 ${(i + 1) * s} 6`;
  g += '" fill="none" stroke="#1d3a30" stroke-width="2"/>';
  for (let i = 0; i < n; i++) { const x = i * s + s / 2, on = done(i);
    g += `<rect x="${x - 3.500}" y="14" width="7" height="6" fill="#1d3a30"/>${on ? `<circle cx="${x}" cy="27" r="13" fill="#fff0b0" opacity=".7"/>` : ''}<ellipse cx="${x}" cy="27" rx="6.500" ry="8.500" fill="${on ? BULB[[0, 3, 1][i % 3]] : '#c9b48c'}" stroke="${i === cur ? '#1d3a30' : 'none'}" stroke-width="2.500"/>`; }
  return svg(`<svg class="lights" viewBox="0 0 400 42" role="img" aria-label="Soru ${cur + 1} / ${n}">${g}</svg>`);
}

/* ---------- ekranlar ---------- */
let timer = 0, view = 0;

function home() {
  document.title = 'Yılbaşı Ağacı Testi';
  const demo = { total: 10, entries: ['nar', 'kedi', 'cay', 'simit', 'kure', 'mandalina'].map((o, i) => ({ id: i, name: ORN[o][0], ornament: o, right: [9, 8, 7, 6, 4, 3][i], pending: 0 })) };
  const mine = store.get('mine') || [];
  show(h('div', { class: 'stack' },
    h('div', { class: 'center' }, h('h1', {}, 'Seni en iyi kim tanıyor?'), h('p', { class: 'lead' }, 'Sorularını yaz, linki arkadaşlarına at. Çözen herkes ağacına bir süs asar, en çok bilen en üstte durur.')),
    treeSvg(demo), h('a', { class: 'btn', href: '#/olustur' }, 'Ağacımı kur'),
    mine.length > 0 && h('div', { class: 'paper' }, h('h2', {}, 'Senin ağaçların'), h('ul', { class: 'rank' }, mine.map(m => h('li', { style: 'grid-template-columns:1fr auto' }, h('a', { href: `#/a/${m.code}`, style: 'color:inherit' }, `${genitive(m.owner)} ağacı`), h('a', { href: `#/yonet/${m.code}/${m.token}`, style: 'color:inherit' }, 'Yönet')))))));
}

async function treeView(code, v) {
  const t = await rpc('tree', { p_code: code });
  if (v !== view) return;
  if (!t) throw new Error(ERR.AGAC_YOK);
  document.title = `${genitive(t.owner)} ağacı`;
  const me = store.get('entry:' + code), my = t.entries.findIndex(e => e.id === me), mine = (store.get('mine') || []).find(m => m.code === code);
  const e = t.entries[my], n = t.entries.length;
  let sub = n ? `${n} kişi çözdü, en iyi tanıyan en üstte.` : 'Ağaç henüz boş. İlk süsü sen as.';
  const shareBtn = h('button', { class: 'btn' + (mine || e ? '' : ' alt'), onclick: ev => share(`${base()}#/a/${code}`, `${t.owner} hakkında ne biliyorsun? Testi çöz, süsünü ağaca as.`, ev.currentTarget) }, 'Linki paylaş');
  show(h('div', { class: 'stack' },
    h('div', { class: 'center' }, h('h1', {}, `${genitive(t.owner)} ağacı`),
      e ? h('p', { class: 'lead' }, h('b', {}, `${t.total} soruda ${e.right} doğru, ${my + 1}. sıradasın.`), e.pending > 0 && h('span', {}, h('br'), `${e.pending} yazılı cevabın onay bekliyor. Onaylanırsa süsün yukarı çıkar.`)) : h('p', { class: 'lead' }, sub)),
    treeSvg(t, me),
    mine ? h('a', { class: 'btn', href: `#/yonet/${code}/${mine.token}` }, 'Cevapları onayla') : !e && h('a', { class: 'btn', href: `#/coz/${code}` }, 'Testi çöz'),
    mine ? shareBtn : e && h('a', { class: 'btn', href: '#/olustur' }, 'Kendi ağacımı kur'),
    !mine && e && (shareBtn.className = 'btn alt', shareBtn),
    n > 0 && h('div', { class: 'paper' }, h('h2', {}, 'Sıralama'), h('ol', { class: 'rank' }, t.entries.map((x, i) =>
      h('li', {}, h('span', { class: 'num' }, i + 1), ornSvg(x.ornament), h('div', {}, h('b', {}, x.name + (x.id === me ? ' (sen)' : '')), x.pending > 0 && h('span', { class: 'hint' }, `${x.pending} cevap onay bekliyor`)), h('span', { class: 'num' }, '%' + pct(x, t.total)))))),
    !mine && !e && h('div', { class: 'center' }, h('a', { class: 'link', href: '#/olustur' }, 'Kendi ağacımı kur'))));
  // yalnızca veri değişince yeniden çiz
  const sig = JSON.stringify(t);
  const poll = async () => {
    if (v !== view) return;
    if (!document.hidden) try { const x = await rpc('tree', { p_code: code }); if (v === view && x && JSON.stringify(x) !== sig) { const y = scrollY; await treeView(code, v); scrollTo(0, y); return; } } catch {}
    if (v === view) timer = setTimeout(poll, 20000);
  };
  timer = setTimeout(poll, 20000);
}

async function quizView(code, v) {
  if (store.get('entry:' + code)) { location.replace('#/a/' + code); return; }
  const z = await rpc('quiz', { p_code: code });
  if (v !== view) return;
  if (!z) throw new Error(ERR.AGAC_YOK);
  document.title = `${z.owner} testi`;
  const s = { name: '', orn: 'nar', a: {}, i: -1 }, Q = z.questions;
  const filled = i => { const x = s.a[Q[i].id]; return typeof x === 'number' || !!(x && x.trim()); };
  function start(err) {
    const inp = h('input', { type: 'text', id: 'ad', maxlength: 24, autocomplete: 'given-name', value: s.name });
    const orns = h('div', { class: 'orns', role: 'group', 'aria-label': 'Süs seç' }, Object.entries(ORN).map(([k, o]) =>
      h('button', { type: 'button', 'aria-pressed': String(k === s.orn), onclick: ev => { s.orn = k; [...orns.children].forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); } }, ornSvg(k), o[0])));
    show(h('form', { class: 'stack', onsubmit: ev => { ev.preventDefault(); s.name = inp.value.trim(); if (!s.name) return start('Önce adını yaz.'); s.i = 0; ask(); } },
      h('div', { class: 'center' }, h('h1', {}, `${genitive(z.owner)} testi`), h('p', { class: 'lead' }, `${Q.length} soru var. Bitince süsün ağaca asılır.`)),
      h('div', { class: 'paper stack' }, h('div', {}, h('label', { for: 'ad' }, 'Adın'), inp, h('p', { class: 'hint', style: 'margin-top:6px' }, 'Ağaçta herkes bu adı görür.')), h('div', {}, h('span', { class: 'lab' }, 'Süsün'), orns)),
      err && errBox(err), h('button', { class: 'btn' }, 'Başla')));
    if (err) inp.focus();
  }
  function ask(err) {
    const q = Q[s.i], last = s.i === Q.length - 1;
    const next = () => { if (!filled(s.i)) return ask('Devam etmek için cevap ver.'); if (last) send(); else { s.i++; ask(); } };
    const head = h('h2', { tabindex: -1, style: 'outline:none' }, q.body);
    let body;
    const go = h('button', { class: 'btn', type: 'button', onclick: next }, last ? 'Süsümü as' : 'İleri');
    if (q.kind === 'yazili') {
      const ta = h('textarea', { maxlength: 200, 'aria-label': 'Cevabın', placeholder: 'Cevabını yaz', value: s.a[q.id] || '', oninput: ev => s.a[q.id] = ev.target.value });
      body = h('div', { style: 'margin-top:16px' }, ta, h('p', { class: 'hint', style: 'margin-top:6px' }, `Bu cevabı ${z.owner} okuyup onaylayacak.`));
    } else {
      let busy = false;
      body = h('div', { class: 'opts' }, q.options.map((o, i) => h('button', { type: 'button', class: 'opt', 'aria-pressed': String(s.a[q.id] === i), onclick: ev => {
        if (busy) return; s.a[q.id] = i; [...body.children].forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget)));
        if (!last) { busy = true; setTimeout(() => { if (v === view) { s.i++; ask(); } }, 260); } } }, o)));
    }
    show(lights(Q.length, filled, s.i), h('div', { class: 'paper' }, h('p', { class: 'hint' }, `Soru ${s.i + 1} / ${Q.length}`), head, body), err && h('div', { style: 'margin-top:14px' }, errBox(err)),
      h('div', { class: 'nav' }, h('button', { class: 'btn alt', type: 'button', onclick: () => { s.i--; s.i < 0 ? start() : ask(); } }, 'Geri'), go));
    scrollTo(0, 0); head.focus({ preventScroll: true });
    async function send() {
      const miss = Q.findIndex((_, i) => !filled(i)); if (miss >= 0) { s.i = miss; return ask('Bu soru boş kalmış.'); }
      go.disabled = true; go.textContent = 'Asılıyor…';
      let cid = store.get('cid'); if (!cid) store.set('cid', cid = uuid());
      try { const r = await rpc('submit', { p_code: code, p_name: s.name, p_ornament: s.orn, p_client: cid, p_answers: s.a }); store.set('entry:' + code, r.id); location.hash = '#/a/' + code; }
      catch (e) { if (v === view) ask(e.message); }
    }
  }
  start();
}

const IDEAS = ['En sevdiğim yemek ne?', 'Sabah uyanınca ilk ne yaparım?', 'Beni en çok ne sinir eder?', 'Bir günlüğüne ışınlansam nereye giderim?', 'Piyango çıksa ilk ne alırım?', 'Kahvemi nasıl içerim?', 'Buluşmaya genelde nasıl gelirim?', 'En büyük korkum ne?', 'Tatil anlayışım ne?', 'Gizli yeteneğim ne?', 'En çok kullandığım laf ne?', 'Beni tek kelimeyle anlat.', 'Birlikte en komik anımız ne?'];
function createView() {
  document.title = 'Ağacını kur';
  const blank = () => ({ kind: 'secmeli', body: '', options: ['', '', '', ''], correct: 0 });
  const d = store.get('draft') || { owner: '', q: Array.from({ length: 10 }, blank) };
  let i = -1; const v = view;
  const save = () => store.set('draft', d);
  const problem = q => { if (!q.body.trim()) return 'Soruyu yaz.'; if (q.kind === 'yazili') return ''; const o = q.options.map(x => x.trim()); if (!o[q.correct]) return 'Doğru cevabın şıkkı boş.'; const f = o.filter(Boolean); if (f.length < 2) return 'En az 2 şık yaz.'; if (new Set(f).size < f.length) return 'İki şık birbirinin aynısı.'; return ''; };
  function first(err) {
    const inp = h('input', { type: 'text', id: 'ow', maxlength: 30, value: d.owner, oninput: ev => { d.owner = ev.target.value; save(); } });
    show(h('form', { class: 'stack', onsubmit: ev => { ev.preventDefault(); if (!d.owner.trim()) return first('Önce adını yaz.'); i = 0; edit(); } },
      h('div', { class: 'center' }, h('h1', {}, 'Ağacını kur'), h('p', { class: 'lead' }, 'Adını yaz, sorularını hazırla, linki paylaş.')),
      h('div', { class: 'paper' }, h('label', { for: 'ow' }, 'Ağaçta görünecek adın'), inp), err && errBox(err), h('button', { class: 'btn' }, 'Sorulara geç')));
    if (err) inp.focus();
  }
  function edit(err) {
    const q = d.q[i], last = i === d.q.length - 1;
    const body = h('input', { type: 'text', id: 'qb', maxlength: 160, value: q.body, oninput: ev => { q.body = ev.target.value; save(); } });
    const used = new Set(d.q.map(x => x.body)), ideas = IDEAS.filter(x => !used.has(x)).slice(0, 4);
    const kind = (k, t) => h('button', { type: 'button', 'aria-pressed': String(q.kind === k), onclick: () => { q.kind = k; save(); edit(); } }, t);
    const next = () => { const p = problem(q); if (p) return edit(p); if (last) return finish(); i++; edit(); };
    show(lights(d.q.length, k => !problem(d.q[k]), i), h('div', { class: 'paper stack' },
      h('div', {}, h('label', { for: 'qb' }, `Soru ${i + 1} / ${d.q.length}`), body, !q.body && h('div', { class: 'ideas' }, ideas.map(t => h('button', { type: 'button', onclick: () => { q.body = t; save(); edit(); } }, t)))),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Cevap türü' }, kind('secmeli', 'Şıklı'), kind('yazili', 'Yazılı')),
      q.kind === 'yazili' ? h('p', { class: 'hint' }, 'Arkadaşın cevabı kendi yazar. Doğru olup olmadığına yönetim sayfanda sen karar verirsin.') :
        h('div', {}, h('p', { class: 'hint' }, 'Doğru cevabı soldan işaretle. Şıklar testte karışık sırada çıkar.'), q.options.map((o, k) => h('div', { class: 'choice' },
          h('input', { type: 'radio', name: 'dogru', 'aria-label': `${k + 1}. şık doğru`, checked: q.correct === k, onchange: () => { q.correct = k; save(); } }),
          h('input', { type: 'text', maxlength: 80, 'aria-label': `${k + 1}. şık`, placeholder: `${k + 1}. şık`, value: o, oninput: ev => { q.options[k] = ev.target.value; save(); } })))),
      ), err && h('div', { style: 'margin-top:14px' }, errBox(err)),
      h('div', { class: 'nav' }, h('button', { class: 'btn alt', type: 'button', onclick: () => { i--; i < 0 ? first() : edit(); } }, 'Geri'), h('button', { class: 'btn', type: 'button', id: 'go', onclick: next }, last ? 'Ağacı kur' : 'İleri')),
      h('div', { class: 'center' }, d.q.length > 3 && h('button', { class: 'link', type: 'button', onclick: () => { d.q.splice(i, 1); i = Math.min(i, d.q.length - 1); save(); edit(); } }, 'Bu soruyu çıkar'),
        last && d.q.length < 15 && h('button', { class: 'link', type: 'button', onclick: () => { d.q.push(blank()); i++; save(); edit(); } }, 'Soru ekle')));
    scrollTo(0, 0);
  }
  async function finish() {
    const bad = d.q.findIndex(problem); if (bad >= 0) { i = bad; return edit(problem(d.q[bad])); }
    const go = document.getElementById('go'); go.disabled = true; go.textContent = 'Kuruluyor…';
    const qs = d.q.map(q => { if (q.kind === 'yazili') return { kind: q.kind, body: q.body }; const right = q.options[q.correct].trim(), o = q.options.map(x => x.trim()).filter(Boolean); return { kind: q.kind, body: q.body, options: o, correct: o.indexOf(right) }; });
    try {
      const r = await rpc('create', { p_owner: d.owner, p_questions: qs });
      store.set('mine', [...(store.get('mine') || []), { ...r, owner: d.owner.trim() }]); store.del('draft');
      location.hash = `#/yonet/${r.code}/${r.token}`;
    } catch (e) { if (v === view) edit(e.message); }
  }
  first();
}

async function adminView(code, token, v) {
  const t = await rpc('admin', { p_code: code, p_token: token });
  if (v !== view) return;
  const mine = store.get('mine') || []; if (!mine.some(m => m.code === code)) store.set('mine', [...mine, { code, token, owner: t.owner }]);
  document.title = `${genitive(t.owner)} ağacı, yönetim`;
  const who = Object.fromEntries(t.entries.map(e => [e.id, e])), again = async () => { const y = scrollY; await adminView(code, token, v); scrollTo(0, y); };
  const msg = h('div', { 'aria-live': 'polite' });
  const act = async (fn, args) => { try { await rpc(fn, { p_code: code, p_token: token, ...args }); if (v === view) await again(); } catch (e) { msg.replaceChildren(errBox(e.message)); msg.scrollIntoView({ block: 'center' }); } };
  const Qs = Object.fromEntries(t.questions.map(q => [q.id, q]));
  const card = a => h('div', { class: 'rev' }, h('p', { class: 'hint' }, `${who[a.entry].name}, "${Qs[a.question].body}"`), h('q', {}, a.body),
    h('div', { class: 'yn' }, h('button', { class: 'y', 'aria-pressed': String(a.ok === true), onclick: () => act('review', { p_entry: a.entry, p_question: a.question, p_ok: true }) }, '✓ Doğru'), h('button', { class: 'n', 'aria-pressed': String(a.ok === false), onclick: () => act('review', { p_entry: a.entry, p_question: a.question, p_ok: false }) }, '✗ Yanlış')));
  const written = t.answers.filter(a => a.body != null), wait = written.filter(a => a.ok == null), done = written.filter(a => a.ok != null);
  const link = `${base()}#/a/${code}`, secret = `${base()}#/yonet/${code}/${token}`;
  show(h('div', { class: 'stack' },
    h('div', { class: 'center' }, h('h1', {}, `${genitive(t.owner)} ağacı`), h('p', { class: 'lead' }, 'Yönetim sayfası. Bunu yalnızca sen görmelisin.')),
    h('button', { class: 'btn', onclick: ev => share(link, `${t.owner} hakkında ne biliyorsun? Testi çöz, süsünü ağaca as.`, ev.currentTarget) }, 'Test linkini paylaş'),
    h('a', { class: 'btn alt', href: `#/a/${code}` }, 'Ağacı gör'), msg,
    h('div', { class: 'paper' }, h('h2', {}, wait.length ? `${wait.length} cevap seni bekliyor` : 'Bekleyen cevap yok'),
      wait.length ? wait.map(card) : h('p', { class: 'hint', style: 'margin-top:6px' }, 'Yazılı sorulara gelen cevaplar burada çıkar.'),
      done.length > 0 && h('details', {}, h('summary', {}, `Karar verdiklerin (${done.length})`), done.map(card))),
    t.entries.length > 0 && h('div', { class: 'paper' }, h('h2', {}, 'Çözenler'), t.entries.map(e => h('details', {}, h('summary', {}, `${e.name}, %${pct(e, t.total)}`),
      t.answers.filter(a => a.entry === e.id).sort((a, b) => t.questions.indexOf(Qs[a.question]) - t.questions.indexOf(Qs[b.question])).map(a => { const q = Qs[a.question]; return h('p', { style: 'margin:0 0 10px' }, h('span', { class: 'hint' }, q.body), h('br'), `${a.ok == null ? '…' : a.ok ? '✓' : '✗'} ${a.body ?? q.options[a.choice] ?? ''}`); }),
      h('button', { class: 'link', onclick: () => confirm(`${e.name} ağaçtan silinsin mi? Geri alınamaz.`) && act('delete_entry', { p_entry: e.id }) }, 'Ağaçtan sil')))),
    h('div', { class: 'paper stack' }, h('h2', {}, 'Yönetim linkini sakla'), h('p', {}, 'Bu sayfaya başka telefondan veya tarayıcıdan ancak bu linkle girebilirsin. Kaybedersen geri getirilemez, kimseyle paylaşma.'),
      h('button', { class: 'btn alt', onclick: ev => copy(secret, ev.currentTarget) }, 'Yönetim linkini kopyala')),
    h('div', { class: 'center' }, h('button', { class: 'link', onclick: async () => { if (!confirm('Ağaç, sorular ve tüm cevaplar silinsin mi? Geri alınamaz.')) return;
      try { await rpc('delete_tree', { p_code: code, p_token: token }); store.set('mine', (store.get('mine') || []).filter(m => m.code !== code)); location.hash = '#/'; } catch (e) { msg.replaceChildren(errBox(e.message)); } } }, 'Ağacı tamamen sil'))));
}

async function route() {
  clearTimeout(timer); const v = ++view, [, p, a, b] = location.hash.split('/');
  scrollTo(0, 0);
  try {
    if (p === 'a' && a) await treeView(a, v); else if (p === 'coz' && a) await quizView(a, v);
    else if (p === 'yonet' && b) await adminView(a, b, v); else if (p === 'olustur') createView(); else home();
  } catch (e) { if (v === view) show(h('div', { class: 'stack' }, h('h1', {}, 'Olmadı'), errBox(e.message), h('button', { class: 'btn', onclick: route }, 'Tekrar dene'), h('a', { class: 'btn alt', href: '#/' }, 'Başa dön'))); }
}
addEventListener('hashchange', route); route();
