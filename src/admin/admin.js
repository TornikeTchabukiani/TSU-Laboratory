import { FILES, renderPage, doiUrl } from '../assets/render.js';
import { SECTIONS, UI } from './schema.js';
import { github, drafts } from './github.js';

const app = document.getElementById('app'), SITE = new URL('../', location.href).href, FRAMED = window.name === 'lab-demo';
const store = (s, k, v) => { try { if (v === undefined) return s.getItem(k); v === null ? s.removeItem(k) : s.setItem(k, v); } catch { return null; } };
const S = { lang: store(localStorage, 'lab-admin-lang') || 'ka', data: null, base: {}, sha: {}, media: {}, library: [], gh: null, key: '', view: { sec: '', id: '' }, prev: { open: innerWidth > 1250, phone: false, lang: 'ka', route: '' }, past: [], future: [], filter: '' };
const L = v => v?.[S.lang] || v?.ka || '', u = k => L(UI[k]);
const str = v => JSON.stringify(v, null, 2) + '\n', clone = v => structuredClone(v), uid = () => 'x' + Math.random().toString(36).slice(2, 9);

function h(tag, props, ...kids) {
  const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
  for (const [k, v] of Object.entries(props || {})) if (v === false || v == null) continue; else if (k.startsWith('on')) e[k] = v; else if (k in e && !['list', 'form'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
}
const btn = (label, onclick, cls = '', o = {}) => h('button' + (cls && '.' + cls.replace(/ /g, '.')), { type: 'button', onclick, ...o }, label);
function toast(msg, action, bad) {
  const t = h('div.toast' + (bad ? '.bad' : ''), null, h('span', null, msg), action && btn(action[0], () => { action[1](); t.remove(); }));
  document.getElementById('toasts').append(t); setTimeout(() => t.remove(), action || bad ? 9000 : 4500);
}
const err = e => { console.error(e); toast({ 401: u('e401'), 403: u('e403'), 404: u('e404'), 0: u('eNet') }[e.status] || `${u('eAny')}: ${e.message}`, null, true); };
function modal(title, body, actions) {
  const d = h('dialog', { onclose: () => d.remove() }, h('form', { method: 'dialog', onsubmit: e => e.preventDefault() }, h('h2', null, title), h('div.mb', null, body), h('div.ma', null, actions.map(([l, fn, c]) => btn(l, async () => { if (await fn?.() !== false) d.close(); }, c || 'ghost')))));
  document.body.append(d); d.showModal(); return d;
}

/* ───── მონაცემები ───── */
const dirty = () => FILES.filter(f => str(S.data[f]) !== S.base[f]);
let snapT, saveT, prevT, lastSnap;
function changed(now) {
  clearTimeout(snapT); snapT = setTimeout(snap, now ? 0 : 600); if (now) { clearTimeout(snapT); snap(); }
  clearTimeout(saveT); saveT = setTimeout(saveDraft, 500); clearTimeout(prevT); prevT = setTimeout(preview, 300); bar();
}
function snap() { const s = JSON.stringify(S.data); if (s === lastSnap) return; S.past.push(lastSnap); if (S.past.length > 60) S.past.shift(); S.future = []; lastSnap = s; bar(); }
function step(from, to) { snap(); if (!from.length) return; to.push(lastSnap); lastSnap = from.pop(); S.data = JSON.parse(lastSnap); if (S.view.id && !S.data[S.view.sec].some(x => x.id === S.view.id)) S.view.id = ''; main(); changed(); }
const undo = () => { snap(); step(S.past, S.future); }, redo = () => { const f = S.future; if (!f.length) return; S.past.push(lastSnap); lastSnap = f.pop(); S.data = JSON.parse(lastSnap); main(); changed(); };
const usedMedia = () => { const s = JSON.stringify(S.data); return Object.fromEntries(Object.entries(S.media).filter(([p, m]) => m.fresh && s.includes(p)).map(([p, m]) => [p, m.url])); };
async function saveDraft() {
  if (!S.gh) return; const d = dirty();
  if (d.length) await drafts.set(S.key, { data: Object.fromEntries(d.map(f => [f, S.data[f]])), sha: Object.fromEntries(d.map(f => [f, S.sha[f]])), media: usedMedia() }); else await drafts.del(S.key);
}
function adopt(data) { S.data = data; for (const f of FILES) S.base[f] = str(data[f]); S.past = []; S.future = []; lastSnap = JSON.stringify(data); }

async function connect(owner, repo, token, branch) {
  const gh = github({ owner, repo, token, branch }); await gh.connect();
  const t = await gh.tree(), data = {};
  await Promise.all(FILES.map(async f => { const p = `content/${f}.json`; if (!t.files[p]) throw new Error(p); S.sha[f] = t.files[p]; data[f] = await gh.json(t.files[p]); }));
  S.library = Object.keys(t.files).filter(p => /^media\/.+\.(jpe?g|png|webp|gif)$/i.test(p)); S.gh = gh; S.key = `${owner}/${repo}`; adopt(data);
  const d = await drafts.get(S.key);
  if (d) { for (const f of Object.keys(d.data)) { S.data[f] = d.data[f]; S.sha[f] = d.sha[f]; } for (const [p, url] of Object.entries(d.media || {})) S.media[p] = { url, fresh: true }; lastSnap = JSON.stringify(S.data); if (dirty().length) toast(u('restoredDraft')); }
}

const TR = { ა:'a',ბ:'b',გ:'g',დ:'d',ე:'e',ვ:'v',ზ:'z',თ:'t',ი:'i',კ:'k',ლ:'l',მ:'m',ნ:'n',ო:'o',პ:'p',ჟ:'zh',რ:'r',ს:'s',ტ:'t',უ:'u',ფ:'p',ქ:'k',ღ:'gh',ყ:'q',შ:'sh',ჩ:'ch',ც:'ts',ძ:'dz',წ:'ts',ჭ:'ch',ხ:'kh',ჯ:'j',ჰ:'h' };
const slugify = s => String(s || '').toLowerCase().replace(/[ა-ჰ]/g, c => TR[c] || '').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
function fixSlugs() {
  for (const s of SECTIONS.filter(x => x.item)) { const seen = new Set(); for (const x of S.data[s.key]) { let b = slugify(x.slug) || slugify(x[s.name]?.en) || slugify(x[s.name]?.ka) || x.id, k = b, i = 2; while (seen.has(k)) k = `${b}-${i++}`; seen.add(k); x.slug = k; } }
}

async function publish(note) {
  fixSlugs(); snap(); const files = dirty();
  if (!S.gh) { for (const f of FILES) S.base[f] = str(S.data[f]); if (FRAMED) parent.postMessage({ labPublish: clone(S.data), media: Object.fromEntries(Object.entries(S.media).map(([p, m]) => [p, m.url])) }, '*'); toast(u('demoDone')); main(); bar(); return; }
  const head = await S.gh.tree(), texts = {};
  for (const f of FILES) {
    const remote = head.files[`content/${f}.json`]; if (remote === S.sha[f]) continue;
    const theirs = await S.gh.json(remote);
    if (files.includes(f) && str(theirs) !== str(S.data[f])) {
      const mine = await new Promise(ok => { let r = null; const d = modal(u('conflict'), [h('p', null, h('strong', null, L(SECTIONS.find(s => s.key === f).title))), h('p', null, u('conflictText'))], [[u('cancel'), () => {}], [u('theirs'), () => { r = false; }], [u('mine'), () => { r = true; }, 'pri']]); d.addEventListener('close', () => ok(r)); });
      if (mine === null) return; if (!mine) S.data[f] = theirs;
    } else S.data[f] = theirs;
    S.sha[f] = remote; S.base[f] = str(theirs);
  }
  for (const f of dirty()) texts[`content/${f}.json`] = str(S.data[f]);
  const names = Object.keys(texts); if (!names.length) { lastSnap = JSON.stringify(S.data); main(); bar(); return drafts.del(S.key); }
  const sent = Object.fromEntries(FILES.map(f => [f, str(S.data[f])])), bin = usedMedia();
  const r = await S.gh.commit(head, note || 'საიტის განახლება: ' + names.map(n => SECTIONS.find(s => n === `content/${s.key}.json`).title.ka).join(', '), texts, bin);
  for (const p of names) { const f = p.slice(8, -5); S.base[f] = sent[f]; S.sha[f] = r.shas[p]; }
  for (const p of Object.keys(bin)) { S.media[p].fresh = false; if (!p.endsWith('.pdf')) S.library.push(p); }
  await saveDraft(); toast(u('sent')); main(); bar(); watch(r.commit);
}
async function watch(commit) {
  for (let i = 0; i < 50; i++) { await new Promise(r => setTimeout(r, 6000)); try { const v = await (await fetch(`${SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); if (v.commit === 'local') return; if (v.commit === commit) return toast(u('live'), [u('open'), () => window.open(SITE, '_blank', 'noopener')]); } catch {} }
  toast(u('slow'), null, true);
}

/* ───── ფაილები ───── */
const fileName = (n, ext) => `media/${slugify(n.replace(/\.[^.]+$/, '')) || 'file'}-${Date.now().toString(36)}.${ext}`;
const dataUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
async function addImage(file) {
  try {
    const svg = file.type === 'image/svg+xml'; let bm; if (svg) { bm = new Image(); bm.src = URL.createObjectURL(file); await bm.decode(); } else bm = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = svg ? 1000 / Math.max(bm.width, bm.height) : Math.min(1, 1800 / Math.max(bm.width, bm.height)); if (!Number.isFinite(k)) throw new Error('size');
    const c = h('canvas', { width: Math.round(bm.width * k), height: Math.round(bm.height * k) }); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const make = (t, q) => new Promise(r => c.toBlob(r, t, q)); let b = await make('image/webp', .84); if (b.type !== 'image/webp') b = await make(file.type === 'image/png' ? 'image/png' : 'image/jpeg', .85);
    const p = fileName(file.name, { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[b.type]); S.media[p] = { url: await dataUrl(b), fresh: true }; return p;
  } catch (e) { toast(u('badImage'), null, true); }
}
const pick = (accept, fn) => { const i = h('input', { type: 'file', accept, onchange: () => i.files[0] && fn(i.files[0]) }); i.click(); };
const src = p => S.media[p]?.url || (/^https?:/.test(p) ? p : SITE + p);
function library(fn) {
  const all = [...new Set([...S.library, ...Object.keys(S.media).filter(p => !p.endsWith('.pdf'))])].reverse();
  const d = modal(u('choose'), all.length ? h('div.lib', null, all.map(p => h('button', { type: 'button', title: p, onclick: () => { fn(p); d.close(); } }, h('img', { src: src(p), alt: p.slice(6), loading: 'lazy' })))) : u('noMedia'), [[u('close')]]);
}

/* ───── ველები ───── */
let n = 0;
function field(fd, obj, onStruct) {
  const id = 'f' + (++n), help = fd.help && h('small', { id: id + 'h' }, L(fd.help)), set = v => { obj[fd.k] = v; changed(); };
  const shell = (...k) => h('div.field', null, h('label', { htmlFor: id }, L(fd.label)), help, ...k), d = help ? { 'aria-describedby': id + 'h' } : {};
  if (fd.bi) {
    const v = obj[fd.k] = typeof obj[fd.k] === 'object' && obj[fd.k] ? obj[fd.k] : { ka: obj[fd.k] || '', en: '' };
    return h('fieldset.field.bi', null, h('legend', null, L(fd.label)), help, h('div.pair', null, ['ka', 'en'].map(l => { const i = id + l; return h('div', null, h('label.lg', { htmlFor: i }, u(l)), control(fd, i, v[l] || '', x => { v[l] = x; changed(); }, { lang: l })); })));
  }
  const v = obj[fd.k];
  switch (fd.type) {
    case 'bool': return h('div.field', null, h('label.sw', null, h('input', { type: 'checkbox', checked: !!v, onchange: e => { set(e.target.checked); changed(true); }, ...d }), h('i'), h('span', null, L(fd.label))), help);
    case 'select': return shell(h('select', { id, ...d, onchange: e => set(e.target.value) }, fd.options.map(o => h('option', { value: o.v, selected: o.v === v }, L(o.label)))));
    case 'color': { const t = h('input', { type: 'text', value: v || '', 'aria-label': L(fd.label), maxLength: 7, oninput: e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { c.value = e.target.value; set(e.target.value); } } }), c = h('input', { type: 'color', id, value: v || '#000000', oninput: e => { t.value = e.target.value; set(e.target.value); } }); return shell(h('div.color', null, c, t)); }
    case 'image': {
      const box = h('div.img'), draw = () => { const p = obj[fd.k]; box.replaceChildren(...[p && h('img', { src: src(p), alt: '' }), h('div.ib', null, btn(u('upload'), () => pick('image/*', put), 'sec'), btn(u('choose'), () => library(p => { set(p); draw(); }), 'ghost'), p && btn(u('remove'), () => { set(''); draw(); }, 'ghost'), !p && h('small.drop', null, u('drop')))].filter(Boolean)); };
      const put = async f => { const p = await addImage(f); if (p) { set(p); draw(); } };
      box.ondragover = e => { e.preventDefault(); box.classList.add('over'); }; box.ondragleave = () => box.classList.remove('over'); box.ondrop = e => { e.preventDefault(); box.classList.remove('over'); e.dataTransfer.files[0] && put(e.dataTransfer.files[0]); };
      draw(); return h('div.field', { role: 'group', 'aria-label': L(fd.label) }, h('span.lb1', null, L(fd.label)), help, box);
    }
    case 'file': { const i = control(fd, id, v || '', set, d); return shell(h('div.color', null, i, btn(u('uploadPdf'), () => pick('application/pdf', async f => { if (f.type !== 'application/pdf') return toast(u('notPdf'), null, true); if (f.size > 20e6) return toast(u('bigFile'), null, true); const p = fileName(f.name, 'pdf'); S.media[p] = { url: await dataUrl(f), fresh: true }; i.value = p; set(p); }), 'sec'))); }
    case 'list': {
      const a = obj[fd.k] ||= [], box = h('div.sub'), re = () => { box.replaceWith(field(fd, obj).querySelector('.sub')); changed(true); };
      box.append(...a.map((x, i) => { const nm = fd.fields[0].bi ? L(x[fd.fields[0].k]) : [x.value, L(x.label)].filter(Boolean).join(' '); return h('details', null, h('summary', null, h('span', null, nm || u('untitled')), x.visible === false && h('em', null, u('hidden'))), h('div.subin', null, fd.fields.map(y => field(y, x)), h('div.row', null, move(a, i, re), !fd.fixed && btn(u('del'), () => { a.splice(i, 1); re(); undoToast(); }, 'ghost danger')))); }), fd.fixed ? '' : btn(u('add'), () => { a.push({ id: uid(), ...blank(fd.fields) }); const p = box.parentNode; re(); p.querySelector('.sub details:last-of-type').open = true; }, 'sec'));
      return h('div.field', null, h('span.lb1', null, L(fd.label)), help, box);
    }
    default: return shell(control(fd, id, v ?? '', x => set(fd.type === 'num' ? (x === '' ? '' : +x) : x), d));
  }
}
function control(fd, id, value, set, o) {
  if (fd.type === 'area' || fd.type === 'md') {
    const t = h('textarea', { id, value, rows: fd.type === 'md' ? 10 : 2, ...o, oninput: () => { set(t.value); grow(); } }), grow = () => { t.style.height = 'auto'; t.style.height = Math.min(620, t.scrollHeight + 4) + 'px'; };
    requestAnimationFrame(grow); if (fd.type === 'area') return t;
    const wrap = (a, z = a) => { const [s, e] = [t.selectionStart, t.selectionEnd]; t.setRangeText(a + t.value.slice(s, e) + z, s, e); t.selectionStart = s + a.length; t.selectionEnd = e + a.length; t.focus(); t.oninput(); };
    const lines = p => { const s = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, e = t.selectionEnd, had = t.value.slice(s, e); t.setRangeText((s && !/\n\n$/.test(t.value.slice(0, s)) ? '\n' : '') + (had || '').split('\n').map(x => p + x).join('\n'), s, e, 'end'); t.focus(); t.oninput(); };
    return h('div.md', null, h('div.tb', { role: 'toolbar' }, btn(u('h2'), () => lines('## ')), btn(h('b', null, u('bold')), () => wrap('**')), btn(h('i', null, u('italic')), () => wrap('*')), btn(u('ul'), () => lines('- ')), btn(u('a'), () => wrap('[', '](https://)')), btn(u('pic'), () => pick('image/*', async f => { const p = await addImage(f); if (p) { t.setRangeText(`\n\n![](${p})\n\n`, t.selectionEnd, t.selectionEnd, 'end'); t.oninput(); } }))), t);
  }
  const type = { num: 'number', date: 'date' }[fd.type] || 'text';
  return h('input', { id, type, value, list: fd.list, spellcheck: fd.type === 'text', autocomplete: 'off', ...o, oninput: e => set(fd.type === 'slug' ? e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') : e.target.value) });
}
const blank = fields => Object.fromEntries(fields.map(x => [x.k, x.bi ? { ka: '', en: '' } : x.type === 'bool' ? x.k === 'visible' : x.type === 'select' ? (x.k === 'group' ? 'staff' : x.options[0].v) : x.type === 'list' ? [] : '']));
const move = (a, i, re) => [btn(u('up'), () => { a.splice(i - 1, 0, a.splice(i, 1)[0]); re(); }, 'ghost', { disabled: !i }), btn(u('down'), () => { a.splice(i + 1, 0, a.splice(i, 1)[0]); re(); }, 'ghost', { disabled: i === a.length - 1 })];
const undoToast = () => toast(u('deleted'), [u('undo'), undo]);

/* ───── ხედები ───── */
function go(sec, id = '') { snap(); S.view = { sec, id }; S.filter = ''; app.querySelector('.shell')?.classList.remove('menu'); main(); preview(); app.querySelector('.work')?.scrollTo(0, 0); scrollTo(0, 0); app.querySelector('.work h1')?.focus({ preventScroll: true }); }
function main() {
  const w = app.querySelector('.work'); if (!w) return;
  const sc = SECTIONS.find(s => s.key === S.view.sec), y = w.scrollTop;
  w.replaceChildren(...(sc ? sc.dict ? dictView(sc) : !sc.list ? single(sc) : S.view.id ? item(sc) : listView(sc) : S.view.sec === 'history' ? historyView() : startView()).filter(Boolean)); w.scrollTop = y;
  app.querySelectorAll('.side button[data-k]').forEach(b => b.toggleAttribute('aria-current', b.dataset.k === S.view.sec));
}
const H1 = t => h('h1', { tabIndex: -1 }, t);
const startView = () => [H1(u('hello')), h('div.quick', null, btn(L(SECTIONS[0].add), () => create(SECTIONS[0])), btn(u('doiTitle'), () => { go('publications'); app.querySelector('.doi input')?.focus(); }), btn(L(SECTIONS[2].add), () => create(SECTIONS[2]))),
  ...[1, 2, 3].map(g => h('section.grp', null, h('h2', null, u('g' + g)), h('div.tiles', null, SECTIONS.filter(s => (s.group || 1) === g).map(s => btn([h('strong', null, L(s.title)), s.list && h('span', null, `${S.data[s.key].length} ${u('items')}`)], () => go(s.key))), g === 3 && btn(h('strong', null, u('history')), () => go('history')))))];
const single = s => [H1(L(s.title)), s.note && h('p.note', null, L(s.note)), ...s.fields.map(x => field(x, S.data[s.key]))];
function dictView(s) {
  const d = S.data[s.key]; return [H1(L(s.title)), h('p.note', null, L(s.note)), ...Object.keys(d).map(k => field({ k, type: String(d[k].ka).length > 60 ? 'area' : 'text', bi: true, label: { ka: d[k].ka, en: d[k].en || d[k].ka } }, d))];
}
const nameOf = (s, x) => { const v = x[s.name]; return typeof v === 'object' ? L(v) || v?.en : v; };
const lacks = (s, x) => s.fields.some(f => f.bi && !!x[f.k]?.ka !== !!x[f.k]?.en);
function create(s, init = {}) { const x = { id: uid(), ...blank(s.fields), ...init }; if ('date' in x && !x.date) { const d = new Date(); x.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } if (s.key === 'publications' && !x.year) x.year = new Date().getFullYear(); s.sort ? S.data[s.key].unshift(x) : S.data[s.key].push(x); changed(true); go(s.key, x.id); }
function listView(s) {
  const a = S.data[s.key], ul = h('ul.items'), re = () => { draw(); changed(true); }; let drag = null;
  const draw = () => {
    const q = S.filter.toLowerCase(), rows = (s.sort ? [...a].sort((x, y) => String(y[s.sort]).localeCompare(String(x[s.sort]))) : a).filter(x => !q || JSON.stringify(x).toLowerCase().includes(q));
    ul.replaceChildren(...rows.map(x => {
      const i = a.indexOf(x), im = x.image || x.photo, sub = s.sub && (typeof x[s.sub] === 'object' ? L(x[s.sub]) : x[s.sub]);
      const li = h('li' + (x.visible === false ? '.off' : ''), { draggable: !s.sort && !q }, btn([im ? h('img', { src: src(im), alt: '' }) : h('span.ph0', { 'aria-hidden': 'true' }, String(nameOf(s, x) || '?').trim()[0]), h('span.nm', null, h('strong', null, nameOf(s, x) || u('untitled')), h('span', null, sub, x.visible === false && h('em', null, u('hidden')), lacks(s, x) && h('em.warn', null, u('noEn'))))], () => go(s.key, x.id), 'open'), !s.sort && !q && h('span.ud', null, btn('↑', () => { a.splice(i - 1, 0, a.splice(i, 1)[0]); re(); }, 'ghost', { disabled: !i, 'aria-label': u('up') }), btn('↓', () => { a.splice(i + 1, 0, a.splice(i, 1)[0]); re(); }, 'ghost', { disabled: i === a.length - 1, 'aria-label': u('down') })));
      li.ondragstart = e => { drag = x; e.dataTransfer.effectAllowed = 'move'; }; li.ondragover = e => { if (drag && drag !== x) { e.preventDefault(); li.classList.add('over'); } }; li.ondragleave = () => li.classList.remove('over'); li.ondrop = e => { e.preventDefault(); if (!drag) return; const to = a.indexOf(x); a.splice(a.indexOf(drag), 1); a.splice(to, 0, drag); drag = null; re(); }; li.ondragend = () => drag = null;
      return li;
    })); if (!rows.length) ul.append(h('li.none', null, u('none')));
  };
  draw();
  return [h('div.vh', null, H1(L(s.title)), btn(L(s.add), () => create(s), s.doi ? 'sec' : 'pri')), s.note && h('p.note', null, L(s.note)), s.sort && h('p.note', null, u('sorted')), s.doi && doiBox(s), a.length > 6 && h('input.find', { type: 'search', placeholder: u('find'), 'aria-label': u('find'), oninput: e => { S.filter = e.target.value; draw(); } }), ul];
}
function doiBox(s) {
  const i = h('input', { type: 'text', id: 'doi', placeholder: '10.1103/PhysRevB…', autocomplete: 'off' }), b = h('button.pri', null, u('doiGo'));
  return h('form.doi', { onsubmit: async e => {
    e.preventDefault(); const doi = (/10\.\d{4,9}\/\S+/.exec(i.value) || [''])[0].replace(/[.,;]+$/, ''); if (!doi) return toast(u('doiBad'), null, true);
    if (S.data.publications.some(p => doiUrl(p.doi).toLowerCase() === doiUrl(doi).toLowerCase())) return toast(u('doiDup'), null, true);
    b.disabled = true;
    try {
      const r = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi)); if (!r.ok) return toast(u('doiBad'), null, true);
      const m = (await r.json()).message, tx = x => new DOMParser().parseFromString(x || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
      const type = { 'journal-article': 'article', 'proceedings-article': 'conference', 'book-chapter': 'chapter', book: 'book', monograph: 'book', dissertation: 'thesis', 'posted-content': 'preprint' }[m.type] || 'article';
      create(s, { title: tx(m.title?.[0]), authors: (m.author || []).map(a => a.name || [a.given, a.family].filter(Boolean).join(' ')).join(', '), venue: tx(m['container-title']?.[0]) || m.publisher || '', year: (m.published || m.issued)?.['date-parts']?.[0]?.[0] || '', details: [m.volume, m.page || m['article-number']].filter(Boolean).join(', '), type, doi }); toast(u('doiOk'));
    } catch { toast(u('doiNet'), null, true); } finally { b.disabled = false; }
  } }, h('label', { htmlFor: 'doi' }, u('doiTitle')), h('small', null, u('doiHelp')), h('div', null, i, b));
}
function item(s) {
  const a = S.data[s.key], i = a.findIndex(x => x.id === S.view.id), x = a[i]; if (!x) { S.view.id = ''; return listView(s); }
  const ex = s.fields.filter(f => f.extra);
  return [btn(u('back'), () => go(s.key), 'link'), H1(nameOf(s, x) || L(s.add)), ...s.fields.filter(f => !f.extra).map(f => field(f, x)), ex.length ? h('details.more', null, h('summary', null, u('extra')), ex.map(f => field(f, x))) : null,
    h('div.row.end', null, btn(u('dup'), () => { const c = clone(x); c.id = uid(); if (c.slug) c.slug = ''; a.splice(i + 1, 0, c); changed(true); go(s.key, c.id); }, 'ghost'), btn(u('del'), () => { a.splice(a.indexOf(x), 1); changed(true); go(s.key); undoToast(); }, 'ghost danger'))];
}
function historyView() {
  const ul = h('ul.items', null, h('li.none', null, S.gh ? u('loading') : u('demoHistory')));
  if (S.gh) S.gh.history().then(cs => ul.replaceChildren(...cs.map((c, i) => h('li', null, h('span.nm.pad', null, h('strong', null, c.commit.message.split('\n')[0]), h('span', null, new Date(c.commit.author.date).toLocaleString(S.lang === 'ka' ? 'ka-GE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + ', ' + c.commit.author.name)), i ? btn(u('restore'), async e => { const t = e.currentTarget; t.disabled = true; try { const tr = await S.gh.tree(c.sha), d = {}; for (const f of FILES) d[f] = tr.files[`content/${f}.json`] ? await S.gh.json(tr.files[`content/${f}.json`]) : S.data[f]; snap(); S.data = d; changed(true); toast(u('restored')); } catch (x) { err(x); } t.disabled = false; }, 'sec') : '')))).catch(err);
  return [H1(u('history')), h('p.note', null, u('historyHelp')), ul];
}

/* ───── გადახედვა და ზედა ზოლი ───── */
function route() { const s = SECTIONS.find(x => x.key === S.view.sec); if (!s) return S.prev.route; const x = S.view.id && S.data[s.key].find?.(y => y.id === S.view.id); return x && s.item && x.visible !== false ? `${s.item}/${encodeURIComponent(x.slug || x.id)}/` : s.route; }
let shown = '';
function preview(keep) {
  const f = app.querySelector('.prev iframe'); if (!f || !S.prev.open) return; if (keep !== 'nav') S.prev.route = route();
  const r = (S.prev.lang === 'en' ? 'en/' : '') + S.prev.route, page = renderPage(r, { data: S.data, root: SITE, version: new URL(import.meta.url).searchParams.get('v'), media: Object.fromEntries(Object.entries(S.media).map(([p, m]) => [p, m.url])) });
  let y = 0; try { if (shown === r) y = f.contentWindow.scrollY; } catch {} shown = r;
  f.onload = () => { try { f.contentWindow.scrollTo(0, y); } catch {} }; f.srcdoc = page.html;
}
addEventListener('message', e => {
  const f = app.querySelector('.prev iframe'); if (!f || e.source !== f.contentWindow || typeof e.data?.labPreview !== 'string') return; const x = e.data.labPreview; if (!x.startsWith(SITE)) return;
  let r = x.slice(SITE.length); if (/^(admin|media)\//.test(r)) return; S.prev.lang = r.startsWith('en/') ? 'en' : 'ka'; S.prev.route = r.replace(/^en\//, ''); preview('nav'); prevBar();
});
function prevBar() { const b = app.querySelector('.pb'); if (!b) return; const seg = (on, l, fn) => btn(l, fn, on ? 'on' : '', { 'aria-pressed': String(on) }); b.replaceChildren(h('div.seg', null, ['ka', 'en'].map(l => seg(S.prev.lang === l, l === 'ka' ? 'ქართ.' : 'Eng', () => { S.prev.lang = l; prevBar(); preview('nav'); }))), h('div.seg.dev', null, seg(!S.prev.phone, u('desktop'), () => dev(false)), seg(S.prev.phone, u('phone'), () => dev(true))), btn(u('close'), togglePrev, 'ghost')); }
function dev(p) { S.prev.phone = p; prevBar(); fitPrev(); }
function fitPrev() { const b = app.querySelector('.pf'), f = b?.firstChild; if (!f || !S.prev.open) return; const w = b.clientWidth, hh = b.clientHeight, W = S.prev.phone || innerWidth < 900 ? Math.min(390, w) : Math.max(1240, w), k = Math.min(1, w / W); Object.assign(f.style, { width: W + 'px', height: hh / k + 'px', transform: `scale(${k})`, left: (w - W * k) / 2 + 'px' }); }
function togglePrev() { S.prev.open = !S.prev.open; app.querySelector('.shell').classList.toggle('pv', S.prev.open); bar(); prevBar(); fitPrev(); preview(); }
addEventListener('resize', fitPrev);
function bar() {
  const b = app.querySelector('.bar'); if (!b) return; const d = dirty();
  b.querySelector('.st').textContent = d.length ? `${u('draft')}: ${d.length}` : u('saved'); b.querySelector('.st').classList.toggle('has', !!d.length);
  b.querySelector('.un').disabled = !S.past.length; b.querySelector('.re').disabled = !S.future.length; b.querySelector('.go').disabled = !d.length || busy; b.querySelector('.go').textContent = busy ? u('publishing') : u('publish'); b.querySelector('.pvb').setAttribute('aria-pressed', S.prev.open);
}
let busy = false;
function ask() {
  const d = dirty(), m = h('input', { type: 'text', id: 'msg' });
  modal(u('confirmTitle'), [h('p', null, u('confirmText')), h('ul.chg', null, d.map(f => h('li', null, L(SECTIONS.find(s => s.key === f).title)))), S.gh && h('div.field', null, h('label', { htmlFor: 'msg' }, u('message')), m), btn(u('discard'), () => modal(u('discard'), u('discardQ'), [[u('cancel')], [u('discard'), async () => { document.querySelectorAll('dialog').forEach(x => x.close()); adopt(Object.fromEntries(FILES.map(f => [f, JSON.parse(S.base[f])]))); S.view.id = ''; await drafts.del(S.key); main(); bar(); preview(); }, 'pri danger']]), 'link danger')],
    [[u('cancel')], [u('publish'), () => { busy = true; bar(); publish(m.value.trim()).catch(err).finally(() => { busy = false; bar(); }); }, 'pri']]);
}
function langs() { return h('div.seg', null, ['ka', 'en'].map(l => btn(l === 'ka' ? 'ქართული' : 'English', () => { S.lang = l; store(localStorage, 'lab-admin-lang', l); document.documentElement.lang = l; S.data ? shell() : login(); }, S.lang === l ? 'on' : '', { lang: l, 'aria-pressed': String(S.lang === l) }))); }
function signOut() { store(localStorage, 'lab-token', null); store(sessionStorage, 'lab-token', null); location.reload(); }
function shell() {
  const nav = [1, 2, 3].map(g => [h('h2', null, u('g' + g)), ...SECTIONS.filter(s => (s.group || 1) === g).map(s => btn(L(s.title), () => go(s.key), '', { 'data-k': s.key })), g === 3 && btn(u('history'), () => go('history'), '', { 'data-k': 'history' })]);
  const el = h('div.shell' + (S.prev.open ? '.pv' : ''), null,
    h('header.bar', null, btn(u('menu'), () => el.classList.toggle('menu'), 'mb1 ghost'), h('span.st'), h('span.hist', null, btn(u('undo'), undo, 'ghost un'), btn(u('redo'), redo, 'ghost re')), btn(u('preview'), togglePrev, 'sec pvb'), btn(u('publish'), ask, 'pri go')),
    h('nav.side', { 'aria-label': u('panel') }, btn(h('strong', null, L(S.data.settings.name)), () => go(''), 'home', { 'data-k': '' }), langs(), nav, h('div.foot', null, !FRAMED && h('a', { href: SITE, target: '_blank', rel: 'noopener' }, u('open')), FRAMED ? btn(u('open'), () => parent.postMessage({ labClose: 1 }, '*'), 'link') : btn(u('out'), signOut, 'link'))),
    h('div.mid', null, !S.gh && h('p.demo', null, FRAMED ? u('demoFrame') : u('demoOn')), h('main.work')), h('aside.prev', { 'aria-label': u('preview') }, h('div.pb'), h('div.pf', null, h('iframe', { name: 'lab-preview', title: u('preview') }))),
    h('datalist', { id: 'pages' }, ['about/', 'research/', 'people/', 'publications/', 'news/', 'equipment/', 'contact/', ...S.data.pages.map(p => `p/${p.slug || p.id}/`)].map(v => h('option', { value: v }))));
  app.replaceChildren(el); shown = ''; main(); bar(); prevBar(); fitPrev(); preview();
}
let cfg = {};
async function demo() { adopt(await (await fetch('content.json')).json()); shell(); }
function login(msg) {
  const repo = h('input', { type: 'text', id: 'repo', value: cfg.owner && cfg.repo ? `${cfg.owner}/${cfg.repo}` : store(localStorage, 'lab-repo') || '', placeholder: 'owner/repository', autocomplete: 'off', required: true }), token = h('input', { type: 'password', id: 'token', autocomplete: 'off', required: true }), rem = h('input', { type: 'checkbox' }), b = h('button.pri', null, u('signin'));
  app.replaceChildren(h('main.login', null, h('div.lt', null, langs()), h('h1', null, u('panel')), h('form', { onsubmit: async e => {
    e.preventDefault(); const m = /([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(repo.value.trim()); if (!m) return toast(u('eRepo'), null, true); b.disabled = true; b.textContent = u('loading');
    try { await connect(m[1], m[2], token.value.trim(), cfg.branch); store(localStorage, 'lab-repo', `${m[1]}/${m[2]}`); store(rem.checked ? localStorage : sessionStorage, 'lab-token', token.value.trim()); shell(); } catch (x) { err(x); b.disabled = false; b.textContent = u('signin'); }
  } }, h('div.field', null, h('label', { htmlFor: 'repo' }, u('repo')), repo), h('div.field', null, h('label', { htmlFor: 'token' }, u('token')), token), h('div.field', null, h('label.sw', null, rem, h('i'), h('span', null, u('remember'))), h('small', null, u('rememberHelp'))), h('div.row', null, b, btn(u('demo'), () => demo().catch(err), 'ghost'))),
  h('details.more', null, h('summary', null, u('how')), h('ol', null, [1, 2, 3, 4].map(i => h('li', null, u('step' + i)))), h('p', null, h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, u('createToken'))))));
}
addEventListener('beforeunload', e => { if (S.data && !S.gh && !FRAMED && dirty().length) e.preventDefault(); if (S.gh) saveDraft(); });
addEventListener('keydown', e => { if (!S.data || !(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === 's') { e.preventDefault(); if (dirty().length && !busy && !document.querySelector('dialog')) ask(); } else if (!/INPUT|TEXTAREA/.test(e.target.tagName) && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? redo() : undo(); } });
(async () => {
  document.documentElement.lang = S.lang; if (FRAMED) return demo().catch(err);
  cfg = await fetch('config.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
  const t = store(sessionStorage, 'lab-token') || store(localStorage, 'lab-token'), r = cfg.owner && cfg.repo ? [cfg.owner, cfg.repo] : (store(localStorage, 'lab-repo') || '/').split('/');
  if (t && r[0]) { app.textContent = u('loading'); try { await connect(r[0], r[1], t, cfg.branch); return shell(); } catch (e) { err(e); } } login();
})();
