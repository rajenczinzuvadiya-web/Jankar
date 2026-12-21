"""KruPa app reel / Short, 1080x1920 (YouTube Shorts, Instagram Reel, WhatsApp status - one file for all).
python3 short.py SHORT_PROJECT info | stills t1 t2 ... | all   -> SHORT_PROJECT/out/short.mp4
SHORT_PROJECT/config.py: BRAND, SCRIPT, AUDIO (for align.py), HOOK, SEGS, CHUNKS, and either
  LONG = '../long_project'  (recordings, BLUR and TAPS come from the long video, same privacy blur), or
  BLUR / TAPS (and ZOOMS) of its own (recording paths relative to this folder) when there is no long video.
Look: the app screen fills the whole height (864x1920, no phone frame), a small "સ્ટેપ N" pill on top, the part being
tapped big in a magnifier on the other side of the screen, subtitles low. Logo, app line and link only on the outro.
No music: the user adds it in Instagram if wanted."""
import sys, os, json, math, subprocess, importlib.util
import numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
from screen import REC_W, REC_H, frames, process, small, Magnifier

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
ZOOMS = [(P(s), a, b, box) for s, a, b, box in getattr(SRC, 'ZOOMS', [])]
MAG = Magnifier(TAPS, ZOOMS, getattr(SC_, 'MAGNIFY', getattr(SRC, 'MAGNIFY', True)))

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
def bg(outro):
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - 700) / W) ** 2 + ((yy - 500) / H) ** 2); k = np.clip(r / 0.9, 0, 1)[..., None]
    im = Image.fromarray((np.array([40, 62, 140]) * (1 - k) + np.array([10, 18, 52]) * k).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    d.arc((560, -380, 1500, 560), 190, 330, fill=KESARI + (200,), width=10)
    d.ellipse((-260, 1500, 380, 2140), fill=KESARI + (26,))
    im = im.convert('RGBA')
    if outro:   # logo, app name and line on top, the short note at the bottom: only on the outro
        im.alpha_composite(logo(118), (46, 40))
        im.alpha_composite(B.wordmark(54), (182, 52))
        ln = text_img(B.line, fit(B.line, 600, 30, W - 230), KESARI_ON_NAVY, pad=0); im.alpha_composite(ln, (184, 116))
        t = text_img(B.short_note, fit(B.short_note, 600, 26, W - 80), (170, 182, 215), pad=0)
        im.alpha_composite(t, ((W - t.size[0]) // 2, 1872))
    return np.asarray(im.convert('RGB')).copy()
BG, BG_OUTRO = bg(False), bg(True)
SW, SH = 864, 1920; SX, SY = (W - SW) // 2, 0        # the app screen: the whole height, no phone frame
SC = SW / REC_W
def screen_base():
    b = BG.copy(); sh = Image.new('RGBA', (SW + 120, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle((60, -40, SW + 59, H + 40), fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(22)); paste(b, sh, SX - 60, 0); return b
BASE = screen_base()

def hook_layer():
    a = text_img(SC_.HOOK[0], fit(SC_.HOOK[0], 700, 78, W - 140), WHITE, pad=0); b = text_img(SC_.HOOK[1], fit(SC_.HOOK[1], 700, 92, W - 140), KESARI_ON_NAVY, pad=0)
    w = max(a.size[0], b.size[0]) + 90; h = a.size[1] + b.size[1] + 100
    card = rrect(w, h, 36, DEEP + (238,)); ImageDraw.Draw(card).rounded_rectangle((0, h - 12, w - 1, h - 1), 6, fill=KESARI)
    card.alpha_composite(a, ((w - a.size[0]) // 2, 34)); card.alpha_composite(b, ((w - b.size[0]) // 2, 34 + a.size[1] + 22))
    sh, p = shadowed(card, r=20, off=(0, 10), alpha=120); return np.asarray(sh), p
HOOK, HOOK_P = hook_layer()
def step_layer(no, label):
    """small pill on top of the screen (over the phone's status bar): kesari "સ્ટેપ N" + the step in white on navy"""
    st = text_img(f'સ્ટેપ {no}', F(700, 36), WHITE, pad=0); lt = text_img(label, fit(label, 700, 36, W - 140 - st.size[0] - 80), WHITE, pad=0)
    h = 76; w1 = st.size[0] + 44; w = w1 + lt.size[0] + 44
    im = rrect(w, h, h // 2, DEEP + (240,)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w1 + h // 2, h - 1), h // 2, fill=KESARI); d.rectangle((w1, 0, w1 + h // 2, h - 1), fill=DEEP + (240,))
    im.alpha_composite(st, (22, (h - st.size[1]) // 2 + 2)); im.alpha_composite(lt, (w1 + 22, (h - lt.size[1]) // 2 + 2))
    sh, p = shadowed(im, r=12, off=(0, 6), alpha=110); return np.asarray(sh), p
STEPL = {s['no']: step_layer(s['no'], s['label']) for s in SEGS if s['kind'] == 'step'}
SUB_Y = 1580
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
            paste(fr, im, (W - im.shape[1]) / 2, SUB_Y + 12 * (1 - k), al); return

# magnifier on the other side of the screen from the tapped place, never over the subtitles or the step pill
MG_W, MG_H = 1000, 520
MG_X = (W - MG_W) // 2
MG_TOP, MG_LOW = 130, SUB_Y - 40 - MG_H
def draw_mag(fr, full, src, ts, sp):
    f = MAG.at(src, ts)
    if not f: return
    box = f[2]; ty = SY + (box[1] + box[3]) / 2 * SC
    my = MG_LOW if ty < MG_LOW - 60 else MG_TOP
    MAG.draw(fr, full, src, ts, sp, MG_X, my, MG_W, MG_H, 2.4, SX, SY, SC, f)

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
def clip_frames(seg, n_total):
    last = None; done = 0
    for cur in frames(seg['pieces'], seg['speed'], FPS):
        if done >= n_total: break
        last = cur; yield cur; done += 1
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
            if seg['kind'] == 'outro':
                fr = BG_OUTRO.copy()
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
                fr = BASE.copy()
                src, ts, raw = cur; full = process(raw, src, ts, BLUR, TAPS)
                fr[SY:SY + SH, SX:SX + SW] = small(full, SW, SH)
                kk = ease(lt / 0.4)
                if seg['kind'] == 'hook':
                    im, p_ = HOOK, HOOK_P; paste(fr, im, (W - im.shape[1]) / 2, 150 - p_ + 30 * (1 - kk), kk)
                else:
                    draw_mag(fr, full, src, ts, seg['speed'])
                    im, p_ = STEPL[seg['no']]; paste(fr, im, (W - im.shape[1]) / 2, 14 - p_ + 20 * (1 - kk), kk)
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
