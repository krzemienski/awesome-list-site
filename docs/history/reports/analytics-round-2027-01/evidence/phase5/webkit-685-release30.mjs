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
{ // error card on About, then Reload page
  const o = await open(), { page, seen } = o;
  const about = () => seen.filter((s) => /^About-.*\.js/.test(s));
  const state = async (label) => console.log(label, JSON.stringify({ at: new URL(page.url()).pathname, errorCard: await page.getByText('This page failed to load').count(), h1: (await page.locator('h1').allInnerTexts()).slice(0, 1), aboutJsRequests: about() }));
  await page.goto('https://awesome.video/'); await page.waitForTimeout(3500);
  o.block = /\/assets\/About-[^/]+\.js$/;
  await page.locator('a[href="/about"]:visible').first().click(); await page.waitForTimeout(8000);
  await state('685-1 About blocked:');
  o.block = null;
  await page.getByRole('button', { name: 'Reload page' }).click(); await page.waitForTimeout(6000);
  await state('685-2 after Reload page:');
  await page.screenshot({ path: `${process.argv[2]}-after-reload.png` });
  await page.reload(); await page.waitForTimeout(5000);
  await state('685-3 after manual reload:');
  await page.locator('a[href="/"]:visible').first().click(); await page.waitForTimeout(3500);
  const before = seen.length, links = page.locator('a[href^="/resource/"]:visible'), n = Math.min(await links.count(), 5);
  for (let i = 0; i < n; i++) { await links.nth(i).hover(); await page.waitForTimeout(800); }
  console.log(`685-4 hovered ${n} resource links; asset requests while hovering:`, JSON.stringify(seen.slice(before)));
  console.log('page errors', JSON.stringify(o.errors));
  await o.context.close();
}
// 12 hovers while the resource page file fails, in a plain document and in a reloaded one
for (const reloaded of [false, true]) {
  const o = await open(), { page, seen } = o;
  await page.goto('https://awesome.video/'); await page.waitForTimeout(3500);
  if (reloaded) { await page.reload(); await page.waitForTimeout(3500); }
  const nav = await page.evaluate(() => performance.getEntriesByType('navigation')[0].type);
  o.block = /\/assets\/ResourceDetail-[^/]+\.js$/;
  const before = seen.length, links = page.locator('a[href^="/resource/"]:visible'), n = Math.min(await links.count(), 12);
  for (let i = 0; i < n; i++) { await page.mouse.move(1, 1); await links.nth(i).hover(); await page.waitForTimeout(900); }
  await page.waitForTimeout(2000);
  const got = seen.slice(before);
  console.log(`685-5 navigation=${nav} hovered=${n} fileRequests=${got.filter((s) => /^ResourceDetail-.*\.js$/.test(s)).length} retryRequests=${got.filter((s) => s.includes('?retry=')).length} at=${new URL(page.url()).pathname}`, JSON.stringify(got));
  console.log('page errors', JSON.stringify(o.errors));
  await o.context.close();
}
await stamp('end');
await browser.close();
