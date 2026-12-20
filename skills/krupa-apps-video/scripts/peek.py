"""Look at a screen recording without watching it.

python3 peek.py REC.mp4 sheet OUT.jpg [step_s=2] [start=0] [end=]   time-stamped contact sheet (15 per row)
python3 peek.py REC.mp4 taps  OUT.jpg t1 t2 ...                     0.5 s strips around each time (find exact tap moments)
python3 peek.py REC.mp4 frame OUT.jpg t                              one frame at half size; pixel x2 = recording pixel
"""
import sys, subprocess, os
from PIL import Image, ImageDraw, ImageFont
rec, mode, out = sys.argv[1], sys.argv[2], sys.argv[3]
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
DT = f"drawtext=fontfile={FONT}:text='%{{pts\\:flt}}':x=2:y=h-24:fontsize=18:fontcolor=yellow:box=1:boxcolor=black"
def dur():
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', rec], capture_output=True, text=True).stdout)
if mode == 'sheet':
    step = float(sys.argv[4]) if len(sys.argv) > 4 else 2.0
    a = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
    b = float(sys.argv[6]) if len(sys.argv) > 6 else dur()
    n = int((b - a) / step) + 1; rows = (n + 14) // 15
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(b - a), '-copyts', '-i', rec, '-vf',
                    f'fps=1/{step},scale=162:360,{DT},tile=15x{rows}', '-frames:v', '1', out], check=True)
elif mode == 'taps':
    ims = []
    for t in sys.argv[4:]:
        t = float(t); tmp = f'/tmp/peek_{t}.jpg'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(max(0, t - 2)), '-t', '3.5', '-copyts', '-i', rec, '-vf',
                        f'fps=2,scale=180:400,{DT},tile=7x1', '-frames:v', '1', tmp], check=True)
        ims.append(Image.open(tmp))
    G = Image.new('RGB', (ims[0].width, 400 * len(ims)), 'white')
    for i, im in enumerate(ims): G.paste(im, (0, i * 400))
    G.save(out, quality=85)
    print('in a strip, recording x = (x - 180*col) * 6, y = (y - 400*row) * 6')
elif mode == 'frame':
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', sys.argv[4], '-i', rec, '-frames:v', '1', '-vf', 'scale=iw/2:ih/2', out], check=True)
