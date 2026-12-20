"""YouTube thumbnail 1280x720.  python3 thumbnail.py PROJECT_DIR  -> PROJECT_DIR/out/thumbnail.jpg
Uses THUMB in config.py; the phone shows THUMB['screen'] with the same privacy blur as the video (no tap box).
THUMB keys: line1, line2, big, big_suffix (optional), pill, tag, screen=(recording, second), tick (optional, default False)."""
import sys, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
proj = os.path.abspath(sys.argv[1]); sys.argv = [sys.argv[0], proj, 'timeline']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R
from look import *
C = R.C; TH = C.THUMB; B = R.B
W, H = 1280, 720

yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - 900) / W) ** 2 + ((yy - 300) / H) ** 2); k = np.clip(r / 0.85, 0, 1)[..., None]
bg = (np.array([44, 70, 156]) * (1 - k) + np.array([8, 16, 48]) * k).astype(np.uint8)
im = Image.fromarray(bg).convert('RGBA')
ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
od.arc((700, -420, 1500, 380), 195, 330, fill=KESARI + (230,), width=12)
od.ellipse((780, 120, 1300, 640), fill=KESARI + (40,))
im.alpha_composite(ov)

def text(img, xy, s, font, fill, stroke=0, sfill=DEEP, shadow=True):
    if shadow:
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((xy[0] + 4, xy[1] + 6), s, font=font, fill=(0, 0, 0, 150), stroke_width=stroke, stroke_fill=(0, 0, 0, 150))
        img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    ImageDraw.Draw(img).text(xy, s, font=font, fill=fill, stroke_width=stroke, stroke_fill=sfill)

# phone with the app screen (personal details already blurred)
src, ts = TH['screen']; src = R.P(src)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ts), '-i', src, '-frames:v', '1', '-vf', f'scale={R.PH_W}:{R.PH_H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
scr = Image.fromarray(R.process_screen(src, ts, np.frombuffer(raw, np.uint8).reshape(R.PH_H, R.PH_W, 3), taps=False))
pw, ph = 300, int(300 * scr.size[1] / scr.size[0])
scr = scr.resize((pw, ph), Image.LANCZOS)
bw = 12; phone = Image.new('RGBA', (pw + 2 * bw, ph + 2 * bw), (0, 0, 0, 0))
ImageDraw.Draw(phone).rounded_rectangle((0, 0, phone.size[0] - 1, phone.size[1] - 1), 40, fill=(16, 22, 38, 255))
m = Image.new('L', (pw, ph), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, pw - 1, ph - 1), 30, fill=255)
phone.paste(scr, (bw, bw), m)
phone = phone.rotate(-6, resample=Image.BICUBIC, expand=True)
sh = Image.new('RGBA', (phone.size[0] + 80, phone.size[1] + 80), (0, 0, 0, 0))
sh.paste((0, 0, 0, 170), (40, 55), phone.split()[3]); sh = sh.filter(ImageFilter.GaussianBlur(18))
px, py = 905, 70
im.alpha_composite(sh, (px - 40, py - 40)); im.alpha_composite(phone, (px, py))

if TH.get('tick'):   # green tick: only when the video ends in a "done" screen
    cx, cy, rr = 935, 470, 92
    bd = Image.new('RGBA', (W, H), (0, 0, 0, 0)); bdd = ImageDraw.Draw(bd)
    bdd.ellipse((cx - rr - 8, cy - rr - 8, cx + rr + 8, cy + rr + 8), fill=WHITE)
    bdd.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=GREEN)
    bdd.line([(cx - 46, cy + 2), (cx - 12, cy + 38), (cx + 50, cy - 34)], fill=WHITE, width=22, joint='curve')
    shb = bd.filter(ImageFilter.GaussianBlur(10)); im.alpha_composite(Image.eval(shb, lambda v: v // 3)); im.alpha_composite(bd)

# logo + app name
im.alpha_composite(B.logo_img(130), (40, 30))
wm = B.wordmark(44); im.alpha_composite(wm, (186, 40 + (60 - wm.size[1]) // 2))
# headline
text(im, (186, 98), TH['line1'], fit(TH['line1'], 700, 54, 700), WHITE, stroke=3)
text(im, (40, 175), TH['line2'], fit(TH['line2'], 700, 62, 840), YEL, stroke=3)
f = fit(TH['big'], 700, 190, 700)
text(im, (40, 250 + (190 - f.size) // 2), TH['big'], f, WHITE, stroke=8, sfill=KESARI)
if TH.get('big_suffix'):
    kx = 40 + int(f.getlength(TH['big'])) + 20
    text(im, (kx, 330), TH['big_suffix'], F(700, 110), KESARI_ON_NAVY, stroke=6, sfill=DEEP)
im.alpha_composite(pill(TH['pill'], fit(TH['pill'], 700, 60, 760), WHITE, KESARI, h=100, padx=35), (44, 480))
im.alpha_composite(pill(TH['tag'], fit(TH['tag'], 700, 38, 760), NAVY, WHITE, h=66, padx=25), (44, 610))
im.convert('RGB').save(os.path.join(R.OUT, 'thumbnail.jpg'), quality=92); print(os.path.join(R.OUT, 'thumbnail.jpg'))
