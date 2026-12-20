# ---------------- phone (whole height) + magnifier ----------------
REC_W, REC_H = 1080, 2400                 # recordings are read at this size (= the pixels used in config.py)
PH_W, PH_H = 450, 1000                    # the app screen on a slide: almost the whole height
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

def read_frame(src, ts):
    """one full-size frame of a recording (src relative to the project or absolute)"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ts), '-i', P(src), '-frames:v', '1', '-vf', f'scale={REC_W}:{REC_H}',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(REC_H, REC_W, 3).copy()

def clip_frames(step):
    """yield (src, src_time, full-size rgb frame) at output fps for this step."""
    sp = step['speed']; nb = REC_W * REC_H * 3
    for src, t0, t1 in step['pieces']:
        n = int(round((t1 - t0) / sp * FPS))
        cmd = ['ffmpeg', '-v', 'error', '-ss', f'{t0:.3f}', '-t', f'{t1 - t0 + 0.2:.3f}', '-i', src,
               '-vf', f'setpts=(PTS-STARTPTS)/{sp:.5f},fps={FPS},scale={REC_W}:{REC_H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
        last = None
        for k in range(n):
            buf = p.stdout.read(nb)
            if len(buf) < nb:
                if last is None: raise RuntimeError(f'no frames from {src} at {t0}s - check the piece times')
                fr = last
            else:
                fr = np.frombuffer(buf, np.uint8).reshape(REC_H, REC_W, 3); last = fr
            yield src, t0 + k / FPS * sp, fr
        p.stdout.close(); p.wait()

def process_screen(src, ts, fr, hold_t=0.0, taps=True):
    """full-size frame: privacy blur (strong enough to stay unreadable in the magnifier), then kesari tap boxes"""
    fr = fr.copy()
    for s, a, b, kind, box in C.BLUR:
        if P(s) != src or not (a <= ts < b): continue
        if kind == 'rect':
            x0, y0, x1, y1 = [int(v) for v in box]
            roi = fr[y0:y1, x0:x1]
            if roi.size: fr[y0:y1, x0:x1] = cv2.GaussianBlur(cv2.resize(cv2.resize(roi, (max(1, roi.shape[1] // 24), max(1, roi.shape[0] // 24)), interpolation=cv2.INTER_AREA), (roi.shape[1], roi.shape[0]), interpolation=cv2.INTER_LINEAR), (0, 0), 9)
        else:
            cx, cy, rx, ry = [int(v) for v in box]
            x0, y0, x1, y1 = max(cx - rx, 0), max(cy - ry, 0), min(cx + rx, REC_W), min(cy + ry, REC_H)
            roi = fr[y0:y1, x0:x1]
            bl = cv2.GaussianBlur(cv2.resize(cv2.resize(roi, (max(1, roi.shape[1] // 40), max(1, roi.shape[0] // 40)), interpolation=cv2.INTER_AREA), (roi.shape[1], roi.shape[0])), (0, 0), 12)
            m = np.zeros(roi.shape[:2], np.uint8); cv2.ellipse(m, (cx - x0, cy - y0), (rx, ry), 0, 0, 360, 255, -1)
            m = (m[..., None] / 255.0)
            fr[y0:y1, x0:x1] = (bl * m + roi * (1 - m)).astype(np.uint8)
    if not taps: return fr
    for s, a, b, box in C.TAPS:
        if P(s) != src or not (a <= ts < b): continue
        x0, y0, x1, y1 = [int(v) for v in box]
        e = 7 + int(7 * (0.5 + 0.5 * math.sin(((ts - a) + hold_t) * 2 * math.pi * 1.6)))
        X0, Y0, X1, Y1 = max(0, x0 - e), max(0, y0 - e), min(REC_W, x1 + e), min(REC_H, y1 + e)
        roi = fr[Y0:Y1, X0:X1]; roi[:] = (roi * 0.88 + np.array(KESARI) * 0.12).astype(np.uint8)
        cv2.rectangle(fr, (x0 - e, y0 - e), (x1 + e, y1 + e), KESARI, 10, cv2.LINE_AA)
    return fr

# Magnifier: the part being tapped (TAPS, from 0.5 s before) or shown (ZOOMS) appears big beside the phone.
# The phone keeps showing the whole screen. MAGNIFY = False in config.py turns it off.
MAGNIFY = getattr(C, 'MAGNIFY', True)
FOCUS = [(P(s), a - 0.5, b + 0.9, box) for s, a, b, box in C.TAPS] + [(P(s), a, b, box) for s, a, b, box in getattr(C, 'ZOOMS', [])]
def focus_at(src, ts):
    for s, a, b, box in FOCUS:
        if s == src and a <= ts < b: return a, b, box
    return None
def mag_region(box, mw, mh, cap):
    x0, y0, x1, y1 = box; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; asp = mw / mh
    rw = max(x1 - x0 + 260, (y1 - y0 + 160) * asp, mw / cap)
    rw = min(rw, REC_W); rh = rw / asp
    if rh > REC_H: rh = REC_H; rw = rh * asp
    rx = min(max(cx - rw / 2, 0), REC_W - rw); ry = min(max(cy - rh / 2, 0), REC_H - rh)
    return int(rx), int(ry), int(rw), int(rh)
_masks = {}
def mag_panel(full, box, mw, mh, cap):
    """rgba panel: magnified crop with rounded corners and a kesari edge"""
    rx, ry, rw, rh = mag_region(box, mw, mh, cap)
    img = cv2.resize(full[ry:ry + rh, rx:rx + rw], (mw, mh), interpolation=cv2.INTER_CUBIC if mw > rw else cv2.INTER_AREA)
    if (mw, mh) not in _masks:
        mo = Image.new('L', (mw + 16, mh + 16), 0); ImageDraw.Draw(mo).rounded_rectangle((0, 0, mw + 15, mh + 15), 30, fill=255)
        mi = Image.new('L', (mw, mh), 0); ImageDraw.Draw(mi).rounded_rectangle((0, 0, mw - 1, mh - 1), 24, fill=255)
        _masks[(mw, mh)] = (np.asarray(mo), (np.asarray(mi)[..., None] / 255.0))
    mo, mi = _masks[(mw, mh)]
    pan = np.zeros((mh + 16, mw + 16, 4), np.uint8); pan[..., :3] = KESARI; pan[..., 3] = mo
    inner = pan[8:8 + mh, 8:8 + mw, :3]; inner[:] = (img * mi + inner * (1 - mi)).astype(np.uint8)
    return pan
def draw_magnifier(fr, full, src, ts, sp, mx, my, mw, mh, cap, phone_x, phone_y, phone_sc):
    f = focus_at(src, ts) if MAGNIFY else None
    if not f: return
    a, b, box = f
    k = min(1.0, (ts - a) / (0.35 * sp), (b - ts) / (0.3 * sp))
    if k <= 0: return
    pan = mag_panel(full, box, mw, mh, cap); s = 0.9 + 0.1 * ease(k)
    ph_, pw_ = pan.shape[:2]
    if s < 0.999: pan = cv2.resize(pan, (int(pw_ * s), int(ph_ * s)), interpolation=cv2.INTER_AREA)
    px, py = mx + (mw - pan.shape[1]) / 2, my + (mh - pan.shape[0]) / 2
    if k > 0.6:   # a thin line from the panel to the tapped place on the phone
        x0, y0, x1, y1 = box
        tx, ty = int(phone_x + (x0 + x1) / 2 * phone_sc), int(phone_y + (y0 + y1) / 2 * phone_sc)
        ax = int(px + pan.shape[1]) if tx > px + pan.shape[1] else int(px) if tx < px else tx
        ay = int(py + pan.shape[0]) if ty > py + pan.shape[0] else int(py) if ty < py else ty
        if not (px <= tx <= px + pan.shape[1] and py <= ty <= py + pan.shape[0]):
            cv2.line(fr, (ax, ay), (tx, ty), KESARI, 4, cv2.LINE_AA)
            cv2.circle(fr, (tx, ty), 11, WHITE, -1, cv2.LINE_AA); cv2.circle(fr, (tx, ty), 8, KESARI, -1, cv2.LINE_AA)
    paste(fr, pan, px, py, ease(k))

# ---------------- step slides: step N / M, big text, magnifier, the phone ----------------
BG_LIGHT = light_bg()
def left_layer(i, s):
    im = Image.new('RGBA', (COL_X1 - COL_X0, 420), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    im.alpha_composite(pill(f'સ્ટેપ {i + 1} / {NSTEP}', F(700, 40), WHITE, KESARI, h=70, padx=28), (0, 0))
    y = 100
    for k, line in enumerate(s['big']):
        t = text_img(line, fit(line, 700, 84, COL_X1 - COL_X0 - 20), NAVY if k != 1 else KESARI, pad=0)
        im.alpha_composite(t, (0, y)); y += 100
    return im
MG_W, MG_H = min(1100, COL_X1 - COL_X0), 400
MG_X, MG_Y = COL_CX - MG_W // 2, 520
SUB_BOTTOM, SUB_MAXW = 1052, COL_X1 - COL_X0 + 80

BASE_STEP = np.asarray(BG_LIGHT.convert('RGB')).copy()
paste(BASE_STEP, PHONE, PHX, PHY)
LEFT = [np.asarray(left_layer(i, s)) for i, s in enumerate(steps)]
def render_steps(stills=None):
    p, tmp = (None, None) if stills else encoder('s02_steps')
    for si, s in enumerate(steps):
        nf = nframes(s['t0'], s['t1']); gen = clip_frames(s); last = None; hold = 0
        for k in range(nf):
            t = (int(round(s['t0'] * FPS)) + k) / FPS
            try:
                src, ts, raw = next(gen); last = (src, ts, raw)
            except StopIteration:
                src, ts, raw = last; hold += 1 / FPS
            if stills and not any(abs(t - x) < 0.5 / FPS for x in stills): continue
            fr = BASE_STEP.copy()
            lt = t - s['t0']; k1 = ease(lt / 0.45)
            paste(fr, LEFT[si], COL_X0 - 50 * (1 - k1), 70, k1)
            full = process_screen(src, ts, raw, hold)
            scr = cv2.resize(full, (PH_W, PH_H), interpolation=cv2.INTER_AREA)
            reg = fr[PH_Y:PH_Y + PH_H, PH_X:PH_X + PH_W]
            reg[:] = (scr * SCR_A + reg * (1 - SCR_A)).astype(np.uint8)
            draw_magnifier(fr, full, src, ts, s['speed'], MG_X, MG_Y, MG_W, MG_H, 2.6, PH_X, PH_Y, SC)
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
    full = process_screen(P(src), ts, read_frame(src, ts), taps=False)
    return cv2.resize(full, (PH_W, PH_H), interpolation=cv2.INTER_AREA)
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
        fr2 = fr.copy(); paste(fr2, PHONE, x - PH_X + PHX, PHY)
        reg = fr2[PH_Y:PH_Y + PH_H, int(x):int(x) + PH_W]
        reg[:] = (scr[:, :reg.shape[1]] * SCR_A[:, :reg.shape[1]] + reg * (1 - SCR_A[:, :reg.shape[1]])).astype(np.uint8)
        fr = (fr2.astype(np.float32) * kp + fr * (1 - kp)).astype(np.uint8)
        draw_sub(fr, t, COL_CX, SUB_BOTTOM, SUB_MAXW)
        if stills: Image.fromarray(fr).save(f'{OUT}/still_title_{t:.1f}.jpg')
        else: p.stdin.write(fr.tobytes())
    if p: finish(p, tmp)

