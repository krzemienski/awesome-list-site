// One-off check for the analytics brief (WS2). Not part of the repo.
// For each id: the crawler HTML's related links (raw server response), the API
// order, and the order the hydrated page shows in the rail plus the card, read
// from a real browser at 1440x900. Usage: node related-parity.mjs <cdpPort> <origin> <id,...>
const [port, origin, idsArg] = process.argv.slice(2);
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
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = nextId++;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
for (const id of idsArg.split(',').map(Number)) {
  const api = (await (await fetch(`${origin}/api/resources/${id}/related`)).json()).similar.map((s) => s.resource.id);
  const html = await (await fetch(`${origin}/resource/${id}`)).text();
  const crawler = [...html.matchAll(/href="\/resource\/(\d+)"/g)].map((m) => Number(m[1])).filter((x) => x !== id).slice(0, api.length);
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('analytics-consent','denied'); localStorage.setItem('umami.disabled','1'); } catch {}" });
  await s('Page.enable');
  await s('Page.navigate', { url: `${origin}/resource/${id}` });
  await sleep(6000);
  const { result } = await s('Runtime.evaluate', {
    expression: `JSON.stringify({
      rail: [...document.querySelectorAll('[data-testid^="top-next-related-"]')].filter((a) => a.getBoundingClientRect().height > 0).map((a) => Number(a.getAttribute('href').split('/').pop())),
      card: [...document.querySelectorAll('.resource-detail-related a[href^="/resource/"]')].map((a) => Number(a.getAttribute('href').split('/').pop())),
    })`,
    returnByValue: true,
  });
  await send('Target.disposeBrowserContext', { browserContextId });
  const { rail, card } = JSON.parse(result.value);
  const hydrated = [...rail, ...card];
  results.push({ id, api, crawler, hydrated, crawlerMatchesHydrated: JSON.stringify(crawler) === JSON.stringify(hydrated), railCardDisjoint: rail.every((x) => !card.includes(x)) });
}
console.log(JSON.stringify(results, null, 1));
ws.close();
