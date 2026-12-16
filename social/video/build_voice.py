# પ્રસંગ રીલ: ઇલેવન લેબ્સનો આખો અવાજ (MP3) વિરામ પ્રમાણે કાપી દરેક ભાગ પર ગોઠવે — મ્યુઝિક વગર.
# વાપર: python3 build_voice.py balak-no-janm voice.mp3   →  out/<id>/timeline.json, mix.wav
# <id>.json ના દરેક ભાગમાં "voice": { segs: કેટલા ટુકડા, words: દરેક ટુકડે મોટા લખાણના કેટલા શબ્દ,
#   at: દરેક પગલું ક્યારે (ટુકડાનો નંબર, 1.42 = બીજા ટુકડાનો 42% ભાગ, "end" = અવાજ પૂરો થાય પછી 0.5 સે., "end+0.9" = 0.9 સે.), tail: પછી કેટલું થોભવું }
import json, re, subprocess, sys, os
import numpy as np

SR = 48000
DIR = os.path.dirname(os.path.abspath(__file__))
ID, src = sys.argv[1], sys.argv[2]
OUT = os.path.join(DIR, 'out', ID); os.makedirs(OUT, exist_ok=True)
conf = json.load(open(os.path.join(DIR, ID + '.json')))
scenes_conf = conf['scenes']

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def write_wav(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', path], input=x.astype(np.float32).tobytes(), check=True)

v = decode(src)
dur = len(v) / SR
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-35dB:d=0.15', '-f', 'null', '-'], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', log)]
ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', log)]
segs, cur = [], 0.0
for s, e in zip(starts, ends):
    if s > cur + 0.05: segs.append([cur, s])
    cur = e
if dur > cur + 0.05: segs.append([cur, dur])
need = sum(sc['voice']['segs'] for sc in scenes_conf)
print('ટુકડા', len(segs), '(જોઈએ', need, '):', ' '.join(f'{a:.2f}-{b:.2f}' for a, b in segs))
if len(segs) != need:
    sys.exit(f'FAIL: ટુકડા {len(segs)} મળ્યા, {need} જોઈએ — <id>.json માં voice.segs સુધારો')

scenes, clips, t, k = [], [], 0.0, 0
for i, sc in enumerate(scenes_conf):
    vc = sc['voice']
    g = list(range(k, k + vc['segs'])); k += vc['segs']
    a, b = segs[g[0]][0], segs[g[-1]][1]
    lead = 0.08 if i == 0 else 0.15
    tail = vc.get('tail', 0.25)
    prev_end = segs[g[0] - 1][1] if g[0] > 0 else 0.0
    next_start = segs[g[-1] + 1][0] if g[-1] + 1 < len(segs) else dur
    ca = max(prev_end + 0.05, a - 0.06) if g[0] > 0 else 0.0
    cb = min(next_start - 0.05, b + 0.15) if g[-1] + 1 < len(segs) else dur
    clip = v[int(ca * SR):int(cb * SR)].copy()
    f = int(0.012 * SR); ramp = np.linspace(0, 1, f)
    clip[:f] *= ramp; clip[-f:] *= ramp[::-1]
    place = t + lead
    off = place - ca
    sdur = lead + (cb - ca) + tail
    words = vc.get('words', [len(sc['say'].split())] + [0] * (len(g) - 1))
    phrases = [{'n': words[j], 'vs': round(segs[kk][0] + off, 4), 've': round(segs[kk][1] + off, 4)} for j, kk in enumerate(g)]
    def at(x):
        if isinstance(x, str) and x.startswith('end'): return b + off + (float(x[3:]) if len(x) > 3 else 0.5)
        j = int(x); fr = x - j
        s0, s1 = segs[g[j]]
        return s0 + fr * (s1 - s0) + off
    steps = [round(at(x), 4) for x in vc.get('at', [0])]
    scenes.append({'start': round(t, 4), 'dur': round(sdur, 4), 'vs': round(a + off, 4), 've': round(b + off, 4), 'phrases': phrases, 'steps': steps})
    clips.append((place, clip))
    t += sdur
    if len(steps) != len(sc['steps']):
        sys.exit(f'FAIL: ભાગ {i + 1}: voice.at {len(steps)} પણ પગલાં {len(sc["steps"])}')
    if sum(words) != len(sc['say'].split()):
        sys.exit(f'FAIL: ભાગ {i + 1}: words {sum(words)} પણ લખાણમાં {len(sc["say"].split())} શબ્દ')
total = t
N = int(np.ceil(total * SR))
voice = np.zeros(N, np.float32)
for place, clip in clips:
    s = int(place * SR); voice[s:s + len(clip)] += clip[:N - s]
write_wav(os.path.join(OUT, 'mix.wav'), voice)
json.dump({'total': round(total, 4), 'scenes': scenes}, open(os.path.join(OUT, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('કુલ સમય', round(total, 2), 'સેકન્ડ (મ્યુઝિક વગર)')
for i, s in enumerate(scenes): print('ભાગ', i + 1, s['start'], '+', s['dur'], 'પગલાં', s['steps'])
