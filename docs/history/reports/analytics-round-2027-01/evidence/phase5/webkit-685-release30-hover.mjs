// usage: node webkit-685-release30.mjs <screenshot prefix>   WebKit, signed out. Only GET requests to awesome.video leave the browser.
import { createRequire } from 'node:module';
const { webkit } = createRequire('<repo>/package.json')('playwright');
const browser = await webkit.launch();
const version = async () => (await fetch('https://awesome.video/api/version', { headers: { 'user-agent': 'awesome-audit' } })).text();
const stamp = async (l) => console.log(l, new Date().toISOString(), await version(), 'webkit', browser.version());
async function open() {
  const probe = await browser.newPage();
  const ua = await probe.evaluate(() => navigator.userAgent); await probe.close();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: `${ua} awesome-audit` });
  const o = { context, block: null, seen: [], errors: [] };
  await context.route('**/*', (route) => {
    const r = route.request(), u = new URL(r.url());
    if (u.hostname !== 'awesome.video' || r.method() !== 'GET') return route.abort();
    if (u.pathname.startsWith('/assets/')) o.seen.push(u.pathname.slice(8) + u.search);
    if (o.block?.test(u.pathname)) return route.abort();
    return route.continue();
  });
  o.page = await context.newPage();
  o.page.on('pageerror', (e) => o.errors.push(e.message.slice(0, 120)));
  return o;
}
await stamp('start');
// The resource page file is fetched when the browser is idle, so it is blocked from before the page loads.
for (const reloaded of [false, true]) {
  const o = await open(), { page, seen } = o;
  o.block = /\/assets\/ResourceDetail-[^/]+\.js$/;
  await page.goto('https://awesome.video/'); await page.waitForTimeout(5000);
  let from = 0;
  if (reloaded) { from = seen.length; await page.reload(); await page.waitForTimeout(5000); }
  const nav = await page.evaluate(() => performance.getEntriesByType('navigation')[0].type);
  const file = () => seen.slice(from).filter((s) => /^ResourceDetail-.*\.js/.test(s));
  const beforeHover = file().length;
  const links = page.locator('a[href^="/resource/"]:visible'), n = Math.min(await links.count(), 12);
  for (let i = 0; i < n; i++) { await page.mouse.move(1, 1); await links.nth(i).hover(); await page.waitForTimeout(900); }
  await page.waitForTimeout(2000);
  const got = file();
  console.log(`685-5 navigation=${nav} hovered=${n} fileRequestsBeforeHover=${beforeHover} fileRequestsTotal=${got.length} retryRequests=${got.filter((s) => s.includes('?retry=')).length} at=${new URL(page.url()).pathname}`, JSON.stringify(got));
  console.log('page errors', JSON.stringify(o.errors));
  await o.context.close();
}
await stamp('end');
await browser.close();
