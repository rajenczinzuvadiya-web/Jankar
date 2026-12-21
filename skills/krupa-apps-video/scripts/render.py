"""KruPa app tutorial video, 1920x1080 (Jankar / KruPa Digital Hub / KruPa Doc Hub).
python3 render.py PROJECT timeline | chapters | stills t1 t2 ... | all [FINAL.mp4]
Order: silent app notice (if the app has one) -> welcome (logo + app name while the greeting plays) -> title slide ->
step slides (step N / M and big text on the left, the app screen almost the whole height on the right, the part being
tapped big in a magnifier) -> optional helpline call -> outro (link + like / share / subscribe / WhatsApp).
The bottom bar (logo, link, channel) is only on the intro and the outro."""
import sys, os, json, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw
import importlib.util
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
from screen import REC_W, REC_H, read_frame, frames, process, small, Magnifier

PROJ = os.path.abspath(sys.argv[1])
_spec = importlib.util.spec_from_file_location('config', os.path.join(PROJ, 'config.py'))
C = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(C)
def P(f): return f if os.path.isabs(f) else os.path.join(PROJ, f)
B = Brand(getattr(C, 'BRAND', 'jankar'))

W, H, FPS = 1920, 1080, 30
OUT = os.path.join(PROJ, 'out'); os.makedirs(OUT, exist_ok=True)
BAR = bottom_bar(B, W)
BAR_Y = H - BAR.shape[0]
def logo(sz): return B.logo_img(sz)

# ---------------- timeline ----------------
TM = json.load(open(P('timings.json')))['sentences']
def S(i): return TM[i]
JAY = S(C.SPOKEN_FROM)['start']
VOICE_START = JAY - 0.19
LAST = max(i for i, x in enumerate(TM) if x)
VOICE_END = S(LAST)['end'] + 0.2
steps = C.STEPS
for s in steps:
    s['pieces'] = [(P(src), t0, t1) for src, t0, t1 in s['pieces']]
    s['v'] = S(s['part'])['start']
for i, s in enumerate(steps):
    s['len'] = sum(t1 - t0 for _, t0, t1 in s['pieces'])
    s['vs'] = s['v'] - 0.2
    s['ve'] = (steps[i + 1]['v'] if i + 1 < len(steps) else S(C.OUTRO_FROM)['start']) - 0.2
    slot = s['ve'] - s['vs']
    s['pad'] = max(C.MIN_PAD, s['len'] / C.MAX_SPEED - slot) if i + 1 < len(steps) else max(0.3, s['len'] / C.MAX_SPEED - slot)
pads = [(s['ve'], s['pad']) for s in steps]   # silence inserted at voice time s['ve']
DISC_END = getattr(C, 'DISC_SECONDS', 5.0) if B.disclaimer else 0.0   # app notice shown silently first
OFF = DISC_END + 0.7
def out(v, after_pad=False):
    t = OFF + (v - JAY)
    for vi, d in pads:
        if vi < v - 1e-6 or (after_pad and abs(vi - v) < 1e-6): t += d
    return t
for s in steps:
    s['t0'] = out(s['vs'], True); s['t1'] = out(s['ve']) + s['pad']
    s['speed'] = min(C.MAX_SPEED, max(0.5, s['len'] / (s['t1'] - s['t0'])))
CALL = getattr(C, 'CALL', None)
CALL_SEGS = []; CALL_LEN = 0.0
if CALL:
    CALL_T0 = steps[-1]['t1']; t = 1.6
    for a, b, spk, subs in CALL['pieces']:
        CALL_SEGS.append((t, a, b, spk, subs)); t += (b - a) + 0.45
    CALL_LEN = t - 0.45 + 1.0
    vi, d = pads[-1]; pads[-1] = (vi, d + CALL_LEN)
TITLE_T0 = out(S(C.WELCOME)['end'] + 0.3); TITLE_T1 = steps[0]['t0']
OUTRO_T0 = steps[-1]['t1'] + CALL_LEN
VOICE_OUT_END = out(VOICE_END, True)
OUTRO_T1 = VOICE_OUT_END + 1.0
TOTAL = OUTRO_T1
def pop_time(subs, default):
    for i in range(C.OUTRO_FROM, LAST + 1):
        for w, a, b in S(i)['words']:
            if any(x in w for x in subs): return out(a, True)
    return OUTRO_T0 + default
POPS = {'link': pop_time(['લિંક', 'ખોલો'], 0.8), 'like': pop_time(['લાઈક', 'લાઇક'], 3), 'share': pop_time(['શેર'], 4.5),
        'sub': pop_time(['સ્ક્રા'], 6), 'wa': pop_time(['વોટ્સએપ', 'વૉટ્સએપ'], 7.5), 'jay': out(S(LAST)['start'], True)}

# subtitles: split each sentence into chunks timed by its words
def chunks(text, maxc=52):
    words = text.split(' '); n = max(1, math.ceil(len(text) / maxc)); target = len(text) / n
    out_, cur = [], ''
    for w in words:
        cand = (cur + ' ' + w).strip()
        if len(out_) < n - 1 and cand.endswith(',') and target * 0.6 <= len(cand) <= maxc + 8:
            out_.append(cand); cur = ''; continue
        if cur and len(out_) < n - 1 and (len(cand) > target + 6 or (cur.endswith(',') and len(cur) > target * 0.6)):
            out_.append(cur); cur = w
        else:
            cur = cand
    if cur: out_.append(cur)
    return out_
SUBS = []
def word_time(i, frac, a):
    # character fraction of the sentence, spaces counted on both sides (text position `pos` counts them too)
    ws = S(i)['words']; tot = max(1, sum(len(w[0]) + 1 for w in ws) - 1); cum = 0; best = a
    for w, ws_, we in ws:
        if cum / tot <= frac + 1e-6: best = ws_
        cum += len(w) + 1
    return max(a, best)
for i in range(C.SPOKEN_FROM, LAST + 1):
    a, b = S(i)['start'], S(i)['end']; txt = C.DISPLAY.get(i, S(i)['text'])
    cs = chunks(txt); tot = len(txt); pos = 0; st = []
    for c in cs:
        st.append(a if pos == 0 else word_time(i, pos / tot, a)); pos += len(c) + 1
    for j, c in enumerate(cs):
        e = st[j + 1] if j + 1 < len(cs) else (min(b + 0.25, S(i + 1)['start'] - 0.21) if i < LAST else b + 0.25)
        SUBS.append((out(st[j], True), out(e, True), c.rstrip(',')))
for st, a, b, spk, subs in CALL_SEGS:
    for x, y, txt in subs: SUBS.append((CALL_T0 + st + (x - a), CALL_T0 + st + (y - a) + (0.25 if y == b else 0), txt))
SUBS.sort()

def chapters():
    marks = [(0, 'શરૂઆત')]
    for s in steps:
        if s.get('chapter'): marks.append((s['t0'], s['chapter']))
    if CALL: marks.append((CALL_T0, CALL.get('chapter', 'હેલ્પલાઈન પર ફોન કરીને પૂછ્યું')))
    marks.append((OUTRO_T0, 'અંત'))
    keep = []
    for t, name in marks:            # YouTube wants every chapter >= 10 s
        if keep and t - keep[-1][0] < 10: continue
        keep.append((t, name))
    if len(keep) > 1 and TOTAL - keep[-1][0] < 10: keep.pop()
    return '\n'.join(f'{int(t // 60)}:{int(t % 60):02d} {n}' for t, n in keep)

def timeline_json():
    return dict(brand=B.key, call=(CALL_T0, CALL_T0 + CALL_LEN) if CALL else None, total=TOTAL, notice=DISC_END,
                title=(TITLE_T0, TITLE_T1), outro=(OUTRO_T0, OUTRO_T1),
                steps=[(i + 1, s['label'], round(s['t0'], 2), round(s['t1'], 2), round(s['speed'], 2), round(s['pad'], 2)) for i, s in enumerate(steps)],
                subs=SUBS, pads=pads, voice_out_end=VOICE_OUT_END, chapters=chapters())

# ---------------- subtitles ----------------
_sub_cache = {}
def sub_img(txt, maxw=None):
    if (txt, maxw) in _sub_cache: return _sub_cache[(txt, maxw)]
    t = text_img(txt, fit(txt, 700, 42, (maxw or W - 130) - 70), WHITE, pad=0)
    w, h = t.size[0] + 70, 76
    box = rrect(w, h, 20, DEEP + (232,))
    ImageDraw.Draw(box).rounded_rectangle((0, 0, 9, h - 1), 4, fill=KESARI)
    ImageDraw.Draw(box).rounded_rectangle((w - 10, 0, w - 1, h - 1), 4, fill=KESARI)
    box.alpha_composite(t, ((w - t.size[0]) // 2, (h - t.size[1]) // 2 + 2))
    _sub_cache[(txt, maxw)] = np.asarray(box); return _sub_cache[(txt, maxw)]
def draw_sub(fr, t, cx=None, bottom=None, maxw=None):
    """subtitle centred on cx (default: the middle), its bottom edge at `bottom` (default: just above the bottom bar)"""
    cx = W / 2 if cx is None else cx; bottom = BAR_Y - 14 if bottom is None else bottom
    for a, b, txt in SUBS:
        if a <= t < b:
            im = sub_img(txt, maxw); al = min(1, (t - a) / 0.12, (b - t) / 0.12)
            paste(fr, im, cx - im.shape[1] / 2, bottom - im.shape[0], al)
            return

# ---------------- encoder ----------------
def encoder(name):
    tmp = f'{OUT}/{name}.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
    return p, tmp
def finish(p, tmp):
    p.stdin.close(); assert p.wait() == 0; os.replace(tmp, tmp.replace('.tmp.mp4', '.mp4'))
def nframes(t0, t1): return int(round(t1 * FPS)) - int(round(t0 * FPS))

# ---------------- backgrounds ----------------
def light_bg():
    y = np.linspace(0, 1, H)[:, None, None]
    top = np.array([250, 251, 255]); bot = np.array([232, 236, 246])
    bg = (top * (1 - y) + bot * y) * np.ones((1, W, 1))
    im = Image.fromarray(bg.astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    d.ellipse((-260, 620, 420, 1300), fill=KESARI + (22,))
    d.ellipse((1640, -220, 2160, 300), fill=NAVY + (18,))
    d.ellipse((1500, 820, 1760, 1080), fill=KESARI + (16,))
    return im
def navy_bg():
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - 1300) / W) ** 2 + ((yy - 400) / H) ** 2)
    c0 = np.array([40, 62, 140]); c1 = np.array([10, 18, 52])
    k = np.clip(r / 0.9, 0, 1)[..., None]
    im = Image.fromarray((c0 * (1 - k) + c1 * k).astype(np.uint8))
    d = ImageDraw.Draw(im, 'RGBA')
    d.arc((1150, -500, 2300, 650), 200, 330, fill=KESARI + (200,), width=10)
    d.arc((1210, -430, 2240, 590), 200, 330, fill=WHITE + (60,), width=4)
    return im
NAVY_BG = navy_bg()
def navy_base():
    b = np.asarray(NAVY_BG.convert('RGB')).copy(); b[BAR_Y:] = BAR; return b

# ---------------- intro: app notice (silent) + welcome ----------------
def notice_layers():
    if not B.disclaimer: return None
    L = {'logo': np.asarray(logo(150)), 'pill': np.asarray(pill('મહત્વપૂર્ણ સૂચના', F(700, 44), WHITE, KESARI, h=78))}
    L['lines'] = [np.asarray(text_img(x, fit(x, 600, 54, W - 300), WHITE, pad=0)) for x in B.disclaimer]
    return L
def welcome_layers():
    L = {'logo': logo(300)}
    L['wm'] = np.asarray(B.wordmark(104)); L['line'] = np.asarray(text_img(B.line, fit(B.line, 600, 46, W - 260), (214, 222, 245), pad=0))
    L['ch'] = np.asarray(icon_pill('play', 'YouTube • ' + B.channel['handle'], NAVY, size=34))
    return L
def render_intro(stills=None):
    NL, WL = notice_layers(), welcome_layers(); base = navy_base()
    p, tmp = (None, None) if stills else encoder('s00_intro')
    for i in range(0, int(round(TITLE_T0 * FPS))):
        t = i / FPS
        if stills and not any(abs(t - s) < 0.5 / FPS for s in stills): continue
        fr = base.copy()
        if NL is not None and t < DISC_END:          # silent notice, lines come in one by one
            a = min(1, (DISC_END - t) / 0.35)
            paste(fr, NL['logo'], (W - 150) / 2, 70, a * min(1, t / 0.3))
            k = ease((t - 0.2) / 0.4); paste(fr, NL['pill'], (W - NL['pill'].shape[1]) / 2, 250 + 20 * (1 - k), a * k)
            y = 380
            for j, im in enumerate(NL['lines']):
                k = ease((t - 0.5 - 0.35 * j) / 0.45)
                paste(fr, im, (W - im.shape[1]) / 2, y + 20 * (1 - k), a * k); y += im.shape[0] + 34
        else:                                         # welcome: logo pops, app name, its line, channel
            lt = t - DISC_END
            k = back(lt / 0.6); sz = max(1, int(300 * (0.55 + 0.45 * k)))
            paste(fr, cv2.resize(np.asarray(WL['logo']), (sz, sz), interpolation=cv2.INTER_AREA), (W - sz) / 2, 80 + (300 - sz) / 2, min(1, lt / 0.3))
            for j, (key, y) in enumerate([('wm', 430), ('line', 590), ('ch', 690)]):
                kk = ease((lt - 0.35 - 0.25 * j) / 0.5); im = WL[key]
                paste(fr, im, (W - im.shape[1]) / 2, y + 30 * (1 - kk), kk)
        if t >= DISC_END: draw_sub(fr, t)
        if stills: Image.fromarray(fr).save(f'{OUT}/still_intro_{t:.1f}.jpg')
        else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

# ---------------- phone (almost the whole height) + magnifier ----------------
PH_W, PH_H = 450, 1000                    # the app screen on a slide (recording 1080x2400 made small)
PH_X, PH_Y = W - 100 - PH_W, 40
SC = PH_W / REC_W
COL_X0, COL_X1 = 90, PH_X - 80            # left column: step, big text, magnifier, subtitles
COL_CX = (COL_X0 + COL_X1) // 2
NSTEP = len(steps)
def phone_frame():
    bw = 12; im = Image.new('RGBA', (PH_W + 2 * bw, PH_H + 2 * bw), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), 44, fill=(18, 24, 40, 255))
    d.rounded_rectangle((3, 3, im.size[0] - 4, im.size[1] - 4), 41, outline=(70, 80, 110, 255), width=2)
    sh, p = shadowed(im, r=24, off=(0, 14), alpha=110)
    return sh, PH_X - bw - p, PH_Y - bw - p
PHONE, PHX, PHY = phone_frame()
_m = Image.new('L', (PH_W, PH_H), 0); ImageDraw.Draw(_m).rounded_rectangle((0, 0, PH_W - 1, PH_H - 1), 34, fill=255)
SCR_A = (np.asarray(_m).astype(np.float32) / 255)[..., None]
def put_screen(fr, scr, x):
    x = int(x); reg = fr[PH_Y:PH_Y + PH_H, x:x + PH_W]; w = reg.shape[1]
    reg[:] = (scr[:, :w] * SCR_A[:, :w] + reg * (1 - SCR_A[:, :w])).astype(np.uint8)

BLUR = [(P(s), a, b, k, box) for s, a, b, k, box in C.BLUR]
TAPS = [(P(s), a, b, box) for s, a, b, box in C.TAPS]
ZOOMS = [(P(s), a, b, box) for s, a, b, box in getattr(C, 'ZOOMS', [])]
MAG = Magnifier(TAPS, ZOOMS, getattr(C, 'MAGNIFY', True))
def screen(src, ts, raw, hold=0.0, taps=True): return process(raw, src, ts, BLUR, TAPS, hold, taps)

# ---------------- step slides: step N / M, big text, magnifier, the phone ----------------
BG_LIGHT = light_bg()
def left_layer(i, s):
    im = Image.new('RGBA', (COL_X1 - COL_X0, 420), (0, 0, 0, 0))
    im.alpha_composite(pill(f'સ્ટેપ {i + 1} / {NSTEP}', F(700, 40), WHITE, KESARI, h=70, padx=28), (0, 0))
    y = 100
    for k, line in enumerate(s['big']):
        t = text_img(line, fit(line, 700, 84, COL_X1 - COL_X0 - 20), NAVY if k != 1 else KESARI, pad=0)
        im.alpha_composite(t, (0, y)); y += 100
    return im
MG_W, MG_H = min(1100, COL_X1 - COL_X0), 400
MG_X, MG_Y = COL_CX - MG_W // 2, 520
SUB_BOTTOM, SUB_MAXW = 1052, COL_X1 - COL_X0 + 10

BASE_STEP = np.asarray(BG_LIGHT.convert('RGB')).copy()
paste(BASE_STEP, PHONE, PHX, PHY)
LEFT = [np.asarray(left_layer(i, s)) for i, s in enumerate(steps)]
def has_focus(s):
    return MAG.on and any(f[0] == src and f[1] < t1 and f[2] > t0 for src, t0, t1 in s['pieces'] for f in MAG.focus)
LEFT_Y = [70 if has_focus(s) else 250 for s in steps]   # no magnifier in the step: the big text sits in the middle
def render_steps(stills=None):
    p, tmp = (None, None) if stills else encoder('s02_steps')
    for si, s in enumerate(steps):
        nf = nframes(s['t0'], s['t1']); gen = frames(s['pieces'], s['speed'], FPS); last = None; hold = 0
        for k in range(nf):
            t = (int(round(s['t0'] * FPS)) + k) / FPS
            try:
                src, ts, raw = next(gen); last = (src, ts, raw)
            except StopIteration:
                src, ts, raw = last; hold += 1 / FPS
            if stills and not any(abs(t - x) < 0.5 / FPS for x in stills): continue
            fr = BASE_STEP.copy()
            lt = t - s['t0']; k1 = ease(lt / 0.45)
            paste(fr, LEFT[si], COL_X0 - 50 * (1 - k1), LEFT_Y[si], k1)
            full = screen(src, ts, raw, hold)
            put_screen(fr, small(full, PH_W, PH_H), PH_X)
            MAG.draw(fr, full, src, ts, s['speed'], MG_X, MG_Y, MG_W, MG_H, 2.6, PH_X, PH_Y, SC)
            draw_sub(fr, t, COL_CX, SUB_BOTTOM, SUB_MAXW)
            if stills: Image.fromarray(fr).save(f'{OUT}/still_step{si + 1}_{t:.1f}.jpg')
            else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

# ---------------- title ----------------
def title_layers():
    L = {'logo': logo(260)}
    L['l1'] = text_img(C.TITLE_TOP, fit(C.TITLE_TOP, 700, 84, COL_X1 - 120), KESARI_ON_NAVY, pad=0)
    L['l2'] = text_img(C.TITLE_MID, fit(C.TITLE_MID, 600, 66, COL_X1 - 120), WHITE, pad=0)
    L['l3'] = text_img(C.TITLE_BOT, fit(C.TITLE_BOT, 700, 84, COL_X1 - 120), WHITE, pad=0)
    L['pill'] = pill(C.TITLE_PILL, fit(C.TITLE_PILL, 700, 38, COL_X1 - 200), NAVY, WHITE, h=70)
    return {k: np.asarray(v) for k, v in L.items()}
def first_screen():
    src, ts = C.TITLE_SCREEN
    return small(screen(P(src), ts, read_frame(P(src), ts), taps=False), PH_W, PH_H)
def render_title(stills=None):
    L = title_layers(); base = np.asarray(NAVY_BG.convert('RGB')).copy()
    scr = first_screen()
    p, tmp = (None, None) if stills else encoder('s01_title')
    n0 = int(round(TITLE_T0 * FPS)); n1 = int(round(TITLE_T1 * FPS))
    for i in range(n0, n1):
        t = i / FPS; lt = t - TITLE_T0
        if stills and not any(abs(t - x) < 0.5 / FPS for x in stills): continue
        fr = base.copy()
        k = back(lt / 0.6); sz = max(1, int(260 * (0.6 + 0.4 * k)))
        lg = cv2.resize(L['logo'], (sz, sz), interpolation=cv2.INTER_AREA)
        paste(fr, lg, 120 + (260 - sz) / 2, 80 + (260 - sz) / 2, min(1, lt / 0.3))
        for j, key in enumerate(['l1', 'l2', 'l3']):
            kk = ease((lt - 0.35 - j * 0.25) / 0.5)
            paste(fr, L[key], 120, [400, 510, 605][j] + 40 * (1 - kk), kk)
        kk = ease((lt - 1.2) / 0.5); paste(fr, L['pill'], 120, 745 + 30 * (1 - kk), kk)
        kp = ease((lt - 0.2) / 0.8); x = PH_X + 300 * (1 - kp)
        fr2 = fr.copy(); paste(fr2, PHONE, x - PH_X + PHX, PHY); put_screen(fr2, scr, x)
        fr = (fr2.astype(np.float32) * kp + fr * (1 - kp)).astype(np.uint8)
        draw_sub(fr, t, COL_CX, SUB_BOTTOM, SUB_MAXW)
        if stills: Image.fromarray(fr).save(f'{OUT}/still_title_{t:.1f}.jpg')
        else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

# ---------------- outro ----------------
BUTTONS = {'like': ('heart', 'લાઈક', KESARI), 'share': ('share', 'શેર', DIGITAL), 'sub': ('play', 'સબ્સ્ક્રાઇબ', RED), 'wa': ('chat', 'વોટ્સએપ ચેનલ', GREEN)}
def outro_layers():
    L = {'logo': np.asarray(logo(240))}
    t1, t2 = getattr(C, 'OUTRO_TEXT', ('આજે જ ખોલો', ''))
    L['t1'] = np.asarray(text_img(t1, fit(t1, 700, 70, W - 200), WHITE, pad=0))
    L['url'] = np.asarray(icon_pill('globe', B.url, KESARI, size=56))
    if t2: L['t2'] = np.asarray(text_img(t2, fit(t2, 600, 44, W - 200), (214, 222, 245), pad=0))
    for k in getattr(C, 'OUTRO_BUTTONS', ['like', 'share', 'sub', 'wa']):
        kind, txt, col = BUTTONS[k]; L['b_' + k] = np.asarray(icon_pill(kind, txt, col, size=40))
    bye = getattr(C, 'OUTRO_BYE', S(LAST)['text'])
    L['jay'] = np.asarray(text_img(bye, F(700, 64), WHITE, pad=0))
    return L
def render_outro(stills=None):
    L = outro_layers(); base = navy_base()
    keys = [k for k in ['like', 'share', 'sub', 'wa'] if 'b_' + k in L]
    p, tmp = (None, None) if stills else encoder('s03_outro')
    n0 = int(round(OUTRO_T0 * FPS)); n1 = int(round(OUTRO_T1 * FPS))
    for i in range(n0, n1):
        t = i / FPS; lt = t - OUTRO_T0
        if stills and not any(abs(t - x) < 0.5 / FPS for x in stills): continue
        fr = base.copy()
        k = back(lt / 0.6); sz = max(1, int(240 * (0.5 + 0.5 * k)))
        paste(fr, cv2.resize(L['logo'], (sz, sz), interpolation=cv2.INTER_AREA), (W - sz) / 2, 36 + (240 - sz) / 2, min(1, lt / 0.3))
        kk = ease((lt - 0.3) / 0.5); paste(fr, L['t1'], (W - L['t1'].shape[1]) / 2, 300 + 30 * (1 - kk), kk)
        kk = back((t - min(POPS['link'], OUTRO_T0 + 1.2)) / 0.45)
        if kk > 0.02:
            im = L['url']; h0, w0 = im.shape[:2]; w1, h1 = max(1, int(w0 * kk)), max(1, int(h0 * kk))
            paste(fr, cv2.resize(im, (w1, h1), interpolation=cv2.INTER_AREA), (W - w1) / 2, 400 + (h0 - h1) / 2, min(1, kk))
        if 't2' in L:
            kk = ease((lt - 1.0) / 0.5); paste(fr, L['t2'], (W - L['t2'].shape[1]) / 2, 535 + 20 * (1 - kk), kk)
        ws = [L['b_' + k].shape[1] for k in keys]; gap = 36
        x = (W - (sum(ws) + gap * (len(keys) - 1))) / 2
        for key in keys:
            pop = POPS[key] - OUTRO_T0; im = L['b_' + key]
            kk = back((lt - pop) / 0.45)
            if key == 'sub' and lt > pop + 0.6: kk = 1 + 0.06 * math.sin((lt - pop - 0.6) * 2 * math.pi * 1.2)
            h0, w0 = im.shape[:2]
            if kk > 0.02:
                w1, h1 = max(1, int(w0 * kk)), max(1, int(h0 * kk))
                paste(fr, cv2.resize(im, (w1, h1), interpolation=cv2.INTER_AREA), x + (w0 - w1) / 2, 640 + (h0 - h1) / 2, min(1, kk))
            x += w0 + gap
        kk = ease((lt - (POPS['jay'] - OUTRO_T0)) / 0.4)
        paste(fr, L['jay'], (W - L['jay'].shape[1]) / 2, 790, kk)
        draw_sub(fr, t)
        a = max(0, min(1, (OUTRO_T1 - t) / 0.6)); fr = (fr * a).astype(np.uint8) if a < 1 else fr
        if stills: Image.fromarray(fr).save(f'{OUT}/still_outro_{t:.1f}.jpg')
        else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

# ---------------- helpline call (optional) ----------------
def call_env():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', P(CALL['file']), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    cv = np.frombuffer(raw, np.float32); hop = 16000 // FPS
    n = int(CALL_LEN * FPS) + 2; env = np.zeros((n, 24), np.float32)
    for st, a, b, spk, subs in CALL_SEGS:
        for k in range(int(st * FPS), int((st + b - a) * FPS)):
            i0 = int((a + k / FPS - st) * 16000); w = cv[i0:i0 + hop]
            if len(w) < hop or k >= n: continue
            sp = np.abs(np.fft.rfft(w * np.hanning(len(w))))[3:200]
            bands = np.array([b_.mean() for b_ in np.array_split(sp, 12)])
            env[k] = np.concatenate([bands[::-1], bands])
    env = np.log1p(env * 40); env /= max(1e-6, np.percentile(env[env > 0], 97) if (env > 0).any() else 1)
    for k in range(1, n): env[k] = np.maximum(env[k], env[k - 1] * 0.75)
    return np.clip(env, 0, 1)
def render_call(stills=None):
    if not CALL: return
    env = call_env()
    base = np.asarray(NAVY_BG.convert('RGB')).copy()
    paste(base, logo(120), 70, 40)
    paste(base, B.wordmark(44), 205, 62)
    L = {}
    t = text_img(CALL.get('intro', 'મેં પોતે હેલ્પલાઈન પર ફોન કરીને પૂછ્યું'), F(700, 40), NAVY, pad=0)
    pl = rrect(t.size[0] + 110, 76, 38, WHITE + (255,)); ImageDraw.Draw(pl).ellipse((30, 26, 54, 50), fill=(220, 38, 38))
    pl.alpha_composite(t, (74, (76 - t.size[1]) // 2 + 2)); L['pill'] = np.asarray(pl)
    L['h1'] = np.asarray(text_img(CALL.get('title', 'હેલ્પલાઈન'), F(700, 72), WHITE, pad=0))
    L['num'] = np.asarray(text_img(CALL.get('number', ' '), F(700, 170), KESARI_ON_NAVY, pad=0))
    L['h2'] = np.asarray(text_img(CALL.get('note', ' '), F(600, 44), (200, 212, 245), pad=0))
    L['bot'] = np.asarray(pill(CALL.get('bot', 'હેલ્પલાઈન'), F(700, 40), WHITE, KESARI, h=70))
    L['me'] = np.asarray(pill(CALL.get('me', 'આપણો સવાલ'), F(700, 40), WHITE, GREEN, h=70))
    p, tmp = (None, None) if stills else encoder('s025_call')
    n0 = int(round(CALL_T0 * FPS)); n1 = int(round(OUTRO_T0 * FPS))
    for i in range(n0, n1):
        tt = i / FPS; lt = tt - CALL_T0
        if stills and not any(abs(tt - x) < 0.5 / FPS for x in stills): continue
        fr = base.copy()
        for j, (key, y) in enumerate([('pill', 150), ('h1', 250), ('num', 330), ('h2', 545)]):
            kk = ease((lt - 0.15 * j) / 0.5); paste(fr, L[key], (W - L[key].shape[1]) / 2, y + 30 * (1 - kk), kk)
        k = min(int(lt * FPS), len(env) - 1); e = env[k]; cx = W / 2; bw, gap = 22, 14
        x0 = cx - (len(e) * (bw + gap) - gap) / 2
        for j, v in enumerate(e):
            h = 8 + v * 110; x = int(x0 + j * (bw + gap))
            cv2.rectangle(fr, (x, int(680 - h / 2)), (x + bw, int(680 + h / 2)), KESARI if j % 2 else WHITE, -1, cv2.LINE_AA)
        for st, a, b, spk, subs in CALL_SEGS:
            if st - 0.2 <= lt < st + (b - a) + 0.3:
                im = L[spk]; al = min(1, (lt - st + 0.2) / 0.2, (st + b - a + 0.3 - lt) / 0.2)
                paste(fr, im, (W - im.shape[1]) / 2, 770, al)
        draw_sub(fr, tt, bottom=H - 40)
        if stills: Image.fromarray(fr).save(f'{OUT}/still_call_{tt:.1f}.jpg')
        else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

# ---------------- audio ----------------
def build_audio():
    sr = 48000
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', P('voice_all.wav'), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32)
    outa = np.zeros(int(TOTAL * sr) + sr, np.float32)
    cuts = [VOICE_START] + [vi for vi, _ in pads] + [VOICE_END]
    for a, b in zip(cuts[:-1], cuts[1:]):
        a = max(a, 0.0)
        seg = v[int(a * sr):int(b * sr)].copy()
        if not len(seg): continue
        n = min(int(0.03 * sr), len(seg) // 2); seg[:n] *= np.linspace(0, 1, n); seg[len(seg) - n:] *= np.linspace(1, 0, n)
        o = int(out(a, True) * sr)
        outa[o:o + len(seg)] += seg[:len(outa) - o]
    if CALL:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', P(CALL['file']), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
        cv = np.frombuffer(raw, np.float32)
        vr = np.sqrt(np.mean(v[np.abs(v) > 0.02] ** 2)); cr = np.sqrt(np.mean(cv[np.abs(cv) > 0.01] ** 2))
        g = vr / cr * 0.95
        for st, a, b, spk, subs in CALL_SEGS:
            seg = cv[int(a * sr):int(b * sr)].copy() * g * (1.6 if spk == 'me' else 1.0)
            n = int(0.02 * sr); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
            o = int((CALL_T0 + st) * sr); outa[o:o + len(seg)] += seg
    outa = outa[:int(TOTAL * sr)]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', f'{OUT}/audio.wav'], input=outa.tobytes(), check=True)

def assemble(name):
    names = ['s00_intro', 's01_title', 's02_steps'] + (['s025_call'] if CALL else []) + ['s03_outro']
    with open(f'{OUT}/list.txt', 'w') as f:
        for n in names: f.write(f"file '{OUT}/{n}.mp4'\n")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{OUT}/list.txt', '-c', 'copy', f'{OUT}/video.mp4'], check=True)
    tmp = f'{OUT}/final.tmp.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{OUT}/video.mp4', '-i', f'{OUT}/audio.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', tmp], check=True)
    os.replace(tmp, f'{OUT}/{name}')

if __name__ == '__main__':
    cmd = sys.argv[2]
    if cmd == 'timeline': print(json.dumps(timeline_json(), ensure_ascii=False, indent=1))
    elif cmd == 'chapters': print(chapters())
    elif cmd == 'stills':
        ts = [float(x) for x in sys.argv[3:]]
        render_intro(ts); render_title(ts); render_steps(ts); render_call(ts); render_outro(ts)
    elif cmd == 'all':
        render_intro(); render_title(); render_outro(); build_audio(); render_call(); render_steps()
        assemble(sys.argv[3] if len(sys.argv) > 3 else 'final.mp4')
    elif cmd == 'intro': render_intro()
    elif cmd == 'title': render_title()
    elif cmd == 'steps': render_steps()
    elif cmd == 'outro': render_outro()
    elif cmd == 'call': render_call()
    elif cmd == 'audio': build_audio()
    elif cmd == 'assemble': assemble(sys.argv[3] if len(sys.argv) > 3 else 'final.mp4')
