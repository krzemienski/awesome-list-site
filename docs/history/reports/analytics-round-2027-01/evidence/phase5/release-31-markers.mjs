// GET only, signed out: which production JavaScript files (static and lazy) contain each marker string.
const SITE = 'https://awesome.video';
const get = async (p) => (await fetch(SITE + p, { headers: { 'user-agent': 'awesome-audit markers' } })).text();
const version = await get('/api/version');
const html = await get('/');
const queue = [html.match(/s\.src="(\/assets\/[^"]+\.js)"/)[1]], files = new Map();
while (queue.length) {
  const p = queue.shift();
  if (files.has(p)) continue;
  const src = await get(p);
  files.set(p, src);
  for (const m of src.matchAll(/(?:\.\/|["'`]assets\/)([\w.-]+\.js)["'`]/g)) queue.push(`/assets/${m[1]}`);
}
console.log(new Date().toISOString(), version, 'files', files.size);
const marks = { 'doubt text': 'You may still be signed in on this device', 'signout-asked key': 'signout-asked' };
for (const [name, text] of Object.entries(marks)) console.log(name, JSON.stringify([...files].filter(([, s]) => s.includes(text)).map(([p]) => p.slice(8))));
console.log('web-vitals chunk', JSON.stringify([...files.keys()].filter((p) => p.includes('web-vitals'))));
