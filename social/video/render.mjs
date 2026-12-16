// આખો વીડિયો: frame by frame canvas → H.264, પછી અવાજ (-14 LUFS, TP -1.5) સાથે final.mp4
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { openFromEnv } from './lib.mjs';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(DIR, 'out', process.env.REEL || '');
const tl = JSON.parse(fs.readFileSync(path.join(OUT, 'timeline.json'), 'utf8'));
const FPS = 30, N = Math.round(tl.total * FPS);

// 1) અવાજ: loudnorm બે વાર (માપ, પછી ગોઠવણ)
const mix = path.join(OUT, 'mix.wav'), norm = path.join(OUT, 'mix-norm.wav');
const m = JSON.parse(String(execFileSync('bash', ['-c', `ffmpeg -hide_banner -i "${mix}" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p'`])));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mix, '-af',
  `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
  '-ar', '48000', norm]);

// 2) વીડિયો
const { browser, page, errors } = await openFromEnv();
await page.evaluate(s => window.REEL.setTimeline(s), tl.scenes);
const video = path.join(OUT, 'video.mp4');
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS), video], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
const t0 = Date.now();
for (let f = 0; f < N; f++) {
  const b64 = await page.evaluate(t => { window.REEL.drawFrame(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, f / FPS);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frame ${f}/${N} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await done;
await browser.close();
if (errors.length) { console.log('JS ભૂલ:', errors); process.exit(1); }

// 3) ભેગું
const final = path.join(OUT, 'final.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', norm, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', final]);
console.log('બન્યું:', final, N, 'frames');
