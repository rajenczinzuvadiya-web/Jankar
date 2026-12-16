// દરેક દૃશ્યનો એક ફોટો + ચકાસણી (PASS / FAIL). વાપર: node stills.mjs [timeline.json]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openFromEnv, checkBoxes } from './lib.mjs';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(DIR, 'stills', process.env.REEL || '');
fs.mkdirSync(OUT, { recursive: true });
const tlFile = process.argv[2];

const { browser, page, errors, fontOk } = await openFromEnv();
let fail = 0;
const say = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fail++; };
say(fontOk, 'ફોન્ટ લોડ');
if (tlFile) await page.evaluate(tl => window.REEL.setTimeline(tl), JSON.parse(fs.readFileSync(tlFile, 'utf8')).scenes);

const info = await page.evaluate(() => ({ safe: window.REEL.SAFE, n: window.REEL.SCENES.length }));
// પહેલો frame
const f0 = await page.evaluate(() => window.REEL.drawFrame(0));
say(f0.boxes.some(b => b.kind === 'head' && b.a > 0.9), 'પહેલા frame માં લખાણ દેખાય છે');

const tl = await page.evaluate(() => {
  // setTimeline પછીનું TL મેળવવા: દરેક દૃશ્યનો છેલ્લો 10% ભાગ
  return null;
});
const files = [];
for (let i = 0; i < info.n; i++) {
  const still = await page.evaluate(i => window.REEL.stillTime ? window.REEL.stillTime(i) : null, i);
  const t = still !== null ? still : tlFile ? (() => { const s = JSON.parse(fs.readFileSync(tlFile, 'utf8')).scenes[i]; return s.start + s.dur * 0.92; })() : i * 5 + 4.6;
  const r = await page.evaluate(t => window.REEL.drawFrame(t), t);
  const bad = checkBoxes(r.boxes, info.safe);
  // આખું લખાણ ભાગના છેડે દેખાવું જોઈએ (ફોટો વહેલો હોય તો અવાજ સાથે હજી આવતું હોય)
  const tEnd = tlFile ? (() => { const s = JSON.parse(fs.readFileSync(tlFile, 'utf8')).scenes[i]; return s.start + s.dur - 0.05; })() : t;
  const rEnd = tEnd === t ? r : await page.evaluate(t => window.REEL.drawFrame(t), tEnd);
  bad.push(...checkBoxes(rEnd.boxes, info.safe));
  const hidden = rEnd.boxes.filter(b => b.a < 0.99).map(b => b.s);
  if (tEnd !== t) await page.evaluate(t => window.REEL.drawFrame(t), t);
  say(r.scene === i && bad.length === 0 && hidden.length === 0, `દૃશ્ય ${i + 1}: લખાણ સલામત જગ્યામાં` + (bad.length ? ' — ' + bad.join('; ') : '') + (hidden.length ? ' — હજી દેખાતું નથી: ' + hidden.join(', ') : ''));
  const b64 = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
  const f = path.join(OUT, `scene-${i + 1}.png`);
  fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  files.push(f);
}
say(errors.length === 0, 'JS ભૂલ 0' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();

// બધાં દૃશ્ય એક ફોટામાં (2 હાર)
execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
fs=sys.argv[1:-1]; out=sys.argv[-1]
w,h,g=540,960,24
c=(len(fs)+1)//2
sheet=Image.new('RGB',(c*w+(c+1)*g,2*h+3*g),(255,255,255))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS)
    x=g+(i%c)*(w+g); y=g+(i//c)*(h+g)
    sheet.paste(im,(x,y))
sheet.save(out)
`, ...files, path.join(OUT, 'all-scenes.png')]);
console.log(fail ? `FAIL (${fail})` : 'બધું PASS');
process.exit(fail ? 1 : 0);
