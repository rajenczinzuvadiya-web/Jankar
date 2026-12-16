# જાણકાર રીલ / વિડિઓ (1080 × 1920, 30 fps)

પહેલો ટેસ્ટ: "જાણકાર એપ" રીલ (16/12/26). યુઝર: દેખાવ, લખાણ, અવાજ બરાબર; **મ્યુઝિક ન ગમ્યું, ફોનમાં દોરેલાં દૃશ્ય એપમાં નથી**.

## આગલા વિડિઓ માટે (યુઝરે નક્કી કર્યું)
1. પહેલાં દરેક ભાગનો ફોટો (એપના **સાચા** screenshot, `store/` કે Playwright થી) → યુઝર હા કહે.
2. પછી એ ફોટા પ્રમાણે બોલવાની સ્ક્રિપ્ટ (અંગ્રેજી શબ્દ ગુજરાતી લિપિમાં, **એક જ લાઇન**, ભાગ વચ્ચે `...`).
3. યુઝર ઇલેવન લેબ્સ (Eleven v3 / v4) માંથી **આખી** એક MP3 આપે.
4. મ્યુઝિક વગર વિડિઓ (યુઝર ઇન્સ્ટાગ્રામમાંથી ઉમેરે): પ્રસંગ રીલ માટે `build_voice.py` (`build_audio.py` = ફક્ત જૂનો ટેસ્ટ, music સાથે).

## પ્રસંગ રીલ (એપના સાચા screenshot) — "બાળકનો જન્મ" અને "જીવનના પ્રસંગ" સમજાવતો (16/12/26)
`jivan-na-prasang.json` માં `"shots": "balak-no-janm"` = એ જ screenshot; વધારાનાં page `doc` (પહેલું કામ) અને `scheme` (પહેલી સહાય).
1. `node shots.mjs balak-no-janm` → `out/shots/<id>/`: એપ ખૂલે (splash, 1/12 સે.), હોમ, જીવનના પ્રસંગ, પ્રસંગનું પેજ (☐ 0…6 ✓), ઉપરની પટ્ટી / ટેબ અલગ + દરેક કામ / સહાય / બટનની જગ્યા (`shots.json`).
   network જોઈએ: ફોટા Digital Hub ના supabase પર → ચેટનું environment **"KruPa Jankar"** (ત્યાં supabase + Digital Hub ખુલ્લાં). ફોટો ન ખૂલે તો FAIL.
2. `<id>.json` — દરેક ભાગ: મોટું લખાણ (`say`) + ફોનમાં પગલાં (`page`, `focus`, `zoom`, `tap`, `tick`); વિગત ફાઇલની `note` માં. લખાણ ફક્ત એ પ્રસંગ અને એપનાં નામ / બટનમાંથી.
3. `REEL=<id> node stills.mjs [out/<id>/timeline.json]` → `stills/<id>/` (દરેક ભાગ + `all-scenes.png`, PASS / FAIL). `prasang.js` = canvas (ફોન, પેજ બદલાય, ટચ, મોટી લીટી).
4. સ્ક્રિપ્ટ (`<id>.txt`) ઇલેવન લેબ્સમાં **એક જ લાઇનમાં** (યુઝર: Enter / ખાલી લીટી ત્યાં ચાલતી નથી), ભાગ વચ્ચે `...` = વિરામ. આંકડા શબ્દમાં (એકવીસ), ☐ = "ખાના".
5. `python3 build_voice.py <id> voice.mp3` → `out/<id>/timeline.json`, `mix.wav` (**મ્યુઝિક વગર**). `<id>.json` ના દરેક ભાગમાં `voice` (ટુકડા, શબ્દ, પગલાંનો સમય) — ટુકડાની સંખ્યા ન મળે તો FAIL.
6. `REEL=<id> node stills.mjs out/<id>/timeline.json` (PASS) → `REEL=<id> node render.mjs` → `out/<id>/final.mp4`.
7. Play Store પર એપ આવે ત્યારે: ફક્ત છેલ્લા ભાગની લિંક બદલી ફરી render (અવાજ એ જ ચાલે).

## ફાઇલો
- `reel.js` — canvas પર દરેક ભાગ (`SCENES`: રંગ, લખાણ, `*મહત્વનો શબ્દ*`, ચિત્ર), `drawFrame(t)`.
- `lib.mjs` — Playwright પેજ + Hind Vadodara + લોગો.
- `build_audio.py voice.mp3` — વિરામ (silencedetect) થી વાક્ય કાપી ભાગ પર ગોઠવે → `out/timeline.json`, `out/mix.wav`. `GROUPS` / `WORDS` દરેક અવાજ પ્રમાણે બદલવા.
- `node stills.mjs [out/timeline.json]` — દરેક ભાગનો ફોટો + PASS / FAIL (લખાણ 80 px અંદર, ઉપર 220 / નીચે 350 ખાલી, પહેલા frame માં લખાણ).
- `node render.mjs` — `out/final.mp4` (H.264 + AAC). અવાજ: stereo → હળવું compression → loudnorm I -14, TP -2 (AAC પછી ≈ -1.7).
- `out/`, `stills/` git માં નથી.
