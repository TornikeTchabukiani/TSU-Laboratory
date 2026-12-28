// გვერდების შაბლონები. იგივე ფაილს იყენებს build.mjs (სერვერზე) და ადმინ-პანელი (გადახედვისთვის).
export const FILES = ['settings','home','about','research','projects','people','publications','news','equipment','contact','pages','labels'];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const vis = a => (a || []).filter(x => x && x.visible !== false);
const slugOf = x => encodeURIComponent(x.slug || x.id);
const color = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;

const MONTHS = ['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'];
const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function fmtDate(iso, lang) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); if (!m) return esc(iso);
  return lang === 'ka' ? `${+m[3]} ${MONTHS[m[2]-1]}, ${m[1]}` : `${+m[3]} ${MONTHS_EN[m[2]-1]} ${m[1]}`;
}

/* ctx: { data, lang, root, media } — root: გზა საიტის ძირამდე, media: ჯერ აუტვირთავი სურათები */
function tools(ctx) {
  const { data, lang, root } = ctx, other = lang === 'ka' ? 'en' : 'ka';
  const raw = v => v == null ? '' : typeof v === 'object' ? (v[lang] || v[other] || '') : v;
  const t = v => esc(raw(v));
  const l = k => t(data.labels[k]);
  const pre = lang === 'en' ? 'en/' : '';
  const href = link => {
    link = String(link || '').trim();
    if (/^(https?:|mailto:|tel:)/i.test(link)) return esc(link);
    if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('//')) return '#';
    if (link.startsWith('media/')) return esc(root + link);
    return esc((root + pre + link.replace(/^\/+/, '')) || './');
  };
  const ext = link => /^https?:/i.test(link || '') ? ' rel="noopener"' : '';
  const src = p => ctx.media?.[p] || (/^https?:/i.test(p) ? esc(p) : esc(root + p));
  const img = (p, alt = '', cls = '', eager) => p ? `<img${cls ? ` class="${cls}"` : ''} src="${src(p)}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">` : '';
  const inline = s => esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => `<img src="${src(u.replace(/&amp;/g, '&'))}" alt="${a}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${href(u.replace(/&amp;/g, '&'))}">${a}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  const md = v => String(raw(v)).replace(/\r/g, '').split(/\n{2,}/).map(b => {
    b = b.trim(); if (!b) return '';
    let m;
    if ((m = /^(#{2,3})\s+(.+)$/.exec(b))) return `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`;
    const lines = b.split('\n');
    if ((m = /^(#{2,3})\s+(.+)$/.exec(lines[0]))) return `<h${m[1].length}>${inline(m[2])}</h${m[1].length}><p>${lines.slice(1).map(inline).join('<br>')}</p>`;
    if (lines.every(x => /^[-*]\s+/.test(x))) return `<ul>${lines.map(x => `<li>${inline(x.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    if (lines.every(x => /^\d+[.)]\s+/.test(x))) return `<ol>${lines.map(x => `<li>${inline(x.replace(/^\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`;
    if (lines.every(x => x.startsWith('>'))) return `<blockquote>${lines.map(x => inline(x.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(b)) return `<figure>${inline(b)}</figure>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
  return { data, lang, root, raw, t, l, href, ext, src, img, md };
}

/* კრისტალური მესრის ნახატი, როცა სურათი ჯერ არ არის ატვირთული */
function lattice(seed) {
  let h = 7; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const kind = h % 4, W = 400, H = 280, pts = [], step = 58, out = [];
  for (let r = -1; r < 7; r++) for (let c = -1; c < 9; c++) {
    let x = c * step, y = r * step * .87;
    if (kind === 0) x += (r & 1) * step / 2;
    if (kind === 1) { x += r * 16; y += c * 7 - 20; }
    if (kind === 2) { x += (r & 1) * step / 2; if ((c + (r & 1 ? 1 : 0)) % 3 === 0) continue; }
    if (kind === 3) { y = r * step; x += ((r & 1) ? 1 : -1) * 6; y += ((c & 1) ? 1 : -1) * 6; }
    pts.push([x, y, (c * 7 + r * 13 + h) % 9]);
  }
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    if (d < step * 1.09) out.push(`M${pts[i][0].toFixed(0)} ${pts[i][1].toFixed(0)}L${pts[j][0].toFixed(0)} ${pts[j][1].toFixed(0)}`);
  }
  return `<svg class="lattice" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${out.join('')}"/>${pts.map(p => `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${p[2] === 0 ? 11 : 6}"${p[2] === 0 ? ' class="hot"' : ''}/>`).join('')}</svg>`;
}
// ლოგოს ფაილის ატვირთვამდე მხოლოდ წარწერა ჩანს
const LOGO = { ka: '<b>თსუ</b>', en: '<b>TSU</b>' };

const COLLECTIONS = { research: 'research', people: 'people', news: 'news' };
export function routes(data) {
  const one = ['', 'about/', 'research/', 'people/', 'publications/', 'news/', 'equipment/', 'contact/'];
  for (const [k, p] of Object.entries(COLLECTIONS)) for (const x of vis(data[k])) one.push(`${p}/${slugOf(x)}/`);
  for (const x of vis(data.pages)) one.push(`p/${slugOf(x)}/`);
  return [...one, ...one.map(r => 'en/' + r)];
}

const sortNews = a => [...a].sort((x, y) => String(y.date).localeCompare(String(x.date)));
const sortPubs = a => a.map((x, i) => [x, i]).sort((p, q) => (q[0].year || 0) - (p[0].year || 0) || p[1] - q[1]).map(p => p[0]);
export const doiUrl = d => d ? 'https://doi.org/' + encodeURI(String(d).trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, '')) : '';

export function bibtex(p) {
  const kind = { article: 'article', conference: 'inproceedings', chapter: 'incollection', book: 'book', thesis: 'phdthesis', preprint: 'misc' }[p.type] || 'misc';
  const key = (String(p.authors || 'lab').split(',')[0].split(/\s+/).pop() + (p.year || '')).replace(/[^\p{L}\d]/gu, '');
  const f = { author: String(p.authors || '').split(/\s*,\s*/).filter(Boolean).join(' and '), title: p.title, [kind === 'article' ? 'journal' : kind === 'phdthesis' ? 'school' : 'booktitle']: p.venue, year: p.year, note: p.details, doi: p.doi };
  return `@${kind}{${key},\n${Object.entries(f).filter(e => e[1]).map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`;
}

export function renderPage(route, ctx) {
  const lang = route.startsWith('en/') ? 'en' : 'ka';
  const path = lang === 'en' ? route.slice(3) : route;
  const T = tools({ ...ctx, lang }), { data, t, l, raw, href, ext, img, md } = T, S = data.settings;

  const pubItem = p => {
    const url = doiUrl(p.doi) || (/^https?:/i.test(p.link || '') ? p.link : p.link?.startsWith('media/') ? p.link : '');
    return `<li class="pub" data-year="${esc(p.year)}" data-type="${esc(p.type)}" data-q="${esc(`${p.title} ${p.authors} ${p.venue}`.toLowerCase())}">
      <h3 lang="">${url ? `<a href="${href(url)}"${ext(url)}>${esc(p.title)}</a>` : esc(p.title)}</h3>
      <p class="authors">${esc(p.authors)}</p>
      <p class="venue"><cite>${esc(p.venue)}</cite>${p.details ? ` ${esc(p.details)}` : ''}${p.year ? ` (${esc(p.year)})` : ''}</p>
      <p class="pubtools"><span class="tag">${l(p.type)}</span><button type="button" class="bib" data-bib="${esc(bibtex(p))}" data-done="${l('copied')}">${l('copyBib')}</button></p></li>`;
  };
  const face = p => p.photo ? img(p.photo, raw(p.name)) : `<span class="mono" aria-hidden="true">${esc(raw(p.name).trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join(''))}</span>`;
  const person = p => `<li><a class="person" href="${href(`people/${slugOf(p)}/`)}"><span class="face">${face(p)}</span><strong>${t(p.name)}</strong><span>${t(p.role)}</span></a></li>`;
  const resItem = (r, tag = 'h3') => `<li><a class="res" href="${href(`research/${slugOf(r)}/`)}"><span class="pic">${r.image ? img(r.image) : lattice(r.id)}</span><span class="tx"><${tag}>${t(r.title)}</${tag}><span class="sum">${t(r.summary)}</span></span></a></li>`;
  const newsItem = n => `<li><a class="nw${n.image ? ' has' : ''}" href="${href(`news/${slugOf(n)}/`)}"><time datetime="${esc(n.date)}">${fmtDate(n.date, lang)}</time><span class="tx"><h3>${t(n.title)}</h3><span class="sum">${t(n.summary)}</span></span>${n.image ? `<span class="pic">${img(n.image)}</span>` : ''}</a></li>`;
  const eqItem = e => `<li class="eq"><div class="pic">${e.image ? img(e.image, raw(e.name)) : lattice(e.id + 'q')}</div><h3>${t(e.name)}</h3>${e.model ? `<p class="model">${l('model')}: ${esc(e.model)}</p>` : ''}<p>${t(e.summary)}</p></li>`;
  const empty = `<p class="empty">${l('empty')}</p>`;
  const list = (cls, a, f) => a.length ? `<ul class="${cls}">${a.map(x => f(x)).join('')}</ul>` : empty;
  const head = (title, intro) => `<header class="ph"><div class="wrap"><h1>${title}</h1>${intro ? `<p class="lead">${intro}</p>` : ''}</div></header>`;

  const blocks = {
    research: n => list('reslist', vis(data.research).slice(0, n), x => resItem(x)),
    news: n => list('newslist', sortNews(vis(data.news)).slice(0, n), newsItem),
    publications: n => { const a = vis(data.publications), s = a.filter(p => p.selected); return list('publist', sortPubs(s.length ? s : a).slice(0, n), pubItem); },
    people: n => list('people', vis(data.people).filter(p => p.group !== 'alumni').slice(0, n), person),
    equipment: n => list('eqlist', vis(data.equipment).slice(0, n), eqItem)
  };

  let title = '', desc = '', main = '', found = true;
  const [sec, slug] = path.split('/');
  const pick = k => vis(data[k]).find(x => slugOf(x) === slug);

  if (path === '') {
    const H = data.home, sims = H.showSim ? vis(H.sims) : []; desc = raw(H.intro);
    const btn = (b, k, c) => raw(b) ? `<a class="btn ${c}" href="${href(k)}"${ext(k)}>${t(b)}</a>` : '';
    main = `<section class="hero${H.image ? ' photo' : ''}">${H.image ? img(H.image, '', 'bg', true) : ''}
      <div class="wrap hg"><div class="ht"><h1>${t(H.title)}</h1><p>${t(H.intro)}</p><div class="btns">${btn(H.button1, H.button1Link, 'solid')}${btn(H.button2, H.button2Link, 'line')}</div></div>
      ${sims.length ? `<div class="stage"><div class="tabs">${sims.map((m, i) => `<button type="button" aria-pressed="${!i}" data-kind="${esc(m.kind)}" data-label="${t(m.label)}" data-curve="${t(m.curve)}" data-hint="${i}">${t(m.title).replace(/(ფოტო|პარა)(?=[ა-ჰ]{4})/g, "$1&shy;").replace(/სტიმულირ/g, "სტიმუ&shy;ლირ").replace(/მყარსხეულ/g, "მყარ&shy;სხეულ")}</button>`).join('')}</div><canvas id="scene" aria-hidden="true"></canvas></div>` : ''}</div>
      ${sims.length ? `<div class="sim"><canvas id="curve" aria-hidden="true"></canvas><div class="wrap ctl"><label for="field"><span id="flabel">${t(sims[0].label)}</span> <output id="fout" for="field"></output></label><input id="field" type="range" min="0" max="1000" value="0"><div class="hints">${sims.map((m, i) => `<p${i ? ' class="off"' : ''}>${t(m.hint)}</p>`).join('')}</div></div></div>` : ''}
      </section>` + vis(H.sections).filter(s => blocks[s.kind]).map(s => `<section class="band b-${esc(s.kind)}"><div class="wrap"><div class="sh"><h2>${t(s.title)}</h2><a href="${href(s.kind + '/')}">${l('all_' + s.kind)}</a></div>${blocks[s.kind](+s.count || 4)}</div></section>`).join('');
  } else if (sec === 'about') {
    const A = data.about; title = raw(A.title); desc = raw(A.lead);
    main = head(t(A.title), t(A.lead)) + (A.image ? `<div class="wrap wide">${img(A.image, raw(A.title), '', true)}</div>` : '') +
      (vis(A.facts).length ? `<div class="wrap"><dl class="facts">${vis(A.facts).map(f => `<div><dt>${t(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl></div>` : '') + `<div class="wrap prose">${md(A.body)}</div>`;
  } else if (sec === 'contact') {
    const C = data.contact; title = raw(C.title); desc = raw(C.lead);
    const row = (k, v) => v ? `<div><dt>${l(k)}</dt><dd>${v}</dd></div>` : '';
    main = head(t(C.title), t(C.lead)) + `<div class="wrap"><dl class="contact">${row('address', t(C.address) + (C.mapLink ? `<br><a href="${href(C.mapLink)}"${ext(C.mapLink)}>${l('map')}</a>` : ''))}${row('room', t(C.room))}${row('email', C.email && `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>`)}${row('phone', C.phone && `<a href="tel:${esc(C.phone.replace(/[^+\d]/g, ''))}">${esc(C.phone)}</a>`)}${row('hours', t(C.hours))}</dl></div><div class="wrap prose">${md(C.body)}</div>`;
  } else if (sec === 'research' && !slug) {
    title = raw(data.labels.researchTitle); desc = raw(data.labels.researchIntro);
    const pr = vis(data.projects), dd = (k, v) => v ? `<div><dt>${l(k)}</dt><dd>${v}</dd></div>` : '';
    main = head(l('researchTitle'), l('researchIntro')) + `<div class="wrap">${list('reslist', vis(data.research), x => resItem(x, 'h2'))}</div>` +
      (pr.length ? `<section class="band tint"><div class="wrap"><div class="sh"><h2>${l('projectsTitle')}</h2></div><ul class="projects">${[...pr].sort((a, b) => (a.status === 'done') - (b.status === 'done')).map(p => `<li><span class="tag ${p.status === 'done' ? '' : 'on'}">${l(p.status || 'active')}</span><h3>${p.link ? `<a href="${href(p.link)}"${ext(p.link)}>${t(p.title)}</a>` : t(p.title)}</h3><p>${t(p.summary)}</p><dl>${dd('years', esc(p.years))}${dd('funder', t(p.funder))}${dd('projectLead', t(p.lead))}</dl></li>`).join('')}</ul></div></section>` : '');
  } else if (sec === 'people' && !slug) {
    title = raw(data.labels.peopleTitle); desc = raw(data.labels.peopleIntro);
    const all = vis(data.people);
    main = head(l('peopleTitle'), l('peopleIntro')) + `<div class="wrap">${['head', 'staff', 'students', 'alumni'].map(g => { const a = all.filter(p => (p.group || 'staff') === g); return a.length ? `<section class="group"><h2>${l(g)}</h2>${list('people', a, person)}</section>` : ''; }).join('') || empty}</div>`;
  } else if (sec === 'publications') {
    title = raw(data.labels.publicationsTitle); desc = raw(data.labels.publicationsIntro);
    const a = sortPubs(vis(data.publications)), ys = [...new Set(a.map(p => p.year))], ts = [...new Set(a.map(p => p.type))];
    main = head(l('publicationsTitle'), l('publicationsIntro')) + `<div class="wrap"><form class="filter" role="search"><input id="q" type="search" placeholder="${l('search')}" aria-label="${l('search')}"><select id="fy" aria-label="${l('years')}"><option value="">${l('allYears')}</option>${ys.map(y => `<option>${esc(y)}</option>`).join('')}</select><select id="ft" aria-label="${l('allTypes')}"><option value="">${l('allTypes')}</option>${ts.map(x => `<option value="${esc(x)}">${l(x)}</option>`).join('')}</select></form>
      ${ys.map(y => `<section class="year"><h2>${esc(y)}</h2><ul class="publist">${a.filter(p => p.year === y).map(pubItem).join('')}</ul></section>`).join('') || empty}<p class="empty" id="none" role="status" hidden>${l('noResults')}</p></div>`;
  } else if (sec === 'news' && !slug) {
    title = raw(data.labels.newsTitle); desc = raw(data.labels.newsIntro);
    main = head(l('newsTitle'), l('newsIntro')) + `<div class="wrap">${list('newslist', sortNews(vis(data.news)), newsItem)}</div>`;
  } else if (sec === 'equipment') {
    title = raw(data.labels.equipmentTitle); desc = raw(data.labels.equipmentIntro);
    main = head(l('equipmentTitle'), l('equipmentIntro')) + `<div class="wrap">${list('eqlist', vis(data.equipment), eqItem)}</div>`;
  } else if (sec === 'people' && pick('people')) {
    const p = pick('people'); title = raw(p.name); desc = raw(p.role);
    const a = (k, u, tx) => u ? `<li><a href="${href(u)}"${ext(u)}>${tx || k}</a></li>` : '';
    main = `<article class="wrap profile"><div class="face">${face(p)}</div><div><p class="back"><a href="${href('people/')}">${l('peopleTitle')}</a></p><h1>${t(p.name)}</h1><p class="lead">${t(p.role)}</p><ul class="plinks">${a('', p.email && 'mailto:' + p.email, esc(p.email))}${a('', p.phone && 'tel:' + p.phone.replace(/[^+\d]/g, ''), esc(p.phone))}${a('ORCID', p.orcid && (/^https?:/.test(p.orcid) ? p.orcid : 'https://orcid.org/' + p.orcid))}${a('Google Scholar', p.scholar)}${a(l('website'), p.website)}</ul>${raw(p.interests) ? `<h2>${l('interests')}</h2><p>${t(p.interests)}</p>` : ''}<div class="prose">${md(p.bio)}</div></div></article>`;
  } else if ((sec === 'research' || sec === 'news') && pick(sec)) {
    const x = pick(sec); title = raw(x.title); desc = raw(x.summary);
    main = `<article><header class="ph"><div class="wrap"><p class="back"><a href="${href(sec + '/')}">${l(sec + 'Title')}</a></p><h1>${t(x.title)}</h1>${x.date ? `<time datetime="${esc(x.date)}">${fmtDate(x.date, lang)}</time>` : ''}<p class="lead">${t(x.summary)}</p></div></header>${x.image ? `<div class="wrap wide">${img(x.image, raw(x.title), '', true)}</div>` : sec === 'research' ? `<div class="wrap wide">${lattice(x.id)}</div>` : ''}<div class="wrap prose">${md(x.body)}</div></article>`;
  } else if (sec === 'p' && pick('pages')) {
    const x = pick('pages'); title = raw(x.title); desc = raw(x.lead);
    main = head(t(x.title), t(x.lead)) + (x.image ? `<div class="wrap wide">${img(x.image, raw(x.title), '', true)}</div>` : '') + `<div class="wrap prose">${md(x.body)}</div>`;
  } else {
    found = false; title = raw(data.labels.notFound);
    main = head(l('notFound'), l('notFoundText')) + `<div class="wrap"><p><a class="btn blue" href="${href('')}">${l('home')}</a></p></div>`;
  }

  const R = T.root, alt = lang === 'ka' ? 'en' : 'ka', altRoute = found ? (alt === 'en' ? 'en/' : '') + path : (alt === 'en' ? 'en/' : '');
  const logo = S.logo ? img(S.logo, raw(S.university), '', true) : LOGO[lang];
  const links = vis(S.nav).map(n => { const cur = n.link && !/^https?:/.test(n.link) && path.startsWith(n.link); return `<li><a href="${href(n.link)}"${ext(n.link)}${cur ? ` aria-current="${path === n.link ? 'page' : 'true'}"` : ''}>${t(n.label)}</a></li>`; }).join('');
  const C = data.contact;
  const body = `<a class="skip" href="#main">${l('skip')}</a>
<header class="top"><div class="wrap"><a class="brand" href="${href('')}"><span class="mark">${logo}</span><span class="bn">${t(S.name)}</span></a>
<nav id="nav" aria-label="${l('menu')}"><ul>${links}</ul></nav>
<a class="lang" href="${esc(R + altRoute) || './'}" hreflang="${alt}" lang="${alt}"><span>${alt === 'en' ? 'English' : 'ქართული'}</span><abbr aria-hidden="true">${alt === 'en' ? 'EN' : 'ქა'}</abbr></a>
<button class="burger" type="button" aria-expanded="false" aria-controls="nav"><i></i><span>${l('menu')}</span></button></div></header>
${S.sampleNotice ? `<p class="notice">${l('sample')}</p>` : ''}
<main id="main" tabindex="-1">${main}</main>
<footer><div class="wrap"><div class="fname"><strong>${t(S.name)}</strong><p>${t(S.university)}</p></div><address>${t(C.address)}${C.email ? `<br><a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : ''}${C.phone ? `<br>${esc(C.phone)}` : ''}</address><ul>${vis(S.links).map(x => `<li><a href="${href(x.link)}"${ext(x.link)}>${t(x.label)}</a></li>`).join('')}<li><a href="${esc(R)}admin/" rel="nofollow">${l('admin')}</a></li></ul></div></footer>`;

  const full = title ? `${title} | ${raw(S.name)}` : raw(S.name);
  const base = (S.siteUrl || ctx.siteUrl || '').replace(/\/*$/, '/');
  const abs = r => esc(base + r), can = base.length > 1 && found;
  const og = path === '' ? data.home.image : (slug && pick(sec === 'p' ? 'pages' : sec)?.image) || data.home.image;
  const vars = `--main:${color(S.mainColor, '#0066b2')};--hot:${color(S.accentColor, '#dcaf6c')}`;
  // ვერსიის ნიშანი, რომ განახლების შემდეგ ბრაუზერმა ძველი დიზაინი არ გამოიყენოს
  const ver = ctx.version ? `?v=${ctx.version}` : '';
  const html = `<!DOCTYPE html>
<html lang="${lang}" style="${vars}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(String(desc).slice(0, 200))}">
${S.indexing && found ? '' : '<meta name="robots" content="noindex">'}
${can ? `<link rel="canonical" href="${abs(route)}"><link rel="alternate" hreflang="ka" href="${abs(path)}"><link rel="alternate" hreflang="en" href="${abs('en/' + path)}"><meta property="og:url" content="${abs(route)}">${og ? `<meta property="og:image" content="${/^https?:/.test(og) ? esc(og) : abs(og)}">` : ''}` : ''}
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(String(desc).slice(0, 200))}"><meta property="og:type" content="website"><meta name="theme-color" content="${color(S.mainColor, '#0066b2')}">
${S.logo ? `<link rel="icon" href="${T.src(S.logo)}">` : `<link rel="icon" href="${esc(R)}assets/icon.svg" type="image/svg+xml">`}<link rel="preload" href="${esc(R)}assets/fonts/firago-${lang === 'ka' ? 'georgian' : 'latin'}-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${esc(R)}assets/style.css${ver}"></head>
<body>${body}<script type="module" src="${esc(R)}assets/site.js${ver}"></script></body></html>`;
  return { html, body, title: full, lang, vars, found };
}
