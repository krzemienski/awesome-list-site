// One-off measurement driver for WS4. Not part of the repo.
// Usage: node stale-tab.mjs <cdpPort> <origin> <startPath> <linkSelector> <swapCommand|-> [blockPattern]
// Opens <origin><startPath> in a fresh tab, then runs <swapCommand> (which
// replaces the server on that origin with another build) while the tab stays
// open, then clicks the first visible <linkSelector> with a real pointer click. With
// [blockPattern], every script URL containing it fails (a persistent chunk
// failure). Reports the JS chunk requests, every main-frame document load,
// and where the tab ends up.
import { execSync } from 'node:child_process';

const [port, origin, startPath, linkSelector, swap, blockPattern] = process.argv.slice(2);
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const at = () => Date.now() - t0;

const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);

const documents = [];
const chunks = new Map();
listeners.push((e) => {
  if (e.sessionId !== sessionId) return;
  if (e.method === 'Page.frameNavigated' && !e.params.frame.parentId) {

    documents.push({ at: at(), url: e.params.frame.url.replace(origin, '') });
  }
  if (e.method === 'Network.requestWillBeSent' && /\/assets\/.+\.js$/.test(e.params.request.url)) {
    chunks.set(e.params.requestId, { at: at(), url: e.params.request.url.replace(origin, ''), status: null });
  }
  if (e.method === 'Network.responseReceived' && chunks.has(e.params.requestId)) {
    chunks.get(e.params.requestId).status = e.params.response.status;
  }
  if (e.method === 'Network.loadingFailed' && chunks.has(e.params.requestId)) {
    chunks.get(e.params.requestId).status = `failed:${e.params.errorText}`;
  }
  if (e.method === 'Fetch.requestPaused') {
    void s('Fetch.failRequest', { requestId: e.params.requestId, errorReason: 'ConnectionRefused' });
  }
});
await s('Page.enable');
await s('Network.enable');
await s('Network.setCacheDisabled', { cacheDisabled: true });
await s('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
if (blockPattern) {
  await s('Fetch.enable', { patterns: [{ urlPattern: `*${blockPattern}*`, resourceType: 'Script' }] });
}
await s('Page.navigate', { url: `${origin}${startPath}` });
await sleep(7000);

let swapOutput = null;
if (swap !== '-') swapOutput = execSync(swap, { encoding: 'utf8' }).trim();

const evalJson = async (expr) =>
  JSON.parse((await s('Runtime.evaluate', { expression: `JSON.stringify(${expr})`, returnByValue: true })).result.value);
const target = await evalJson(`(() => {
  const a = [...document.querySelectorAll(${JSON.stringify(linkSelector)})].find((x) => x.getBoundingClientRect().height > 0);
  a.scrollIntoView({ block: 'center' });
  return { href: a.getAttribute('href') };
})()`);
await sleep(500);
const box = await evalJson(`(() => { const r = [...document.querySelectorAll('a[href="${target.href}"]')].find((x) => x.getBoundingClientRect().height > 0).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const clickedAt = at();
for (const type of ['mousePressed', 'mouseReleased']) {
  await s('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
}
await sleep(15000);
const end = await evalJson(`({
  path: location.pathname,
  h1: document.querySelector('#main h1, main h1, h1')?.textContent?.trim().slice(0, 80),
  errorCard: !!document.querySelector('[data-testid=route-error-boundary]'),
  errorCardTitle: document.querySelector('[data-testid=route-error-boundary] h1')?.textContent?.trim(),
})`);
await send('Target.disposeBrowserContext', { browserContextId });
ws.close();
console.log(JSON.stringify({
  swap: swapOutput,
  blocked: blockPattern ?? null,
  clicked: target.href,
  clickedAt,
  documentLoads: documents,
  reloadsAfterClick: documents.filter((d) => d.at > clickedAt).length,
  chunkRequestsBeforeClick: [...chunks.values()].filter((c) => c.at <= clickedAt).length,
  chunkRequestsAfterClick: [...chunks.values()].filter((c) => c.at > clickedAt),
  end,
}, null, 1));
