// One-off diagnostic for WS4. Not part of the repo.
// Usage: node page-errors.mjs <cdpPort> <origin> <width>x<height> <path>...
// Loads each path in a fresh browser context, waits, scrolls to the bottom in
// steps, and records uncaught exceptions, console.error calls and HTTP
// responses of 400 or above (first line of each message only, origin removed).
// Each step has a timeout so a stalled tab is reported instead of hanging.
const [port, origin, size, ...paths] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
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
const clean = (text) => String(text ?? '').split('\n')[0].replaceAll(origin, '').slice(0, 160);

const results = [];
for (const path of paths) {
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => Promise.race([send(m, p, sessionId), sleep(15000).then(() => { throw new Error(`timeout: ${m}`); })]);
  const found = { exceptions: [], consoleErrors: [], httpErrors: [] };
  listeners.push((e) => {
    if (e.sessionId !== sessionId) return;
    if (e.method === 'Runtime.exceptionThrown') {
      const d = e.params.exceptionDetails;
      found.exceptions.push(clean(d.exception?.description ?? d.text));
    }
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') {
      found.consoleErrors.push(clean(e.params.args.map((a) => a.value ?? a.description ?? '').join(' ')));
    }
    if (e.method === 'Network.responseReceived' && e.params.response.status >= 400) {
      found.httpErrors.push(`${e.params.response.status} ${clean(e.params.response.url)}`);
    }
  });
  await s('Page.enable');
  await s('Page.bringToFront');
  await s('Runtime.enable');
  await s('Network.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 640 });
  // A path starting with "!" is a sanity check: the page throws on purpose.
  const sanity = path.startsWith('!');
  await s('Page.navigate', { url: `${origin}${sanity ? path.slice(1) : path}` });
  await sleep(6000);
  if (sanity) await s('Runtime.evaluate', { expression: 'setTimeout(() => { throw new TypeError("sanity-probe"); }, 0); 1' });
  for (let i = 0; i < 12; i++) {
    await s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: width / 2, y: height / 2, deltaX: 0, deltaY: 600 });
    await sleep(300);
  }
  await sleep(2000);
  const { result } = await s('Runtime.evaluate', {
    expression: `JSON.stringify({ path: location.pathname, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 60), scrollY: Math.round(scrollY), errorCard: !!document.querySelector('[data-testid=route-error-boundary], [data-testid=error-page]') })`,
    returnByValue: true,
  });
  results.push({ requested: path, ...JSON.parse(result.value), ...found });
  await send('Target.disposeBrowserContext', { browserContextId });
}
ws.close();
console.log(JSON.stringify({ origin, viewport: size, results }, null, 1));
