# fake timings + tone voice (testing the renderer only; real videos use align.py)
import sys, os, json, importlib.util, numpy as np, subprocess
proj = sys.argv[1]; sp = importlib.util.spec_from_file_location('c', os.path.join(proj, 'config.py')); C = importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
SR = 48000; t = 0.3; out = []; y = []
for s in C.SCRIPT:
    ws = s.split(' '); d = max(0.8, len(s) / 13.0); per = d / len(ws); a = t
    words = [[w, round(a + k * per, 3), round(a + (k + 1) * per - 0.05, 3)] for k, w in enumerate(ws)]
    out.append(dict(text=s, start=round(a, 3), end=round(a + d, 3), words=words)); t = a + d + 0.45
total = t + 0.3; n = int(total * SR); v = np.zeros(n, np.float32)
for s in out:
    i0, i1 = int(s['start'] * SR), int(s['end'] * SR); tt = np.arange(i1 - i0) / SR
    v[i0:i1] = 0.2 * np.sin(2 * np.pi * 220 * tt) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * tt))
json.dump(dict(sentences=out, total=total), open(os.path.join(proj, 'timings.json'), 'w'), ensure_ascii=False)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', os.path.join(proj, 'voice_all.wav')], input=v.tobytes(), check=True)
print(proj, round(total, 1), 's')
