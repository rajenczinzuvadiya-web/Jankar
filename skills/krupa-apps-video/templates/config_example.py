# ---- KruPa app tutorial (16:9) config. Worked example: જાણકાર, "યોજનાની વિગત અને પુરાવા" ----
# Times, boxes and steps below are an EXAMPLE: replace them from the real recording (peek.py).
# All file names are relative to this project folder.
BRAND = 'jankar'               # 'jankar' | 'digitalhub' | 'dochub'  (logo, name, link, line: scripts/brands.py)
REC = 'rec_app.mp4'            # phone screen recording, read at 1080x2400 (all boxes below are in those pixels)

# Every sentence of the ElevenLabs script, in order, split on "..." (exact text as given to ElevenLabs).
SCRIPT = [
 'જય માતાજી મિત્રો',  # 0
 'કૃપા ડિજિટલ હબ ચેનલમાં તમારું સ્વાગત છે',  # 1
 'આજના વિડિયોમાં આપણે જોઈશું કે જાણકાર એપમાં કોઈ પણ યોજનાની વિગત અને જરૂરી પુરાવા કેવી રીતે જોવા',  # 2
 'તો વિડિયો છેલ્લે સુધી જરૂર જોજો',  # 3
 'સૌથી પહેલાં જાણકાર એપ ખોલો',  # 4
 'નીચે યોજના પર ટચ કરો, અહીં બધી યોજનાની યાદી છે',  # 5
 'ઉપર શોધના ખાનામાં યોજનાનું નામ લખો, જેમ કે વ્હાલી દીકરી',  # 6
 'યોજના પર ટચ કરો, અહીં કોને મળે અને કેટલી સહાય મળે તે લખેલું છે',  # 7
 'નીચે કયા પુરાવા જોઈએ તેની પૂરી યાદી છે, અરજી પહેલાં આ બધા પુરાવા તૈયાર રાખો',  # 8
 'આ પ્રોસેસમાં કોઈ પણ તકલીફ પડે કે કંઈ પણ પૂછવું હોય તો નીચે કોમેન્ટમાં જરૂર લખજો, હું જવાબ આપીશ',  # 9
 'તો મિત્રો, આ રીતે તમે જાણકાર એપમાં કોઈ પણ યોજનાની માહિતી જોઈ શકો છો',  # 10
 'એપ ખોલવાની લિંક નીચે ડિસ્ક્રિપ્શનમાં છે',  # 11
 'વિડિયો ગમ્યો હોય તો લાઈક કરો, તમારા મિત્રો સાથે શેર કરો અને કૃપા ડિજિટલ હબ ચેનલને સબ્સ્ક્રાઇબ કરો',  # 12
 'અમારી વોટ્સએપ ચેનલ પણ જરૂર ફોલો કરજો',  # 13
 'જય માતાજી',  # 14
]

# Voice files in order: (file, first sentence index, last sentence index[, keep only first N seconds])
AUDIO = [('voice.mp3', 0, 14)]
SPOKEN_FROM = 0     # index of the greeting (the app notice is never spoken, it is shown silently)
DISC_SECONDS = 5.0  # silent app notice at the start (jankar, digitalhub; dochub has none)
WELCOME = 1         # "... ચેનલમાં તમારું સ્વાગત છે": logo + app name stay on screen until it ends
OUTRO_FROM = 10     # first sentence shown on the outro slide ("તો મિત્રો, ...")
OUTRO_TEXT = ('આજે જ ખોલો', 'યોજના, સહાય અને દાખલાની માહિતી, ગુજરાતીમાં')   # big line, small line (may be '')
OUTRO_BUTTONS = ['like', 'share', 'sub', 'wa']   # each pops when its word is heard (લાઈક, શેર, સબ્સ્ક્રાઇબ, વોટ્સએપ)
# OUTRO_BYE = 'જય માતાજી'                       # default: the last sentence

# Subtitle text where it should differ from the spoken text (English words in Latin letters)
DISPLAY = {
 1: 'KruPa Digital Hub ચેનલમાં તમારું સ્વાગત છે',
 12: 'વિડિયો ગમ્યો હોય તો Like કરો, મિત્રો સાથે Share કરો અને KruPa Digital Hub ને Subscribe કરો',
}

TITLE_TOP = 'કોઈ પણ યોજના'
TITLE_MID = 'કોને મળે, કેટલી સહાય,'
TITLE_BOT = 'કયા પુરાવા જોઈએ?'
TITLE_PILL = 'જાણકાર એપમાં એક જ જગ્યાએ'
TITLE_SCREEN = (REC, 2.0)      # recording + second shown on the title slide phone


# One entry per step: part = sentence index that starts the step, label = short name of the step (timeline),
# big = 3 lines on the left (middle line kesari), pieces = (recording, from s, to s) played on the phone,
# chapter = optional YouTube chapter title starting at this step.
STEPS = [
 dict(part=4, chapter='એપ ખોલો', label='જાણકાર ખોલો', big=['સૌથી પહેલાં', 'જાણકાર એપ', 'ખોલો'], pieces=[(REC, 0.0, 5.5)]),
 dict(part=5, label='યોજના પર ટચ', big=['નીચે', 'યોજના', 'પર ટચ કરો'], pieces=[(REC, 5.5, 11.5)]),
 dict(part=6, chapter='યોજના શોધો', label='નામથી શોધો', big=['શોધના ખાનામાં', 'યોજનાનું નામ', 'લખો'], pieces=[(REC, 11.5, 17.5)]),
 dict(part=7, chapter='કોને મળે, કેટલી સહાય', label='કોને મળે, કેટલી સહાય', big=['યોજના ખોલો,', 'કોને મળે', 'કેટલી સહાય'], pieces=[(REC, 17.5, 21.0)]),
 dict(part=8, chapter='જરૂરી પુરાવા', label='જરૂરી પુરાવા', big=['અરજી પહેલાં', 'બધા પુરાવા', 'તૈયાર રાખો'], pieces=[(REC, 21.0, 24.0)]),
]

MAX_SPEED = 3.0
MIN_PAD = 0.5

# privacy blur in recording pixels (1080x2400): (recording, from s, to s, 'rect'|'ellipse', box)
#   rect box = (x0, y0, x1, y1); ellipse box = (cx, cy, rx, ry)
BLUR = [
 # (REC, 30.0, 40.0, 'rect', (40, 430, 960, 810)),   # e.g. a name or mobile number typed in a form
]

# kesari tap boxes: (recording, from s, to s, (x0, y0, x1, y1)) - shown until the moment of the tap;
# the same place also appears big in the magnifier beside the phone (0.5 s before the tap until 0.9 s after)
TAPS = [
 (REC, 8.4, 9.9, (250, 2140, 400, 2270)),     # "યોજના" in the bottom menu
 (REC, 11.0, 12.4, (70, 510, 830, 630)),      # the search box
]

# magnifier for a part that is talked about but not tapped: (recording, from s, to s, (x0, y0, x1, y1))
ZOOMS = [
 (REC, 21.3, 24.4, (40, 1370, 1040, 1770)),   # "કોને મળે" on the scheme page
]
# MAGNIFY = False   # no magnifier at all (tap boxes stay)

# YouTube thumbnail (scripts/thumbnail.py)
THUMB = dict(line1='યોજના કોને મળે?', line2='કયા પુરાવા જોઈએ?', big='જાણકાર', big_suffix='',
             pill='એક જ એપમાં બધી માહિતી', tag='ગુજરાતીમાં • મફત', screen=(REC, 19.0), tick=False)

# Optional: a phone call recording (e.g. a helpline) on its own navy slide after the last step, before the outro.
# Set OUTRO_FROM to the sentence after the one that introduces the call. pieces: (from s, to s, 'bot'|'me',
# [(from, to, Gujarati subtitle)]) in the call file; gaps trimmed to 0.45 s, 'me' (the caller) +4 dB.
# CALL = dict(file='call.wav', title='PM કિસાન હેલ્પલાઈન', number='155261', note='ખેડૂત પોતાની ભાષામાં સવાલ પૂછી શકે છે',
#             bot='ભારતી - PM કિસાન હેલ્પલાઈન', me='આપણો સવાલ', pieces=[
#  (0.85, 9.25, 'bot', [(0.85, 4.3, 'નમસ્તે, હું કેન્દ્રીય કૃષિ મંત્રાલયથી ભારતી બોલું છું')]),
#  (10.8, 19.0, 'me', [(10.8, 19.0, 'પી.એમ. કિસાનના હપ્તા બંધ થઈ ગયા છે, તો શું કરું?')]),
# ])
