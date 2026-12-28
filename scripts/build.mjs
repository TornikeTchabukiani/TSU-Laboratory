// content/*.json → dist/ (სრულად სტატიკური საიტი, დამოკიდებულებების გარეშე)
import { readFile, writeFile, mkdir, rm, cp, access, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILES, routes, renderPage, vis } from '../src/site/render.js';

const ROOT = join(fileURLToPath(import.meta.url), '../..'), OUT = join(ROOT, 'dist');
const env = process.env, [owner, repo] = (env.GITHUB_REPOSITORY || '/').split('/');

export async function build() {
  const data = {};
  for (const f of FILES) data[f] = JSON.parse(await readFile(join(ROOT, 'content', f + '.json'), 'utf8'));
  // SITE_URL-ს GitHub Actions აწვდის; ადმინ-პანელში ჩაწერილი მისამართი უპირატესია
  const siteUrl = env.SITE_URL || '';
  const base = (data.settings.siteUrl || siteUrl).replace(/\/*$/, '/');
  await rm(OUT, { recursive: true, force: true }); await mkdir(OUT, { recursive: true });
  const version = (env.GITHUB_SHA || Date.now().toString(36)).slice(0, 10), all = routes(data);
  if (new Set(all).size !== all.length) throw new Error('ორ ჩანაწერს ერთი და იგივე მისამართი აქვს: ' + all.filter((r, i) => all.indexOf(r) !== i).join(', '));
  for (const r of all) {
    const depth = r.split('/').length - 1, page = renderPage(r, { data, root: '../'.repeat(depth), siteUrl, version });
    const dir = join(OUT, decodeURIComponent(r)); await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), page.html);
  }
  const pathRoot = base.length > 1 ? new URL(base).pathname : '/';
  await writeFile(join(OUT, '404.html'), renderPage('404/', { data, root: pathRoot, siteUrl, version }).html);
  await cp(join(ROOT, 'src/site'), join(OUT, 'assets'), { recursive: true });
  await cp(join(ROOT, 'src/admin'), join(OUT, 'admin'), { recursive: true });
  // იმპორტებსაც იგივე ვერსია ემატება, თორემ ბრაუზერი ძველ და ახალ ფაილებს ერთმანეთში აურევს
  for (const d of ['assets', 'admin']) for (const f of await readdir(join(OUT, d))) if (/\.js$/.test(f)) await writeFile(join(OUT, d, f), (await readFile(join(OUT, d, f), 'utf8')).replace(/(from '\.{1,2}\/[\w./-]+\.js)'/g, `$1?v=${version}'`));
  await writeFile(join(OUT, 'admin/index.html'), (await readFile(join(OUT, 'admin/index.html'), 'utf8')).replace(/(style\.css|admin\.css|admin\.js)"/g, `$1?v=${version}"`));
  await access(join(ROOT, 'media')).then(() => cp(join(ROOT, 'media'), join(OUT, 'media'), { recursive: true })).catch(() => {});
  // ადმინ-პანელის სასინჯი რეჟიმისთვის, დამალული ჩანაწერების გარეშე
  const pub = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? vis(v) : v]));
  await writeFile(join(OUT, 'admin/content.json'), JSON.stringify(pub));
  await writeFile(join(OUT, 'admin/config.json'), JSON.stringify({ owner: owner || '', repo: repo || '', branch: env.GITHUB_REF_NAME || 'main' }));
  await writeFile(join(OUT, 'version.json'), JSON.stringify({ commit: env.GITHUB_SHA || 'local' }));
  await writeFile(join(OUT, '.nojekyll'), '');
  await writeFile(join(OUT, 'robots.txt'), data.settings.indexing ? `User-agent: *\nDisallow: ${pathRoot}admin/\n${base.length > 1 ? `Sitemap: ${base}sitemap.xml\n` : ''}` : 'User-agent: *\nAllow: /\n');
  if (base.length > 1) await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.map(r => `<url><loc>${base}${r}</loc></url>`).join('')}</urlset>`);
  return all.length;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`${await build()} გვერდი აიწყო dist/ საქაღალდეში`);
