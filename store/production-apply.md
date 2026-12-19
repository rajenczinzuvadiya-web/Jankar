# Production માટે અરજી (19/12/26)

> **19/12/26 રાત્રે 8:59: Google એ ના પાડી ("More testing required").** નવી રીત: `store/retest-plan.md` (14 દિવસ, ફરી અરજી 03/01/27).
> નીચેના જવાબ જૂના છે, ફરી વાપરશો નહીં. 02/01/27 એ Claude `store/feedback-log.md` પરથી નવા જવાબ લખશે.

Closed testing પૂરું ✓ (12+ ટેસ્ટર × 14 દિવસ). હવે Dashboard → "Apply for production".
ફોર્મ અંગ્રેજીમાં છે, એટલે જવાબ પણ અંગ્રેજીમાં. દરેક ખાનામાં વધુમાં વધુ 300 અક્ષર (યુઝરના screenshot થી ખાતરી); દરેક જવાબ તેની અંદર છે.
કોઈ વાત તમારા ટેસ્ટ કરતાં અલગ હોય તો Claude ને કહો, જવાબ બદલી આપશે.

## ક્લિક-બાય-ક્લિક
1. Dashboard → વાદળી બટન "Apply for production".
2. દરેક સવાલ નીચે જે જવાબ લખ્યો છે તે કોપી કરી ખાનામાં પેસ્ટ કરો (GitHub પર ખાનાની જમણી બાજુ કોપીનું બટન).
3. છેલ્લે "Submit" (કે "Apply"). Google ના જવાબમાં સામાન્ય રીતે 7 દિવસ સુધી લાગે, ઈમેલ આવશે.

## ભાગ 1: About your closed test

**How did you recruit users for your closed test?** (પહેલો સવાલ)
```
We asked friends, family and local contacts on WhatsApp; no paid testing provider. We sent the opt-in link with simple steps in Gujarati and helped them install. 19 testers joined; 12 had opted in by day 2.
```

**How easy was it to recruit testers for your app?** → પસંદ કરો: **Easy**

**Describe the engagement you received from testers during your closed test**
```
19 testers used Jankar on their own phones for 14 days and tried the main features: scheme search, certificate proof lists, life-event checklists, emergency numbers, centres and Jankar Sathi chat. Usage matched real users: short visits to look up one scheme or document when needed.
```

**Provide a summary of the feedback that you received from testers. Include how you collected the feedback.**
```
Collected on WhatsApp (messages, screenshots, videos), the in-app suggestion button and our error log. Main points: a browser bar at the top, a square logo on the start screen, blank screen on older phones, emergency numbers hard to use, search results hidden lower on the page.
```

## ભાગ 2: About your app or game

**Who is the intended audience of your app or game?**
```
Adults (18+) in Gujarat who read Gujarati, especially rural families, elderly people, farmers, women and students who find government websites hard to use. Also local service-centre operators who help people fill forms.
```

**Describe how your app or game provides value to users**
```
Free, in simple Gujarati, no login. For each scheme and certificate it shows who can apply, the benefit, which proofs to keep and the official link. Also life-event checklists, emergency numbers, nearby centres and fraud alerts. Information only, not a government app.
```

**How many installs do you expect your app or game to have in its first year?** → પસંદ કરો: **10K – 100K**

## ભાગ 3: Your production readiness

**What changes did you make to your app or game based on what you learned during your closed test?**
```
10+ updates during the test: removed the browser bar (app link fixed), round logo on the start screen, fixed blank screen on old Android/Chrome with an update message, emergency numbers with details and a call button, search results right under the box, Gujarati-only centre form, shorter menu.
```

**How did you decide that your app or game is ready for production?**
```
All problems testers reported are fixed and checked on real phones. Every update passes our checks on small and large screens with no errors, and the app works offline. Store listing, privacy policy and data safety are complete and match the app.
```

## મંજૂરી આવે પછી (ઈમેલ "production access")
1. ડાબી બાજુ "Test and release" → "Production" → "Countries / regions" ટૅબ → "Add countries / regions" → India ✓ → "Save".
2. "Create new release" → "Add from library" → Closed testing વાળું `.aab` (સૌથી મોટો Version code) પસંદ → "Add to release".
3. Release notes: `જાણકાર હવે બધા માટે: યોજના, સહાય, દાખલા સરળ ગુજરાતીમાં.` → "Next" → "Save" → "Send for review" / "Start rollout to Production".
4. Google ની ચકાસણી 2 થી 7 દિવસ. એપ Play Store પર દેખાય એટલે Claude ને કહો "Play Store લાઇવ" (ઇન્સ્ટોલ પટ્ટી, રીલની લિંક, નવાં 3 કાર્ડ).
5. અરજી નામંજૂર થાય તો ઈમેલનો screenshot Claude ને મોકલો: જવાબ સુધારી ફરી અરજી થાય છે.
