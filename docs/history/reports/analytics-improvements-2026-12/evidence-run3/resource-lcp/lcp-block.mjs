// One-off measurement driver for the analytics brief (WS1-WS3). Not part of the
// repo. Usage: node lcp-profile.mjs <cdpPort> <url> [runs]
// Each run: fresh browser context (first visit, no storage), cache disabled,
// 390x844 @2x mobile, 150 ms latency, 1.6 Mbps down, 750 Kbps up, 4x CPU.
const [port, url, runsArg] = process.argv.slice(2);
const runs = Number(runsArg ?? 3);

const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

let nextId = 1;
const pending = new Map();
const listeners = [];
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    data.error ? reject(new Error(data.error.message)) : resolve(data.result);
  } else if (data.method) {
    for (const listener of listeners) listener(data);
  }
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

const OBSERVER = `
  try { localStorage.setItem('umami.disabled', '1'); } catch {}
  window.__lcp = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      const el = e.element;
      window.__lcp.push({
        startTime: Math.round(e.startTime),
        size: e.size,
        url: e.url ? e.url.replace(location.origin, '') : '',
        tag: el ? el.tagName.toLowerCase() : null,
        cls: el && typeof el.className === 'string' ? el.className.slice(0, 80) : null,
        text: el && el.textContent ? el.textContent.trim().slice(0, 60) : null,
      });
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  window.__lt = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
`;

const interesting = (u) => {
  const path = u.replace(/^https?:\/\/[^/]+/, '');
  if (path.startsWith('/api/')) return path.split('?')[0] + (path.includes('level=') ? '?' + path.split('?')[1] : '');
  if (/\/assets\/.+\.js$/.test(path)) return path;
  return null;
};

async function oneRun(index) {
  // Headless Chrome reports only its default tab as visible, and a hidden page
  // records no LCP, so every run uses that tab and starts from cleared
  // cache, cookies and site storage (a first visit).
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const targetId = list.find((t) => t.type === 'page').id;
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable');
  await s('Page.bringToFront');
  await s('Network.enable');
  await s('Page.navigate', { url: 'about:blank' });
  await new Promise((r) => setTimeout(r, 300));
  await s('Network.clearBrowserCache');
  await s('Network.clearBrowserCookies');
  await s('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'local_storage,session_storage,indexeddb,cache_storage,service_workers,cookies' });
  await s('Network.setCacheDisabled', { cacheDisabled: true });
  await s('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
  await s('Emulation.setCPUThrottlingRate', { rate: 4 });
  await s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await s('Network.setBlockedURLs', { urls: process.env.BLOCK ? process.env.BLOCK.split(',') : [] });
  const { identifier } = await s('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVER });

  const reqs = new Map();
  let t0 = null;
  const listener = (ev) => {
    if (ev.sessionId !== sessionId) return;
    const p = ev.params;
    if (ev.method === 'Network.requestWillBeSent') {
      if (t0 === null && p.type === 'Document') t0 = p.timestamp;
      const name = p.type === 'Document' ? 'document' : interesting(p.request.url);
      if (name) reqs.set(p.requestId, { name, start: p.timestamp });
    } else if (ev.method === 'Network.responseReceived' && reqs.has(p.requestId)) {
      reqs.get(p.requestId).status = p.response.status;
      reqs.get(p.requestId).firstByte = p.timestamp;
    } else if (ev.method === 'Network.loadingFinished' && reqs.has(p.requestId)) {
      reqs.get(p.requestId).end = p.timestamp;
    }
  };
  listeners.push(listener);
  await s('Page.navigate', { url });
  await new Promise((r) => setTimeout(r, 15000));
  const { result } = await s('Runtime.evaluate', {
    expression: `JSON.stringify({diag: {paint: performance.getEntriesByType('paint').map(p=>[p.name,Math.round(p.startTime)]), res: performance.getEntriesByType('resource').filter(r=>true).map(r=>[r.name.split('/').pop().slice(0,40), Math.round(r.startTime), Math.round(r.responseEnd), r.initiatorType, r.transferSize, r.encodedBodySize, r.renderBlockingStatus]), lt: window.__lt, fonts: [...document.fonts].filter(f=>f.status!=='unloaded').map(f=>[f.family,f.weight,f.status]), lcpAll: window.__lcp}, visibility: document.visibilityState, lcp: window.__lcp, title: document.title, h1: document.querySelector('h1')?.textContent?.trim().slice(0,60), cards: document.querySelectorAll('a[href^="/resource/"]').length, innerWidth})`,
    returnByValue: true,
  });
  listeners.splice(listeners.indexOf(listener), 1);
  await s('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await s('Emulation.setCPUThrottlingRate', { rate: 1 });
  await s('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Target.detachFromTarget', { sessionId });
  const page = JSON.parse(result.value);
  const ms = (t) => (t === undefined || t0 === null ? null : Math.round((t - t0) * 1000));
  const timeline = [...reqs.values()]
    .map((r) => ({ name: r.name, status: r.status, start: ms(r.start), firstByte: ms(r.firstByte), end: ms(r.end) }))
    .sort((a, b) => a.start - b.start);
  const final = page.lcp.at(-1) ?? null;
  return { diag: page.diag, run: index + 1, lcpMs: final?.startTime ?? null, lcpElement: final, page: { title: page.title, h1: page.h1, cards: page.cards, innerWidth: page.innerWidth, visibility: page.visibility }, timeline };
}

const results = [];
for (let i = 0; i < runs; i++) results.push(await oneRun(i));
const sorted = results.map((r) => r.lcpMs).filter((v) => v !== null).sort((a, b) => a - b);
const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
console.log(JSON.stringify({ url, profile: '390x844@2x mobile, latency 150 ms, 1.6 Mbps down, 750 Kbps up, CPU 4x, cache disabled, default visible tab with cache, cookies and site storage cleared before each run', runs: results, lcpMsRuns: results.map((r) => r.lcpMs), lcpMsMedian: median }, null, 1));
ws.close();
