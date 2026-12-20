"""Listen to the finished video at each subtitle start and print what is heard next to the subtitle.
python3 check_sync.py PROJECT_DIR VIDEO.mp4"""
import sys, os, json, subprocess, numpy as np, torch
from transformers import Wav2Vec2ForCTC, AutoTokenizer
proj, video = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
tl = json.loads(subprocess.run([sys.executable, os.path.join(here, 'render.py'), proj, 'timeline'], capture_output=True, text=True).stdout)
M = 'MahmoudAshraf/mms-300m-1130-forced-aligner'
tok = AutoTokenizer.from_pretrained(M); model = Wav2Vec2ForCTC.from_pretrained(M).eval()
inv = {v: k for k, v in tok.get_vocab().items()}; blank = tok.get_vocab().get('<pad>', 0)
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
for a, b, txt in tl['subs']:
    seg = y[int(a * 16000):int(min(b, a + 2.0) * 16000)]
    if len(seg) < 1600: continue
    with torch.inference_mode(): ids = model(torch.tensor(seg.copy())[None]).logits[0].argmax(-1).tolist()
    o = []; p = None
    for i in ids:
        if i != p and i != blank: o.append(inv[i])
        p = i
    print(f'{a:6.1f}  {txt[:28]:<28}  heard: {"".join(o).replace("<blank>", "")[:40]}')
