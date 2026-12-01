// One-off diagnostic for the analytics brief (WS1). Not part of the repo.
// Land on <landUrl>, click the first link whose href starts with <linkPrefix>
// (an in-app SPA navigation), then hide the page, and record every call the
// app makes to the Replit Analytics tracker (window.umami.track). The tracker
// is replaced in the page, so this is CALL capture, not network evidence.
// Usage: node vitals-attribution.mjs <cdpPort> <landUrl> <linkPrefix>
const [port, landUrl, linkPrefix] = process.argv.slice(2);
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

const STUB = `
  window.__umamiCalls = [];
  window.umami = { track: (fn) => {
    const ev = typeof fn === 'function' ? fn({}) : fn;
    window.__umamiCalls.push({ name: ev.name, url: String(ev.url || '').replace(location.origin, ''), data: ev.data, at: Math.round(performance.now()) });
  } };
`;

const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable');
await s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await s('Emulation.setCPUThrottlingRate', { rate: 4 });
await s('Page.addScriptToEvaluateOnNewDocument', { source: STUB });
await s('Page.navigate', { url: landUrl });
await sleep(9000);

const evalJson = async (expr) => JSON.parse((await s('Runtime.evaluate', { expression: `JSON.stringify(${expr})`, returnByValue: true })).result.value);
const target = await evalJson(`(() => {
  const a = [...document.querySelectorAll('a[href^="${linkPrefix}"]')][0];
  if (!a) return null;
  a.scrollIntoView({ block: 'center' });
  const r = a.getBoundingClientRect();
  return { href: a.getAttribute('href'), x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`);
if (!target) throw new Error(`no link starting with ${linkPrefix}`);
await sleep(500);
const box = await evalJson(`(() => { const r = [...document.querySelectorAll('a[href="${target.href}"]')][0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
for (const type of ['mousePressed', 'mouseReleased']) {
  await s('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
}
await sleep(6000);
const pathAfterClick = await evalJson('location.pathname');
await s('Runtime.evaluate', { expression: `Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide'));` });
await sleep(2000);
const calls = await evalJson('window.__umamiCalls');
await send('Target.disposeBrowserContext', { browserContextId });
const perf = calls.filter((c) => c.name === 'performance').map((c) => ({ metric: c.data?.metric_name, value: c.data?.value, page_type: c.data?.page_type ?? null, reportedUrl: c.url, at: c.at }));
console.log(JSON.stringify({ landUrl, clicked: target.href, pathAfterClick, performanceCalls: perf, otherCalls: calls.filter((c) => c.name !== 'performance').map((c) => `${c.name} ${c.url}`) }, null, 1));
ws.close();
