// One-off measurement for the analytics brief (WS2). Not part of the repo.
// For each resource id and viewport: load the page in a fresh context, wait for
// hydration, and read where the primary external action and every next-step
// link sit relative to the first screen. Also reads the related API response
// the page used. Usage: node resource-first-screen.mjs <cdpPort> <origin> <id,id,...>
const [port, origin, idsArg] = process.argv.slice(2);
const ids = idsArg.split(',').map(Number);
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844, scale: 2, mobile: true },
  { name: '1440x900', width: 1440, height: 900, scale: 1, mobile: false },
];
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

const PROBE = `(() => {
  const vh = innerHeight;
  const box = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }; };
  const primary = document.querySelector('[data-testid="button-visit-resource"], a[data-testid^="link-visit"], a[data-testid="button-visit"]');
  const nexts = [...document.querySelectorAll('a[href^="/resource/"], a[href^="/category/"], a[href^="/subcategory/"], a[href^="/sub-subcategory/"], a[href^="/tag/"]')]
    .filter((a) => !a.closest('header, nav[aria-label="Breadcrumb"], footer, [data-sidebar], .sr-only'))
    .map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim().slice(0, 50), testid: a.dataset.testid || a.closest('[data-testid]')?.dataset.testid || null, ...box(a) }))
    .filter((l) => l.visible);
  const p = primary ? box(primary) : null;
  const firstScreen = nexts.filter((l) => l.top >= 0 && l.bottom <= vh);
  const afterPrimary = p ? firstScreen.filter((l) => l.top >= p.bottom - 4) : [];
  return { innerWidth, vh, primary: primary ? { text: primary.textContent.trim().slice(0, 40), testid: primary.dataset.testid, ...p } : null,
    nextStepsOnFirstScreen: firstScreen.length, nextStepsOnFirstScreenAfterPrimary: afterPrimary.length,
    firstVisibleNextStep: firstScreen[0] || null, firstNextStepAnywhere: nexts[0] || null,
    railTop: (() => { const el = document.querySelector('[data-testid^="resource-top-next"]:not([hidden])'); const vis = [...document.querySelectorAll('[data-testid^="resource-top-next"]')].find((e) => e.getBoundingClientRect().height > 0); return vis ? { testid: vis.dataset.testid, ...box(vis) } : null; })(),
    cardTop: (() => { const el = document.querySelector('.resource-detail-related'); return el ? box(el) : null; })(),
    railIds: [...document.querySelectorAll('[data-testid^="top-next-related-"]')].filter((a) => a.getBoundingClientRect().height > 0).map((a) => Number(a.getAttribute('href').split('/').pop())),
    cardIds: [...document.querySelectorAll('.resource-detail-related a[href^="/resource/"]')].map((a) => Number(a.getAttribute('href').split('/').pop())),
  };
})()`;

const out = [];
for (const id of ids) {
  const related = await (await fetch(`${origin}/api/resources/${id}/related`)).json();
  const self = await (await fetch(`${origin}/api/resources/${id}`)).json();
  for (const vp of VIEWPORTS) {
    const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.scale, mobile: vp.mobile });
    await s('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('analytics-consent','denied'); localStorage.setItem('umami.disabled','1'); } catch {}" });
    await s('Page.navigate', { url: `${origin}/resource/${id}` });
    await sleep(7000);
    const { result } = await s('Runtime.evaluate', { expression: `JSON.stringify(${PROBE})`, returnByValue: true });
    await send('Target.disposeBrowserContext', { browserContextId });
    out.push({ id, viewport: vp.name, ...JSON.parse(result.value) });
  }
  out.push({
    id, related: related.similar.map((s) => ({ id: s.resource.id, title: s.resource.title.slice(0, 50), category: s.resource.category, subcategory: s.resource.subcategory, score: s.score, reasons: s.reasons })),
    self: { category: self.category, subcategory: self.subcategory, subSubcategory: self.subSubcategory, tags: self.metadata?.tags ?? [] },
  });
}
console.log(JSON.stringify(out, null, 1));
ws.close();
