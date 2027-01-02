// usage: node release-31-visitor.mjs   Chrome, signed out, GET only, outside hosts blocked. Records every request and console error on home at 1440 and 390.
import { createRequire } from 'node:module';
const { chromium } = createRequire('<repo>/package.json')('playwright');
const browser = await chromium.launch({ channel: 'chrome', proxy: { server: 'http://127.0.0.1:9', bypass: 'awesome.video,.awesome.video' } });
const version = async () => (await (await fetch('https://awesome.video/api/version', { headers: { 'user-agent': 'awesome-audit' } })).text()).match(/[0-9a-f]{40}/)?.[0];
console.log('start', new Date().toISOString(), await version(), browser.version());
for (const width of [1440, 390]) {
  const probe = await browser.newPage();
  const ua = await probe.evaluate(() => navigator.userAgent); await probe.close();
  const context = await browser.newContext({ viewport: { width, height: 900 }, userAgent: `${ua} awesome-audit` });
  const page = await context.newPage(), requests = [], errors = [];
  await context.route('**/*', (route) => {
    const r = route.request(), u = new URL(r.url());
    if (!/(^|\.)awesome\.video$/.test(u.hostname) || r.method() !== 'GET') return route.abort();
    return route.continue();
  });
  page.on('request', (r) => { const u = new URL(r.url()); requests.push(`${r.method()} ${u.hostname}${u.pathname.replace(/-[\w-]{8}\.(js|css)$/, '.$1')}`); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text().slice(0, 100)} ${new URL(m.location().url || 'https://x').hostname}`); });
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message.slice(0, 120)));
  await page.goto('https://awesome.video/'); await page.waitForTimeout(9000);
  console.log(width, 'innerWidth', await page.evaluate(() => innerWidth), 'requests', requests.length, 'clerk', JSON.stringify(requests.filter((s) => /clerk/i.test(s))), 'signout-asked', await page.evaluate(() => localStorage.getItem('signout-asked') !== null));
  console.log(width, 'console errors', JSON.stringify(errors));
  await context.close();
}
console.log('end', new Date().toISOString(), await version());
await browser.close();
