// One-off diagnostic for WS3/WS4. Not part of the repo.
// Usage: node capture-calls.mjs <cdpPort> <url> [clickSelector]
// Replaces the Replit Analytics tracker (window.umami) in the page before any
// script runs, loads <url>, optionally clicks the first visible
// <clickSelector> with a real pointer click, and prints every custom event the
// app handed to the tracker plus where the tab ended up. This is CALL capture,
// not network evidence: nothing leaves the browser through this tracker, and
// the browser used maps every analytics vendor host to 127.0.0.1.
const [port, url, clickSelector] = process.argv.slice(2);
const origin = new URL(url).origin;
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
  window.__calls = [];
  window.umami = { track: (fn) => {
    const ev = typeof fn === 'function' ? fn({}) : fn;
    if (!ev || !ev.name) return;
    window.__calls.push({ name: ev.name, path: String(ev.url || '').replace(location.origin, ''), data: ev.data });
  } };
`;

const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable');
await s('Page.bringToFront');
await s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await s('Page.addScriptToEvaluateOnNewDocument', { source: STUB });
await s('Page.navigate', { url });
await sleep(7000);
const evalJson = async (expr) =>
  JSON.parse((await s('Runtime.evaluate', { expression: `JSON.stringify(${expr})`, returnByValue: true })).result.value);

const landed = await evalJson(`({ path: location.pathname, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 70), webdriver: navigator.webdriver })`);
let clicked = null;
if (clickSelector) {
  const box = await evalJson(`(() => {
    const a = [...document.querySelectorAll(${JSON.stringify(clickSelector)})].find((x) => x.getBoundingClientRect().height > 0);
    if (!a) return null;
    a.scrollIntoView({ block: 'center' });
    return { href: a.getAttribute('href') };
  })()`);
  if (box) {
    await sleep(600);
    const at = await evalJson(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(clickSelector)})].find((x) => x.getBoundingClientRect().height > 0).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await s('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
    }
    await sleep(5000);
    clicked = { href: box.href, ...(await evalJson(`({ path: location.pathname, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 70) })`)) };
  } else {
    clicked = { error: `no visible ${clickSelector}` };
  }
}
const calls = await evalJson('window.__calls');
await send('Target.disposeBrowserContext', { browserContextId });
ws.close();
const wanted = new Set(['page_not_found', 'navigation_not_found', 'site_error', 'home_category_link_clicked', 'related_resource_opened', 'resource_next_step_clicked', 'related_category_opened']);
console.log(JSON.stringify({
  url: url.replace(origin, ''),
  landed,
  clicked,
  events: calls.filter((c) => wanted.has(c.name)),
  otherEventNames: [...new Set(calls.filter((c) => !wanted.has(c.name)).map((c) => c.name))],
}, null, 1));
