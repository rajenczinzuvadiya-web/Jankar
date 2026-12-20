#!/bin/sh
# one-time per session: python packages for alignment + rendering (CPU only)
pip install -q --break-system-packages torch transformers librosa ctc-forced-aligner uroman opencv-python-headless pillow numpy 2>&1 | grep -v WARNING | tail -2
python3 -c "from PIL import features; assert features.check('raqm'), 'Pillow needs raqm for Gujarati text'; print('ready')"
