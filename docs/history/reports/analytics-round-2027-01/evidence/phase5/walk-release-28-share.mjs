// Share with no system share sheet: the clipboard path. Signed out, writes to awesome.video aborted.
import { createRequire } from 'node:module';
const { chromium } = createRequire('<repo>/package.json')('playwright');
const OUT = '<repo>/.claude/evidence/341546b3-dbbc-430d-bd5a-cb8fd3f2a1ea/phase5/walk-release-28-run2';
const browser = await chromium.launch({ channel: 'chrome', proxy: { server: 'http://127.0.0.1:9', bypass: 'awesome.video,.awesome.video' } });
console.log((await (await fetch('https://awesome.video/api/version')).text()), new Date().toISOString());
for (const width of [390, 1440]) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true }); });
  const page = await context.newPage();
  const ua = await page.evaluate(() => navigator.userAgent);
  await context.setExtraHTTPHeaders({ 'user-agent': `${ua} awesome-audit` });
  await context.route('**/*', (r) => { const u = new URL(r.request().url()); if (!/(^|\.)awesome\.video$/.test(u.hostname) || (u.hostname === 'awesome.video' && !['GET', 'HEAD'].includes(r.request().method()))) return r.abort(); return r.continue(); });
  await page.goto('https://awesome.video/resource/192086'); await page.waitForTimeout(5000);
  await page.getByTestId('button-share').click(); await page.waitForTimeout(1500);
  console.log(width, JSON.stringify({ toast: await page.locator('li[role=status]').allInnerTexts(), clipboard: await page.evaluate(() => navigator.clipboard.readText()) }));
  await page.screenshot({ path: `${OUT}/share-clipboard-${width}.png` });
  await context.close();
}
await browser.close();
