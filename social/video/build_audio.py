# અવાજ કાપી દૃશ્ય પ્રમાણે ગોઠવે, હળવું music બનાવે, music ધીમું (duck), timeline.json લખે.
# વાપર: python3 build_audio.py voice.mp3
import json, re, subprocess, sys, os
import numpy as np

SR = 48000
DIR = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(DIR, 'out'); os.makedirs(OUT, exist_ok=True)
src = sys.argv[1]

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def write_wav(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', path], input=x.astype(np.float32).tobytes(), check=True)

v = decode(src)
dur = len(v) / SR
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-35dB:d=0.25', '-f', 'null', '-'], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', log)]
ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', log)]
# બોલાતા ટુકડા
segs, cur = [], 0.0
for s, e in zip(starts, ends):
    if s > cur + 0.05: segs.append([cur, s])
    cur = e
if dur > cur + 0.05: segs.append([cur, dur])
print('ટુકડા:', [(round(a, 2), round(b, 2)) for a, b in segs])

# 6 વાક્ય: વાક્યની અંદરના વિરામ (લાંબા વાક્ય) એક જ દૃશ્યમાં
GROUPS = [[0], [1, 2], [3, 4], [5], [6], [7, 8, 9, 10]]
assert len(segs) == 11, f'ટુકડા {len(segs)} મળ્યા, 11 જોઈએ — વાક્ય જાતે ગોઠવવાં પડશે'

LEAD = [0.12, 0.3, 0.3, 0.3, 0.3, 0.3]
TAIL = [0.45, 0.45, 0.45, 0.45, 0.45, 2.4]
voice_out, scenes, speech = [], [], []
t = 0.0
for i, g in enumerate(GROUPS):
    a, b = segs[g[0]][0], segs[g[-1]][1]
    prev_end = segs[g[0] - 1][1] if g[0] > 0 else 0.0
    next_start = segs[g[-1] + 1][0] if g[-1] + 1 < len(segs) else dur
    ca = max(prev_end + 0.05, a - 0.06) if g[0] > 0 else 0.0
    cb = min(next_start - 0.05, b + 0.15) if g[-1] + 1 < len(segs) else dur
    clip = v[int(ca * SR):int(cb * SR)].copy()
    f = int(0.012 * SR); ramp = np.linspace(0, 1, f)
    clip[:f] *= ramp; clip[-f:] *= ramp[::-1]
    place = t + LEAD[i]
    off = place - ca
    sdur = LEAD[i] + (cb - ca) + TAIL[i]
    phrases = [{'n': None, 'vs': segs[k][0] + off, 've': segs[k][1] + off} for k in g]
    scenes.append({'start': round(t, 4), 'dur': round(sdur, 4), 'vs': round(a + off, 4), 've': round(b + off, 4),
                   'phrases': [{k: (round(x, 4) if isinstance(x, float) else x) for k, x in p.items()} for p in phrases]})
    voice_out.append((place, clip))
    speech.append((a + off, b + off))
    t += sdur
total = t
# શબ્દોની વહેંચણી (દૃશ્ય પ્રમાણે, સ્ક્રીનના શબ્દો)
WORDS = [[6], [3, 3], [5, 4], [8], [8], [2, 2, 0, 0]]
for sc, n in zip(scenes, WORDS):
    for p, k in zip(sc['phrases'], n): p['n'] = k
scenes[5]['linkAt'] = scenes[5]['phrases'][2]['vs'] - 0.05  # "ખોલો," સાથે લિંક

N = int(np.ceil(total * SR))
voice = np.zeros(N, np.float32)
for place, clip in voice_out:
    s = int(place * SR); voice[s:s + len(clip)] += clip[:N - s]

# ---------- music (જાતે બનાવેલું) ----------
tt = np.arange(N) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
BEAT = 0.6; BAR = BEAT * 4
CH = [([60, 64, 67], 48), ([59, 62, 67], 43), ([57, 60, 64], 45), ([57, 60, 65], 41)]  # C G Am F
music = np.zeros(N, np.float64)
def add(x0, sig):
    s = int(x0 * SR)
    if s >= N: return
    e = min(N, s + len(sig)); music[s:e] += sig[:e - s]
def tone(f, d, dec, harm=0.25, att=0.005):
    n = int(d * SR); x = np.arange(n) / SR
    env = np.minimum(1, x / att) * np.exp(-x * dec)
    return env * (np.sin(2 * np.pi * f * x) + harm * np.sin(4 * np.pi * f * x))
rng = np.random.default_rng(7)
bars = int(np.ceil(total / BAR)) + 1
for b in range(bars):
    notes, bass = CH[b % 4]
    t0 = b * BAR
    # pad
    n = int((BAR + 0.6) * SR); x = np.arange(n) / SR
    env = np.minimum(1, x / 0.35) * np.minimum(1, np.maximum(0, (BAR + 0.6 - x) / 0.6))
    pad = sum(np.sin(2 * np.pi * hz(m) * x + 0.3 * np.sin(2 * np.pi * 5 * x)) + 0.2 * np.sin(2 * np.pi * hz(m + 12) * x) for m in notes)
    add(t0, 0.05 * env * pad)
    # bass
    for k in (0, 2): add(t0 + k * BEAT, 0.20 * tone(hz(bass), 1.2, 2.5, 0.1, 0.01))
    # pluck arpeggio (8th notes)
    arp = [notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[1] + 24, notes[2] + 12, notes[1] + 12, notes[0] + 24, notes[2] + 12]
    for k, m in enumerate(arp): add(t0 + k * BEAT / 2, 0.075 * tone(hz(m), 0.7, 6.5, 0.3))
    # soft kick + shaker
    for k in (0, 2):
        n = int(0.25 * SR); x = np.arange(n) / SR
        add(t0 + k * BEAT, 0.22 * np.sin(2 * np.pi * (50 * x + 70 / 18 * (1 - np.exp(-18 * x)))) * np.exp(-x * 16))
    for k in range(8):
        n = int(0.06 * SR); nz = rng.standard_normal(n); nz = np.diff(nz, prepend=0)
        add(t0 + k * BEAT / 2 + BEAT / 4, (0.018 if k % 2 else 0.01) * nz * np.exp(-np.arange(n) / SR * 60))
music *= np.minimum(1, tt / 0.25) * np.minimum(1, np.maximum(0, (total - tt) / 1.8))
music /= np.max(np.abs(music)) + 1e-9

# ---------- duck: અવાજ વખતે music ધીમું ----------
mask = np.zeros(N)
merged = []
for a, b in speech:
    if merged and a - merged[-1][1] < 1.2: merged[-1][1] = b
    else: merged.append([a, b])
for a, b in merged: mask[int((a - 0.15) * SR):int((b + 0.25) * SR)] = 1
duck_db = -11.0
g = 10 ** (duck_db * mask / 20)
# નરમ ફેરફાર (attack ~120ms, release ~500ms)
def smooth(x, up, down):
    y = np.empty_like(x); c = x[0]
    au, ad = np.exp(-1 / (up * SR)), np.exp(-1 / (down * SR))
    for i in range(0, len(x), 64):
        target = x[i]; a = au if target < c else ad
        for _ in range(64): c = a * c + (1 - a) * target
        y[i:i + 64] = c
    return y
g = smooth(g, 0.12, 0.5)

def lufs(x):
    p = os.path.join(OUT, '_m.wav'); write_wav(p, x)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', r)[-1])
vl = lufs(voice)
music_un = music * 10 ** ((vl - 7 - lufs(music)) / 20)  # duck વગર: અવાજ કરતાં 7 dB નીચે
mix = voice + music_un * g
write_wav(os.path.join(OUT, 'voice.wav'), voice)
write_wav(os.path.join(OUT, 'music.wav'), music_un * g)
write_wav(os.path.join(OUT, 'mix.wav'), mix)
json.dump({'total': round(total, 4), 'scenes': scenes}, open(os.path.join(OUT, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('કુલ સમય', round(total, 2), 'સેકન્ડ; અવાજ', round(vl, 1), 'LUFS')
for i, s in enumerate(scenes): print('દૃશ્ય', i + 1, s['start'], '+', s['dur'])
