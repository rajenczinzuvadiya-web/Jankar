"""Word-level Gujarati forced alignment of the ElevenLabs voice files.

usage: python3 align.py PROJECT_DIR
Reads PROJECT_DIR/config.py (SCRIPT, AUDIO), writes:
  PROJECT_DIR/voice_all.wav   all voice files joined (0.4 s gap between files)
  PROJECT_DIR/timings.json    per sentence: start, end, words [[word, start, end]] on the joined timeline
Needs network access to huggingface.co and *.hf.co the first time (model download, ~1.2 GB).
"""
import sys, os, re, json, subprocess, importlib.util
import numpy as np

proj = os.path.abspath(sys.argv[1])
spec = importlib.util.spec_from_file_location('config', os.path.join(proj, 'config.py'))
C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)

import torch, librosa, uroman as ur
from transformers import Wav2Vec2ForCTC, AutoTokenizer
from ctc_forced_aligner.ctc_aligner import align_sequences

M = 'MahmoudAshraf/mms-300m-1130-forced-aligner'
tok = AutoTokenizer.from_pretrained(M); model = Wav2Vec2ForCTC.from_pretrained(M).eval()
torch.set_num_threads(max(1, os.cpu_count() or 1))
vocab = tok.get_vocab(); blank = vocab.get('<pad>', 0); inv = {v: k for k, v in vocab.items()}
U = ur.Uroman()
SR = 16000; GAP = 0.4

def emissions(y):
    win, ctx = 30 * SR, 2 * SR; ems = []
    pad = np.pad(y, (ctx, ctx + win))
    with torch.inference_mode():
        for s in range(0, len(y), win):
            seg = torch.tensor(pad[s:s + win + 2 * ctx])[None]
            lg = model(seg).logits[0]; fr = lg.shape[0] / (seg.shape[1] / SR)
            a = int(round(2 * fr)); n = int(round(min(win, len(y) - s) / SR * fr))
            ems.append(lg[a:a + n])
    em = torch.log_softmax(torch.cat(ems), -1).numpy().astype(np.float32)
    return em, len(y) / SR / em.shape[0]

def greedy(em):
    ids = em.argmax(-1); out = []; p = None
    for i in ids:
        if i != p and i != blank: out.append(inv[int(i)])
        p = i
    return ''.join(out).replace('|', ' ').replace('<blank>', '')

def frame_db(y):
    h = SR // 100
    e = np.sqrt(np.array([np.mean(y[i:i + h] ** 2) for i in range(0, len(y) - h, h)]) + 1e-12)
    return 20 * np.log10(e)

sentences = C.SCRIPT
result = [None] * len(sentences)
joined = []; offset = 0.0
for fi, entry in enumerate(C.AUDIO):
    fname, i0, i1 = entry[:3]
    path = os.path.join(proj, fname)
    y, _ = librosa.load(path, sr=SR)
    if len(entry) > 3 and entry[3]:      # optional: keep only the first N seconds (drop a cut-off last sentence)
        y = y[:int(entry[3] * SR)]; n = int(0.03 * SR); y[-n:] *= np.linspace(1, 0, n)
    db = frame_db(y); thr = min(-40.0, db.max() - 30)
    # warn if the file ends while still speaking (ElevenLabs character limit)
    tail = db[-15:]
    if tail.mean() > thr + 6 and not (len(entry) > 3 and entry[3]):
        print(f'WARNING: {fname} ends while speech is still loud - the audio is probably cut off. '
              f'Check the transcript below and ask for the missing part.')
    em, stride = emissions(y)
    print(f'--- {fname}: rough transcript ---\n{greedy(em)}\n')
    toks, owner, words = [], [], []
    for si in range(i0, i1 + 1):
        for w in sentences[si].split(' '):
            r = re.sub(r"[^a-z']", '', U.romanize_string(w, lcode='guj').lower())
            ids = [vocab[c] for c in r if c in vocab]
            wi = len(words); words.append((si, w)); toks += ids; owner += [wi] * len(ids)
    path_ids, _ = align_sequences(em[None], np.array([toks], dtype=np.int64), blank)
    path_ids = np.array(path_ids).squeeze()
    k = -1; prev = blank; first, last = {}, {}
    for t, lab in enumerate(path_ids):
        if lab != blank and (lab != prev or prev == blank): k += 1
        if lab != blank and k >= 0:
            wi = owner[k]; first.setdefault(wi, t); last[wi] = t
        prev = lab
    def voiced_after(t, t_end):
        # aligner word starts often sit at the end of the previous word or in the pause before;
        # skip any pause (>= 0.12 s) that lies between t and the word end, then take the first loud frame
        f, fe = int(t * 100), min(int(t_end * 100), len(db) - 1)
        g = f; run = 0; after = None
        while g < fe:
            if db[g] < thr: run += 1
            else:
                if run >= 12: after = g
                run = 0
            g += 1
        if after is not None: return after / 100
        while f < fe and db[f] < thr: f += 1
        return f / 100
    def voiced_before(t):
        f = min(int(t * 100), len(db) - 1)
        while f > 0 and db[f] < thr: f -= 1
        return (f + 1) / 100
    for si in range(i0, i1 + 1):
        ws = [(words[wi][1], first[wi] * stride, (last[wi] + 1) * stride) for wi in range(len(words)) if words[wi][0] == si and wi in first]
        ws = [(w, min(voiced_after(a, b), b - 0.02), b) for w, a, b in ws]
        w0, a0, b0 = ws[0]          # sentence start: also skip a pause just after a very short first word
        f = int(a0 * 100); run = 0; g = f
        while g < min(f + 120, len(db)) and (db[g] < thr or g < f + 15):
            run = run + 1 if db[g] < thr else 0
            if run >= 12 and g - run + 1 <= f + 15:      # a pause begins right at the aligned start
                h = g
                while h < len(db) and db[h] < thr: h += 1
                ws[0] = (w0, h / 100, max(b0, h / 100 + 0.1)); break
            g += 1
        s0, s1 = ws[0][1], voiced_before(ws[-1][2])
        result[si] = dict(text=sentences[si], start=round(s0 + offset, 3), end=round(s1 + offset, 3),
                          words=[[w, round(a + offset, 3), round(b + offset, 3)] for w, a, b in ws])
    joined.append(y); offset += len(y) / SR + GAP
    joined.append(np.zeros(int(GAP * SR), np.float32))

y_all = np.concatenate(joined[:-1])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                '-ar', '48000', os.path.join(proj, 'voice_all.wav')], input=y_all.astype(np.float32).tobytes(), check=True)
json.dump(dict(sentences=result, total=len(y_all) / SR), open(os.path.join(proj, 'timings.json'), 'w'), ensure_ascii=False, indent=1)
for i, r in enumerate(result):
    if r is None: print(f'{i:2d}  MISSING  {sentences[i][:50]}'); continue
    d = r['end'] - r['start']; rate = len(r['text'].replace(' ', '')) / max(d, 0.1)
    flag = '  <-- check (too fast/slow)' if not (8 < rate < 30) else ''
    print(f"{i:2d} {r['start']:7.2f}-{r['end']:7.2f}  {rate:4.1f} ch/s  {r['text'][:45]}{flag}")
