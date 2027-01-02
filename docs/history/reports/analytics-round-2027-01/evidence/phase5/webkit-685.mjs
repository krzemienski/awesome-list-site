// usage: node webkit-685.mjs <screenshot prefix>   WebKit, signed out. Only GET requests to awesome.video leave the browser.
import { createRequire } from 'node:module';
const { webkit } = createRequire('<repo>/package.json')('playwright');
const browser = await webkit.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const ua = await page.evaluate(() => navigator.userAgent);
await context.setExtraHTTPHeaders({ 'user-agent': `${ua} awesome-audit` });
let block = false; const seen = [];
await context.route('**/*', (route) => {
  const r = route.request(), u = new URL(r.url());
  if (u.hostname !== 'awesome.video' || r.method() !== 'GET') return route.abort();
  if (u.pathname.startsWith('/assets/')) seen.push(u.pathname.slice(8) + u.search);
  if (block && /\/assets\/About-[^/]+\.js$/.test(u.pathname)) return route.abort();
  return route.continue();
});
const errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
const about = () => seen.filter((s) => s.startsWith('About-'));
const state = async (label) => console.log(label, JSON.stringify({ at: new URL(page.url()).pathname, errorCard: await page.getByText('This page failed to load').count(), h1: (await page.locator('h1').allInnerTexts()).slice(0, 1), aboutRequests: about() }));
console.log(new Date().toISOString(), await (await fetch('https://awesome.video/api/version')).text(), 'webkit', browser.version());
await page.goto('https://awesome.video/'); await page.waitForTimeout(3500);
block = true;
await page.locator('a[href="/about"]:visible').first().click(); await page.waitForTimeout(8000);
await state('About blocked:');
block = false;
await page.getByRole('button', { name: 'Reload page' }).click(); await page.waitForTimeout(5000);
await state('after Reload page:');
await page.screenshot({ path: `${process.argv[2]}-after-reload.png` });
await page.reload(); await page.waitForTimeout(5000);
await state('after manual reload:');
await page.locator('a[href="/"]:visible').first().click(); await page.waitForTimeout(3500);
const before = seen.length, links = page.locator('a[href^="/resource/"]:visible'), n = Math.min(await links.count(), 5);
for (let i = 0; i < n; i++) { await links.nth(i).hover(); await page.waitForTimeout(800); }
console.log(`hovered ${n} resource links; asset requests while hovering:`, JSON.stringify(seen.slice(before)));
console.log('page errors', JSON.stringify(errors));
await browser.close();
