"""The app screen, shared by render.py, short.py and thumbnail.py.
Recordings are read at 1080x2400 (the pixels used in config.py for BLUR, TAPS and ZOOMS). Privacy blur and kesari tap
boxes are drawn at that size, then the frame is made small for the phone. The magnifier shows the part being tapped
(TAPS, from 0.5 s before) or talked about (ZOOMS) big beside the phone, which keeps showing the whole screen."""
import math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw
from look import KESARI, WHITE, ease, paste

REC_W, REC_H = 1080, 2400

def read_frame(path, ts):
    """one full-size frame of a recording"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ts), '-i', path, '-frames:v', '1', '-vf', f'scale={REC_W}:{REC_H}',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    if len(raw) < REC_W * REC_H * 3: raise RuntimeError(f'no frame in {path} at {ts}s')
    return np.frombuffer(raw, np.uint8)[:REC_W * REC_H * 3].reshape(REC_H, REC_W, 3).copy()

def frames(pieces, speed, fps):
    """yield (src, src_time, full-size rgb frame) at the output fps, pieces = [(path, from s, to s)] played at speed"""
    nb = REC_W * REC_H * 3
    for src, t0, t1 in pieces:
        n = int(round((t1 - t0) / speed * fps))
        cmd = ['ffmpeg', '-v', 'error', '-ss', f'{t0:.3f}', '-t', f'{t1 - t0 + 0.2:.3f}', '-i', src,
               '-vf', f'setpts=(PTS-STARTPTS)/{speed:.5f},fps={fps},scale={REC_W}:{REC_H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        last = None
        try:
            for k in range(n):
                buf = p.stdout.read(nb)
                if len(buf) < nb:
                    if last is None: raise RuntimeError(f'no frames from {src} at {t0}s - check the piece times')
                    fr = last
                else:
                    fr = np.frombuffer(buf, np.uint8).reshape(REC_H, REC_W, 3); last = fr
                yield src, t0 + k / fps * speed, fr
        finally:
            p.stdout.close(); p.kill(); p.wait()

def _pixelate(roi, k, sigma):
    small = cv2.resize(roi, (max(1, roi.shape[1] // k), max(1, roi.shape[0] // k)), interpolation=cv2.INTER_AREA)
    return cv2.GaussianBlur(cv2.resize(small, (roi.shape[1], roi.shape[0]), interpolation=cv2.INTER_LINEAR), (0, 0), sigma)

def process(fr, src, ts, blur, taps, hold_t=0.0, show_taps=True):
    """full-size frame: privacy blur (strong enough to stay unreadable in the magnifier), then kesari tap boxes.
    blur = [(path, from, to, 'rect'|'ellipse', box)], taps = [(path, from, to, box)], recording pixels"""
    bl = [x for x in blur if x[0] == src and x[1] <= ts < x[2]]
    tp = [x for x in taps if x[0] == src and x[1] <= ts < x[2]] if show_taps else []
    if not bl and not tp: return fr
    fr = fr.copy()
    for _, a, b, kind, box in bl:
        if kind == 'rect':
            x0, y0, x1, y1 = [int(v) for v in box]
            roi = fr[max(y0, 0):y1, max(x0, 0):x1]
            if roi.size: roi[:] = _pixelate(roi, 24, 9)
        else:
            cx, cy, rx, ry = [int(v) for v in box]
            x0, y0, x1, y1 = max(cx - rx, 0), max(cy - ry, 0), min(cx + rx, REC_W), min(cy + ry, REC_H)
            roi = fr[y0:y1, x0:x1]
            if not roi.size: continue
            m = np.zeros(roi.shape[:2], np.uint8); cv2.ellipse(m, (cx - x0, cy - y0), (rx, ry), 0, 0, 360, 255, -1)
            m = m[..., None] / 255.0
            roi[:] = (_pixelate(roi, 40, 12) * m + roi * (1 - m)).astype(np.uint8)
    for _, a, b, box in tp:
        x0, y0, x1, y1 = [int(v) for v in box]
        e = 7 + int(7 * (0.5 + 0.5 * math.sin(((ts - a) + hold_t) * 2 * math.pi * 1.6)))
        X0, Y0, X1, Y1 = max(0, x0 - e), max(0, y0 - e), min(REC_W, x1 + e), min(REC_H, y1 + e)
        roi = fr[Y0:Y1, X0:X1]; roi[:] = (roi * 0.88 + np.array(KESARI) * 0.12).astype(np.uint8)
        cv2.rectangle(fr, (x0 - e, y0 - e), (x1 + e, y1 + e), KESARI, 10, cv2.LINE_AA)
    return fr

def small(full, w, h):
    return cv2.resize(full, (w, h), interpolation=cv2.INTER_AREA)

class Magnifier:
    """focus = TAPS (0.5 s before the tap until 0.9 s after) + ZOOMS (their own times); on = False turns it off"""
    def __init__(self, taps, zooms, on=True):
        self.on = on
        self.focus = [(s, a - 0.5, b + 0.9, box, 'tap') for s, a, b, box in taps] + [(s, a, b, box, 'zoom') for s, a, b, box in zooms]
        self._masks = {}

    def at(self, src, ts):
        if not self.on: return None
        for s, a, b, box, kind in self.focus:
            if s == src and a <= ts < b: return a, b, box, kind
        return None

    @staticmethod
    def region(box, mw, mh, cap):
        """part of the recording shown: the box with room around it, at most `cap` times the recording pixels"""
        x0, y0, x1, y1 = box; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; asp = mw / mh
        rw = max(x1 - x0 + 260, (y1 - y0 + 160) * asp, mw / cap)
        rw = min(rw, REC_W); rh = rw / asp
        if rh > REC_H: rh = REC_H; rw = rh * asp
        rx = min(max(cx - rw / 2, 0), REC_W - rw); ry = min(max(cy - rh / 2, 0), REC_H - rh)
        return int(rx), int(ry), int(rw), int(rh)

    def panel(self, full, box, mw, mh, cap):
        """rgba panel: the magnified part with rounded corners and a kesari edge (8 px)"""
        rx, ry, rw, rh = self.region(box, mw, mh, cap)
        img = cv2.resize(full[ry:ry + rh, rx:rx + rw], (mw, mh), interpolation=cv2.INTER_CUBIC if mw > rw else cv2.INTER_AREA)
        if (mw, mh) not in self._masks:
            mo = Image.new('L', (mw + 16, mh + 16), 0); ImageDraw.Draw(mo).rounded_rectangle((0, 0, mw + 15, mh + 15), 30, fill=255)
            mi = Image.new('L', (mw, mh), 0); ImageDraw.Draw(mi).rounded_rectangle((0, 0, mw - 1, mh - 1), 24, fill=255)
            self._masks[(mw, mh)] = (np.asarray(mo), np.asarray(mi)[..., None] / 255.0)
        mo, mi = self._masks[(mw, mh)]
        pan = np.zeros((mh + 16, mw + 16, 4), np.uint8); pan[..., :3] = KESARI; pan[..., 3] = mo
        inner = pan[8:8 + mh, 8:8 + mw, :3]; inner[:] = (img * mi + inner * (1 - mi)).astype(np.uint8)
        return pan

    def draw(self, fr, full, src, ts, speed, mx, my, mw, mh, cap, phone_x, phone_y, phone_sc, f=None):
        """magnifier of size mw x mh at (mx, my) on fr, with a thin kesari line to the place on the phone
        (a zoomed part also gets a thin kesari frame on the phone; a tapped one already has its tap box)"""
        f = f or self.at(src, ts)
        if not f: return
        a, b, box, kind = f
        k = min(1.0, (ts - a) / (0.35 * speed), (b - ts) / (0.3 * speed))
        if k <= 0: return
        pan = self.panel(full, box, mw, mh, cap); s = 0.9 + 0.1 * ease(k)
        ph_, pw_ = pan.shape[:2]
        if s < 0.999: pan = cv2.resize(pan, (int(pw_ * s), int(ph_ * s)), interpolation=cv2.INTER_AREA)
        px, py = mx - 8 + (mw + 16 - pan.shape[1]) / 2, my - 8 + (mh + 16 - pan.shape[0]) / 2
        if k > 0.6:
            bx0, by0, bx1, by1 = [phone_x + box[0] * phone_sc, phone_y + box[1] * phone_sc, phone_x + box[2] * phone_sc, phone_y + box[3] * phone_sc]
            if kind == 'zoom':
                cv2.rectangle(fr, (int(bx0), int(by0)), (int(bx1), int(by1)), KESARI, 3, cv2.LINE_AA)
            cx_, cy_ = (bx0 + bx1) / 2, (by0 + by1) / 2
            pw, ph = pan.shape[1], pan.shape[0]
            if not (px <= cx_ <= px + pw and py <= cy_ <= py + ph):
                # from the panel edge nearest the place to the nearest edge of the place, a dot where it meets it
                ax = px + pw if cx_ > px + pw else px if cx_ < px else cx_
                ay = py + ph if cy_ > py + ph else py if cy_ < py else cy_
                tx, ty = min(max(ax, bx0), bx1), min(max(ay, by0), by1)
                cv2.line(fr, (int(ax), int(ay)), (int(tx), int(ty)), KESARI, 4, cv2.LINE_AA)
                cv2.circle(fr, (int(tx), int(ty)), 11, WHITE, -1, cv2.LINE_AA); cv2.circle(fr, (int(tx), int(ty)), 8, KESARI, -1, cv2.LINE_AA)
        paste(fr, pan, px, py, ease(k))
