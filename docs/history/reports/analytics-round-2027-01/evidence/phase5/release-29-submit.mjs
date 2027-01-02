// usage: node release-29-submit.mjs <cdp-url>. Opens /submit as the signed-in member; writes to awesome.video are aborted.
import { createRequire } from 'node:module';
const { chromium } = createRequire('<repo>/package.json')('playwright');
const browser = await chromium.connectOverCDP(process.argv[2]);
for (const width of [390, 1440]) {
  const page = await browser.contexts()[0].newPage();
  await page.setViewportSize({ width, height: 900 });
  const held = [], errors = [], reads = [];
  await page.route('**/*', (r) => { const q = r.request(), u = new URL(q.url()); if (u.hostname === 'awesome.video' && !['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { held.push(`${q.method()} ${u.pathname}`); return r.abort(); } return r.continue(); });
  page.on('response', (r) => { const u = new URL(r.url()); if (u.hostname === 'awesome.video' && u.pathname.startsWith('/api/')) reads.push(`${r.status()} ${u.pathname}`); });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
  await page.goto('https://awesome.video/submit');
  await page.waitForFunction(() => !document.querySelector('#ssr-seo-hold') && document.querySelector('#root')?.children.length, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(6000);
  console.log(width, JSON.stringify({
    h1: await page.locator('h1').allInnerTexts(), fields: await page.locator('#root form input:visible, #root form textarea:visible').count(),
    alerts: await page.locator('#root [role=alert]:visible').allInnerTexts(), noticeText: await page.getByText('first address').count(), held, errors, reads: [...new Set(reads)],
  }));
  await page.screenshot({ path: new URL(`./release-29-submit-${width}.png`, import.meta.url).pathname, fullPage: true });
  await page.close();
}
process.exit(0);
