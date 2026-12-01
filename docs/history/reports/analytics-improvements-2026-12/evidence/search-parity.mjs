// One-off check for WS5. Not part of the repo.
// Usage: node search-parity.mjs <cdpPort> <origin> <query>...
// For each query: the crawler HTML of /search?q= (Googlebot user agent) and
// the hydrated page in a browser, compared on the "Matching categories" links
// and the first 24 result links, in order.
const [port, origin, ...queries] = process.argv.slice(2);
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let nextId = 1;
const pending = new Map();
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    data.error ? reject(new Error(data.error.message)) : resolve(data.result);
  }
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const crawler = async (q) => {
  const html = await (await fetch(`${origin}/search?q=${encodeURIComponent(q)}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' },
  })).text();
  const section = (heading) => {
    const start = html.indexOf(`<h2>${heading}</h2>`);
    if (start === -1) return [];
    const end = html.indexOf('<h2>', start + 4);
    return [...html.slice(start, end === -1 ? undefined : end).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  };
  return { categories: section('Matching categories'), results: section('Results').filter((h) => h.startsWith('/resource/')).slice(0, 24) };
};

const out = [];
for (const q of queries) {
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable');
  await s('Page.bringToFront');
  await s('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url: `${origin}/search?q=${encodeURIComponent(q)}` });
  await sleep(7000);
  const { result } = await s('Runtime.evaluate', {
    expression: `JSON.stringify({
      categories: [...document.querySelectorAll('[data-testid=search-category-matches] a')].map((a) => a.getAttribute('href')),
      categoryText: [...document.querySelectorAll('[data-testid=search-category-matches] a')].map((a) => a.textContent.trim()),
      results: [...new Set([...document.querySelectorAll('[data-testid=search-results-grid] a[href^="/resource/"]')].map((a) => a.getAttribute('href')))].slice(0, 24),
      count: document.querySelector('[data-testid=text-result-count]')?.textContent?.trim(),
      empty: document.querySelector('[data-testid=text-no-results]')?.textContent?.trim().slice(0, 120) ?? null,
      emptyCategories: [...document.querySelectorAll('[data-testid=search-empty-categories] a')].map((a) => a.getAttribute('href')),
    })`,
    returnByValue: true,
  });
  await send('Target.disposeBrowserContext', { browserContextId });
  const hydrated = JSON.parse(result.value);
  const fromCrawler = await crawler(q);
  out.push({
    query: q,
    crawler: fromCrawler,
    hydrated,
    categoriesMatch: JSON.stringify(fromCrawler.categories) === JSON.stringify(hydrated.categories),
    first24Match: JSON.stringify(fromCrawler.results) === JSON.stringify(hydrated.results),
  });
}
ws.close();
console.log(JSON.stringify(out, null, 1));
