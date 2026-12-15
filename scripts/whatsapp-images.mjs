// વોટ્સએપ ચેનલ / ગ્રુપની પોસ્ટના ફોટા (1080 × 1080): social/whatsapp/*.png
// ચલાવો:  node scripts/whatsapp-images.mjs        (server ની જરૂર નથી)
// એક જ ફોટો:  ONLY=01-swagat node scripts/whatsapp-images.mjs
// લખાણ (કૅપ્શન, વર્ણન): social/whatsapp/README.md. QR (qr-*.svg) તૈયાર છે; લિંક બદલાય તો નવા બનાવવા (README માં રીત).
// દેખાવ એપ જેવો: વાદળી + સફેદ, Hind Vadodara, રંગીન tile (js/icons.js), emoji ફક્ત પ્રસંગનાં આઇકનમાં.
// પાછળ આછો વોટરમાર્ક (લોગો + "જાણકાર", યુઝર 15/12/26): ફક્ત ખાલી ભાગમાં દેખાય, સફેદ કાર્ડ નીચે ઢંકાય.
// યોજના: લાભ / કોને મળે ટૂંકમાં SCHEMES માં (યોજના બદલાય તો ત્યાં પણ). પુરાવા સીધા data/schemes.json માંથી,
// યુઝરે Digital Hub માં રાખ્યા તે જ શબ્દો અને ક્રમ (યુઝર 15/12/26: "મેં રાખેલા પુરાવા સાથે"). યોજનાના ફોટા 1080 × 1350.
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
html, body { width: 540px; height: var(--h, 540px); overflow: hidden; }
body { font-family: H, sans-serif; color: #16203d; background: #e8ecf4; line-height: 1.3; -webkit-font-smoothing: antialiased; }
.pg { position: relative; width: 540px; height: var(--h, 540px); display: flex; flex-direction: column; }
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
/* વોટરમાર્ક */
.wm { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.pg > :not(.wm) { position: relative; z-index: 1; }
.wm img { position: absolute; width: 330px; height: 330px; right: -95px; top: 150px; opacity: .06; filter: grayscale(1); }
.wm span { position: absolute; font-size: 40px; font-weight: 700; color: #1e2f6b; opacity: .045; transform: rotate(-24deg); white-space: nowrap; }
.wm.dark span { color: #fff; opacity: .05; }
/* યોજનાનું કાર્ડ */
.sh { display: flex; align-items: center; gap: 12px; }
.sh .tile { width: 52px; height: 52px; border-radius: 15px; }
.sh .tile svg { width: 26px; height: 26px; }
.sh h1 { font-size: 27px; line-height: 1.15; }
.sh h1 small { display: block; margin-top: 2px; font-size: 15px; font-weight: 600; color: #566080; }
.ben { margin-top: 12px; display: flex; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 16px; background: linear-gradient(120deg, #1e2f6b, #2f4aa8); color: #fff; box-shadow: 0 8px 20px rgba(30,47,107,.25); }
.ben .amt { font-size: 40px; font-weight: 700; line-height: 1.05; white-space: nowrap; }
.ben .u { display: grid; gap: 2px; min-width: 0; }
.ben .u b { font-size: 19px; font-weight: 700; color: #ffc27a; }
.ben .u span { font-size: 14.5px; color: rgba(255,255,255,.9); line-height: 1.25; }
.parts { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 3px; }
.parts span { padding: 2px 9px; border-radius: 999px; background: rgba(255,255,255,.16); font-size: 13.5px; font-weight: 600; color: #fff; }
.box { margin-top: 10px; padding: 11px 14px 12px; border-radius: 16px; background: #fff; box-shadow: 0 1px 2px rgba(22,32,61,.06), 0 6px 16px rgba(22,32,61,.06); }
.box h2 { display: flex; align-items: center; gap: 7px; font-size: 16.5px; font-weight: 700; color: #1e2f6b; }
.box h2 .ic { width: 18px; height: 18px; color: #d9771c; }
.box ul { list-style: none; margin-top: 5px; display: grid; gap: 3px; }
.box li { display: flex; gap: 8px; align-items: flex-start; font-size: 15.5px; line-height: 1.3; }
.box li::before { content: ''; flex: none; width: 7px; height: 7px; margin-top: 7px; border-radius: 50%; background: #1b7a4b; }
.box.docs ul { gap: 5px; }
.box.docs.two ul { display: block; columns: 2; column-gap: 16px; }
.box.docs.two li { break-inside: avoid; margin-bottom: 5px; }
.box h2 .cnt { margin-left: auto; padding: 0 9px; border-radius: 999px; background: #eef1f8; color: #1e2f6b; font-size: 14px; }
.box.docs li::before { background: #1e2f6b; border-radius: 2px; }
.hint { margin-top: 9px; font-size: 14px; color: #566080; text-align: center; }
`;

const brand = (tag = '') => `<div class="brand"><img src="/icons/icon-512.png" alt=""><b>જાણકાર</b>${tag ? `<small>${tag}</small>` : ''}</div>`;
const foot = () => `<div class="foot"><b>${SITE}</b><span>ફક્ત માહિતી · સરકારી એપ નથી</span></div>`;

const PAGES = {
  // 1. ચેનલની પહેલી પોસ્ટ: સ્વાગત
  '01-swagat': {
    dark: true,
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
  '02-shu-malse': {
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
  '03-yojana-shodho': {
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
  '04-dakhlo': {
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
  '05-savdhan': {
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
  '06-jodao': {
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
  '07-center': {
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

// 08–14: જાણીતી યોજના (યુઝર 15/12/26). ચકાસાયેલ: ગંગા સ્વરૂપા, વૃદ્ધ પેન્શન, વ્હાલી દીકરી, સંકટ મોચન.
// PM કિસાન, આયુષ્માન, દિવ્યાંગ સહાય: "ચકાસો" લીટી નથી પણ verified બાકી; આયુષ્માનની આવક મર્યાદાનો આંકડો (⚠️ ચકાસો) મૂક્યો નથી.
const SCHEMES = [
  { file: '08-ganga-swarupa', id: 'ganga-swarupa-sahay', pill: 'વિધવા બહેનો માટે', ic: 'woman', tone: 'purple', title: 'ગંગા સ્વરૂપા આર્થિક સહાય',
    amt: '₹1,250', unit: 'દર મહિને', sub: 'સીધા બેંક કે પોસ્ટ ખાતામાં',
    who: ['પતિના અવસાન પછી પુનઃલગ્ન ન કર્યાં હોય તે બહેન', 'ઉંમર 18 વર્ષથી વધુ, ગુજરાતમાં રહેતી', 'આવક: ગામમાં ₹1,20,000, શહેરમાં ₹1,50,000 સુધી'] },
  { file: '09-vrudh-pension', id: 'vrudh-pension', pill: 'વડીલો માટે', ic: 'elder', tone: 'orange', title: 'વૃદ્ધ પેન્શન (વૃદ્ધ સહાય)',
    amt: '₹1,000', unit: 'દર મહિને', sub: '60 થી 79 વર્ષ · 80 વર્ષ અને વધુને ₹1,250',
    who: ['ગુજરાતમાં રહેતા 60 વર્ષ કે વધુ ઉંમરના વડીલ', 'કુટુંબની આવક મર્યાદામાં હોય', 'નિરાધાર વૃદ્ધ સહાયમાં 21 વર્ષથી મોટો દીકરો ન હોય'] },
  { file: '10-vhali-dikri', id: 'vhali-dikri', pill: 'દીકરી માટે', ic: 'baby', tone: 'red', title: 'વ્હાલી દીકરી યોજના',
    amt: '₹1,10,000', unit: 'ત્રણ હપ્તામાં', parts: ['ધો. 1 માં ₹4,000', 'ધો. 9 માં ₹6,000', '18 વર્ષે ₹1,00,000'],
    who: ['માતા-પિતા ગુજરાતના રહેવાસી', 'કુટુંબની વાર્ષિક આવક ₹2,00,000 સુધી', 'દીકરીના જન્મથી 1 વર્ષની અંદર અરજી'], },
  { file: '11-pm-kisan', id: 'pm-kisan', pill: 'ખેડૂતો માટે', ic: 'wheat', tone: 'green', title: 'PM કિસાન સન્માન નિધિ',
    amt: '₹6,000', unit: 'દર વર્ષે', sub: 'દર ચાર મહિને ₹2,000 નો હપ્તો, સીધા બેંક ખાતામાં',
    who: ['પોતાના નામે ખેતીની જમીન ધરાવતું ખેડૂત કુટુંબ', 'ન મળે: આવકવેરો ભરનાર અને સરકારી નોકરી કરનાર', 'ન મળે: ડૉક્ટર, વકીલ જેવા વ્યાવસાયિક'] },
  { file: '12-ayushman', id: 'ayushman-pmjay-ma', pill: 'આરોગ્ય', ic: 'hospital', tone: 'teal', title: 'આયુષ્માન કાર્ડ (PMJAY-MA)',
    amt: '₹10 લાખ', unit: 'સુધી મફત સારવાર', sub: 'કુટુંબ દીઠ દર વર્ષે, યાદીની સરકારી અને ખાનગી હોસ્પિટલમાં',
    who: ['PMJAY યાદીમાં નામ હોય તે કુટુંબ', 'MA યોજનાની આવક મર્યાદામાં આવતું કુટુંબ', '70 વર્ષથી મોટા વડીલ (આયુષ્માન વય વંદના)'] },
  { file: '13-divyang', id: 'sant-surdas-divyang-sahay', pill: 'દિવ્યાંગ માટે', ic: 'wheelchair', tone: 'blue', title: 'દિવ્યાંગ સહાય', small: 'સંત સુરદાસ યોજના',
    amt: '₹1,000', unit: 'દર મહિને', sub: 'સીધા બેંક ખાતામાં · સાથે ઓળખપત્ર અને મફત બસ પાસ',
    who: ['ગુજરાતમાં રહેતી દિવ્યાંગ વ્યક્તિ', '60% કે વધુ દિવ્યાંગતા', 'સિવિલ સર્જનનો દાખલો કે UDID કાર્ડ પ્રમાણે'] },
  { file: '14-sankat-mochan', id: 'rashtriya-kutumb-sahay', pill: 'કુટુંબ માટે', ic: 'helping', tone: 'purple', title: 'સંકટ મોચન સહાય', small: 'રાષ્ટ્રીય કુટુંબ સહાય યોજના',
    amt: '₹20,000', unit: 'એક વખત', sub: 'સીધા બેંક ખાતામાં',
    who: ['કુટુંબના મુખ્ય કમાનારનું અવસાન (ઉંમર 18 થી 60 વર્ષ)', 'કુટુંબ BPL યાદીમાં 0 થી 20 સ્કોરમાં', 'અરજી: પત્ની, પતિ કે વારસદાર કરે'] },
];
const SCH = JSON.parse(readFileSync(join(ROOT, 'data/schemes.json'), 'utf8')).schemes;
// ફક્ત વધારાની જગ્યા સાફ ("( જન્મનો દાખલો , LC )" → "(જન્મનો દાખલો, LC)"), શબ્દ એ જ
export const cleanDoc = (t) => String(t).replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+,/g, ',').trim();
for (const y of SCHEMES) {
  const card = SCH.find((x) => x.id === y.id);
  if (!card) throw new Error(`data/schemes.json માં ${y.id} નથી`);
  y.docs = (card.documents || []).map(cleanDoc);
  PAGES[y.file] = {
    h: 675,
    html: () => `${brand(y.pill)}
      <div class="main">
        <div class="sh">${tile(y.ic, y.tone)}<h1>${y.title}${y.small ? `<small>${y.small}</small>` : ''}</h1></div>
        <div class="ben"><span class="amt">${y.amt}</span><span class="u"><b>${y.unit}</b>${y.sub ? `<span>${y.sub}</span>` : ''}${y.parts ? `<span class="parts">${y.parts.map((t) => `<span>${t}</span>`).join('')}</span>` : ''}</span></div>
        <div class="box"><h2>${icon('users')}કોને મળે?</h2><ul>${y.who.map((t) => `<li>${t}</li>`).join('')}</ul></div>
        <div class="box docs${y.docs.length > 5 ? ' two' : ''}"><h2>${icon('list')}જરૂરી પુરાવા<span class="cnt">${y.docs.length}</span></h2><ul>${y.docs.map((t) => `<li>${t}</li>`).join('')}</ul></div>
        ${y.docs.length > 10 ? '' : '<p class="hint">ફોર્મ ભરાવવા નજીકનું સેન્ટર: જાણકારમાં "ફોર્મ ક્યાં ભરાવવું?"</p>'}
      </div>${foot()}`,
  };
}

// 15: જીવનના પ્રસંગ (data/events.json નાં નામ અને આઇકન)
const EVENTS = JSON.parse(readFileSync(join(ROOT, 'data/events.json'), 'utf8')).events;
PAGES['15-prasang'] = {
  css: `
    h1, .lead { text-align: center; }
    .ev { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 16px; }
    .ev span { display: flex; align-items: center; gap: 8px; padding: 6px 13px 6px 7px; border-radius: 14px; background: #fff; box-shadow: 0 1px 2px rgba(22,32,61,.06), 0 4px 12px rgba(22,32,61,.06); font-size: 16.5px; font-weight: 600; }
    .ev i { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: #eef1f8; font-style: normal; font-size: 19px; font-family: "Noto Color Emoji", sans-serif; }`,
  html: () => `${brand('જીવનના પ્રસંગ')}
    <div class="main">
      <h1>જીવનના પ્રસંગે <em>શું કરવું?</em></h1>
      <p class="lead">કયા દસ્તાવેજ કઢાવવા અને કઈ સહાય — ક્રમ પ્રમાણે</p>
      <div class="ev">${EVENTS.map((e) => `<span><i>${e.icon}</i>${e.title}</span>`).join('')}</div>
    </div>${foot()}`,
};

// 16: જરૂરી ફોન નંબર (data/helplines.json)
const HELP = JSON.parse(readFileSync(join(ROOT, 'data/helplines.json'), 'utf8')).helplines;
const SHORT = { 108: 'એમ્બ્યુલન્સ', 1930: 'સાયબર ફ્રોડ (પૈસા કપાય તો તરત)', 181: 'અભયમ: મહિલા હેલ્પલાઇન', 1098: 'બાળ હેલ્પલાઇન', 14567: 'વડીલો માટે (એલ્ડર લાઇન)', 104: 'આરોગ્ય સલાહ', 14555: 'આયુષ્માન કાર્ડ અને સારવાર', 14416: 'ટેલી-માનસ: મનની વાત', 1962: 'પશુ એમ્બ્યુલન્સ', 18001801551: 'કિસાન કોલ સેન્ટર' };
PAGES['16-phone-number'] = {
  css: `
    .brand small { background: #b8412f; }
    .e112 { display: flex; align-items: center; gap: 14px; margin-top: 12px; padding: 9px 16px; border-radius: 16px; background: #b8412f; color: #fff; box-shadow: 0 8px 18px rgba(184,65,47,.25); }
    .e112 .ic { width: 28px; height: 28px; }
    .e112 b { font-size: 38px; font-weight: 700; line-height: 1.1; }
    .e112 span { font-size: 16px; line-height: 1.25; }
    .nums { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 9px; }
    .nums div { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 7px 11px; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(22,32,61,.06), 0 4px 12px rgba(22,32,61,.05); }
    .nums b { flex: none; min-width: 58px; font-size: 20px; font-weight: 700; color: #1e2f6b; }
    .nums b.s { font-size: 15px; min-width: 0; }
    .nums b.r { color: #b8412f; }
    .nums small { font-size: 13.5px; line-height: 1.2; }`,
  html: () => {
    const h112 = HELP.find((h) => h.number === '112');
    const rest = HELP.filter((h) => h.number !== '112' && SHORT[h.number]);
    return `${brand('ફોનમાં સેવ કરો')}
    <div class="main">
      <h1>જરૂરી <em>ફોન નંબર</em></h1>
      ${h112 ? `<div class="e112">${icon('call')}<b>112</b><span>કોઈ પણ ઇમરજન્સી:<br>પોલીસ, આગ, એમ્બ્યુલન્સ</span></div>` : ''}
      <div class="nums">${rest.map((h) => { const n = h.display || h.number; return `<div><b class="${n.length > 6 ? 's' : ''}${['108', '1930'].includes(h.number) ? ' r' : ''}">${n}</b><small>${SHORT[h.number]}</small></div>`; }).join('')}</div>
    </div>${foot()}`;
  },
};

const WM = (dark) => `<div class="wm${dark ? ' dark' : ''}" aria-hidden="true">${dark ? '' : '<img src="/icons/icon-512.png" alt="">'}${[[78, 14], [222, 300], [352, 30], [462, 330], [590, 60]].map(([t, l]) => `<span style="top:${t}px;left:${l}px">જાણકાર</span>`).join('')}</div>`;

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
  current = `<!DOCTYPE html><html lang="gu" style="--h:${pg.h || 540}px"><head><meta charset="utf-8"><style>${CSS}${pg.css || ''}</style></head><body><div class="pg">${WM(pg.dark)}${pg.html()}</div></body></html>`;
  await p.setViewportSize({ width: 540, height: pg.h || 540 });
  await p.goto(LOCAL + 'page.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  // ચકાસણી: કંઈ ફોટાની બહાર ન જાય, ફોટા ખૂલે, ફોન્ટ આવે
  const check = await p.evaluate(() => {
    const out = [...document.querySelectorAll('.pg > :not(.wm), .pg > :not(.wm) *')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width && (r.right > 541 || r.bottom > innerHeight + 1 || r.left < -1);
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
