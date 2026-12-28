// საიტის ინტერაქტიული ნაწილი. ყველა გვერდი ამის გარეშეც იკითხება.
import { sim } from './sims.js';
export function init() {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const burger = $('.burger'), top = $('.top');
  if (burger) {
    const set = o => { top.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
    burger.onclick = () => set(!top.classList.contains('open'));
    top.onkeydown = e => { if (e.key === 'Escape' && top.classList.contains('open')) { set(false); burger.focus(); } };
  }
  const q = $('#q');
  if (q) {
    const y = $('#fy'), ty = $('#ft'), run = () => {
      const w = q.value.toLowerCase().trim().split(/\s+/); let n = 0;
      for (const s of $$('.year')) {
        let k = 0;
        for (const p of s.querySelectorAll('.pub')) { p.hidden = !(w.every(x => p.dataset.q.includes(x)) && (!y.value || p.dataset.year === y.value) && (!ty.value || p.dataset.type === ty.value)); k += !p.hidden; }
        s.hidden = !k; n += k;
      }
      $('#none').hidden = !!n;
    };
    q.oninput = y.onchange = ty.onchange = run; q.form.onsubmit = e => e.preventDefault();
  }
  for (const b of $$('.bib')) b.onclick = async () => {
    const old = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.bib); }
    catch { const a = document.createElement('textarea'); a.value = b.dataset.bib; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = b.dataset.done; setTimeout(() => b.textContent = old, 1600);
  };
  sim();
}

if (!document.documentElement.hasAttribute('data-manual')) {
  init();
  // ადმინ-პანელის გადახედვის ფანჯარაში ბმულზე დაჭერა პანელს ეგზავნება
  if (window.name === 'lab-preview') document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.getAttribute('href').startsWith('#')) return;
    e.preventDefault(); parent.postMessage({ labPreview: a.getAttribute('href') }, '*');
  });
}
