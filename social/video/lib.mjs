// Playwright પેજ તૈયાર કરે: canvas + ફોન્ટ + લોગો + reel.js
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';

const DIR0 = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(DIR0, '../..');
const DIR = path.dirname(new URL(import.meta.url).pathname);
const GU = 'U+0951-0952,U+0964-0965,U+0A80-0AFF,U+200C-200D,U+20B9,U+25CC,U+A830-A839';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

// opts.script: canvas નો કોડ (reel.js / prasang.js), opts.setup(page): script પહેલાં (ફોટા, conf)
export async function openReel(opts = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.setContent('<!doctype html><html><body style="margin:0"><canvas id="c" width="1080" height="1920"></canvas></body></html>');
  const fonts = [];
  for (const w of ['400', '600', '700']) {
    fonts.push({ w, ur: GU, b64: fs.readFileSync(`${REPO}/fonts/hind-vadodara-gujarati-${w}-normal.woff2`).toString('base64') });
    fonts.push({ w, ur: LA, b64: fs.readFileSync(`${REPO}/fonts/hind-vadodara-latin-${w}-normal.woff2`).toString('base64') });
  }
  await page.evaluate(async (fonts) => {
    for (const f of fonts) {
      const ff = new FontFace('HV', `url(data:font/woff2;base64,${f.b64})`, { weight: f.w, unicodeRange: f.ur });
      await ff.load(); document.fonts.add(ff);
    }
  }, fonts);
  const logo = 'data:image/png;base64,' + fs.readFileSync(`${REPO}/icons/icon-512.png`).toString('base64');
  await page.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); window.LOGO = im; }, logo);
  if (opts.setup) await opts.setup(page);
  await page.addScriptTag({ path: path.join(DIR, opts.script || 'reel.js') });
  const fontOk = await page.evaluate(() => document.fonts.check('700 40px HV', 'ગુજરાતી') && document.fonts.check('700 40px HV', 'jankar'));
  return { browser, page, errors, fontOk };
}

export function checkBoxes(boxes, safe) {
  const bad = [];
  for (const b of boxes) {
    if (b.x < safe.l || b.x + b.w > safe.r || b.y < safe.t || b.y + b.h > safe.b) {
      bad.push(`${b.kind} "${b.s}" x ${Math.round(b.x)}..${Math.round(b.x + b.w)} y ${Math.round(b.y)}..${Math.round(b.y + b.h)}`);
    }
  }
  return bad;
}

// પ્રસંગ રીલ: REEL=<id> હોય તો prasang.js + out/shots/<id>/ ના screenshot + <id>.json
export function openFromEnv() {
  const id = process.env.REEL;
  if (!id) return openReel();
  const conf = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8'));
  const shotDir = path.join(DIR, 'out/shots', conf.shots || id); // conf.shots = બીજા રીલના screenshot વાપરવા
  const info = JSON.parse(fs.readFileSync(path.join(shotDir, 'shots.json'), 'utf8'));
  const names = [...['event', 'list', 'home', 'doc', 'scheme'].filter((k) => info[k]).flatMap((k) => [k + '-top', k + '-tabs', ...info[k].pages.map((p) => p.file.replace('.png', ''))]),
    ...info.splash.frames.map((f) => f.replace('.png', ''))];
  return openReel({
    script: 'prasang.js',
    setup: async (page) => {
      const img = {};
      for (const n of names) img[n] = 'data:image/png;base64,' + fs.readFileSync(path.join(shotDir, n + '.png')).toString('base64');
      await page.evaluate(async ({ info, conf, img }) => {
        const out = {};
        for (const k of Object.keys(img)) { const im = new Image(); im.src = img[k]; await im.decode(); out[k] = im; }
        window.SHOT = { info, img: out }; window.CONF = conf;
      }, { info, conf, img });
    },
  });
}
