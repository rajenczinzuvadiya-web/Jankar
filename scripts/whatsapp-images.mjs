// વોટ્સએપ ચેનલ / ગ્રુપની પોસ્ટના ફોટા (1080 × 1080): social/whatsapp/*.png
// ચલાવો:  node scripts/whatsapp-images.mjs        (server ની જરૂર નથી)
// એક જ ફોટો:  ONLY=1-swagat node scripts/whatsapp-images.mjs
// લખાણ (કૅપ્શન, વર્ણન): social/whatsapp/README.md. QR (qr-*.svg) તૈયાર છે; લિંક બદલાય તો નવા બનાવવા (README માં રીત).
// દેખાવ એપ જેવો: વાદળી + સફેદ, Hind Vadodara, રંગીન tile (js/icons.js), emoji નહીં.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { tile, icon, socialIcon } from '../js/icons.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = new URL('../', import.meta.url).pathname;
const LOCAL = 'http://jankar.local/';
const OUT = join(ROOT, 'social/whatsapp/');
const SITE = 'jankar.krupadigitalhub.in';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const svg = (f) => readFileSync(join(OUT, f), 'utf8');

const CSS = `
@font-face { font-family: H; font-weight: 400; src: url(/fonts/hind-vadodara-gujarati-400-normal.woff2); unicode-range: U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC; }
@font-face { font-family: H; font-weight: 600; src: url(/fonts/hind-vadodara-gujarati-600-normal.woff2); unicode-range: U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC; }
@font-face { font-family: H; font-weight: 700; src: url(/fonts/hind-vadodara-gujarati-700-normal.woff2); unicode-range: U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC; }
@font-face { font-family: H; font-weight: 400; src: url(/fonts/hind-vadodara-latin-400-normal.woff2); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: H; font-weight: 600; src: url(/fonts/hind-vadodara-latin-600-normal.woff2); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: H; font-weight: 700; src: url(/fonts/hind-vadodara-latin-700-normal.woff2); unicode-range: U+0000-00FF, U+2000-206F; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 540px; height: 540px; overflow: hidden; }
body { font-family: H, sans-serif; color: #16203d; background: #e8ecf4; line-height: 1.3; -webkit-font-smoothing: antialiased; }
.pg { position: relative; width: 540px; height: 540px; display: flex; flex-direction: column; }
.ic { width: 1em; height: 1em; flex: none; }
/* ઉપર: લોગો + નામ */
.brand { display: flex; align-items: center; gap: 10px; padding: 22px 26px 0; }
.brand img { width: 40px; height: 40px; border-radius: 50%; box-shadow: 0 2px 8px rgba(22,32,61,.2); }
.brand b { font-size: 22px; font-weight: 700; color: #1e2f6b; }
.brand small { margin-left: auto; padding: 4px 12px; border-radius: 999px; background: #1e2f6b; color: #fff; font-size: 13px; font-weight: 600; }
.main { flex: 1; padding: 10px 26px 18px; display: flex; flex-direction: column; justify-content: center; min-height: 0; }
h1 { font-size: 36px; font-weight: 700; line-height: 1.2; color: #1e2f6b; }
h1 em { font-style: normal; color: #d9771c; }
.lead { margin-top: 6px; font-size: 18px; color: #566080; }
/* નીચે: સરનામું + "ફક્ત માહિતી" */
.foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; height: 46px; padding: 0 26px; background: #1e2f6b; color: #fff; }
.foot b { font-size: 17px; font-weight: 600; letter-spacing: .2px; }
.foot span { font-size: 13px; color: rgba(255,255,255,.78); }
/* રંગીન tile (એપ જેવી) */
.tile { display: grid; place-items: center; flex: none; width: 46px; height: 46px; border-radius: 13px; color: #fff; box-shadow: 0 3px 8px rgba(22,32,61,.15); }
.tile svg { width: 22px; height: 22px; }
.tone-green { background: linear-gradient(135deg, #34d399, #059669); }
.tone-teal { background: linear-gradient(135deg, #2dd4bf, #0d9488); }
.tone-blue { background: linear-gradient(135deg, #3b82f6, #1d4ed8); }
.tone-purple { background: linear-gradient(135deg, #a855f7, #7e22ce); }
.tone-red { background: linear-gradient(135deg, #f87171, #dc2626); }
.tone-orange { background: linear-gradient(135deg, #fbbf24, #f97316); }
/* ફોન */
.phone { flex: none; width: 196px; height: 392px; padding: 7px; border-radius: 30px; background: #16203d; box-shadow: 0 14px 30px rgba(22,32,61,.3); }
.phone img { display: block; width: 100%; height: 100%; border-radius: 24px; object-fit: cover; object-position: top; }
/* પગલાં */
.steps { list-style: none; display: grid; gap: 14px; margin-top: 18px; }
.steps li { display: flex; gap: 12px; align-items: flex-start; }
.steps .n { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #d9771c; color: #fff; font-weight: 700; font-size: 18px; }
.steps b { display: block; font-size: 19px; font-weight: 700; }
.steps small { display: block; font-size: 15px; color: #566080; }
`;

const brand = (tag = '') => `<div class="brand"><img src="/icons/icon-512.png" alt=""><b>જાણકાર</b>${tag ? `<small>${tag}</small>` : ''}</div>`;
const foot = () => `<div class="foot"><b>${SITE}</b><span>ફક્ત માહિતી · સરકારી એપ નથી</span></div>`;

const PAGES = {
  // 1. ચેનલની પહેલી પોસ્ટ: સ્વાગત
  '1-swagat': {
    css: `
      body { background: radial-gradient(circle at 50% 34%, #3b5bc4 0, #24398a 38%, #16245a 100%); color: #fff; }
      .hero { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 10px 30px 24px; }
      .logo { width: 150px; height: 150px; border-radius: 50%; box-shadow: 0 0 0 8px rgba(255,255,255,.1), 0 0 60px rgba(150,180,255,.55); }
      .hi { margin-top: 22px; font-size: 22px; font-weight: 600; color: #ffc27a; }
      .hero h1 { margin-top: 2px; font-size: 42px; color: #fff; }
      .hero .lead { margin-top: 10px; font-size: 19px; color: rgba(255,255,255,.88); max-width: 440px; }
      .chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 22px; }
      .chips span { padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.35); background: rgba(255,255,255,.08); font-size: 15px; font-weight: 600; }
      .foot { background: rgba(0,0,0,.22); }`,
    html: () => `
      <div class="hero">
        <img class="logo" src="/icons/icon-512.png" alt="">
        <p class="hi">નમસ્તે, સ્વાગત છે</p>
        <h1>જાણકાર હવે વોટ્સએપ પર</h1>
        <p class="lead">સરકારી યોજના, સહાય અને દાખલાની સાચી માહિતી — સરળ ગુજરાતીમાં, સીધી તમારા ફોનમાં</p>
        <div class="chips"><span>નવી યોજના</span><span>છેલ્લી તારીખ</span><span>જરૂરી પુરાવા</span><span>ફ્રોડથી સાવધાન</span></div>
      </div>${foot()}`,
  },
  // 2. ચેનલમાં શું મળશે?
  '2-shu-malse': {
    css: `
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 18px; }
      .c { display: flex; align-items: center; gap: 11px; padding: 16px 12px; border-radius: 16px; background: #fff; box-shadow: 0 1px 2px rgba(22,32,61,.06), 0 6px 16px rgba(22,32,61,.07); min-width: 0; }
      .c b { display: block; font-size: 18px; font-weight: 700; line-height: 1.2; }
      .c small { display: block; margin-top: 3px; font-size: 14px; color: #566080; line-height: 1.25; }`,
    html: () => {
      const c = (ic, tone, t, s) => `<div class="c">${tile(ic, tone)}<span><b>${t}</b><small>${s}</small></span></div>`;
      return `${brand('વોટ્સએપ ચેનલ')}
      <div class="main">
        <h1>ચેનલમાં <em>શું મળશે?</em></h1>
        <p class="lead">કામની માહિતી — ટૂંકમાં, સરળ ગુજરાતીમાં</p>
        <div class="grid">
          ${c('idea', 'blue', 'નવી યોજના', 'સહાય: કોને મળે, કેટલો લાભ')}
          ${c('calendar', 'red', 'ફોર્મની છેલ્લી તારીખ', 'સમય રહેતાં યાદ')}
          ${c('certificate', 'teal', 'દાખલા માટે પુરાવા', 'આવક, જાતિ, આધાર…')}
          ${c('people', 'purple', 'જીવનના પ્રસંગ', 'જન્મ, લગ્ન, અવસાને શું કરવું')}
          ${c('phone', 'green', 'જરૂરી ફોન નંબર', 'હેલ્પલાઇન અને ઇમરજન્સી')}
          ${c('bell', 'orange', 'ફ્રોડથી સાવધાન', 'છેતરપિંડીથી બચવાની રીત')}
        </div>
      </div>${foot()}`;
    },
  },
  // 3. તમારા માટે યોજના શોધો (ફોનમાં હોમ)
  '3-yojana-shodho': {
    css: `.row { flex: 1; display: flex; gap: 18px; align-items: center; } .row > div { flex: 1; min-width: 0; } h1 { font-size: 34px; }`,
    html: () => `${brand('મફત · લોગિન વગર')}
      <div class="main"><div class="row"><div>
        <h1>તમારા માટે <em>કઈ યોજના?</em></h1>
        <ol class="steps">
          <li><span class="n">1</span><span><b>જાણકાર ખોલો</b><small>નીચેની લિંક</small></span></li>
          <li><span class="n">2</span><span><b>તમે કોણ છો? પસંદ કરો</b><small>ખેડૂત, વૃદ્ધ, વિધવા, વિદ્યાર્થી…</small></span></li>
          <li><span class="n">3</span><span><b>તમારી યોજના જુઓ</b><small>લાભ, પુરાવા અને ફોર્મ ક્યાં ભરાવવું</small></span></li>
        </ol>
      </div><div class="phone"><img src="/store/screenshots/1-home.png" alt=""></div></div></div>${foot()}`,
  },
  // 4. દાખલો કઢાવવો છે? (ફોનમાં દસ્તાવેજની વિગત)
  '4-dakhlo': {
    css: `.row { flex: 1; display: flex; gap: 18px; align-items: center; } .row > div { flex: 1; min-width: 0; } h1 { font-size: 34px; }
      .docs { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 16px; }
      .docs span { padding: 5px 11px; border-radius: 10px; background: #fff; border: 1px solid #cdd4e4; font-size: 15px; font-weight: 600; color: #1e2f6b; }
      .note { margin-top: 14px; font-size: 15px; color: #566080; }`,
    html: () => `${brand('દસ્તાવેજ')}
      <div class="main"><div class="row"><div>
        <h1>દાખલો<br><em>કઢાવવો છે?</em></h1>
        <p class="lead">કયા પુરાવા જોઈએ અને ક્યાં કઢાવવો — બધું એક જગ્યાએ</p>
        <div class="docs"><span>આવકનો દાખલો</span><span>જાતિનો દાખલો</span><span>આધાર કાર્ડ</span><span>રેશનકાર્ડ</span><span>જન્મનો દાખલો</span><span>૭/૧૨ ની નકલ</span><span>મરણનો દાખલો</span></div>
        <p class="note">જાણકારમાં "દસ્તાવેજ" ખોલો અને તમારો દાખલો શોધો</p>
      </div><div class="phone"><img src="/store/screenshots/5-dastavej-vigat.png" alt=""></div></div></div>${foot()}`,
  },
  // 5. સાવધાન: છેતરપિંડી
  '5-savdhan': {
    css: `
      .brand small { background: #b8412f; }
      h1 em { color: #b8412f; }
      .list { list-style: none; display: grid; gap: 11px; margin-top: 18px; }
      .list li { display: flex; gap: 11px; align-items: center; padding: 13px 14px; border-radius: 14px; background: #fff; box-shadow: 0 1px 2px rgba(22,32,61,.06); font-size: 18px; font-weight: 600; }
      .list .x { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #fbe6e2; color: #b8412f; font-size: 18px; }
      .call { display: flex; align-items: center; gap: 14px; margin-top: 16px; padding: 12px 16px; border-radius: 16px; background: #b8412f; color: #fff; }
      .call .ic { width: 30px; height: 30px; }
      .call b { font-size: 34px; font-weight: 700; letter-spacing: 1px; }
      .call span { font-size: 16px; line-height: 1.25; }`,
    html: () => `${brand('સાવધાન')}
      <div class="main">
        <h1><em>સાવધાન!</em> છેતરપિંડીથી બચો</h1>
        <ul class="list">
          <li><span class="x">${icon('lock')}</span>OTP, આધાર નંબર કે બેંકની વિગત ફોન પર કોઈને ન આપો</li>
          <li><span class="x">${icon('banknote')}</span>"સહાય પાકી કરી આપીશ" કહી પૈસા માગે તો ન આપો</li>
          <li><span class="x">${icon('shield')}</span>સાચી માહિતી ફક્ત સત્તાવાર સાઇટ કે સરકારી કચેરીએથી</li>
        </ul>
        <div class="call">${icon('call')}<b>1930</b><span>ઓનલાઇન છેતરપિંડી થાય તો<br>તરત આ નંબર પર ફોન કરો</span></div>
      </div>${foot()}`,
  },
  // 6. જોડાઓ: ચેનલ, ગ્રુપ, એપના QR (પ્રિન્ટ કરી દુકાને પણ લગાવી શકાય)
  '6-jodao': {
    css: `
      h1 { text-align: center; } .lead { text-align: center; }
      .qrs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
      .q { display: flex; flex-direction: column; align-items: center; padding: 12px 10px 14px; border-radius: 18px; background: #fff; box-shadow: 0 6px 16px rgba(22,32,61,.08); text-align: center; }
      .q svg.qr { width: 136px; height: 136px; }
      .q .h { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 17px; font-weight: 700; }
      .q .h .ic { width: 20px; height: 20px; }
      .q small { margin-top: 2px; font-size: 14px; color: #566080; }
      .wa .h { color: #1b7a4b; } .app .h { color: #1e2f6b; }
      .tip { margin-top: 16px; text-align: center; font-size: 16px; color: #566080; }`,
    html: () => {
      const q = (cls, file, ic, t, s) => `<div class="q ${cls}">${svg(file).replace('<svg ', '<svg class="qr" ')}<span class="h">${ic}${t}</span><small>${s}</small></div>`;
      return `${brand()}
      <div class="main">
        <h1>જાણકાર સાથે <em>જોડાઓ</em></h1>
        <p class="lead">કૅમેરાથી QR સ્કેન કરો</p>
        <div class="qrs">
          ${q('wa', 'qr-channel.svg', socialIcon('whatsapp'), 'ચેનલ', 'ફોલો કરો')}
          ${q('wa', 'qr-group.svg', icon('users'), 'ગ્રુપ', 'જોડાઓ')}
          ${q('app', 'qr-app.svg', icon('book'), 'એપ', 'ખોલો')}
        </div>
        <p class="tip">મફત · લોગિન વગર · સરળ ગુજરાતી</p>
      </div>${foot()}`;
    },
  },
  // 7. સેન્ટર / દુકાન માટે: તમારું સેન્ટર ઉમેરો
  '7-center': {
    css: `
      .brand small { background: #d9771c; }
      .row { display: flex; gap: 18px; align-items: center; margin-top: 4px; } .row > div { flex: 1; min-width: 0; }
      h1 { font-size: 33px; }
      .free { display: inline-block; margin-top: 12px; padding: 5px 14px; border-radius: 999px; background: #1b7a4b; color: #fff; font-size: 16px; font-weight: 700; }
      .qbox { flex: none; width: 170px; padding: 12px; border-radius: 18px; background: #fff; box-shadow: 0 6px 16px rgba(22,32,61,.08); text-align: center; }
      .qbox svg { width: 146px; height: 146px; display: block; }
      .qbox small { display: block; margin-top: 4px; font-size: 14px; color: #566080; }
      .steps { margin-top: 14px; gap: 10px; }`,
    html: () => `${brand('સેન્ટર માટે')}
      <div class="main">
        <div class="row"><div>
          <h1>તમારું સેન્ટર <em>જાણકારમાં ઉમેરો</em></h1>
          <p class="lead">ઓનલાઇન દુકાન, VCE કે ઓફિસ છે? લોકો "ફોર્મ ક્યાં ભરાવવું?" માં તમને શોધશે</p>
          <span class="free">નોંધણી મફત</span>
        </div><div class="qbox">${svg('qr-kendra.svg')}<small>સ્કેન કરો</small></div></div>
        <ol class="steps">
          <li><span class="n">1</span><span><b>જાણકાર → "તમારું સેન્ટર ઉમેરો"</b></span></li>
          <li><span class="n">2</span><span><b>દુકાનની વિગત ગુજરાતીમાં ભરો</b><small>નામ, સરનામું, મોબાઇલ, કઈ સેવા, દુકાનનો ફોટો</small></span></li>
          <li><span class="n">3</span><span><b>ચકાસણી પછી જાણકારમાં તમારું સેન્ટર</b></span></li>
        </ol>
      </div>${foot()}`,
  },
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 540, height: 540 }, deviceScaleFactor: 2 });
let current = '';
await ctx.route(LOCAL + '**', (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === '/page.html') return route.fulfill({ status: 200, contentType: 'text/html', body: current });
  const f = join(ROOT, path);
  if (!f.startsWith(ROOT) || !existsSync(f)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ status: 200, contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
});
const p = await ctx.newPage();
let bad = 0;
for (const [name, pg] of Object.entries(PAGES)) {
  if (process.env.ONLY && process.env.ONLY !== name) continue;
  current = `<!DOCTYPE html><html lang="gu"><head><meta charset="utf-8"><style>${CSS}${pg.css || ''}</style></head><body><div class="pg">${pg.html()}</div></body></html>`;
  await p.goto(LOCAL + 'page.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  // ચકાસણી: કંઈ ફોટાની બહાર ન જાય, ફોટા ખૂલે, ફોન્ટ આવે
  const check = await p.evaluate(() => {
    const out = [...document.querySelectorAll('.pg *')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width && (r.right > 541 || r.bottom > 541 || r.left < -1);
    }).map((el) => el.className || el.tagName);
    const main = document.querySelector('.main, .hero');
    const foot = document.querySelector('.foot');
    const overlap = main && foot ? [...main.querySelectorAll('*')].some((el) => { const r = el.getBoundingClientRect(); return r.height && r.bottom > foot.getBoundingClientRect().top + 1; }) : false;
    const broken = [...document.images].filter((i) => !i.naturalWidth).length;
    return { out, overlap, broken, font: document.fonts.check('700 20px H', 'જાણકાર') };
  });
  const ok = !check.out.length && !check.overlap && !check.broken && check.font;
  if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' ' + JSON.stringify(check)}`);
  await p.screenshot({ path: `${OUT}${name}.png` });
}
await b.close();
if (bad) process.exit(1);
