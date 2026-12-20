---
name: krupa-apps-video
description: Make videos for the user's own apps - જાણકાર (Jankar), KruPa Digital Hub and KruPa Doc Hub - posted on the @krupadigitalhub channel (YouTube, Instagram, Facebook, WhatsApp). From a phone screen recording of the app - Gujarati ElevenLabs script, 1920x1080 tutorial with the app's logo, colours and link, step slides, subtitles, blur, tap boxes, outro with the app link and like/share/subscribe/WhatsApp buttons, thumbnail, YouTube text - plus a 9:16 reel/Short for YouTube Shorts, Instagram and WhatsApp status. Not for the KruPa Digital Seva channel (that has its own skill).
---

# KruPa app videos (જાણકાર, KruPa Digital Hub, KruPa Doc Hub)

The user builds three apps and shows them on one channel, **@krupadigitalhub** (YouTube, Instagram, Facebook, WhatsApp
channel). Their other channel, *KruPa Digital Seva*, has its own skill: use that one only for videos about government
scheme portals and other people's apps; use this one whenever the video is about one of these three apps.
Reply in Gujarati script, short and simple; the user is not technical and is often on a phone - every thing they must do
is written click by click. They prefer **one code block** for anything they paste.

| `BRAND` | App | Link | For whom |
|---|---|---|---|
| `jankar` | જાણકાર | jankar.krupadigitalhub.in | everyone: schemes, documents, life events, helplines |
| `digitalhub` | KruPa Digital Hub | krupadigitalhub.in | VCE and તલાટી-કમ-મંત્રીશ્રી: forms, proofs, portals, calculator |
| `dochub` | KruPa Doc Hub | dochub.krupadigitalhub.in | xerox / print / scan shops: photo to straight, clean A4 |

Logo, wordmark, one-line description and the silent notice of each app are in `scripts/brands.py` (taken from the apps'
own pages); colours and font are the apps' own: navy `#1e2f6b`, kesari `#d9771c`, white, **Hind Vadodara**
(`assets/fonts`, OFL). If an app's name, line or link changes, change `brands.py`, not the renderer.

## What the user sends, and the rounds
They send **a screen recording of the app** (one or more) and **the topic** (one line), and say which app.
**Round 1 - recording in, script out.** Watch it, give the ElevenLabs script.
**Round 2 - mp3 in, video out.** Align, build the video, thumbnail, YouTube / Instagram / WhatsApp text.
**Short / reel** on request (or offer it after the long video).
If the topic, the app or the recording is missing, ask. For video ideas, see the list at the end.

Another way exists only for જાણકાર: reels drawn from the app's real screenshots without any recording
(`social/video/` in the Jankar repo, its README). Use it when the user asks for a "રીલ" of a જાણકાર card or life event
(`બાળકનો જન્મ`, `જીવનના પ્રસંગ` were made that way); this skill is for everything recorded on the phone.

## Before recording: tell the user (click by click)
1. ફોનમાં "Do Not Disturb" ચાલુ (વચ્ચે ફોન / મેસેજ ન આવે).
2. ઉપરથી પટ્ટી બે વાર નીચે → "Screen recorder" → અવાજ વગર → Start.
3. એપ ખોલી દરેક પગલું ધીમે, દરેક પેજ પર 2 સેકન્ડ રોકાવું.
4. Stop → વિડિઓ ચેટમાં + એક લીટીમાં વિષય.
App-specific: **Digital Hub** - record with sample data only (the app's own rule: "ગામનું નામ", "અરજદારનું નામ",
98XXXXXXXX), never a real member list, balance or bill; admin pages show members' names and mobiles: blur them or use
the member view. **Doc Hub** - use "નમૂનો અજમાવો" (AI sample people and documents), never a customer's real document.
**જાણકાર** - the installed app (no browser address bar); "તમે કોણ છો" may stay empty.

## Round 1: watch the recording and write the script
```
python3 scripts/peek.py REC.mp4 sheet sheet.jpg 2        # one frame every 2 s, time stamped; Read it
python3 scripts/peek.py REC.mp4 sheet part.jpg 0.5 60 75 # closer look at a stretch
```
Work out the real steps (what is tapped, typed, shown). List anything personal on screen for the blur.

Script rules (one single line, every sentence ends with `...` so ElevenLabs pauses):
1. Opening, word for word: `જય માતાજી મિત્રો... કૃપા ડિજિટલ હબ ચેનલમાં તમારું સ્વાગત છે...`
   The app notice (ખાનગી એપ, સરકારી નથી) is **never spoken**: the video shows it silently for 5 s (Doc Hub has none).
   So `SPOKEN_FROM = 0`, `WELCOME = 1`. If the user wants another greeting, use theirs and note it here.
2. `આજના વિડિયોમાં આપણે જોઈશું કે <app speak name>માં ... કેવી રીતે ...... તો વિડિયો છેલ્લે સુધી જરૂર જોજો...`
   (spoken names: જાણકાર એપ, કૃપા ડિજિટલ હબ, કૃપા ડૉક હબ).
3. One sentence per step, plain spoken Gujarati; the action said directly ("યોજના પર ટચ કરો", not heavy words like
   "ચકાસો"). English UI words in Gujarati letters so they are said right (લોગિન, ઓ.ટી.પી., પી.ડી.એફ., સેવ, પ્રિન્ટ);
   numbers in words, phone numbers digit by digit (`એક પાંચ પાંચ બે છ એક`). Add a tip where the recording shows a pitfall.
4. Facts only from the app itself: for જાણકાર, a scheme or document card with `verified: true` in `data/*.json`
   (else say only what is on screen and tell the user the card is not checked yet); for Digital Hub / Doc Hub, what the
   app really does on screen - no prices, plans or promises that the screen does not show. Never say an app is
   government-made or that it guarantees a scheme.
5. Before the closing: `આ પ્રોસેસમાં કોઈ પણ તકલીફ પડે કે કંઈ પણ પૂછવું હોય તો નીચે કોમેન્ટમાં જરૂર લખજો, હું જવાબ આપીશ...`
6. Closing (`OUTRO_FROM` = its first sentence; the buttons pop when લિંક / લાઈક / શેર / સબ્સ્ક્રાઇબ / વોટ્સએપ are heard):
   `તો મિત્રો, આ રીતે તમે ... કરી શકો છો... એપ ખોલવાની લિંક નીચે ડિસ્ક્રિપ્શનમાં છે... વિડિયો ગમ્યો હોય તો લાઈક કરો, તમારા મિત્રો સાથે શેર કરો અને કૃપા ડિજિટલ હબ ચેનલને સબ્સ્ક્રાઇબ કરો... અમારી વોટ્સએપ ચેનલ પણ જરૂર ફોલો કરજો... જય માતાજી...`

Give it as one code block; tell the user to use the same voice and settings as their channel videos (Jayesh Bhai -
Calm Gujarati Customer Care, Stability 50, Similarity 75), no Enter inside the text, and to listen to the end of the
mp3 for the last "જય માતાજી" (a long generation once got cut off silently). If it stops early, give the missing part
as a second block. Tags like [short pause] that ElevenLabs adds are fine.

## Round 2: mp3 to video

### 0. Setup (once per session)
`sh scripts/setup.sh` (torch, transformers, the aligner, opencv, Pillow with raqm). Alignment downloads a model
(~1.2 GB) from Hugging Face the first time. In a **Claude Code cloud session** use the user's **"KruPa apps"**
environment: it already allows `huggingface.co`, `cdn-lfs.huggingface.co`, `cas-bridge.xethub.hf.co`,
`us.aws.cdn.hf.co` (the Default one does not). If a session runs elsewhere, `get_environment` and move to it with
`switch_environment`; if the proxy still refuses a host, it names it: add exactly that host with `update_environment`
(the user taps Allow on the card). In the claude.ai app: Settings → Capabilities → allowed domains
(`huggingface.co`, `*.hf.co`). **Never guess sentence times from pauses or text length** instead - on the channel
that was tried three ways and the video came out of sync twice.

### 1. Project folder
Copy the recordings and the mp3 into a new folder, copy `templates/config_example.py` to `config.py` and edit:
`BRAND`; `SCRIPT` (every sentence exactly as given to ElevenLabs, split on `...`); `AUDIO`; `SPOKEN_FROM`, `WELCOME`,
`OUTRO_FROM`; `OUTRO_TEXT`, `OUTRO_BUTTONS`; `DISPLAY` (subtitles with English words in Latin letters: Login, OTP,
Submit, Print, KruPa Digital Hub); `TITLE_*`, `TITLE_SCREEN`, `STEPS`,
`BLUR`, `TAPS`, `ZOOMS` (optional), `THUMB`. The comments in the example explain each field.
A step with no screen to show (e.g. a list of numbers): draw a 1080x2400 PNG card in the brand font and turn it into a
clip (`ffmpeg -loop 1 -i card.png -t 8 -r 30 -pix_fmt yuv420p rec_card.mp4`), then use it in `pieces`.

### 2. Align
`python3 scripts/align.py PROJECT` → `voice_all.wav` + `timings.json`. Read the output: the rough transcript per file
(every sentence really there?), `WARNING ... cut off`, MISSING or too fast → ask for the missing part with the exact
text from where it stops. Optional 4th `AUDIO` field trims a file before a cut-off sentence.

### 3. Steps, pieces, taps, zooms, blur (recording pixels, 1080x2400)
- Each step starts at its sentence (`part`); `pieces` = parts of the recording for that step; cut waiting (splash,
  loading, typing). Clips play at 0.5-3x to fit the speech; 0.5 s breathing room per step, more if >3x would be needed.
- Tap boxes: exact moment with `peek.py REC taps strip.jpg t1 t2 ...`; a box shows ~1.5 s before the tap until the tap.
- **Magnifier (user 20/12/26: "what we show is too small")**: the phone always shows the whole screen, never cropped or
  zoomed; the part being tapped (every `TAPS` box, from 0.5 s before the tap) appears 2-2.6x bigger in a kesari-edged
  panel beside it, with a thin line to the place. `ZOOMS = [(REC, from s, to s, box)]` does the same for a part that is
  talked about but not tapped (an amount, a list of proofs): give the box of just that part. `MAGNIFY = False` turns it
  off. Keep a zoom 2-5 s and at most one at a time.
- Blur: names, mobile numbers, Aadhaar, member IDs, balances, faces, a customer's document. Cut out incoming calls and
  the notification shade instead of blurring. The blur is drawn on the full-size recording, strong enough to stay
  unreadable in the magnifier: check a still where a blurred part is magnified.

### 4. Look, then render once
```
python3 scripts/render.py PROJECT timeline          # step times, speeds, subtitles, chapters
python3 scripts/render.py PROJECT stills 3 8 30 60  # frames at busy moments → out/still_*.jpg; Read them
python3 scripts/render.py PROJECT all FINAL.mp4     # whole video (~3-4 min of work for 2.5 min of video)
python3 scripts/check_sync.py PROJECT out/FINAL.mp4 # what is heard at each subtitle start
python3 scripts/thumbnail.py PROJECT                # out/thumbnail.jpg
```
Check the stills (blur covers, tap box on the button, magnifier shows the right part, line ends at it) before the full
render; check_sync must show each subtitle's words being heard. Fix, then send. Order in the video: silent app notice
(5 s) → logo, app name, its line and the channel while the greeting plays → title slide → step slides → optional
helpline call → outro (link pill, buttons popping on their words, "જય માતાજી").
Step slide (user 20/12/26: show the app big, nothing extra): left, a "સ્ટેપ N / M" pill and the 3 big lines, the
magnifier under them, the subtitle at the bottom; right, the app screen 450x1000 (almost the whole height). No logo
header, no step list, no bottom bar there: the bar (app logo + name, link, @krupadigitalhub) is only on the welcome and
the outro. A step with no tap or zoom shows the big lines in the middle of the left side. No music (the user adds it in
Instagram if wanted).

### 5. Deliver
Send the mp4 and the thumbnail (SendUserFile), then the text:
- **YouTube title** (≤100 chars): Gujarati question + app name + `| KruPa Digital Hub`.
- **Description**: 2-line summary; the app link (from `brands.py`); ✅ "શું જોઈશે?"; ⏱️ chapters
  (`render.py PROJECT chapters`, each ≥10 s, first 0:00); the app notice sentence; channel links (YouTube, Instagram,
  Facebook, WhatsApp - `CHANNEL` in `brands.py`; for જાણકાર also its own WhatsApp channel); `જય માતાજી 🙏`; 4-6 hashtags.
- **Tags**: Gujarati + Gujlish + English search words, app name, `krupadigitalhub`.
- **Pinned comment**: ask for problems in comments; never share OTP / Aadhaar / passwords in comments.
- **Instagram / Facebook caption** for the reel and a **WhatsApp channel** post (2-4 short lines + link).

## Short / reel (9:16): YouTube Shorts, Instagram Reel, WhatsApp status - one file
New ~50 s script (550-650 characters): hook question first (no greeting), one short sentence per key step,
`એપ ખોલવાની લિંક ડિસ્ક્રિપ્શનમાં છે... કૃપા ડિજિટલ હબ સબ્સ્ક્રાઇબ કરો... જય માતાજી...`. When the mp3 comes:
new folder, `templates/short_config_example.py` → `config.py` (`LONG` = the long video's folder, so recordings, blur
and taps are reused; or no `LONG` and its own `BLUR` / `TAPS`), `scripts/align.py SHORT`, then
`scripts/short.py SHORT info` → `stills ...` → `all` → `out/short.mp4`. Look: the app screen fills the whole height
(864x1920, no phone frame); the hook question in a navy card on top; on a step a small "સ્ટેપ N | label" pill over the
phone's status bar; the magnifier (same `TAPS` / `ZOOMS` / `MAGNIFY`) 1000x520 on the other side of the screen from the
tapped place; subtitles low (y 1580); logo, app line and link only on the outro. Subtitle chunks are set by hand in `CHUNKS`
with the spoken word index where each starts. Give a Shorts title with #shorts, a short description, and say to set
**Related video** (Studio → Content → Shorts → the Short → Related video) to the long video once it is public.

## Upload timing and settings
Ask for @krupadigitalhub's Studio Analytics → Audience → "When your viewers are on YouTube" (the other channel's
viewers peak 7-9 PM IST). Until then: long video ~5:15 PM, the reel another day ~6:30 PM, not two uploads on one day.
Settings: not made for kids, Gujarati, Education (Science & Technology for Doc Hub), automatic chapters, end screen
(Subscribe + best for viewer) over the outro, pinned comment, playlist per app.

## Video ideas (when the user asks what to make)
- **જાણકાર**: what the app is and how to install it (after the Play Store release); "તમારા માટે યોજના" search; a scheme's
  who / how much / proofs (verified cards first: ગંગા સ્વરૂપા, વૃદ્ધ પેન્શન, વ્હાલી દીકરી, કુંવરબાઈનું મામેરું, આયુષ્માન,
  સંકટ મોચન...); life events (birth, marriage, death in family) with the ☐ list; જાણકાર સાથી; helpline numbers and
  1930 cyber fraud; "ધ્યાન રાખો" scam warnings; add your service centre (blur numbers).
- **KruPa Digital Hub** (for VCE / Talati): fill a form and print it; services and proofs list; portals in one place;
  calculators; register; the proof slip for customers.
- **KruPa Doc Hub** (for shops): smart print from a bent photo; ID card front-back on one A4; passport photo sheet;
  phone-to-computer by QR; PDF join / split / rotate; photo + signature for portals.

## Other tools
- To hear what is said in a recording or call (not for sync): `pip install faster-whisper`, model `medium`,
  `compute_type='int8'`, `language='gu'`, `word_timestamps=True`, pass audio as a librosa array.
- An mp3 that runs into the next part's first word: trim with the 4th `AUDIO` field at the pause before it.
If the user says sound and subtitles don't match, re-check with `check_sync.py` and the align transcript; never
re-estimate times by hand.
