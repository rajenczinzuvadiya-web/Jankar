"""Shared look for KruPa app videos: brand (from the project's config.py BRAND), colours, Hind Vadodara, drawing helpers.
Imported by render.py, short.py and thumbnail.py."""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from brands import BRANDS, CHANNEL

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSET = os.path.join(SKILL, 'assets')

# The apps' own tokens (css --primary #1e2f6b, --kesari #d9771c; wordmark on navy: Digital #6CB8FF, Hub #F4B56A)
NAVY = (30, 47, 107); DEEP = (12, 22, 60); KESARI = (217, 119, 28); KESARI_INK = (156, 80, 16)
KESARI_ON_NAVY = (244, 181, 106); DIGITAL = (26, 111, 214); DIGITAL_ON_NAVY = (108, 184, 255)
WHITE = (255, 255, 255); LIGHT_K = (253, 240, 226); YEL = (255, 194, 26)
GREEN = (31, 157, 85); RED = (196, 48, 43); MUTED = (90, 100, 125)

_W = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'Bold'}
_fc = {}
def F(w, s):
    k = (w, int(s))
    if k not in _fc:
        _fc[k] = ImageFont.truetype(os.path.join(ASSET, 'fonts', f'HindVadodara-{_W[w]}.ttf'), int(s), layout_engine=ImageFont.Layout.RAQM)
    return _fc[k]
def fit(txt, w, size, maxw):
    f = F(w, size)
    while f.getlength(txt) > maxw and f.size > 12: f = F(w, f.size - 2)
    return f

def ease(x):
    x = min(max(x, 0.0), 1.0); return 1 - (1 - x) ** 3
def back(x):
    x = min(max(x, 0.0), 1.0); c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def paste(dst, rgba, x, y, a=1.0):
    """alpha-composite RGBA numpy/PIL onto RGB uint8 numpy dst at x,y"""
    if isinstance(rgba, Image.Image): rgba = np.asarray(rgba)
    h, w = rgba.shape[:2]; x, y = int(round(x)), int(round(y))
    x0, y0 = max(x, 0), max(y, 0); x1, y1 = min(x + w, dst.shape[1]), min(y + h, dst.shape[0])
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = rgba[y0 - y:y1 - y, x0 - x:x1 - x]
    al = s[..., 3:4].astype(np.float32) * (a / 255.0)
    d = dst[y0:y1, x0:x1]
    d[:] = (s[..., :3] * al + d * (1 - al)).astype(np.uint8)

def text_img(txt, font, fill, stroke=0, sfill=None, pad=10):
    bb = font.getbbox(txt, stroke_width=stroke)
    w, h = bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad
    im = Image.new('RGBA', (max(1, w), max(1, h)), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((pad - bb[0], pad - bb[1]), txt, font=font, fill=fill, stroke_width=stroke, stroke_fill=sfill)
    return im

def shadowed(im, r=18, off=(0, 8), alpha=70):
    w, h = im.size; p = r * 2
    sh = Image.new('RGBA', (w + 2 * p, h + 2 * p), (0, 0, 0, 0))
    a = im.split()[3].point(lambda v: v * alpha // 255)
    sh.paste((10, 20, 50, 255), (p + off[0], p + off[1]), a)
    sh = sh.filter(ImageFilter.GaussianBlur(r))
    sh.alpha_composite(im, (p, p)); return sh, p

def rrect(w, h, r, fill, outline=None, width=0):
    im = Image.new('RGBA', (int(w), int(h)), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, int(w) - 1, int(h) - 1), r, fill=fill, outline=outline, width=width)
    return im

def pill(txt, font, fg, bg, h=None, padx=30):
    t = text_img(txt, font, fg, pad=0); h = h or t.size[1] + 28
    p = rrect(t.size[0] + 2 * padx, h, h // 2, bg + (255,) if len(bg) == 3 else bg)
    p.alpha_composite(t, (padx, (h - t.size[1]) // 2 + 2)); return p


class Brand:
    """B = Brand(config.BRAND): name, wordmark, logo, url, line, disclaimer, short_note."""
    def __init__(self, key):
        if key not in BRANDS: raise SystemExit(f'BRAND must be one of {list(BRANDS)}, not {key!r}')
        self.key = key; self.__dict__.update(BRANDS[key]); self.channel = CHANNEL
        self._logo = Image.open(os.path.join(ASSET, 'logos', self.logo)).convert('RGBA')
    def logo_img(self, sz):
        return self._logo.resize((int(sz), int(sz)), Image.LANCZOS)
    def wordmark(self, size, on_navy=True, w=800):
        """the app name in its colours: [(part, colour on navy, colour on light)]"""
        f = F(w, size); parts = self.wordmark_parts
        gap = f.getlength(' ') * 0.8; asc, desc = f.getmetrics()
        tw = sum(f.getlength(p) for p, _, _ in parts) + gap * (len(parts) - 1)
        im = Image.new('RGBA', (int(tw) + 12, asc + desc + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 6
        for p, on, off in parts:          # one baseline for every part
            d.text((x, asc + 6), p, font=f, fill=on if on_navy else off, anchor='ls'); x += f.getlength(p) + gap
        return im.crop(im.getbbox())


# ---- small line icons (drawn 4x, then scaled down for smooth edges) ----
def icon(kind, sz, fg=WHITE):
    S = sz * 4; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = fg + (255,)
    if kind == 'play':        # YouTube: rounded red box with a white triangle
        d.rounded_rectangle((0, S * .14, S - 1, S * .86), S * .2, fill=RED + (255,))
        d.polygon([(S * .40, S * .32), (S * .40, S * .68), (S * .70, S * .5)], fill=c)
    elif kind == 'heart':
        r = S * .22
        d.ellipse((S * .08, S * .14, S * .08 + 2 * r, S * .14 + 2 * r), fill=c); d.ellipse((S * .92 - 2 * r, S * .14, S * .92, S * .14 + 2 * r), fill=c)
        d.polygon([(S * .1, S * .42), (S * .9, S * .42), (S * .5, S * .9)], fill=c)
    elif kind == 'share':
        r = S * .12; pts = [(S * .74, S * .2), (S * .26, S * .5), (S * .74, S * .8)]
        d.line([pts[0], pts[1], pts[2]], fill=c, width=int(S * .08))
        for x, y in pts: d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    elif kind == 'chat':      # WhatsApp: bubble with a tail
        d.ellipse((S * .1, S * .08, S * .92, S * .86), outline=c, width=int(S * .09))
        d.polygon([(S * .14, S * .95), (S * .2, S * .66), (S * .38, S * .8)], fill=c)
    elif kind == 'bell':
        d.pieslice((S * .2, S * .12, S * .8, S * .72), 180, 360, fill=c); d.rectangle((S * .2, S * .42, S * .8, S * .7), fill=c)
        d.rectangle((S * .1, S * .68, S * .9, S * .78), fill=c); d.ellipse((S * .4, S * .78, S * .6, S * .94), fill=c)
    elif kind == 'globe':
        w_ = int(S * .08)
        d.ellipse((S * .08, S * .08, S * .92, S * .92), outline=c, width=w_); d.ellipse((S * .32, S * .08, S * .68, S * .92), outline=c, width=w_)
        d.line([(S * .08, S * .5), (S * .92, S * .5)], fill=c, width=w_)
    elif kind == 'check':
        d.line([(S * .16, S * .52), (S * .4, S * .76), (S * .86, S * .26)], fill=c, width=int(S * .14), joint='curve')
    return im.resize((sz, sz), Image.LANCZOS)

def icon_pill(kind, txt, bg, size=40, h=None):
    t = text_img(txt, F(700, size), WHITE, pad=0); h = h or int(size * 2.1)
    ic = icon(kind, int(h * .5)); w = t.size[0] + ic.size[0] + int(h * .9)
    p = rrect(w, h, h // 2, bg + (255,))
    p.alpha_composite(ic, (int(h * .32), (h - ic.size[1]) // 2)); p.alpha_composite(t, (int(h * .32) + ic.size[0] + int(h * .2), (h - t.size[1]) // 2 + 2))
    return p


def bottom_bar(B, W, h=84):
    """the strip under every 16:9 slide: logo + app name | link | channel handle"""
    im = Image.new('RGBA', (W, h), DEEP + (255,)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 4), fill=KESARI)
    lg = B.logo_img(h - 26); im.alpha_composite(lg, (40, 15))
    wm = B.wordmark(34); im.alpha_composite(wm, (40 + lg.size[0] + 16, (h - wm.size[1]) // 2 + 2))
    gl = icon('globe', 30, KESARI_ON_NAVY); u = text_img(B.url, F(700, 32), WHITE, pad=0)
    x = (W - gl.size[0] - 12 - u.size[0]) // 2
    im.alpha_composite(gl, (x, (h - 30) // 2 + 2)); im.alpha_composite(u, (x + 42, (h - u.size[1]) // 2 + 3))
    hd = text_img(B.channel['handle'], F(700, 30), WHITE, pad=0); x = W - 40 - hd.size[0]
    im.alpha_composite(hd, (x, (h - hd.size[1]) // 2 + 3)); x -= 12
    for kind in ('chat', 'play'):
        ic = icon(kind, 34, GREEN if kind == 'chat' else WHITE) if kind == 'chat' else icon('play', 38)
        x -= ic.size[0] + 8; im.alpha_composite(ic, (x, (h - ic.size[1]) // 2 + 2))
    return np.asarray(im.convert('RGB'))
