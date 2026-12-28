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

/* ---------- süsler (48x56), çizgi film ---------- */
const INK = '#14213d', LN = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const HOOK = `<path d="M24 0v9" stroke="${INK}" stroke-width="2.4"/>`;
const face = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-7" cy="0" rx="3" ry="3.9" fill="${INK}"/><ellipse cx="7" cy="0" rx="3" ry="3.9" fill="${INK}"/><circle cx="-6" cy="-1.500" r="1.200" fill="#fff"/><circle cx="8" cy="-1.500" r="1.200" fill="#fff"/><path d="M-4 4.500q4 6.500 8 0z" fill="#8c1a2d" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><ellipse cx="-12" cy="5" rx="2.800" ry="1.800" fill="#ff7d92" opacity=".75"/><ellipse cx="12" cy="5" rx="2.800" ry="1.800" fill="#ff7d92" opacity=".75"/></g>`;
const shine = '<path d="M11 27q2-7 8-9" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>';
const ORN = {
  nar: ['Nar', `<path d="M16 17l-1-10 6 4 3-5 3 5 6-4-1 10z" fill="#d42a3f" ${LN}/><circle cx="24" cy="33" r="19" fill="#f0415a" ${LN}/>${shine}${face(24, 33)}`],
  mandalina: ['Mandalina', `<circle cx="24" cy="34" r="19" fill="#ff962e" ${LN}/><path d="M24 16c3-9 12-10 18-6-3 8-11 11-18 6z" fill="#3cc47c" ${LN}/><path d="M24 16c-4-6-10-6-14-3 3 5 9 7 14 3z" fill="#25a262" ${LN}/>${shine}${face(24, 35)}`],
  cay: ['Çay', `<ellipse cx="24" cy="50" rx="20" ry="4.500" fill="#fff" ${LN}/><path d="M10 9h28c2 9-4 12-4 18 0 7 5 9 3 16-1 4-6 6-13 6s-12-2-13-6c-2-7 3-9 3-16 0-6-6-9-4-18z" fill="#e4f3ff" ${LN}/><path d="M12.500 16h23c-1 5-4 7-4 11 0 7 5 10 3 15-1 3-5 4-10.500 4S14.500 45 13.500 42c-2-5 3-8 3-15 0-4-3-6-4-11z" fill="#d9481f"/><path d="M16 19c1 4 3 5 3 8" stroke="#ff9a5c" stroke-width="2.500" fill="none" stroke-linecap="round"/>${face(24, 36, .8)}`],
  simit: ['Simit', `<circle cx="24" cy="32" r="20" fill="#e39a3c" ${LN}/><circle cx="24" cy="18" r="5" fill="#2b9b63" ${LN}/><g fill="#fff3cf"><ellipse cx="11" cy="22" rx="2.400" ry="1.500" transform="rotate(-45 11 22)"/><ellipse cx="37" cy="22" rx="2.400" ry="1.500" transform="rotate(45 37 22)"/><ellipse cx="8" cy="36" rx="1.500" ry="2.400"/><ellipse cx="40" cy="36" rx="1.500" ry="2.400"/><ellipse cx="16" cy="47" rx="2.400" ry="1.500" transform="rotate(25 16 47)"/><ellipse cx="32" cy="47" rx="2.400" ry="1.500" transform="rotate(-25 32 47)"/></g>${face(24, 34)}`],
  kestane: ['Kestane', `<path d="M24 8c3 7 21 11 21 26 0 11-9 18-21 18S3 45 3 34C3 19 21 15 24 8z" fill="#9a4f26" ${LN}/><path d="M6 42c7-5 29-5 36 0-3 7-10 10-18 10S9 49 6 42z" fill="#f2cf9a" ${LN}/><path d="M11 29q2-7 8-9" stroke="#d98d58" stroke-width="3.500" fill="none" stroke-linecap="round"/>${face(24, 33, .95)}`],
  kedi: ['Kedi', `<path d="M6 20l2-13 11 7h10l11-7 2 13v15c0 10-8 17-18 17S6 45 6 35z" fill="#5b5f7a" ${LN}/><path d="M11 13l5 4-5 4zM37 13l-5 4 5 4z" fill="#ff9db0"/><ellipse cx="16" cy="31" rx="5.500" ry="6" fill="#ffe14d" ${LN}/><ellipse cx="32" cy="31" rx="5.500" ry="6" fill="#ffe14d" ${LN}/><ellipse cx="17" cy="31" rx="2" ry="4" fill="${INK}"/><ellipse cx="31" cy="31" rx="2" ry="4" fill="${INK}"/><path d="M21.500 38h5l-2.500 3z" fill="#ff9db0"/><path d="M24 41c-1 3-4 3-5 1M24 41c1 3 4 3 5 1M3 37l7 1M3 43l7-2M45 37l-7 1M45 43l-7-2" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round"/>`],
  kure: ['Kar küresi', `<circle cx="24" cy="28" r="20" fill="#8fd6ff" ${LN}/><path d="M7 37a20 20 0 0 0 34 0c-8-4-26-4-34 0z" fill="#fff"/><circle cx="24" cy="29" r="11" fill="#fff" ${LN}/><circle cx="20" cy="27" r="1.700" fill="${INK}"/><circle cx="28" cy="27" r="1.700" fill="${INK}"/><path d="M24 29l8 2.500-8 1.500z" fill="#ff962e"/><path d="M17 20h14M19.500 20v-7h9v7" fill="${INK}" ${LN}/><g fill="#fff"><circle cx="10" cy="24" r="1.800"/><circle cx="38" cy="22" r="1.800"/><circle cx="13" cy="16" r="1.600"/></g><path d="M9 45h30l3 9H6z" fill="#d42a3f" ${LN}/>`],
  tombala: ['Tombala', `<circle cx="24" cy="32" r="20" fill="#ffc933" ${LN}/><circle cx="24" cy="32" r="14.500" fill="#fff" ${LN}/><text x="24" y="38.500" text-anchor="middle" font-size="18" font-weight="900" fill="#d42a3f">27</text>${shine}`],
};
const ornG = k => HOOK + (ORN[k] || ORN.nar)[1];
const ornSvg = k => svg(`<svg viewBox="0 0 48 56" aria-hidden="true">${ornG(k)}</svg>`);

/* ---------- ağaç ---------- */
const ROWS = [1, 2, 3, 4];
const BULB = ['#ffd34d', '#ff5d73', '#5fd3ff', '#ff962e'];
function layout(n) { const rows = []; let i = 0; while (i < n || rows.length < 4) { const c = ROWS[rows.length] || 4; rows.push(Math.max(0, Math.min(c, n - i))); i += c; } return rows; }
function tier(w, y, H) {
  // kavisli yanlar + dilimli etek
  const x0 = 210 - w / 2, n = Math.max(4, Math.round(w / 52)), s = w / n, by = y + H;
  let d = `M210 ${y}C${210 + w * .14} ${y + H * .45} ${210 + w * .36} ${y + H * .72} ${210 + w / 2} ${by}`;
  const pts = [];
  for (let i = 0; i < n; i++) { const xa = 210 + w / 2 - i * s, xb = xa - s; d += `Q${(xa + xb) / 2} ${by + 26} ${xb} ${by}`; pts.push([(xa + xb) / 2, by + 13]); }
  d += `C${210 - w * .36} ${y + H * .72} ${210 - w * .14} ${y + H * .45} 210 ${y}Z`;
  // karlı etek: altı dilimli, üstü dalgalı
  let sn = `M${210 + w / 2} ${by}`, up = '';
  for (let i = 0; i < n; i++) { const xb = 210 + w / 2 - (i + 1) * s; sn += `Q${xb + s / 2} ${by + 26} ${xb} ${by}`; }
  for (let i = 0; i < n; i++) { const xa = x0 + i * s, lift = i === 0 || i === n - 1 ? 9 : 16; up += `Q${xa + s / 2} ${by - lift + (i % 2) * 7} ${xa + s} ${by}`; }
  return { d, pts, x0, sn: sn + up + 'Z' };
}
function treeSvg(t, mine) {
  const rows = layout(t.entries.length), STEP = 116, H = 150, top = 62;
  const width = i => [220, 306, 374, 414][Math.min(i, 3)];
  const bottom = top + (rows.length - 1) * STEP + H, total = bottom + 124;
  let g = '';
  // zemin: kar yığını, hediyeler, kardan adam
  const b = bottom, gift = (x, y, w, hh, c, r) => `<g ${LN}><rect x="${x}" y="${y - hh}" width="${w}" height="${hh}" rx="4" fill="${c}"/><path d="M${x + w / 2 - 5} ${y - hh}h10v${hh}h-10z" fill="${r}"/><path d="M${x + w / 2} ${y - hh}q-20-18-19-4 2 7 19 4q20-18 19-4-2 7-19 4z" fill="${r}"/></g>`;
  g += `<path d="M2 ${b + 92}q34-34 88-30 60-20 120-12 66-10 122 10 60-2 86 32 6 26-208 26t-208-26z" fill="#fff" ${LN}/><path d="M40 ${b + 100}q160 18 340 0" stroke="#cfdcfb" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  g += `<path d="M190 ${b - 4}h40l5 66q-25 9-50 0z" fill="#a35a30" ${LN}/><path d="M203 ${b + 28}v22M217 ${b + 22}v18" stroke="#6f3a1c" stroke-width="3" stroke-linecap="round"/>`;
  g += gift(44, b + 96, 54, 40, '#5fd3ff', '#fff') + gift(104, b + 102, 44, 54, '#d42a3f', '#ffd34d') + gift(150, b + 106, 36, 28, '#9b6bdf', '#ffd34d');
  g += `<g transform="translate(16 8)"><g ${LN}><circle cx="318" cy="${b + 78}" r="27" fill="#fff"/><path d="M296 ${b + 68}l-22-14M340 ${b + 68}l22-16" fill="none" stroke="#6f3a1c" stroke-width="4"/><circle cx="318" cy="${b + 38}" r="20" fill="#fff"/><path d="M299 ${b + 50}q19 12 38 0l2 8q-21 12-42 0z" fill="#d42a3f"/><path d="M326 ${b + 56}l10 20 8-5-8-18z" fill="#d42a3f"/><path d="M299 ${b + 24}q4-26 26-28 14 4 18 20l-8 1-4-6 6 14z" fill="#d42a3f"/><path d="M297 ${b + 27}q21-10 42 0" stroke="#fff" stroke-width="8" fill="none"/><circle cx="343" cy="${b + 17}" r="5" fill="#fff"/></g><circle cx="311" cy="${b + 37}" r="2.500" fill="${INK}"/><circle cx="325" cy="${b + 37}" r="2.500" fill="${INK}"/><path d="M318 ${b + 40}l13 4-13 3z" fill="#ff962e" stroke="${INK}" stroke-width="1.500"/><circle cx="318" cy="${b + 76}" r="2.500" fill="${INK}"/><circle cx="318" cy="${b + 88}" r="2.500" fill="${INK}"/></g>`;
  for (let i = rows.length - 1; i >= 0; i--) {
    const y = top + i * STEP, p = tier(width(i), i ? y - 12 : y, i ? H + 12 : H);
    g += `<path d="${p.d}" fill="${i % 2 ? '#2fb573' : '#27a366'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${p.sn}" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    p.pts.forEach(([x, by], j) => g += `<circle cx="${x}" cy="${by + 6}" r="6" fill="${BULB[(i + j) % 4]}" stroke="${INK}" stroke-width="2.4"/><circle cx="${x - 1.8}" cy="${by + 4}" r="1.6" fill="#fff"/>`);
  }
  g += `<path d="M210 2l12 23 26 4-18 18 4 26-24-12-24 12 4-26-18-18 26-4z" fill="#ffd34d" ${LN}/>${face(210, 40, .85)}`;
  let k = 0;
  rows.forEach((c, i) => {
    const gap = c === 4 ? 97 : 92, oy = top + i * STEP + (i ? 54 : 50);
    for (let j = 0; j < c; j++, k++) {
      const e = t.entries[k], x = 210 + (j - (c - 1) / 2) * gap;
      let nm = [...e.name]; nm = nm.length > 10 ? nm.slice(0, 9).join('') + '…' : e.name;
      const tw = Math.min(94, Math.max(46, [...nm].length * 8.400 + 16)), p = '%' + pct(e, t.total);
      g += `<g transform="translate(${x} ${oy})"><g class="${e.id === mine ? 'mine' : ''}"><g transform="translate(-24 0)">${ornG(e.ornament)}</g>` +
        `<rect x="${-tw / 2}" y="54" width="${tw}" height="21" rx="8" fill="${e.id === mine ? '#ffd34d' : '#fff'}" stroke="${INK}" stroke-width="2"/><text y="69.500" text-anchor="middle" font-size="14" font-weight="700" fill="#14213d">${esc(nm)}</text>` +
        `<rect x="8" y="-3" width="${p.length * 8 + 12}" height="19" rx="9" fill="#14213d"/><text x="${8 + (p.length * 8 + 12) / 2}" y="11" text-anchor="middle" font-size="13" font-weight="800" fill="#ffe14d">${p}</text></g></g>`;
    }
  });
  return svg(`<svg class="tree" viewBox="0 0 420 ${total}" role="img" aria-label="Yılbaşı ağacı, ${t.entries.length} süs">${g}</svg>`);
}
/* ışık dizisi: her cevapta bir ampul yanar */
function lights(n, done, cur) {
  let g = `<path d="M0 6`; const s = 400 / n;
  for (let i = 0; i < n; i++) g += `Q${i * s + s / 2} 26 ${(i + 1) * s} 6`;
  g += '" fill="none" stroke="#0d1538" stroke-width="3"/>';
  for (let i = 0; i < n; i++) { const x = i * s + s / 2, on = done(i);
    g += `<rect x="${x - 3.500}" y="14" width="7" height="6" fill="#14213d"/>${on ? `<circle cx="${x}" cy="27" r="13" fill="#fff0b0" opacity=".7"/>` : ''}<ellipse cx="${x}" cy="27" rx="6.500" ry="8.500" fill="${on ? BULB[[0, 3, 1][i % 3]] : '#7f90d0'}" stroke="${i === cur ? '#fff' : '#0d1538'}" stroke-width="${i === cur ? 3 : 2.2}"/>`; }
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
  function edit(err, note) {
    const fill = () => {
      const q = d.q[i], right = q.options[q.correct].trim();
      if (!right) return edit('Önce doğru şıkkı yaz.');
      // elle yazılan şıklara dokunma: yalnız boşları ve daha önce önerilenleri değiştir
      const slots = q.options.map((o, k) => k).filter(k => k !== q.correct && (!q.options[k].trim() || (q.auto || []).includes(k)));
      if (!slots.length) return edit(null, 'Boş şık yok. Değişmesini istediğin şıkkı silip tekrar bas.');
      const keep = q.options.filter((o, k) => k !== q.correct && o.trim()), r = yanlisOner(q.body, right, slots.length, keep) || yanlisOner(q.body, right, slots.length, keep.filter((o, k) => !(q.auto || []).length));
      if (!r) return edit(null, 'Bu cevaba yakın şık bulamadım, yanlış şıkları kendin yaz.');
      slots.forEach((k, x) => q.options[k] = r[x]); q.auto = slots; save(); edit(null, 'Şıkları kontrol et, istediğini değiştirebilirsin.');
    };
    const y0 = note ? scrollY : 0;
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
          h('input', { type: 'text', maxlength: 80, 'aria-label': `${k + 1}. şık`, placeholder: `${k + 1}. şık`, value: o, oninput: ev => { q.options[k] = ev.target.value; if (q.auto) q.auto = q.auto.filter(x => x !== k); save(); } }))),
          h('button', { type: 'button', class: 'fill', onclick: fill }, (q.auto || []).length ? 'Başka yanlış şıklar öner' : 'Yanlış şıkları doldur'), note && h('p', { class: 'hint', role: 'status', style: 'margin-top:8px' }, note)),
      ), err && h('div', { style: 'margin-top:14px' }, errBox(err)),
      h('div', { class: 'nav' }, h('button', { class: 'btn alt', type: 'button', onclick: () => { i--; i < 0 ? first() : edit(); } }, 'Geri'), h('button', { class: 'btn', type: 'button', id: 'go', onclick: next }, last ? 'Ağacı kur' : 'İleri')),
      h('div', { class: 'center' }, d.q.length > 3 && h('button', { class: 'link', type: 'button', onclick: () => { d.q.splice(i, 1); i = Math.min(i, d.q.length - 1); save(); edit(); } }, 'Bu soruyu çıkar'),
        last && d.q.length < 15 && h('button', { class: 'link', type: 'button', onclick: () => { d.q.push(blank()); i++; save(); edit(); } }, 'Soru ekle')));
    scrollTo(0, y0);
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
