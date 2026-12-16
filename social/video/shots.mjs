// પ્રસંગ રીલ માટે એપના સાચા screenshot (network જોઈએ: Digital Hub ના ફોટા supabase પર): એપ ખૂલે (splash), હોમ, જીવનના પ્રસંગ,
// પ્રસંગનું પેજ (☐ 0, 1, 2… ✓ કરેલું) — દરેકની ઉપરની પટ્ટી, નીચેનાં ટેબ અલગ, અને દરેક કામ / સહાય / ટેબની જગ્યા.
// વાપર: node shots.mjs balak-no-janm   →  out/shots/<id>/*.png + shots.json
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const DIR = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(DIR, '../..') + '/';
const ID = process.argv[2] || 'balak-no-janm';
const OUT = path.join(DIR, 'out/shots', ID);
fs.mkdirSync(OUT, { recursive: true });
const U = 'http://jankar.local/';
const VW = 412, VH = 860, DPR = 1080 / VW;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, serviceWorkers: 'block' });
// jankar.local ની દરેક માંગ repo ની ફાઇલમાંથી (બીજા ફોટા / Digital Hub = સાચું network)
const serve = (c) => c.route(U + '**', (route) => {
  let p = decodeURIComponent(new URL(route.request().url()).pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
});
await serve(ctx);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(U, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('gj:theme', '"light"');
  localStorage.setItem('gj:seen', '[]');
  // "તમે કોણ છો" ખાલી: યાદીમાં "તમારા માટે" લેબલ ન આવે (યુઝર 16/12/26)
  localStorage.setItem('gj:profile', JSON.stringify({ categories: [], age: '', district: '' }));
});

const HIDE = '.fab,.totop,.install-bar{display:none!important}';
async function open(route) {
  await page.goto(U + route, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.addStyleTag({ content: HIDE });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(400);
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.getBoundingClientRect().width > 0 && i.complete && !i.naturalWidth).length);
  if (broken) console.log(`FAIL: ${route} માં ${broken} ફોટો ખૂલ્યો નથી`);
  return broken;
}
// ઉપરની પટ્ટી અને ટેબ અલગ, પછી પેજ એ બે વગર (પટ્ટીની જગ્યા રહે, એટલે જગ્યાના આંકડા એ જ)
async function chrome(prefix) {
  await page.locator('.topbar').screenshot({ path: path.join(OUT, `${prefix}-top.png`) });
  await page.locator('.tabs').screenshot({ path: path.join(OUT, `${prefix}-tabs.png`) });
  const r = await page.evaluate(() => {
    const t = document.querySelector('.tabs').getBoundingClientRect();
    const rel = (e) => { if (!e) return null; const o = e.getBoundingClientRect(); return { x: o.left, y: o.top - t.top, w: o.width, h: o.height, text: e.innerText.trim() }; };
    return { top: document.querySelector('.topbar').getBoundingClientRect().height, tabs: t.height,
      tabOn: rel(document.querySelector('.tabs [aria-current="page"]')), tabEvents: rel(document.querySelector('.tabs a[href="#/events"]')) };
  });
  await page.addStyleTag({ content: '.topbar{visibility:hidden}.tabs{display:none!important}' });
  return r;
}
const rect = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => {
  const r = e.getBoundingClientRect();
  return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80) };
}), sel);
const full = async (name) => {
  await page.screenshot({ path: path.join(OUT, name), fullPage: true });
  return page.evaluate(() => document.documentElement.scrollHeight);
};

const info = { id: ID, vw: VW, vh: VH, dpr: DPR };
let fail = 0;

// 1) પ્રસંગનું પેજ
fail += await open(`#/event/${ID}`);
info.event = await chrome('event');
Object.assign(info.event, {
  head: (await rect('.detail-head'))[0],
  pic: (await rect('.detail-head .hero'))[0],
  h1: (await rect('.detail-head h1'))[0],
  lead: (await rect('.detail-head .lead'))[0],
  actions: (await rect('.detail-head .actions'))[0],
  tasksBox: (await rect('.ev-tasks'))[0],
  tasksHead: (await rect('.ev-tasks .ev-h'))[0],
  prog: (await rect('#event-progress'))[0],
  fnote: (await rect('.fnote'))[0],
  tasks: await rect('.ev-tasks .ev-item'),
  ticks: await rect('.ev-tasks .ev-tick'),
  helpsBox: (await rect('.ev-helps'))[0],
  helpsHead: (await rect('.ev-helps .ev-h'))[0],
  helps: await rect('.ev-helps .ev-hlist li'),
  pages: [],
  picBroken: await page.evaluate(() => { const i = document.querySelector('.detail-head .hero img'); return !i || !i.naturalWidth; }),
});
info.event.taskHref = await page.evaluate(() => { const a = document.querySelector('.ev-tasks a.ev-body'); return a && a.getAttribute('href'); });
info.event.helpHref = await page.evaluate(() => { const a = document.querySelector('.ev-helps a.ev-help'); return a && a.getAttribute('href'); });
info.event.pages.push({ file: 'event-0.png', h: await full('event-0.png') });
// ☐ એક પછી એક ✓ (એપ જેમ જ ટેપ)
for (let k = 0; k < info.event.tasks.length; k++) {
  await page.locator('.ev-tasks .ev-tick').nth(k).click();
  await page.waitForTimeout(250);
  const pr = (await rect('#event-progress'))[0];
  info.event.pages.push({ file: `event-${k + 1}.png`, h: await full(`event-${k + 1}.png`), prog: pr.text, progRect: pr });
}

// 2) જીવનના પ્રસંગની યાદી (નીચે "પ્રસંગ" ટેપ પછી)
fail += await open('#/events');
info.list = await chrome('list');
info.list.card = (await rect(`a[href="#/event/${ID}"]`))[0];
if (await page.locator('.thb-mine').count()) { console.log('FAIL: યાદીમાં "તમારા માટે" લેબલ છે'); fail++; }
info.list.title = (await rect('main h1'))[0];
info.list.pages = [{ file: 'list-0.png', h: await full('list-0.png') }];

// 2b) પ્રસંગમાંથી ખૂલતાં પેજ: પહેલું કામ (દસ્તાવેજ) અને પહેલી સહાય (યોજના) — "વિગત અને પુરાવા" / "કોને મળે, લાભ અને પુરાવા"
for (const [key, href] of [['doc', info.event.taskHref], ['scheme', info.event.helpHref]]) {
  if (!href) continue;
  fail += await open(href);
  info[key] = await chrome(key);
  Object.assign(info[key], {
    href, pic: (await rect('.detail-head .hero'))[0], h1: (await rect('.detail-head h1'))[0], lead: (await rect('.detail-head .lead'))[0],
    related: (await rect('.related'))[0], facts: await rect('.facts-main .fact'), small: await rect('.facts-small .fact'),
    kendra: (await rect('main .kstrip'))[0],
    docsCard: (await rect('.docs-card'))[0], docsHead: (await rect('.docs-card .box-title'))[0], docs: await rect('.docs-card li'),
  });
  info[key].pages = [{ file: `${key}-0.png`, h: await full(`${key}-0.png`) }];
}

// 3) હોમ (એપ ખૂલે પછીનું પેજ)
fail += await open('#/');
info.home = await chrome('home');
info.home.tile = (await rect('main a[href="#/events"]'))[0];
info.home.pages = [{ file: 'home-0.png', h: await full('home-0.png') }];

// 4) એપ ખૂલે ત્યારની સ્ક્રીન (splash, index.html): એપ જેવું જ ઍનિમેશન, દરેક 1/12 સેકન્ડનો ફોટો (ફોનના માપ જેટલો, 762 px)
{
  const sctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 762 / VW, serviceWorkers: 'block' });
  await serve(sctx);
  const sp = await sctx.newPage();
  await sp.goto(U, { waitUntil: 'networkidle' });
  await sp.evaluate(async () => {
    const d = document.documentElement, el = document.getElementById('splash'), im = el.querySelector('img');
    im.src = im.dataset.src; await im.decode().catch(() => {});
    d.classList.add('splash-on'); el.classList.add('go');
    document.getAnimations().forEach((a) => a.pause());
  });
  const FPS = 12, N = 26;
  info.splash = { fps: FPS, frames: [] };
  for (let i = 0; i < N; i++) {
    await sp.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms; }), (i / FPS) * 1000);
    const f = `splash-${i}.png`;
    await sp.screenshot({ path: path.join(OUT, f) });
    info.splash.frames.push(f);
  }
  await sctx.close();
}

if (info.event.picBroken) { console.log('FAIL: પ્રસંગનો ફોટો ખૂલ્યો નથી (Digital Hub / supabase નું network?)'); fail++; }
fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(info, null, 1));
await b.close();
console.log(JSON.stringify({ tasks: info.event.tasks.map((t) => t.text), helps: info.event.helps.map((t) => t.text), prog: info.event.pages.map((p) => p.prog) }, null, 1));
if (errors.length) { console.log('JS ભૂલ:', errors); fail++; }
console.log(fail ? `FAIL (${fail})` : 'PASS screenshot');
process.exit(fail ? 1 : 0);
