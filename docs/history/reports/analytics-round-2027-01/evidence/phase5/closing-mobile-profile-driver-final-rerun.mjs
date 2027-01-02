// usage: node closing-mobile-profile-driver-run3.mjs <browser-ws-url> <out.json | --check>
// Same profile as run2; one warm-up load per page, then three recorded runs of each of the five pages. --check only connects.
import { writeFileSync } from 'node:fs';
const [wsUrl, out] = process.argv.slice(2);
const SITE = 'https://awesome.video';
const PAGES = ['/', '/tag/streaming'];
const NET = { offline: false, latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8 };
const CPU = 4;
const ANALYTICS = /(^|\.)(i\.replit\.com|google-analytics\.com|analytics\.google\.com|googletagmanager\.com|mixpanel\.com|mxpnl\.com|posthog\.com|amplitude\.com)$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws failed')); });
let seq = 0; const pending = new Map(); const listeners = new Set();
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.rej(new Error(p.method + ': ' + msg.error.message)) : p.res(msg.result); }
  else listeners.forEach((f) => f(msg));
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej, method }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const PROBE = `(() => {
  const p = window.__p = { lcp: null, cls: 0, shifts: [], ready: null };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { const el = e.element;
    p.lcp = { t: e.startTime, size: e.size, url: e.url || '', element: el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].slice(0, 3).join('.') : '') : '(removed)', text: el ? (el.textContent || '').trim().slice(0, 60) : '' }; } })
    .observe({ type: 'largest-contentful-paint', buffered: true });
  let win = 0, first = 0, last = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue;
    if (win && e.startTime - last < 1000 && e.startTime - first < 5000) win += e.value; else { win = e.value; first = e.startTime; }
    last = e.startTime; p.cls = Math.max(p.cls, win); } }).observe({ type: 'layout-shift', buffered: true });
  const tick = () => { const r = document.querySelector('#root');
    if (document.readyState !== 'loading' && r && r.children.length && !document.querySelector('#ssr-seo-hold') &&
        [r, ...r.querySelectorAll('*')].slice(0, 50).some((n) => Object.keys(n).some((k) => k.startsWith('__reactFiber') || k.startsWith('__reactContainer') && n !== r))) p.ready = performance.now();
    else setTimeout(tick, 25); };
  tick();
})()`;

async function load(path) {
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const reqs = new Map(); const blocked = []; const errors = []; let lastNet = Date.now(); let loaded = false;
  const on = (m) => {
    if (m.sessionId !== s) return; const d = m.params;
    if (m.method === 'Network.requestWillBeSent') { lastNet = Date.now(); reqs.set(d.requestId, { url: d.request.url, method: d.request.method, type: d.type, decoded: 0, encoded: 0 }); }
    if (m.method === 'Network.dataReceived') { const r = reqs.get(d.requestId); if (r) r.decoded += d.dataLength; }
    if (m.method === 'Network.loadingFinished') { lastNet = Date.now(); const r = reqs.get(d.requestId); if (r) { r.encoded = d.encodedDataLength; r.done = d.timestamp; } }
    if (m.method === 'Network.responseReceived') { const r = reqs.get(d.requestId); if (r) { r.status = d.response.status; r.type = d.type; r.respTs = d.timestamp; } }
    if (m.method === 'Page.loadEventFired') loaded = true;
    if (m.method === 'Runtime.exceptionThrown') errors.push(d.exceptionDetails.text);
    if (m.method === 'Fetch.requestPaused') {
      const u = new URL(d.request.url);
      const abort = ANALYTICS.test(u.hostname) || (u.origin === SITE && !['GET', 'HEAD'].includes(d.request.method));
      if (abort) blocked.push(d.request.method + ' ' + u.origin + u.pathname);
      send(abort ? 'Fetch.failRequest' : 'Fetch.continueRequest', abort ? { requestId: d.requestId, errorReason: 'BlockedByClient' } : { requestId: d.requestId }, s).catch(() => {});
    }
  };
  listeners.add(on);
  for (const d of ['Page', 'Network', 'Runtime']) await send(d + '.enable', {}, s);
  await send('Performance.enable', { timeDomain: 'timeTicks' }, s);
  const hosts = ['i.replit.com', '*.google-analytics.com', '*.analytics.google.com', 'analytics.google.com', 'www.googletagmanager.com', '*.mixpanel.com', 'cdn.mxpnl.com', '*.posthog.com', '*.amplitude.com'];
  await send('Fetch.enable', { patterns: [...hosts.map((h) => ({ urlPattern: `*://${h}/*` })), ...['XHR', 'Fetch', 'Ping', 'Other'].map((resourceType) => ({ urlPattern: '*', resourceType }))] }, s);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, s);
  await send('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
  const ua = (await send('Browser.getVersion')).userAgent.replace('HeadlessChrome', 'Chrome') + ' awesome-audit';
  await send('Emulation.setUserAgentOverride', { userAgent: ua }, s);
  await send('Network.setCacheDisabled', { cacheDisabled: true }, s);
  await send('Network.emulateNetworkConditions', NET, s);
  await send('Emulation.setCPUThrottlingRate', { rate: CPU }, s);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE }, s);
  await send('Page.bringToFront', {}, s);
  const before = Object.fromEntries((await send('Performance.getMetrics', {}, s)).metrics.map((m) => [m.name, m.value]));
  await send('Page.navigate', { url: SITE + path }, s);
  const t0 = Date.now(); let ready = false;
  // settled = load fired, app ready, and 5 s without network activity (cap 60 s)
  while (Date.now() - t0 < 60000) {
    await sleep(250);
    if (!ready) ready = (await send('Runtime.evaluate', { expression: 'window.__p?.ready ?? null', returnByValue: true }, s).catch(() => ({ result: {} }))).result.value != null;
    if (loaded && ready && Date.now() - lastNet > 5000) break;
  }
  const page = (await send('Runtime.evaluate', { returnByValue: true, expression: `(() => { const n = performance.getEntriesByType('navigation')[0]; return { lcp: __p.lcp, cls: __p.cls, ready: __p.ready,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd,
    innerWidth, dpr: devicePixelRatio, visibility: document.visibilityState, webdriver: navigator.webdriver, banner: /We use analytics only if you allow it/.test(document.body.innerText), title: document.title }; })()` }, s)).result.value;
  const after = Object.fromEntries((await send('Performance.getMetrics', {}, s)).metrics.map((m) => [m.name, m.value]));
  const scripts = [...reqs.values()].filter((r) => r.type === 'Script' && r.status === 200);
  const entry = scripts.filter((r) => /\/assets\/index-/.test(r.url)).sort((a, b) => b.encoded - a.encoded)[0];
  listeners.delete(on);
  await send('Target.disposeBrowserContext', { browserContextId });
  return {
    path, ...page,
    scriptCount: scripts.length,
    scriptTransfer: scripts.reduce((a, r) => a + r.encoded, 0),
    scriptDecoded: scripts.reduce((a, r) => a + r.decoded, 0),
    scriptMs: (after.ScriptDuration - before.ScriptDuration) * 1000,
    taskMs: (after.TaskDuration - before.TaskDuration) * 1000,
    entryBytesPerSec: entry && entry.done > entry.respTs ? Math.round(entry.encoded / (entry.done - entry.respTs)) : null,
    blocked, errors, settled: Date.now() - t0 < 60000,
    nonGetSent: [...reqs.values()].filter((r) => !['GET', 'HEAD'].includes(r.method) && r.status).map((r) => r.method + ' ' + r.url),
  };
}

async function cpuCheck() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const bench = async () => (await send('Runtime.evaluate', { returnByValue: true, expression: '(()=>{const t=performance.now();let x=0;for(let i=0;i<3e7;i++)x+=Math.sqrt(i);return performance.now()-t})()' }, s)).result.value;
  await bench(); const free = await bench();
  await send('Emulation.setCPUThrottlingRate', { rate: CPU }, s); const slow = await bench();
  await send('Target.closeTarget', { targetId });
  return { freeMs: free, throttledMs: slow, ratio: slow / free };
}

if (out === '--check') { console.log('starts: connected to', (await send('Browser.getVersion')).product, 'pages', PAGES.length); ws.close(); process.exit(0); }

const median = (v) => { const a = [...v].sort((x, y) => x - y); const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const result = { startedAt: new Date().toISOString(), browser: (await send('Browser.getVersion')).product, cpuBefore: await cpuCheck(), warmups: [], runs: [] };
const record = async (path, n) => { const r = await load(path); r.run = n; result.runs.push(r); writeFileSync(out, JSON.stringify(result, null, 1));
  console.log(n, path, 'lcp', Math.round(r.lcp?.t), 'fcp', Math.round(r.fcp), 'ready', Math.round(r.ready), 'ttfb', Math.round(r.ttfb), r.innerWidth, r.entryBytesPerSec, r.settled ? '' : 'UNSETTLED'); };
for (const p of PAGES) result.warmups.push({ path: p, lcp: (await load(p)).lcp?.t });
for (const n of [1, 2, 3]) for (const p of PAGES) await record(p, n);
result.cpuAfter = await cpuCheck();
result.finishedAt = new Date().toISOString();
writeFileSync(out, JSON.stringify(result, null, 1));
console.log('cpu', result.cpuBefore.ratio.toFixed(2), result.cpuAfter.ratio.toFixed(2));
ws.close();
