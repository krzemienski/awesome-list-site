// usage: node closing-initial-js.mjs   (GET only, signed out)
// First-load JavaScript = the home page's module entry plus every file it imports statically, each compressed on its own, then summed.
import zlib from 'node:zlib';
const SITE = 'https://awesome.video';
const UA = { headers: { 'user-agent': 'awesome-audit initial-js' } };
const text = async (p) => { const r = await fetch(SITE + p, UA); if (r.status !== 200) throw new Error(`${p} ${r.status}`); return r.text(); };
const version = () => text('/api/version');
console.log(`${new Date().toISOString()} /api/version ${await version()}`);
const html = await text('/');
const entry = html.match(/s\.src="(\/assets\/[^"]+\.js)"/)[1]; // the page injects its entry from an inline script
const preload = [...html.matchAll(/<link rel="modulepreload"[^>]*href="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
const seen = new Map(), queue = [entry];
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue;
  const src = await text(p);
  seen.set(p, src);
  // static forms only: import x from"./a.js", export{..}from"./a.js", import"./a.js" (import("./a.js") is lazy)
  for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*)["']\.\/([\w.-]+\.js)["']/g)) queue.push(`/assets/${m[1]}`);
}
const total = [0, 0, 0];
for (const [p, src] of seen) {
  const b = Buffer.from(src);
  const n = [b.length, zlib.gzipSync(b, { level: 9 }).length, zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length];
  n.forEach((v, i) => { total[i] += v; });
  console.log(p.slice(8), ...n);
}
console.log(`entry ${entry.slice(8)} files ${seen.size} TOTAL raw/gzip/br ${total.join(' ')}`);
console.log(`modulepreload links in the HTML that are not in this set: ${JSON.stringify(preload.filter((p) => !seen.has(p)))}`);
console.log(`end ${new Date().toISOString()} /api/version ${await version()}`);
console.log(`files containing tooltip.open: ${JSON.stringify([...seen].filter(([, s]) => s.includes("tooltip.open")).map(([p]) => p.slice(8)))}`);
