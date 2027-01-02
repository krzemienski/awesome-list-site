// usage: node walk-release-28.mjs <chrome|webkit|member> [cdp-url]. Read only: writes to awesome.video are aborted in the browser.
import { createRequire } from 'node:module';
const { chromium, webkit } = createRequire('<repo>/package.json')('playwright');
const [mode, cdp] = process.argv.slice(2);
const OUT = '<repo>/.claude/evidence/341546b3-dbbc-430d-bd5a-cb8fd3f2a1ea/phase5/walk-release-28-run2';
const SITE = 'https://awesome.video';
const version = async () => (await (await fetch(`${SITE}/api/version`)).text()).match(/[0-9a-f]{40}/)?.[0];
const browser = mode === 'member' ? await chromium.connectOverCDP(cdp)
  : mode === 'webkit' ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', proxy: { server: 'http://127.0.0.1:9', bypass: 'awesome.video,.awesome.video' } });

console.log(mode, browser.version(), 'revision', await version(), new Date().toISOString());

async function open(width) {
  const context = mode === 'member' ? browser.contexts()[0] : await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  if (mode !== 'member') {
    const ua = await page.evaluate(() => navigator.userAgent);
    await context.setExtraHTTPHeaders({ 'user-agent': `${ua} awesome-audit` });
  }
  const log = { console: [], bad: [], failed: [], held: [], offsite: [] };
  const held = new Set();
  await page.route('**/*', (route) => {
    const r = route.request(), u = new URL(r.url());
    const site = u.hostname === 'awesome.video', own = /(^|\.)awesome\.video$/.test(u.hostname);
    const write = !['GET', 'HEAD', 'OPTIONS'].includes(r.method());
    if ((site && write) || (mode !== 'member' && !own)) { held.add(r); if (own) log.held.push(`${r.method()} ${u.pathname}`); else log.offsite.push(u.hostname); return route.abort(); }
    return route.continue();
  });
  const clean = (s) => s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[address]').replace(/user_[A-Za-z0-9]+/g, '[user]').slice(0, 200);
  page.on('console', (m) => { if (m.type() === 'error') log.console.push(clean(m.text())); });
  page.on('pageerror', (e) => log.console.push('pageerror ' + clean(e.message)));
  page.on('response', (r) => { const u = new URL(r.url()); if (r.status() >= 400) log.bad.push(`${r.status()} ${u.hostname}${u.pathname}`); });
  page.on('requestfailed', (r) => { if (!held.has(r)) { const u = new URL(r.url()); log.failed.push(`${u.hostname}${u.pathname} ${r.failure()?.errorText}`); } });
  return { context, page, log };
}

const ready = async (page) => {
  await page.waitForFunction(() => !document.querySelector('#ssr-seo-hold') && document.querySelector('#root')?.children.length, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(3500);
};

async function note(s, width, label, extra = {}, full = false) {
  const { page, log } = s;
  const info = await page.evaluate(() => ({
    at: location.pathname + location.search, w: innerWidth,
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim().slice(0, 60)).slice(0, 2),
    cards: document.querySelectorAll('[data-testid^="button-visit-"]').length,
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  }));
  const file = `${mode}-${width}-${label}.png`;
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: full });
  const uniq = (a) => [...new Set(a)].map((x) => `${x}${a.filter((y) => y === x).length > 1 ? ' x' + a.filter((y) => y === x).length : ''}`);
  const out = { label, ...info, ...extra };
  for (const k of Object.keys(log)) { if (log[k].length) out[k] = uniq(log[k]); log[k].length = 0; }
  console.log(JSON.stringify(out));
}

async function step(label, fn) {
  try { await fn(); } catch (e) { console.log(JSON.stringify({ label, stepError: e.message.split('\n').slice(0, 3).join(' | ').slice(0, 300) })); }
}

for (const width of [390, 1440]) {
  const s = await open(width); const { page } = s;
  const go = async (p) => { await page.goto(SITE + p); await ready(page); };
  const visit = (label, p, full, extra) => step(label, async () => { await go(p); await note(s, width, label, extra ? await extra() : {}, full); });

  if (mode === 'member') {
    for (const p of ['bookmarks', 'profile', 'contributions', 'notifications']) await visit(p, '/' + p, true);
    await page.close();
    continue;
  }

  await step('consent', async () => { await go('/'); const d = page.getByTestId('consent-decline'); if (await d.count()) await d.first().click(); await page.waitForTimeout(800); });
  await visit('home', '/', false);
  await visit('category', '/category/players-clients', false);

  if (mode === 'webkit') {
    await visit('resource', '/resource/192086', true);
    await visit('search', '/search?q=hls', false);
    await s.context.close(); continue;
  }

  await step('category-filter-sort-page2', async () => {
    await page.getByRole('button', { name: /Search & filter/ }).click(); await page.waitForTimeout(1200);
    await note(s, width, 'category-filters-open');
    const facet = page.locator('[data-testid=facet-format-library]:visible');
    if (await facet.count()) await facet.first().click();
    else await page.getByTestId('select-kind-filter').selectOption({ index: 1 });
    await page.waitForTimeout(3000);
    await note(s, width, 'category-filtered');
    const close = page.getByRole('button', { name: 'Close filters' });
    if (await close.count() && await close.first().isVisible()) await close.first().click();
    const sort = page.locator('#root [role=combobox]:visible').first();
    if (!await sort.count()) { await page.getByRole('button', { name: /Search & filter/ }).click(); await page.waitForTimeout(1000); }
    await page.locator('[role=combobox]:visible').first().click(); await page.waitForTimeout(600);
    const options = await page.getByRole('option').allInnerTexts();
    await page.getByRole('option').nth(1).click(); await page.waitForTimeout(3000);
    if (await close.count() && await close.first().isVisible()) await close.first().click();
    await note(s, width, 'category-sorted', { options });
    const two = page.getByTestId('link-page-2');
    if (await two.count() && await two.first().isVisible()) await two.first().click(); else await page.getByTestId('button-next-page').first().click();
    await page.waitForTimeout(3500);
    await note(s, width, 'category-page2');
  });

  await step('back-after-scroll', async () => {
    await go('/category/players-clients');
    await page.evaluate(() => window.scrollTo({ top: 1600, behavior: 'instant' })); await page.waitForTimeout(800);
    const before = await page.evaluate(() => scrollY);
    const href = await page.evaluate(() => [...document.querySelectorAll('#root a[href^="/resource/"]')].find((a) => { const r = a.getBoundingClientRect(); return r.top > 100 && r.bottom < 800 && r.width > 0; })?.getAttribute('href'));
    await page.locator(`#root a[href="${href}"]:visible`).first().click(); await page.waitForTimeout(3500);
    const inside = await page.evaluate(() => ({ path: location.pathname, y: scrollY }));
    await page.goBack(); await page.waitForTimeout(3500);
    await note(s, width, 'back-restored', { before, inside, after: await page.evaluate(() => scrollY) });
  });

  await visit('subcategory', '/subcategory/mobile-web-players', false);
  await visit('tag', '/tag/ffmpeg', false);

  await step('resource', async () => {
    await go('/resource/192086');
    const links = await page.evaluate(() => ({
      visit: [...document.querySelectorAll('#root a[target=_blank]')].filter((a) => /visit/i.test(a.innerText + (a.getAttribute('aria-label') || ''))).length,
      related: new Set([...document.querySelectorAll('#root a[href^="/resource/"]')].map((a) => a.getAttribute('href'))).size,
    }));
    await note(s, width, 'resource', links, true);
    await page.getByTestId('button-share').click(); await page.waitForTimeout(1500);
    const said = await page.locator('li[role=status], [data-radix-toast-viewport] li, [role=dialog]').allInnerTexts();
    const cta = page.getByTestId('button-visit');
    await note(s, width, 'resource-share', { webShare: await page.evaluate(() => typeof navigator.share), said, visitHref: await cta.getAttribute('href'), visitText: (await cta.innerText()).trim() });
  });

  await step('palette', async () => {
    await go('/about');
    await page.locator('[data-testid=button-open-search]:visible, button[aria-label^="Search"]:visible, header button:has-text("Search"):visible').first().click();
    await page.waitForTimeout(1200);
    await page.keyboard.type('ffmpeg', { delay: 60 }); await page.waitForTimeout(3000);
    await note(s, width, 'palette', { results: await page.locator('[data-testid^=search-result-]').count() });
  });

  await visit('search-typo', '/search?q=ffmpge', false);
  await visit('search-none', '/search?q=zzzzqqqxx', false);
  await visit('journeys', '/journeys', true);
  await visit('journey-6', '/journey/6', false);
  await visit('advanced', '/advanced', true);
  await visit('about', '/about', true);
  await visit('submit', '/submit', true);
  await visit('removed', '/resource/186627', false);
  await visit('unknown', '/r27-walk-no-such-page', false);

  await step('theme', async () => {
    await go('/settings/theme');
    await note(s, width, 'theme-default', { choices: await page.locator('#root [role=radio]:visible, #root button[aria-pressed]:visible').allInnerTexts().then((a) => a.map((x) => x.trim().slice(0, 20)).slice(0, 20)) });
    await page.getByTestId('system-option-geist').click(); await page.waitForTimeout(1500);
    for (const [label, p] of [['geist-home', '/'], ['geist-category', '/category/players-clients'], ['geist-resource', '/resource/192086'], ['geist-search', '/search?q=hls'], ['geist-journeys', '/journeys']]) await visit(label, p, false);
    await go('/settings/theme');
    await page.getByTestId('system-option-editorial').click(); await page.waitForTimeout(1500);
    await note(s, width, 'theme-restored');
    await page.emulateMedia({ colorScheme: 'light' });
    await visit('os-light-home', '/', false);
  });

  await s.context.close();
}
console.log('revision', await version(), new Date().toISOString());
process.exit(0);
