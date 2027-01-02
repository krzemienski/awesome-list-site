// usage: node release-31-signed.mjs <member|admin> <cdp-url>. Own tab in a signed-in session. Writes to awesome.video are aborted.
// Never presses Sign out: the account menu is opened and read, then the tab is closed.
import { createRequire } from 'node:module';
const { chromium } = createRequire('<repo>/package.json')('playwright');
const [role, cdp] = process.argv.slice(2);
const browser = await chromium.connectOverCDP(cdp);
const version = async () => (await (await fetch('https://awesome.video/api/version', { headers: { 'user-agent': 'awesome-audit' } })).text()).match(/[0-9a-f]{40}/)?.[0];
console.log(role, 'start', new Date().toISOString(), await version());
const page = await browser.contexts()[0].newPage();
const held = [], errors = [], bad = [];
const clean = (s) => s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[address]').replace(/user_[A-Za-z0-9]+/g, '[user]').slice(0, 160);
await page.route('**/*', (r) => { const q = r.request(), u = new URL(q.url()); if (u.hostname === 'awesome.video' && !['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { held.push(`${q.method()} ${u.pathname}`); return r.abort(); } return r.continue(); });
page.on('console', (m) => { if (m.type() === 'error') errors.push(clean(`${m.text()} @${new URL(m.location().url || 'https://none').hostname}`)); });
page.on('pageerror', (e) => errors.push('pageerror ' + clean(e.message)));
page.on('response', (r) => { const u = new URL(r.url()); if (r.status() >= 400) bad.push(`${r.status()} ${u.hostname}${u.pathname}`); });
const ready = async () => {
  await page.waitForFunction(() => !document.querySelector('#ssr-seo-hold') && document.querySelector('#root')?.children.length, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(5000);
};
const state = async (label) => console.log(label, JSON.stringify(await page.evaluate(() => ({
  at: location.pathname, w: innerWidth,
  signedInHeader: !!document.querySelector('button.user-pill') && !document.querySelector('button.user-pill').textContent.includes('Sign in'),
  signoutAsked: localStorage.getItem('signout-asked') !== null,
  alerts: document.querySelectorAll('[data-testid="banner-logout-error"]').length,
}))));
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto('https://awesome.video/'); await ready(); await state('home');
await page.reload(); await ready(); await state('after reload');
for (const p of ['/categories', '/about', '/journeys', '/bookmarks', '/advanced']) { await page.goto('https://awesome.video' + p); await ready(); await state(p); }

await page.goto('https://awesome.video/submit'); await ready();
const keys = () => page.evaluate(() => ['submit-resource-draft', 'submit-link-draft'].filter((k) => localStorage.getItem(k) !== null));
const had = await keys();
if (had.length) console.log('draft: a draft was already there, left untouched', JSON.stringify(had));
else {
  const text = `release 31 draft check ${role}`;
  const field = page.locator('#root form input[type="text"]:visible, #root form input:not([type]):visible').first();
  await field.fill(text); await page.waitForTimeout(2500);
  const saved = await keys();
  await page.reload(); await ready();
  const kept = (await page.locator('#root form input:visible').evaluateAll((els) => els.map((e) => e.value))).includes(text);
  await state('/submit after reload');
  await field.fill(''); await page.waitForTimeout(2500);
  let left = await keys();
  const byHand = left.length > 0;
  if (byHand) { await page.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), left); }
  await page.reload(); await ready();
  left = await keys();
  console.log('draft', JSON.stringify({ savedKeys: saved, keptAfterReload: kept, removedKeyByHand: byHand, keysLeft: left, fieldHasText: (await page.locator('#root form input:visible').evaluateAll((els) => els.map((e) => e.value))).includes(text) }));
}
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('https://awesome.video/'); await ready();
  await page.locator('button.user-pill').click(); await page.waitForTimeout(1500);
  const item = page.getByRole('menuitem', { name: 'Sign out' });
  console.log(width, 'menu', JSON.stringify({ innerWidth: await page.evaluate(() => innerWidth), signOutItems: await item.count(), visible: await item.isVisible(), disabled: await item.getAttribute('aria-disabled') ?? await item.getAttribute('data-disabled') }));
}
await state('end state');
console.log('console errors', JSON.stringify([...new Set(errors)]));
console.log('responses >= 400', JSON.stringify([...new Set(bad)]));
console.log('writes aborted', JSON.stringify(held));
console.log(role, 'end', new Date().toISOString(), await version());
await page.close();
process.exit(0);
