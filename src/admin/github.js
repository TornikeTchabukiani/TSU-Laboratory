// GitHub API: კითხვა და ერთ კომიტად ჩაწერა
const API = 'https://api.github.com';
export class GhError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const enc = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

export function github({ owner, repo, token, branch }) {
  const root = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  async function call(path, body, method) {
    let r; try { r = await fetch(API + root + path, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); }
    catch { throw new GhError(0, 'network'); }
    if (!r.ok) throw new GhError(r.status, (await r.json().catch(() => ({}))).message || r.statusText);
    return r.json();
  }
  const api = {
    branch,
    async connect() { const r = await call(''); if (r.permissions && !r.permissions.push) throw new GhError(403, 'read only'); api.branch = branch || r.default_branch; },
    async tree(ref) {
      const commit = ref || (await call(`/git/ref/heads/${api.branch}`)).object.sha, c = await call(`/git/commits/${commit}`), t = await call(`/git/trees/${c.tree.sha}?recursive=1`);
      return { commit, tree: c.tree.sha, files: Object.fromEntries(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])) };
    },
    async json(sha) { return JSON.parse(dec((await call(`/git/blobs/${sha}`)).content)); },
    async commit(head, message, texts, binaries) {
      const tree = [];
      for (const [path, content] of Object.entries(texts)) tree.push({ path, mode: '100644', type: 'blob', sha: (await call('/git/blobs', { content: enc(content), encoding: 'base64' })).sha });
      for (const [path, url] of Object.entries(binaries)) tree.push({ path, mode: '100644', type: 'blob', sha: (await call('/git/blobs', { content: url.split(',')[1], encoding: 'base64' })).sha });
      const t = await call('/git/trees', { base_tree: head.tree, tree }), c = await call('/git/commits', { message, tree: t.sha, parents: [head.commit] });
      await call(`/git/refs/heads/${api.branch}`, { sha: c.sha, force: false }, 'PATCH');
      return { commit: c.sha, shas: Object.fromEntries(tree.map(x => [x.path, x.sha])) };
    },
    history: () => call(`/commits?path=content&sha=${encodeURIComponent(api.branch)}&per_page=30`)
  };
  return api;
}

const db = () => new Promise((ok, no) => { const r = indexedDB.open('lab-admin', 1); r.onupgradeneeded = () => r.result.createObjectStore('drafts'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { try { const d = await db(); return await new Promise((ok, no) => { const q = fn(d.transaction('drafts', mode).objectStore('drafts')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } catch { return undefined; } };
export const drafts = { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) };
