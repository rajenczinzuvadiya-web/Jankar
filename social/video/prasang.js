// પ્રસંગ રીલ (દા.ત. બાળકનો જન્મ): 1080x1920 canvas, ફોનમાં એપના સાચા screenshot (shots.mjs), drawFrame(t).
// window.SHOT = { info: shots.json, img: { 'event-0'…'event-6', 'list-0', 'home-0', '<page>-top', '<page>-tabs', 'splash-N': Image } }
// window.CONF = <id>.json. પગલાનું page: splash (એપ ખૂલે) | home | list (જીવનના પ્રસંગ) | event (પ્રસંગનું પેજ).
(function () {
  const W = 1080, H = 1920;
  const C = {
    navy: '#1e2f6b', royal: '#2f4fc4', kesari: '#d9771c', sun: '#ffc24a',
    light: '#e8ecf4', white: '#ffffff', ink: '#16203d', green: '#1b7a4b', greenB: '#23a160',
    phone: '#0f1838', page: '#e8ecf4',
  };
  const SAFE = { l: 80, r: 1000, t: 220, b: 1570 };
  const F = 'HV';
  const S = window.SHOT, CONF = window.CONF;
  const E = S.info.event, DPR = S.info.dpr, VW = S.info.vw;
  const PG = { event: E, list: S.info.list, home: S.info.home, doc: S.info.doc, scheme: S.info.scheme };
  // રંગ: [પાછળ, લખાણ, મહત્વનો શબ્દ]
  const BG = {
    navy: [C.navy, C.white, C.sun], royal: [C.royal, C.white, C.sun], white: [C.white, C.navy, C.kesari],
    light: [C.light, C.navy, C.green], kesari: [C.kesari, C.white, C.navy], green: [C.green, C.white, C.sun],
  };
  const PH = { cx: 540, top: 740, s: 1.8, vh: 860 };            // મોટો ફોન, નીચેથી બહાર
  const PH_CTA = { cx: 540, top: 700, s: 1.1, vh: 640 };          // છેલ્લા ભાગમાં આખો ફોન
  const ZW = 916;                                                 // મોટી લીટીની પહોળાઈ (80..1000)

  const clamp = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const eOut = p => 1 - Math.pow(1 - p, 3);
  const eBack = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const eInOut = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const font = (s, w) => (w || 700) + ' ' + s + 'px ' + F;
  function hex(h) { return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); }
  function mix(a, b, p) { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(lerp(v, y[i], p))).join(',') + ')'; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(ctx, s, x, y, size, color, align, w) {
    ctx.font = font(size, w); ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function rand(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // ---------- screenshot માં જગ્યા ----------
  function union(a, b) { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x: x, y: y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; }
  function target(name, state, page) {
    if (!name) return null;
    const p = name.split(':'), k = +p[1], P = PG[page] || E;
    if (p[0] === 'tab') return { tab: true, x: P.tabEvents.x, y: P.tabEvents.y, w: P.tabEvents.w, h: P.tabEvents.h };
    if (p[0] === 'tile') return S.info.home.tile;
    if (p[0] === 'card') return S.info.list.card;
    if (p[0] === 'title') { const u = union(P.h1, P.lead); return { x: u.x - 10, y: u.y - 8, w: u.w + 20, h: u.h + 16 }; }
    if (p[0] === 'prog') return (E.pages[state] && E.pages[state].progRect) || E.prog;
    // દસ્તાવેજ / યોજના: "કયા પુરાવા જોઈએ" મથાળું + પહેલા 4 પુરાવા (docs:N = N પુરાવા)
    if (p[0] === 'docs') { const n = Math.min(p[1] ? k : 4, P.docs.length); const u = union(P.docsHead, P.docs[n - 1]); return { x: P.docsCard.x, y: P.docsCard.y, w: P.docsCard.w, h: u.y + u.h - P.docsCard.y + 14 }; }
    const AL = { task: 'tasks', help: 'helps', fact: 'facts' };
    const v = P[AL[p[0]] || p[0]];
    const r = Array.isArray(v) ? v[k] : v;
    if (!r) throw new Error('focus? ' + name + ' (' + page + ')');
    return r;
  }
  const pageH = function (page) { return (PG[page] || E).pages[0].h; };

  // ---------- ભાગ ----------
  const SCENES = CONF.scenes.map(function (c, i) {
    const col = BG[c.bg] || BG.navy;
    const sc = { conf: c, bg: col[0], fg: col[1], key: col[2], say: c.say, ph: c.cta ? PH_CTA : PH };
    const light = c.bg === 'white' || c.bg === 'light';
    sc.tint = light ? mix(sc.bg, C.navy, .06) : mix(sc.bg, '#ffffff', .07);
    sc.tint2 = light ? mix(sc.bg, C.kesari, .10) : mix(sc.bg, '#000000', .10);
    const r = rand(97 + i * 31);
    sc.blobs = [0, 1, 2].map(function (k) {
      return { x: [120, 960, 300][k] + r() * 120, y: [380, 900, 1700][k] + r() * 160, r: 220 + r() * 160, ph: r() * 6, sp: .35 + r() * .3 };
    });
    sc.dots = Array.from({ length: 10 }, function () { return { x: 60 + r() * 960, y: r() * H, r: 6 + r() * 10, sp: 18 + r() * 30, ph: r() * 6 }; });
    let inK = false;
    sc.words = c.say.split(' ').map(function (w) {
      let k = inK;
      if (w.charAt(0) === '*') { w = w.slice(1); k = true; inK = true; }
      if (w.indexOf('*') >= 0) { w = w.replace('*', ''); k = true; inK = false; }
      return { w: w, k: k };
    });
    return sc;
  });
  // દરેક ભાગની શરૂઆતમાં કેટલા ☐ ✓ (આગળના ભાગનાં પગલાં પ્રમાણે)
  let st = 0;
  SCENES.forEach(function (sc) {
    sc.state0 = st;
    let page = sc.conf.page || 'event';
    sc.steps = sc.conf.steps.map(function (s) {
      page = s.page || page;
      const r = target(s.focus, s.tick !== undefined ? s.tick : st, page);
      const visH = (H - (sc.ph.top + 14)) / sc.ph.s;               // દેખાતો ભાગ (CSS px)
      const vis = Math.min(sc.ph.vh, visH);
      const maxV = pageH(page) - sc.ph.vh;
      const v = s.view === 'end' ? maxV : s.view !== undefined ? s.view : !r || r.tab ? 0 : clamp(r.y - Math.min(230, vis * 0.33), 0, maxV);
      const o = { page: page, frame: s.frame, focus: s.focus, rect: r, view: v, zoom: !!s.zoom, tapOnly: !!s.tap, tapXY: s.tapXY || [0.5, 0.5], from: st, tick: s.tick !== undefined ? s.tick : st };
      if (s.tick !== undefined) st = s.tick;
      return o;
    });
  });

  // સમયપત્રક: [{start, dur, vs, ve, phrases?}] (સેકન્ડ). vs/ve = અવાજ ક્યારે શરૂ/પૂરો.
  let TL = null;
  function setTimeline(tl) {
    TL = tl;
    SCENES.forEach(function (sc, i) {
      const s = tl[i];
      const groups = (s.phrases || [{ n: sc.words.length, vs: s.vs, ve: s.ve }]).filter(p => p.n > 0);
      let wi = 0;
      groups.forEach(function (p) {
        const ws = sc.words.slice(wi, wi + p.n); wi += p.n;
        const total = ws.reduce((a, w) => a + w.w.length + 2, 0);
        let cum = 0;
        ws.forEach(function (w) { w.at = p.vs - 0.1 + (cum / total) * (p.ve - p.vs) * 0.85; cum += w.w.length + 2; });
      });
      for (; wi < sc.words.length; wi++) sc.words[wi].at = s.ve;
      if (i === 0) sc.words.forEach(function (w) { w.at = -1; }); // પહેલા frame માં આખું લખાણ
      // પગલાં: અવાજના ટુકડા (steps) હોય તો એ પ્રમાણે, નહીં તો અવાજના સમયમાં સરખા ભાગે
      const n = sc.steps.length, a = s.vs - s.start, b = Math.max(s.ve - s.start, s.dur - 1.3);
      sc.steps.forEach(function (stp, k) {
        stp.t0 = s.steps && s.steps[k] !== undefined ? s.steps[k] - s.start : (k === 0 ? Math.max(0, a - 0.1) : a + k * (b - a) / n);
      });
    });
  }
  setTimeline(SCENES.map((s, i) => ({ start: i * 5, dur: 5, vs: i * 5 + 0.2, ve: i * 5 + 0.8 })));

  // ---------- મોટું લખાણ ----------
  function layoutHead(ctx, sc) {
    if (sc.lay) return sc.lay;
    const maxW = 900, maxLines = 3;
    for (let size = 108; size >= 60; size -= 4) {
      ctx.font = font(size); ctx.textAlign = 'left';
      const sp = ctx.measureText(' ').width * 1.15;
      const lines = [[]]; let lw = 0;
      sc.words.forEach(function (wd) {
        const m = ctx.measureText(wd.w);
        if (lines[lines.length - 1].length && lw + sp + m.width > maxW) { lines.push([]); lw = 0; }
        const L = lines[lines.length - 1];
        if (L.length) lw += sp;
        L.push({ src: wd, ww: m.width, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent, lb: m.actualBoundingBoxLeft, rb: m.actualBoundingBoxRight });
        lw += m.width;
      });
      if (lines.length <= maxLines) {
        lines.forEach(function (L) {
          const tw = L.reduce((a, w) => a + w.ww, 0) + sp * (L.length - 1);
          let x = W / 2 - tw / 2;
          L.forEach(function (w) { w.x = x; x += w.ww + sp; });
        });
        sc.lay = { size: size, lines: lines };
        return sc.lay;
      }
    }
    throw new Error('headline too long');
  }
  function drawHead(ctx, sc, t, boxes) {
    const L = layoutHead(ctx, sc);
    const top = 240, bot = sc.conf.cta ? 520 : sc.ph.top - 30;
    const lh = L.size * 1.36;
    const y0 = (top + bot) / 2 - (L.lines.length * lh) / 2;
    L.lines.forEach(function (line, li) {
      const base = y0 + li * lh + L.size * 1.0;
      const maxDesc = Math.max.apply(null, line.map(w => w.desc));
      line.forEach(function (w) {
        boxes.push({ kind: 'head', s: w.src.w, x: w.x - w.lb, y: base - w.asc, w: w.lb + w.rb, h: w.asc + w.desc, a: clamp((t - w.src.at) / 0.15) });
        const p = clamp((t - w.src.at) / 0.32);
        if (p <= 0) return;
        const cx = w.x + w.ww / 2, cy = base - L.size * 0.35;
        ctx.save();
        ctx.globalAlpha = clamp(p * 2.2);
        ctx.translate(cx, cy + (1 - eOut(p)) * 30);
        const s = lerp(.55, 1, eBack(p));
        ctx.scale(s, s);
        if (w.src.k) {
          const q = eOut(clamp((t - w.src.at - 0.18) / 0.4));
          ctx.fillStyle = sc.key;
          rr(ctx, -w.ww / 2 - 4, maxDesc + L.size * 0.35 + 8, (w.ww + 8) * q, 11, 5.5);
          ctx.fill();
        }
        text(ctx, w.src.w, 0, L.size * 0.35, L.size, w.src.k ? sc.key : sc.fg, 'center');
        ctx.restore();
      });
    });
  }
  function drawBg(ctx, sc, t) {
    ctx.fillStyle = sc.bg; ctx.fillRect(0, 0, W, H);
    sc.blobs.forEach(function (b, k) {
      ctx.fillStyle = k === 1 ? sc.tint2 : sc.tint;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(t * b.sp + b.ph) * 50, b.y + Math.cos(t * b.sp * .8 + b.ph) * 40, b.r, 0, 7);
      ctx.fill();
    });
    sc.dots.forEach(function (d) {
      const y = ((d.y - t * d.sp) % H + H) % H;
      ctx.fillStyle = sc.tint;
      ctx.beginPath(); ctx.arc(d.x + Math.sin(t + d.ph) * 14, y, d.r, 0, 7); ctx.fill();
    });
  }

  // ---------- ફોન + screenshot ----------
  function geo(ph, lift) {
    const sw = VW * ph.s, sh = ph.vh * ph.s, bz = 14;
    const sx = ph.cx - sw / 2, sy = ph.top + bz + (lift || 0);
    return { sx: sx, sy: sy, sw: sw, sh: sh, bz: bz, s: ph.s };
  }
  // પેજ (CSS px) → canvas
  function toScreen(g, view, r) { return { x: g.sx + r.x * g.s, y: g.sy + (r.y - view) * g.s, w: r.w * g.s, h: r.h * g.s }; }
  function pageImg(page, state) { return page === 'event' ? S.img['event-' + state] : S.img[page + '-0']; }
  // એક પેજ ફોનની સ્ક્રીનમાં (dx = બાજુમાં ખસેલું, નવું પેજ જમણેથી આવે): ઉપરની પટ્ટી + પેજ + નીચેનાં ટેબ, બધું સાચા screenshot
  function drawPage(ctx, g, pg, dx, alpha) {
    ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha; ctx.translate(dx || 0, 0);
    if (pg.page === 'splash') {
      const fr = S.info.splash.frames, i = Math.max(0, Math.min(fr.length - 1, pg.frame));
      const im = S.img[fr[i].replace('.png', '')];
      ctx.drawImage(im, 0, 0, im.width, im.width * g.sh / g.sw, g.sx, g.sy, g.sw, g.sh);
    } else {
      const P = PG[pg.page], srcH = g.sh / g.s * DPR;
      ctx.fillStyle = C.page; ctx.fillRect(g.sx, g.sy, g.sw, g.sh);
      const draw = function (im) { ctx.drawImage(im, 0, pg.view * DPR, VW * DPR, srcH, g.sx, g.sy, g.sw, g.sh); };
      draw(pageImg(pg.page, pg.prev));
      if (pg.prev !== pg.state) { ctx.save(); ctx.globalAlpha *= pg.mixP; draw(pageImg(pg.page, pg.state)); ctx.restore(); }
      ctx.drawImage(S.img[pg.page + '-top'], g.sx, g.sy, g.sw, P.top * g.s);
      ctx.drawImage(S.img[pg.page + '-tabs'], g.sx, g.sy + g.sh - P.tabs * g.s, g.sw, P.tabs * g.s);
    }
    ctx.restore();
  }
  function phoneBody(ctx, g, draw) {
    const pw = g.sw + g.bz * 2, phh = g.sh + g.bz * 2, px = g.sx - g.bz, py = g.sy - g.bz;
    ctx.fillStyle = 'rgba(8,14,40,.25)'; rr(ctx, px + 16, py + 24, pw, phh, 64); ctx.fill();
    ctx.fillStyle = C.phone; rr(ctx, px, py, pw, phh, 64); ctx.fill();
    ctx.save(); rr(ctx, g.sx, g.sy, g.sw, g.sh, 52); ctx.clip();
    ctx.fillStyle = C.page; ctx.fillRect(g.sx, g.sy, g.sw, g.sh);
    draw();
    ctx.restore();
  }
  function ring(ctx, r, a, pad) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = C.kesari; ctx.lineWidth = 7; ctx.shadowColor = 'rgba(217,119,28,.6)'; ctx.shadowBlur = 18;
    rr(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 22); ctx.stroke();
    ctx.restore();
  }
  function tap(ctx, x, y, q, scale) {
    // આંગળીનો ટચ: સફેદ ટપકું + ફેલાતું વર્તુળ
    if (q <= 0 || q >= 1) return;
    scale = scale || 1;
    ctx.save();
    ctx.globalAlpha = 0.9 * (1 - q);
    ctx.strokeStyle = C.kesari; ctx.lineWidth = 6 * scale;
    ctx.beginPath(); ctx.arc(x, y, (26 + q * 60) * scale, 0, 7); ctx.stroke();
    ctx.globalAlpha = q < 0.5 ? 0.7 : 0.7 * (1 - (q - 0.5) * 2);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.arc(x, y, 24 * scale, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(22,32,61,.35)'; ctx.lineWidth = 3 * scale; ctx.stroke();
    ctx.restore();
  }

  // ટચ: ☐ = લીટી વંચાય પછી (પગલાના ~અડધા સમયે); બીજા પેજ પર જવાનું = પેજ બદલાય તેની થોડી પહેલાં
  function tapTime(sc, s) {
    const k = sc.steps.indexOf(s), nx = sc.steps[k + 1];
    const end = nx ? nx.t0 - 0.4 : TL[SCENES.indexOf(sc)].dur - 0.3;
    if (s.tapOnly) return Math.max(s.t0 + (s.zoom ? 0.75 : 0.45), (nx ? nx.t0 : TL[SCENES.indexOf(sc)].dur) - 0.75);
    return s.t0 + Math.max(s.zoom ? 0.7 : 0.5, (end - s.t0) * 0.5);
  }
  // એક ભાગ, સમય lt (ભાગની શરૂઆતથી)
  function drawPhoneScene(ctx, sc, lt, boxes) {
    const steps = sc.steps, n = steps.length;
    // કયું પગલું ચાલુ
    let k = 0;
    for (let j = 0; j < n; j++) if (lt >= steps[j].t0 - 0.35) k = j;
    const cur = steps[k], prv = steps[k - 1];
    const newPage = prv && prv.page !== cur.page;
    // સ્ક્રોલ: પાછલા પગલાથી આ પગલા સુધી (એ જ પેજમાં)
    let view = cur.view;
    if (prv && !newPage) view = lerp(prv.view, cur.view, eInOut(clamp((lt - (cur.t0 - 0.35)) / clamp(Math.abs(cur.view - prv.view) / 700, 0.6, 1.5))));
    // ☐ ✓: દરેક પગલે ટચ (callout આવ્યા પછી), પછી નવો screenshot
    const tapAt = function (s) { return tapTime(sc, s); };
    let state = sc.state0, prev = sc.state0, mixP = 1;
    steps.forEach(function (s) {
      if (s.tick === s.from) return;
      const ta = tapAt(s) + 0.12;
      if (lt >= ta) { prev = s.from; state = s.tick; mixP = clamp((lt - ta) / 0.18); }
    });
    if (lt < (steps[0].tick !== steps[0].from ? tapAt(steps[0]) + 0.12 : 0)) { state = prev = sc.state0; }
    // ફોન: છેલ્લા ભાગમાં ઉપર આવે
    const lift = sc.conf.cta ? (1 - eOut(clamp(lt / 0.7))) * 500 : 0;
    const g = geo(sc.ph, lift + Math.sin(lt * 2.0) * 4);
    const splashFrame = function (s) { return s.frame !== undefined ? (s.frame < 0 ? 999 : s.frame) : Math.floor((lt - s.t0 + 0.1) * S.info.splash.fps); };
    const pgOf = function (s, v) { return { page: s.page, view: v, frame: splashFrame(s), state: state, prev: prev, mixP: mixP }; };
    phoneBody(ctx, g, function () {
      if (!newPage) return drawPage(ctx, g, pgOf(cur, view));
      // નવું પેજ: splash પછી ઝાંખું થઈ, બાકી જમણેથી ખસીને (એપ જેમ)
      const q = eInOut(clamp((lt - (cur.t0 - 0.35)) / 0.4));
      if (prv.page === 'splash') { drawPage(ctx, g, pgOf(cur, cur.view)); drawPage(ctx, g, pgOf(prv, prv.view), 0, 1 - q); }
      else { drawPage(ctx, g, pgOf(prv, prv.view), -q * g.sw * 0.3); drawPage(ctx, g, pgOf(cur, cur.view), (1 - q) * g.sw); }
    });
    if (!cur.rect) return;
    // પ્રકાશ: ફોકસ સિવાય થોડું ઝાંખું
    const fa = clamp((lt - cur.t0) / 0.3) * (cur.zoom ? 0.42 : 0.3);
    const P = PG[cur.page] || E;
    const fr = cur.rect.tab ? { x: g.sx + cur.rect.x * g.s, y: g.sy + g.sh - (P.tabs - cur.rect.y) * g.s, w: cur.rect.w * g.s, h: cur.rect.h * g.s }
      : toScreen(g, view, cur.focus === 'prog' ? target('prog', state, 'event') : cur.rect);
    if (fa > 0 && !sc.conf.cta) {
      ctx.save(); rr(ctx, g.sx, g.sy, g.sw, g.sh, 52); ctx.clip();
      ctx.fillStyle = 'rgba(10,16,40,' + fa.toFixed(3) + ')';
      ctx.beginPath(); ctx.rect(g.sx, g.sy, g.sw, g.sh); rr(ctx, fr.x - 6, fr.y - 6, fr.w + 12, fr.h + 12, 18); ctx.fill('evenodd');
      ctx.restore();
    }
    if (!sc.conf.cta || lt > 0.8) ring(ctx, fr, clamp((lt - cur.t0) / 0.25), 6);
    if (cur.tapOnly && !cur.zoom) tap(ctx, fr.x + fr.w * cur.tapXY[0], fr.y + fr.h * cur.tapXY[1], (lt - tapAt(cur)) / 0.6, 1);
    // ટચ (ફોનમાં)
    steps.forEach(function (s, j) {
      if (s.tick === s.from || j !== k) return;
      const tk = E.ticks[s.tick - 1];
      if (!tk) return;
      const tp = toScreen(g, view, tk);
      if (!s.zoom) tap(ctx, tp.x + tp.w / 2, tp.y + tp.h / 2, (lt - tapAt(s)) / 0.6, 1);
    });
    // મોટી લીટી (callout)
    if (cur.zoom) {
      const src = cur.rect;
      const zin = eBack(clamp((lt - cur.t0 - 0.12) / 0.42));
      const next = steps[k + 1];
      const zout = next ? clamp((lt - (next.t0 - 0.38)) / 0.25) : 0;
      const p = zin * (1 - eOut(zout));
      if (p > 0.001) {
        const sz = Math.min(ZW / src.w, 4.0, 760 / src.h);
        const cw = src.w * sz, ch = src.h * sz;
        const cy = clamp(fr.y + fr.h / 2, 760 + ch / 2, SAFE.b - 10 - ch / 2);
        const tx = 540 - cw / 2, ty = cy - ch / 2;
        const x = lerp(fr.x, tx, p), y = lerp(fr.y, ty, p), w = lerp(fr.w, cw, p), h = lerp(fr.h, ch, p);
        ctx.save();
        ctx.globalAlpha = clamp(p * 3);
        ctx.fillStyle = 'rgba(8,14,40,.30)'; rr(ctx, x + 10, y + 18, w, h, 26); ctx.fill();
        ctx.save(); rr(ctx, x, y, w, h, 26); ctx.clip();
        const crop = function (im) { ctx.drawImage(im, src.x * DPR, src.y * DPR, src.w * DPR, src.h * DPR, x, y, w, h); };
        ctx.fillStyle = C.white; ctx.fillRect(x, y, w, h);
        crop(pageImg(cur.page, prev));
        if (prev !== state) { ctx.globalAlpha = mixP; crop(pageImg(cur.page, state)); ctx.globalAlpha = 1; }
        ctx.restore();
        ctx.strokeStyle = C.kesari; ctx.lineWidth = 6; rr(ctx, x, y, w, h, 26); ctx.stroke();
        ctx.restore();
        if (p > 0.9) boxes.push({ kind: 'zoom', s: cur.focus, x: x, y: y, w: w, h: h, a: 1 });
        // ટચ (મોટી લીટીમાં)
        if (cur.tapOnly) tap(ctx, x + w * cur.tapXY[0], y + h * cur.tapXY[1], (lt - tapAt(cur)) / 0.6, 1.6);
        if (cur.tick !== cur.from) {
          const tk = E.ticks[cur.tick - 1];
          if (tk) tap(ctx, x + (tk.x + tk.w / 2 - src.x) * (w / src.w), y + (tk.y + tk.h / 2 - src.y) * (h / src.h), (lt - tapAt(cur)) / 0.6, 1.6);
        }
      }
    }
  }

  function drawCta(ctx, sc, lt, t, boxes, s) {
    const link = 'jankar.krupadigitalhub.in';
    const p = eBack(clamp((lt - 0.45) / 0.45));
    ctx.font = font(48);
    const tw = ctx.measureText(link).width, pw = tw + 90, ph = 96, py = 560;
    boxes.push({ kind: 'link', s: link, x: 540 - pw / 2, y: py, w: pw, h: ph, a: p > .5 ? 1 : 0 });
    if (p > 0) {
      ctx.save(); ctx.translate(540, py + ph / 2); ctx.scale(lerp(.6, 1, p), lerp(.6, 1, p)); ctx.globalAlpha = clamp(p * 2);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, -pw / 2 + 8, -ph / 2 + 10, pw, ph, 48); ctx.fill();
      ctx.fillStyle = C.white; rr(ctx, -pw / 2, -ph / 2, pw, ph, 48); ctx.fill();
      ctx.save(); rr(ctx, -pw / 2, -ph / 2, pw, ph, 48); ctx.clip();
      const sx = ((lt * 0.6) % 1.6) * (pw + 400) - pw / 2 - 200;
      ctx.fillStyle = 'rgba(255,194,74,.35)';
      ctx.beginPath(); ctx.moveTo(sx, -ph); ctx.lineTo(sx + 70, -ph); ctx.lineTo(sx - 30, ph); ctx.lineTo(sx - 100, ph); ctx.fill();
      ctx.restore();
      text(ctx, link, 0, 16, 48, C.navy, 'center');
      ctx.restore();
    }
    drawPhoneScene(ctx, sc, lt, boxes);
    const note = 'ફક્ત માહિતી · સરકારી એપ નથી';
    ctx.font = font(32, 600);
    const m = ctx.measureText(note);
    boxes.push({ kind: 'note', s: note, x: 540 - m.width / 2, y: 1520 - m.actualBoundingBoxAscent, w: m.width, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, a: 1 });
    text(ctx, note, 540, 1520, 32, 'rgba(255,255,255,.85)', 'center', 600);
  }

  function drawScene(ctx, i, t, boxes) {
    const sc = SCENES[i], s = TL[i], lt = t - s.start;
    drawBg(ctx, sc, t);
    if (sc.conf.cta) drawCta(ctx, sc, lt, t, boxes, s);
    else drawPhoneScene(ctx, sc, lt, boxes);
    drawHead(ctx, sc, t, boxes);
  }
  function sceneAt(t) {
    for (let i = TL.length - 1; i >= 0; i--) if (t >= TL[i].start) return i;
    return 0;
  }

  window.REEL = {
    W: W, H: H, SAFE: SAFE, SCENES: SCENES, setTimeline: setTimeline,
    // યુઝરને બતાવવાનો ફોટો: conf.still પગલું પૂરું દેખાય ત્યારે
    stillTime: function (i) {
      const sc = SCENES[i], s = TL[i], k = sc.conf.still || 0, stp = sc.steps[k], nx = sc.steps[k + 1];
      // ✓ વાળું પગલું: stillTick હોય તો ટચ પછી, નહીં તો ટચ પહેલાં (લીટી ચોખ્ખી વંચાય)
      let lt = stp.t0 + (stp.page === 'splash' ? 2.0 : 0.9);
      if (stp.tick !== stp.from || stp.tapOnly) lt = sc.conf.stillTick ? tapTime(sc, stp) + 0.32 : tapTime(sc, stp) - 0.1;
      if (nx) lt = Math.min(lt, nx.t0 - 0.45);
      return s.start + Math.min(lt, s.dur - 0.05);
    },
    drawFrame: function (t) {
      const ctx = document.getElementById('c').getContext('2d');
      const i = sceneAt(t), s = TL[i];
      const boxes = [];
      const tr = 0.4, q = (t - s.start) / tr;
      if (i > 0 && q < 1) {
        drawScene(ctx, i - 1, s.start - 0.001, []);
        ctx.save();
        ctx.beginPath(); ctx.arc(540, 1250, eInOut(clamp(q)) * 2300, 0, 7); ctx.clip();
        drawScene(ctx, i, t, boxes);
        ctx.restore();
      } else {
        drawScene(ctx, i, t, boxes);
      }
      return { scene: i, boxes: boxes };
    },
  };
})();
