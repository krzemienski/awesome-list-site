const { chromium } = require('~/Desktop/awesome-list-site/node_modules/playwright');
const fs = require('fs'), zlib = require('zlib');
const [variant, list] = process.argv.slice(2);
const BASE = 'http://localhost:5163', T = process.env.TMPDIR;
const V = '~/Desktop/awesome-list-site/.claude/evidence/341546b3-dbbc-430d-bd5a-cb8fd3f2a1ea/phase4/V';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 awesome-audit';

async function open(dir, { blockStorage = false } = {}) {
  if (blockStorage) { fs.mkdirSync(`${dir}/Default`, { recursive: true }); fs.writeFileSync(`${dir}/Default/Preferences`, JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } })); }
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', viewport: { width: 1440, height: 1000 }, userAgent: UA,
    proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost' }, args: ['--disable-blink-features=AutomationControlled'] });
  // mode: 'ok' answers 200, '503' answers 503. Every upload is recorded; none leaves the machine.
  const net = { mode: 'ok', offline: false, up: [], t0: Date.now(), meta: {} };
  await ctx.route((u) => u.hostname !== 'localhost', async (route) => {
    const req = route.request(), url = new URL(req.url());
    if (!/^api2?\.(eu\.)?amplitude\.com$/.test(url.hostname)) return route.abort('blockedbyclient');
    let raw = req.postDataBuffer() || Buffer.alloc(0);
    if (raw[0] === 0x1f && raw[1] === 0x8b) raw = zlib.gunzipSync(raw);
    const events = JSON.parse(raw.toString() || '{"events":[]}').events;
    const answer = net.offline ? 'offline' : net.mode;
    for (const e of events) net.meta[`${e.event_type}#${e.insert_id.slice(0, 8)}`] = `recorded ${((e.time - net.t0) / 1000).toFixed(1)}s ${e.event_properties?.page_path ?? ''}`;
    net.up.push({ t: Date.now(), answer, ids: events.map((e) => `${e.event_type}#${e.insert_id.slice(0, 8)}`), field: events.some((e) => 'withdrawals' in e) });
    if (answer === 'offline') return route.abort('internetdisconnected');
    return route.fulfill({ status: answer === 'ok' ? 200 : 503, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: answer === 'ok' ? `{"code":200,"events_ingested":${events.length}}` : '{}' });
  });
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false }); window.umami = { track: () => Promise.resolve(), identify: () => Promise.resolve() }; });
  const page = ctx.pages()[0];
  const errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
  return { ctx, page, net, errors };
}
const go = async (page, path = '/about') => { await page.goto(BASE + path); await sleep(1500); };
const nav = async (page, name) => { await page.getByRole('link', { name, exact: true }).first().click(); await sleep(1500); };
const allow = (page) => page.getByRole('button', { name: 'Allow analytics' }).click();
async function settings(page, choice) {
  const b = page.getByRole('button', { name: /cookie settings/i }).last(); await b.scrollIntoViewIfNeeded(); await b.click();
  await page.getByRole('radio', { name: choice }).click(); await page.getByRole('button', { name: /^Save/ }).click();
}
const decline = (p) => settings(p, 'Decline analytics'), regrant = (p) => settings(p, 'Allow analytics');
const queue = (page) => page.evaluate(() => { try { return Object.keys(localStorage).filter((k) => /AMP_unsent/.test(k)).flatMap((k) => JSON.parse(localStorage.getItem(k)).map((e) => ({ id: `${e.event_type}#${e.insert_id.slice(0, 8)}`, w: e.withdrawals ?? null }))); } catch (e) { return `unreadable: ${e.name}`; } });
const counter = (page) => page.evaluate(() => { try { return localStorage.getItem('analytics-consent-withdrawals'); } catch (e) { return e.name; } });
const since = (net, n) => net.up.slice(n).filter((u) => u.ids.length);
const show = (net, n) => JSON.stringify(since(net, n).map((u) => [((u.t - net.t0) / 1000).toFixed(1), u.answer, u.ids]));
const idsOf = (ups) => ups.flatMap((u) => u.ids);
// exactly once: every id the browser ever tried to upload was accepted once
function once(net) {
  const tried = new Set(idsOf(net.up)), ok = idsOf(net.up.filter((u) => u.answer === 'ok'));
  return `ids tried ${tried.size}, accepted ${ok.length}, never accepted ${[...tried].filter((i) => !ok.includes(i)).length}, accepted twice ${ok.length - new Set(ok).size}, page_viewed accepted ${ok.filter((i) => i.startsWith('page_viewed')).length}`;
}
const fresh = (name) => fs.mkdtempSync(`${T}/r27a650-${variant}-${name}-`);
const profile = (name) => `${T}/r27a650-upgrade-${name}`;

async function mixed(log, first) {
  const s = await open(fresh('m')); const at = () => ((Date.now() - s.net.t0) / 1000).toFixed(1);
  await go(s.page); await allow(s.page); await sleep(2500); await nav(s.page, 'Browse'); await nav(s.page, 'About'); await sleep(2000);
  s.net.offline = true; await s.ctx.setOffline(true); await nav(s.page, 'Browse'); const old = (await queue(s.page)).map((e) => e.id);
  await decline(s.page); const declinedAt = at(); await sleep(2000); await regrant(s.page); const allowedAt = at(); await sleep(1500);
  await nav(s.page, 'About'); await nav(s.page, 'Browse'); const held = await queue(s.page); const added = held.map((e) => e.id).filter((i) => !old.includes(i));
  const n = s.net.up.length; s.net.offline = false; s.net.mode = first; const backAt = at(); await s.ctx.setOffline(false);
  await sleep(first === 'ok' ? 15000 : 4000); s.net.mode = 'ok'; if (first !== 'ok') await sleep(90000);
  const up = since(s.net, n), ok = idsOf(up.filter((u) => u.answer === 'ok')), counts = added.map((i) => ok.filter((x) => x === i).length);
  log(`old ${JSON.stringify(old)}; Decline ${declinedAt}s, Allow ${allowedAt}s, online ${backAt}s (first answer ${first}); queue then ${JSON.stringify(held)}`);
  log(`uploads ${show(s.net, n)}`); log(`events ${JSON.stringify(Object.fromEntries(idsOf(up).map((i) => [i, s.net.meta[i]])))}`);
  log(`OLD SENT ${idsOf(up).filter((i) => old.includes(i)).length}; new events ${added.length}, accepted once ${counts.filter((c) => c === 1).length}, never ${counts.filter((c) => c === 0).length}; queue left ${JSON.stringify(await queue(s.page))}`);
  return s;
}

const scenes = {
  async 'fail-offline-regrant'(log) { const s = await open(fresh('a')); await go(s.page); await allow(s.page); await sleep(2500); await nav(s.page, 'Browse');
    s.net.offline = true; await s.ctx.setOffline(true); await nav(s.page, 'About');
    const old = (await queue(s.page)).map((e) => e.id); await decline(s.page); await sleep(4000); await regrant(s.page); await sleep(1500);
    const n = s.net.up.length; s.net.offline = false; await s.ctx.setOffline(false); await sleep(9000); await nav(s.page, 'Browse'); await sleep(8000);
    const got = idsOf(since(s.net, n));
    log(`queued before Decline ${JSON.stringify(old)}; uploaded after Allow+online ${show(s.net, n)}; OLD SENT ${got.filter((i) => old.includes(i)).length}; new sent twice ${got.length - new Set(got).size}; queue left ${JSON.stringify(await queue(s.page))}`); return s; },
  async 'fail-503-regrant-fast'(log) { const s = await open(fresh('b')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500);
    const old = [...new Set(idsOf(s.net.up))]; await decline(s.page); s.net.mode = 'ok'; const n = s.net.up.length, t = Date.now(); await regrant(s.page); const gap = Date.now() - t; await sleep(12000); await nav(s.page, 'Browse'); await sleep(8000);
    const got = idsOf(since(s.net, n)); log(`old ${JSON.stringify(old)}; Decline→Allow ${gap} ms; after ${show(s.net, n)}; OLD SENT ${got.filter((i) => old.includes(i)).length}; queue left ${JSON.stringify(await queue(s.page))}`); return s; },
  async 'fail-503-regrant-15s'(log) { const s = await open(fresh('c')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500);
    const old = [...new Set(idsOf(s.net.up))]; await decline(s.page); await sleep(15000); s.net.mode = 'ok'; const n = s.net.up.length; await regrant(s.page); await sleep(6000); await nav(s.page, 'Browse'); await sleep(8000);
    const got = idsOf(since(s.net, n)); log(`old ${JSON.stringify(old)}; uploads between Decline and Allow or after ${show(s.net, n)}; OLD SENT ${got.filter((i) => old.includes(i)).length}`); return s; },
  async 'decline-online-reload'(log) { const s = await open(fresh('d')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); await nav(s.page, 'Browse');
    const q = await queue(s.page); await decline(s.page); await sleep(300); s.net.mode = 'ok'; let n = s.net.up.length; await sleep(45000);
    log(`queued ${q.length}; uploads in 45 s after Decline: ${since(s.net, n).length} ${show(s.net, n)}; queue ${JSON.stringify(await queue(s.page))}`);
    n = s.net.up.length; await s.page.reload(); await sleep(10000); await nav(s.page, 'About'); await sleep(3000); log(`after reload: uploads ${since(s.net, n).length}; queue ${JSON.stringify(await queue(s.page))}; refusal count ${await counter(s.page)}`); return s; },
  async 'decline-offline-reload'(log) { const s = await open(fresh('e')); await go(s.page); await allow(s.page); await sleep(2500);
    s.net.offline = true; await s.ctx.setOffline(true); await nav(s.page, 'Browse'); await nav(s.page, 'About'); const q = await queue(s.page); await decline(s.page); await sleep(3000);
    let n = s.net.up.length; s.net.offline = false; await s.ctx.setOffline(false); await sleep(15000); log(`queued offline ${q.length}; uploads after Decline then online: ${since(s.net, n).length} ${show(s.net, n)}`);
    n = s.net.up.length; await s.page.reload(); await sleep(10000); log(`after reload: uploads ${since(s.net, n).length}; queue ${JSON.stringify(await queue(s.page))}`); return s; },
  async 'allow-steady'(log) { const s = await open(fresh('f')); await go(s.page); await allow(s.page); await sleep(2500); for (const l of ['Browse', 'About', 'Browse', 'About']) await nav(s.page, l); await sleep(8000);
    log(`${once(s.net)}; queue left ${JSON.stringify(await queue(s.page))}; count field reached Amplitude ${s.net.up.some((u) => u.field)}`); return s; },
  async 'allow-retry'(log) { const s = await open(fresh('g')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); await nav(s.page, 'Browse'); s.net.mode = 'ok'; await sleep(30000); await nav(s.page, 'About'); await sleep(8000);
    log(`503 uploads ${s.net.up.filter((u) => u.answer === '503').length}; ${once(s.net)}; queue left ${JSON.stringify(await queue(s.page))}; field ${s.net.up.some((u) => u.field)}`); return s; },
  async 'allow-offline-back'(log) { const s = await open(fresh('h')); await go(s.page); await allow(s.page); await sleep(2500);
    s.net.offline = true; await s.ctx.setOffline(true); await nav(s.page, 'Browse'); await nav(s.page, 'About'); const q = (await queue(s.page)).map((e) => e.id); s.net.offline = false; await s.ctx.setOffline(false); await sleep(12000); await nav(s.page, 'Browse'); await sleep(8000);
    const ok = idsOf(s.net.up.filter((u) => u.answer === 'ok')); log(`queued offline ${q.length}, of them accepted once ${q.filter((i) => ok.filter((x) => x === i).length === 1).length}; ${once(s.net)}; queue left ${JSON.stringify(await queue(s.page))}`); return s; },
  async 'two-tabs-decline'(log) { const s = await open(fresh('i')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); const two = await s.ctx.newPage(); await go(two); await sleep(2500);
    await decline(two); await sleep(300); s.net.mode = 'ok'; const n = s.net.up.length; await sleep(35000); log(`other tab declines: uploads in 35 s ${since(s.net, n).length} ${show(s.net, n)}; queue ${JSON.stringify(await queue(s.page))}`); return s; },
  async 'two-tabs-decline-allow'(log) { const s = await open(fresh('j')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); await nav(s.page, 'Browse'); const two = await s.ctx.newPage(); await go(two);
    const old = [...new Set(idsOf(s.net.up))]; await decline(two); await regrant(two); s.net.mode = 'ok'; const n = s.net.up.length; await sleep(35000); await nav(s.page, 'About'); await sleep(8000);
    const got = idsOf(since(s.net, n)); log(`other tab declines and allows: old ${old.length}; after ${show(s.net, n)}; OLD SENT ${got.filter((i) => old.includes(i)).length}`); return s; },
  async 'storage-blocked'(log) { const s = await open(fresh('k'), { blockStorage: true }); await go(s.page);
    log(`localStorage read: ${await counter(s.page)}`); await allow(s.page); await sleep(6000); await nav(s.page, 'Browse'); await sleep(5000); log(`after Allow: uploads ${since(s.net, 0).length} ${show(s.net, 0)}`);
    try { await decline(s.page); const n = s.net.up.length; await sleep(8000); log(`after Decline: uploads ${since(s.net, n).length}`); } catch (e) { log(`Decline step: ${e.message.split('\n')[0]}`); } return s; },
  // old and new events in one SDK queue. arg: what the server answers when the connection is back
  async 'mixed-batch'(log) { return mixed(log, 'ok'); },
  async 'mixed-batch-503'(log) { return mixed(log, '503'); },
  // no Decline at all: queued offline, and the first upload after reconnect fails
  async 'allow-offline-back-503'(log) { const s = await open(fresh('n')); await go(s.page); await allow(s.page); await sleep(2500); await nav(s.page, 'Browse'); await nav(s.page, 'About'); await sleep(2000);
    s.net.offline = true; await s.ctx.setOffline(true); await nav(s.page, 'Browse'); await nav(s.page, 'About'); const q = (await queue(s.page)).map((e) => e.id);
    const n = s.net.up.length; s.net.offline = false; s.net.mode = '503'; await s.ctx.setOffline(false); await sleep(4000); s.net.mode = 'ok'; await sleep(90000);
    const ok = idsOf(s.net.up.filter((u) => u.answer === 'ok')); log(`queued offline ${q.length}; uploads after reconnect ${show(s.net, n)}; accepted later ${q.filter((i) => ok.includes(i)).length} of ${q.length}; queue left ${JSON.stringify(await queue(s.page))}`); return s; },
  // queue written by the build without the counter (run on main)
  async 'old-queue'(log) { const s = await open(profile('kept')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); log(`main build leaves queue ${JSON.stringify(await queue(s.page))}, consent granted`); return s; },
  async 'old-declined'(log) { const s = await open(profile('declined')); await go(s.page); s.net.mode = '503'; await allow(s.page); await sleep(2500); await decline(s.page); await sleep(6000); log(`main build, after Decline leaves queue ${JSON.stringify(await queue(s.page))}`); return s; },
  // the same profiles opened by the new build (run on the PR)
  async 'upgrade-kept'(log) { const s = await open(profile('kept')); await s.page.goto(BASE + '/about'); await sleep(12000); log(`update, consent still granted: ${show(s.net, 0)}; queue left ${JSON.stringify(await queue(s.page))}; refusal count ${await counter(s.page)}`); return s; },
  async 'upgrade-declined'(log) { const s = await open(profile('declined')); await go(s.page); await sleep(8000); const q = await queue(s.page); log(`update, still declined: uploads ${since(s.net, 0).length}; queue ${JSON.stringify(q)}`);
    await regrant(s.page); await sleep(10000); const old = Array.isArray(q) ? q.map((e) => e.id) : []; log(`then Allow: ${show(s.net, 0)}; OLD SENT ${idsOf(s.net.up).filter((i) => old.includes(i)).length} of ${old.length}`); return s; },
};
(async () => {
  const out = [`#650 ${variant} ${new Date().toISOString()} scenes ${list}`];
  for (const name of list.split(',')) {
    let s; const log = (t) => { out.push(`[${name}] ${t}`); console.log(`[${name}] ${t}`); };
    try { s = await scenes[name](log); if (s.errors.length) log(`page errors ${JSON.stringify(s.errors)}`); } catch (e) { log(`DRIVER FAILED: ${e.message.split('\n')[0]}`); }
    if (s) await s.ctx.close();
  }
  let file = `${V}/650-r2-${variant}.txt`; for (let i = 2; fs.existsSync(file); i += 1) file = `${V}/650-r2-${variant}-${i}.txt`;
  fs.writeFileSync(file, out.join('\n') + '\n', { flag: 'wx' }); console.log(`saved ${file.split('/').pop()}`); process.exit(0);
})();
