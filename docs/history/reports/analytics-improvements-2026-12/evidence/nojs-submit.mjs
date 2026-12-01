// One-off measurement driver for WS3. Not part of the repo.
// Usage: node nojs-submit.mjs <cdpPort> <origin> <query>
// Loads the home page with page JavaScript disabled (CDP
// Emulation.setScriptExecutionDisabled), clicks the search field, types the
// query and presses Enter with real input events, and records where the
// browser's native form submission lands. It then turns JavaScript back on,
// loads that URL normally and reports the first results.
const [port, origin, query] = process.argv.slice(2);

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

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
const scripts = [];
listeners.push((e) => {
  if (e.sessionId === sessionId && e.method === 'Network.responseReceived' && e.params.type === 'Script') {
    scripts.push(e.params.response.url.replace(origin, ''));
  }
});
await s('Page.enable');
await s('Network.enable');
await s('Network.setCacheDisabled', { cacheDisabled: true });
await s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await s('Emulation.setScriptExecutionDisabled', { value: true });
await s('Page.navigate', { url: `${origin}/` });
await sleep(3000);

const evalJs = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true })).result.value;
const before = await evalJs(`JSON.stringify({
  reactMounted: Object.keys(document.getElementById('root')).some((k) => k.startsWith('__react')),
  form: (() => { const f = document.querySelector('[data-testid=home-search-form]'); return f && { action: f.getAttribute('action'), method: f.getAttribute('method') }; })(),
})`);

const { root } = await s('DOM.getDocument');
const { nodeId } = await s('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-testid=input-home-search]' });
const { model } = await s('DOM.getBoxModel', { nodeId });
const [x1, y1, , , x3, y3] = model.content;
const x = (x1 + x3) / 2;
const y = (y1 + y3) / 2;
await s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
await s('Input.insertText', { text: query });
const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
await s('Input.dispatchKeyEvent', { type: 'keyDown', ...enter, text: '\r' });
await s('Input.dispatchKeyEvent', { type: 'keyUp', ...enter });
await sleep(3000);
const { entries, currentIndex } = await s('Page.getNavigationHistory');
const submittedUrl = entries[currentIndex].url.replace(origin, '');

await s('Emulation.setScriptExecutionDisabled', { value: false });
await s('Page.navigate', { url: `${origin}${submittedUrl}` });
await sleep(6000);
const destination = await evalJs(`JSON.stringify({
  path: location.pathname + location.search,
  heading: document.querySelector('h1')?.textContent?.trim().slice(0, 80),
  resultLinks: [...document.querySelectorAll('main a[href^="/resource/"]')]
    .map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim().slice(0, 60) }))
    .filter((l, i, all) => all.findIndex((o) => o.href === l.href) === i)
    .slice(0, 5),
})`);
const shot = await s('Page.captureScreenshot', { format: 'png' });
await import('node:fs').then((fs) => fs.writeFileSync(process.env.SHOT ?? '/dev/null', Buffer.from(shot.data, 'base64')));

console.log(JSON.stringify({
  jsDisabledPage: JSON.parse(before),
  scriptResponsesWhileDisabled: scripts.length,
  historyEntries: entries.map((e) => e.url.replace(origin, '')),
  submittedUrl,
  destination: JSON.parse(destination),
}, null, 2));
await send('Target.closeTarget', { targetId });
ws.close();
