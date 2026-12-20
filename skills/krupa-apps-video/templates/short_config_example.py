# ---- KruPa app reel / Short (9:16) config. Worked example: જાણકાર, "યોજનાના પુરાવા" ----
# python3 scripts/align.py SHORT_PROJECT  then  python3 scripts/short.py SHORT_PROJECT info | stills ... | all
BRAND = 'jankar'
SCRIPT = [
 'સરકારી યોજનામાં કયા પુરાવા જોઈએ, ખબર નથી?',  # 0  hook question first (no greeting)
 'તો આ એક મિનિટ ધ્યાનથી જુઓ',  # 1
 'જાણકાર એપ ખોલો અને નીચે યોજના પર ટચ કરો',  # 2
 'શોધના ખાનામાં યોજનાનું નામ લખો',  # 3
 'યોજના ખોલતાં જ કોને મળે, કેટલી સહાય અને કયા પુરાવા જોઈએ તે બધું દેખાશે',  # 4
 'એપ ખોલવાની લિંક ડિસ્ક્રિપ્શનમાં છે',  # 5
 'કૃપા ડિજિટલ હબ સબ્સ્ક્રાઇબ કરો',  # 6  the subscribe button pops on "સબ્સ્ક્રાઇબ"
 'જય માતાજી',  # 7
]
AUDIO = [('voice.mp3', 0, 7)]
LONG = '../yojana'   # the long video's project: recordings, BLUR, TAPS and ZOOMS (magnifier) come from its config.py
# No long video? Remove LONG, put the recording in this folder and add BLUR = [...], TAPS = [...] (and ZOOMS = [...]) here.
HOOK = ('કયા પુરાવા જોઈએ', 'ખબર નથી?')            # big two-line title while the hook plays
OUTRO = ('આજે જ ખોલો', 'યોજના, સહાય અને દાખલાની માહિતી')   # outro lines (the link pill comes from BRAND)
# (first sentence, 'hook'|'step'|'outro', step no, label above the phone, pieces (recording, from s, to s))
# clips are sped up 0.5-3.5x to fit the sentence; keep the outro last with no pieces
SEGS = [
 (0, 'hook', None, None, [('rec_app.mp4', 18.0, 21.0)]),
 (2, 'step', 1, 'યોજના પર ટચ કરો', [('rec_app.mp4', 0.0, 11.5)]),
 (3, 'step', 2, 'યોજનાનું નામ લખો', [('rec_app.mp4', 11.5, 17.5)]),
 (4, 'step', 3, 'સહાય અને પુરાવા', [('rec_app.mp4', 17.5, 24.0)]),
 (5, 'outro', None, None, []),
]
# subtitles: per sentence, (text shown, index of the spoken word in SCRIPT where it starts); <= ~28 chars each
CHUNKS = {0: [('સરકારી યોજનામાં', 0), ('કયા પુરાવા જોઈએ, ખબર નથી?', 2)], 1: [('તો આ એક મિનિટ', 0), ('ધ્યાનથી જુઓ', 4)],
 2: [('જાણકાર એપ ખોલો', 0), ('નીચે યોજના પર ટચ કરો', 3)], 3: [('શોધના ખાનામાં', 0), ('યોજનાનું નામ લખો', 2)],
 4: [('યોજના ખોલતાં જ', 0), ('કોને મળે, કેટલી સહાય', 3), ('અને કયા પુરાવા જોઈએ', 7), ('તે બધું દેખાશે', 11)],
 5: [('એપ ખોલવાની લિંક', 0), ('ડિસ્ક્રિપ્શનમાં છે', 3)], 6: [('KruPa Digital Hub', 0), ('Subscribe કરો', 3)], 7: [('જય માતાજી', 0)]}
