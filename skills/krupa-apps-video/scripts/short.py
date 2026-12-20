"""KruPa app reel / Short, 1080x1920 (YouTube Shorts, Instagram Reel, WhatsApp status - one file for all).
python3 short.py SHORT_PROJECT info | stills t1 t2 ... | all   -> SHORT_PROJECT/out/short.mp4
SHORT_PROJECT/config.py: BRAND, SCRIPT, AUDIO (for align.py), HOOK, SEGS, CHUNKS, and either
  LONG = '../long_project'  (recordings, BLUR and TAPS come from the long video, same privacy blur), or
  BLUR / TAPS of its own (recording paths relative to this folder) when there is no long video.
No music: the user adds it in Instagram if wanted."""
import sys, os, json, math, subprocess, importlib.util
import numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

HERE = os.path.abspath(sys.argv[1])
def load(path, name):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
SC_ = load(os.path.join(HERE, 'config.py'), 'sc')
B = Brand(getattr(SC_, 'BRAND', 'jankar'))
if getattr(SC_, 'LONG', None):
    BASE = os.path.abspath(os.path.join(HERE, SC_.LONG)); SRC = load(os.path.join(BASE, 'config.py'), 'pc')
else:
    BASE = HERE; SRC = SC_
def P(f): return f if os.path.isabs(f) else os.path.join(BASE, f)
BLUR = [(P(s), a, b, k, box) for s, a, b, k, box in getattr(SRC, 'BLUR', [])]
TAPS = [(P(s), a, b, box) for s, a, b, box in getattr(SRC, 'TAPS', [])]

W, H, FPS = 1080, 1920, 30
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
def logo(sz): return B.logo_img(sz)

# ---------- timing ----------
TM = json.load(open(os.path.join(HERE, 'timings.json')))['sentences']
def S(i): return TM[i]
LAST = len(TM) - 1
TOTAL = S(LAST)['end'] + 1.0
SEGS = [(f, kind, no, label, [(P(r), x, y) for r, x, y in pcs]) for f, kind, no, label, pcs in SC_.SEGS]
for k, s in enumerate(SEGS):
    t0 = 0.0 if k == 0 else S(s[0])['start'] - 0.15
    t1 = TOTAL if k + 1 == len(SEGS) else S(SEGS[k + 1][0])['start'] - 0.15
    ln = sum(b - a for _, a, b in s[4])
    SEGS[k] = dict(first=s[0], kind=s[1], no=s[2], label=s[3], pieces=s[4], t0=t0, t1=t1,
                   speed=min(3.5, max(0.5, ln / (t1 - t0))) if ln else 1)
def word_start(subs, default_i):
    for i in range(len(TM)):
        for w, a, b in S(i)['words']:
            if any(x in w for x in subs): return a
    return S(default_i)['start']
SUB_T = word_start(['સ્ક્રા'], LAST - 1)       # the subscribe button pops when "સબ્સ્ક્રાઇબ" is heard

CH = SC_.CHUNKS   # sentence -> [(subtitle text, index of the spoken word where it starts)]
SUBS = []
for i in range(len(TM)):
    if i not in CH: raise SystemExit(f'CHUNKS has no entry for sentence {i}: {S(i)["text"]}')
    ws = S(i)['words']; b = S(i)['end']; cs = CH[i]
    st = [S(i)['start'] if k == 0 else ws[wi][1] for k, (_, wi) in enumerate(cs)]
    for j, (c, _) in enumerate(cs):
        e = st[j + 1] if j + 1 < len(cs) else (min(b + 0.25, S(i + 1)['start'] - 0.05) if i < LAST else b + 0.6)
        SUBS.append((st[j], e, c.rstrip(',')))

# ---------- static layers ----------
def bg():
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - 700) / W) ** 2 + ((yy - 500) / H) ** 2); k = np.clip(r / 0.9, 0, 1)[..., None]
    im = Image.fromarray((np.array([40, 62, 140]) * (1 - k) + np.array([10, 18, 52]) * k).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    d.arc((560, -380, 1500, 560), 190, 330, fill=KESARI + (200,), width=10)
    d.ellipse((-260, 1500, 380, 2140), fill=KESARI + (26,))
    im = im.convert('RGBA')
    im.alpha_composite(logo(118), (46, 40))
    im.alpha_composite(B.wordmark(54), (182, 52))
    ln = text_img(B.line, fit(B.line, 600, 30, W - 230), KESARI_ON_NAVY, pad=0); im.alpha_composite(ln, (184, 116))
    t = text_img(B.short_note, fit(B.short_note, 600, 26, W - 80), (170, 182, 215), pad=0)
    im.alpha_composite(t, ((W - t.size[0]) // 2, 1872))
    return np.asarray(im.convert('RGB')).copy()
BG = bg()
SW, SH = 540, 1200; SX, SY = (W - SW) // 2, 400
def phone():
    bw = 14; im = Image.new('RGBA', (SW + 2 * bw, SH + 2 * bw), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), 52, fill=(14, 18, 30, 255), outline=(90, 100, 135, 255), width=3)
    sh, p = shadowed(im, r=20, off=(0, 16), alpha=120)
    return np.asarray(sh), SX - bw - p, SY - bw - p
PHONE, PX, PY = phone()
_m = Image.new('L', (SW, SH), 0); ImageDraw.Draw(_m).rounded_rectangle((0, 0, SW - 1, SH - 1), 40, fill=255)
SCR_A = (np.asarray(_m).astype(np.float32) / 255)[..., None]
SC = SW / 1080.0

def hook_layer():
    im = Image.new('RGBA', (W, 230), (0, 0, 0, 0))
    a = text_img(SC_.HOOK[0], fit(SC_.HOOK[0], 700, 78, W - 80), WHITE, pad=0); b = text_img(SC_.HOOK[1], fit(SC_.HOOK[1], 700, 92, W - 80), KESARI_ON_NAVY, pad=0)
    im.alpha_composite(a, ((W - a.size[0]) // 2, 0)); im.alpha_composite(b, ((W - b.size[0]) // 2, 96)); return np.asarray(im)
HOOK = hook_layer()
def step_layer(no, label):
    pl = pill(f'સ્ટેપ {no}', F(700, 44), WHITE, KESARI, h=78, padx=25)
    lt = text_img(label, fit(label, 700, 66, W - 120), WHITE, pad=0)
    im = Image.new('RGBA', (W, 200), (0, 0, 0, 0))
    im.alpha_composite(pl, ((W - pl.size[0]) // 2, 0)); im.alpha_composite(lt, ((W - lt.size[0]) // 2, 100)); return np.asarray(im)
STEPL = {s['no']: step_layer(s['no'], s['label']) for s in SEGS if s['kind'] == 'step'}
_sub = {}
def sub_img(txt):
    if txt not in _sub:
        t = text_img(txt, fit(txt, 700, 56, W - 150), WHITE, pad=0); w, h = t.size[0] + 64, 98
        box = rrect(w, h, 24, DEEP + (235,)); d = ImageDraw.Draw(box)
        d.rounded_rectangle((0, 0, 10, h - 1), 4, fill=KESARI); d.rounded_rectangle((w - 11, 0, w - 1, h - 1), 4, fill=KESARI)
        box.alpha_composite(t, ((w - t.size[0]) // 2, (h - t.size[1]) // 2 + 2)); _sub[txt] = np.asarray(box)
    return _sub[txt]
def draw_sub(fr, t):
    for a, b, txt in SUBS:
        if a <= t < b:
            im = sub_img(txt); al = min(1, (t - a) / 0.1, (b - t) / 0.1); k = back((t - a) / 0.25)
            paste(fr, im, (W - im.shape[1]) / 2, 1652 + 12 * (1 - k), al); return

def outro_layers():
    L = {'logo': np.asarray(logo(300))}
    t1, t2 = getattr(SC_, 'OUTRO', ('આજે જ ખોલો', ''))
    L['t1'] = np.asarray(text_img(t1, fit(t1, 700, 76, W - 80), WHITE, pad=0))
    L['url'] = np.asarray(icon_pill('globe', B.url, KESARI, size=50))
    if t2: L['t2'] = np.asarray(text_img(t2, fit(t2, 600, 46, W - 80), (214, 222, 245), pad=0))
    L['btn'] = np.asarray(icon_pill('play', 'સબ્સ્ક્રાઇબ', RED, size=60))
    L['handle'] = np.asarray(text_img(B.channel['handle'], F(700, 46), WHITE, pad=0))
    L['jay'] = np.asarray(text_img(getattr(SC_, 'OUTRO_BYE', S(LAST)['text']), F(700, 88), WHITE, pad=0))
    return L
OL = outro_layers()

# ---------- phone clips ----------
def process(src, ts, fr):
    fr = fr.copy()
    for s, a, b, kind, box in BLUR:
        if s != src or not (a <= ts < b): continue
        if kind == 'rect':
            x0, y0, x1, y1 = [int(v * SC) for v in box]; roi = fr[y0:y1, x0:x1]
            if roi.size: fr[y0:y1, x0:x1] = cv2.GaussianBlur(cv2.resize(cv2.resize(roi, (max(1, roi.shape[1] // 10), max(1, roi.shape[0] // 10)), interpolation=cv2.INTER_AREA), (roi.shape[1], roi.shape[0])), (0, 0), 4)
        else:
            cx, cy, rx, ry = [int(v * SC) for v in box]
            x0, y0, x1, y1 = max(cx - rx, 0), max(cy - ry, 0), min(cx + rx, SW), min(cy + ry, SH); roi = fr[y0:y1, x0:x1]
            bl = cv2.GaussianBlur(cv2.resize(cv2.resize(roi, (max(1, roi.shape[1] // 16), max(1, roi.shape[0] // 16)), interpolation=cv2.INTER_AREA), (roi.shape[1], roi.shape[0])), (0, 0), 5)
            m = np.zeros(roi.shape[:2], np.uint8); cv2.ellipse(m, (cx - x0, cy - y0), (rx, ry), 0, 0, 360, 255, -1); m = m[..., None] / 255.0
            fr[y0:y1, x0:x1] = (bl * m + roi * (1 - m)).astype(np.uint8)
    for s, a, b, box in TAPS:
        if s != src or not (a <= ts < b): continue
        x0, y0, x1, y1 = [int(v * SC) for v in box]; g = int(3 * (0.5 + 0.5 * math.sin((ts - a) * 2 * math.pi * 1.6)))
        ov = fr.copy(); cv2.rectangle(ov, (x0 - 3 - g, y0 - 3 - g), (x1 + 3 + g, y1 + 3 + g), KESARI, -1)
        fr = cv2.addWeighted(ov, 0.12, fr, 0.88, 0)
        cv2.rectangle(fr, (x0 - 3 - g, y0 - 3 - g), (x1 + 3 + g, y1 + 3 + g), KESARI, 5, cv2.LINE_AA)
    return fr
def clip_frames(seg, n_total):
    sp = seg['speed']; done = 0; last = None
    for src, t0, t1 in seg['pieces']:
        n = int(round((t1 - t0) / sp * FPS))
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{t0:.3f}', '-t', f'{t1 - t0 + 0.2:.3f}', '-i', src, '-vf',
                              f'setpts=(PTS-STARTPTS)/{sp:.5f},fps={FPS},scale={SW}:{SH}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        for k in range(n):
            if done >= n_total: break
            buf = p.stdout.read(SW * SH * 3)
            if len(buf) == SW * SH * 3: last = (src, t0 + k / FPS * sp, np.frombuffer(buf, np.uint8).reshape(SH, SW, 3))
            if last is None: raise RuntimeError(f'no frames from {src} at {t0}s - check the piece times')
            yield last; done += 1
        p.stdout.close(); p.wait()
    while done < n_total: yield last; done += 1

def render(stills=None):
    enc = None
    if not stills:
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                '-i', os.path.join(HERE, 'audio.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', os.path.join(OUT, 'short.mp4')], stdin=subprocess.PIPE)
    for seg in SEGS:
        n0, n1 = int(round(seg['t0'] * FPS)), int(round(seg['t1'] * FPS))
        gen = clip_frames(seg, n1 - n0) if seg['pieces'] else None
        for i in range(n0, n1):
            t = i / FPS; lt = t - seg['t0']
            cur = next(gen) if gen else None
            if stills and not any(abs(t - x) < 0.5 / FPS for x in stills): continue
            fr = BG.copy()
            if seg['kind'] == 'outro':
                k = back(lt / 0.6); sz = max(1, int(300 * (0.5 + 0.5 * k)))
                paste(fr, cv2.resize(OL['logo'], (sz, sz), interpolation=cv2.INTER_AREA), (W - sz) / 2, 300 + (300 - sz) / 2, min(1, lt / 0.3))
                kk = ease((lt - 0.3) / 0.5); paste(fr, OL['t1'], (W - OL['t1'].shape[1]) / 2, 650 + 30 * (1 - kk), kk)
                kk = back((lt - 0.6) / 0.45)
                if kk > 0.02:
                    im = OL['url']; h0, w0 = im.shape[:2]; w1, h1 = max(1, int(w0 * kk)), max(1, int(h0 * kk))
                    paste(fr, cv2.resize(im, (w1, h1), interpolation=cv2.INTER_AREA), (W - w1) / 2, 770 + (h0 - h1) / 2, min(1, kk))
                if 't2' in OL:
                    kk = ease((lt - 0.9) / 0.5); paste(fr, OL['t2'], (W - OL['t2'].shape[1]) / 2, 900 + 20 * (1 - kk), kk)
                tb = SUB_T - seg['t0']; kk = back((lt - tb) / 0.45)
                if lt > tb + 0.6: kk = 1 + 0.05 * math.sin((lt - tb - 0.6) * 2 * math.pi * 1.3)
                if kk > 0.02:
                    im = OL['btn']; h0, w0 = im.shape[:2]; w1, h1 = max(1, int(w0 * kk)), max(1, int(h0 * kk))
                    paste(fr, cv2.resize(im, (w1, h1), interpolation=cv2.INTER_AREA), (W - w1) / 2, 1030 + (h0 - h1) / 2, min(1, kk))
                    kb = ease((lt - tb - 0.3) / 0.4); paste(fr, OL['handle'], (W - OL['handle'].shape[1]) / 2, 1190, kb)
                kj = ease((lt - (S(LAST)['start'] - seg['t0'])) / 0.4); paste(fr, OL['jay'], (W - OL['jay'].shape[1]) / 2, 1380, kj)
            else:
                lay = HOOK if seg['kind'] == 'hook' else STEPL[seg['no']]
                kk = ease(lt / 0.4); paste(fr, lay, 0, 175 + 30 * (1 - kk), kk)
                paste(fr, PHONE, PX, PY)
                src, ts, raw = cur; scr = process(src, ts, raw)
                reg = fr[SY:SY + SH, SX:SX + SW]; reg[:] = (scr * SCR_A + reg * (1 - SCR_A)).astype(np.uint8)
            draw_sub(fr, t)
            a = min(1, (TOTAL - t) / 0.5)
            if a < 1: fr = (fr * a).astype(np.uint8)
            if stills: Image.fromarray(fr).save(f'{OUT}/still_{t:.1f}.jpg')
            else: enc.stdin.write(fr.tobytes())
    if enc: enc.stdin.close(); assert enc.wait() == 0

def audio():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, 'voice_all.wav'), '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32); o = np.zeros(int(TOTAL * 48000), np.float32); o[:min(len(v), len(o))] = v[:len(o)]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2',
                    os.path.join(HERE, 'audio.wav')], input=o.tobytes(), check=True)

if __name__ == '__main__':
    if sys.argv[2] == 'stills': render([float(x) for x in sys.argv[3:]])
    elif sys.argv[2] == 'info':
        for s in SEGS: print(s['first'], s['kind'], s['label'], round(s['t0'], 2), round(s['t1'], 2), round(s['speed'], 2))
        for x in SUBS: print(round(x[0], 2), round(x[1], 2), x[2])
    else: audio(); render()
