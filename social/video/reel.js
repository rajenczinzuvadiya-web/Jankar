// જાણકાર રીલ: 1080x1920 canvas, drawFrame(t) = એ સમયનો એક frame.
(function () {
  const W = 1080, H = 1920;
  const C = {
    navy: '#1e2f6b', royal: '#2f4fc4', kesari: '#d9771c', sun: '#ffc24a',
    light: '#e8ecf4', white: '#ffffff', ink: '#16203d', green: '#1b7a4b', greenB: '#23a160',
    red: '#d64532', redSoft: '#fbe6e2', muted: '#6b7591', line: '#dfe4ef', phone: '#0f1838',
  };
  const SAFE = { l: 80, r: 1000, t: 220, b: 1570 };
  const F = 'HV';
  const ICON = {
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
    calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  };
  const P2D = {};
  Object.keys(ICON).forEach(function (k) { P2D[k] = new Path2D(ICON[k]); });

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
  function icon(ctx, name, cx, cy, size, color, lw) {
    ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(P2D[name]); ctx.restore();
  }
  function tick(ctx, cx, cy, s, color, lw) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * .45, cy + s * .02); ctx.lineTo(cx - s * .12, cy + s * .33); ctx.lineTo(cx + s * .48, cy - s * .32); ctx.stroke(); ctx.restore();
  }
  function cross(ctx, cx, cy, s, color, lw) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * .32, cy - s * .32); ctx.lineTo(cx + s * .32, cy + s * .32);
    ctx.moveTo(cx + s * .32, cy - s * .32); ctx.lineTo(cx - s * .32, cy + s * .32); ctx.stroke(); ctx.restore();
  }
  function rand(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // ---------- દૃશ્યો ----------
  const SCENES = [
    { bg: C.navy, fg: C.white, key: C.sun, say: 'ફોર્મ ભરવા ગયા, ને *પુરાવો* ખૂટ્યો?', art: artMissing },
    { bg: C.royal, fg: C.white, key: C.sun, say: 'હવે ધક્કા નહીં. *જાણકાર* એપ ખોલો.', art: artOpen },
    { bg: C.white, fg: C.navy, key: C.kesari, say: 'તમે કોણ છો એ કહો, તમારી *યોજના* તરત દેખાશે.', art: artWho },
    { bg: C.light, fg: C.navy, key: C.green, say: 'કયા પુરાવા, અરજી ક્યાં — બધું *સરળ ગુજરાતીમાં*.', art: artProof },
    { bg: C.kesari, fg: C.white, key: C.navy, say: 'છેલ્લી તારીખ નજીક આવે, તો ફોનમાં *યાદ* આવશે.', art: artRemind },
    { bg: C.navy, fg: C.white, key: C.sun, say: 'જાણકાર એપ, *બિલકુલ મફત*.', art: artCta, head: [250, 560] },
  ];
  SCENES.forEach(function (sc, i) {
    sc.tint = i === 2 || i === 3 ? mix(sc.bg, C.navy, .06) : mix(sc.bg, '#ffffff', .07);
    sc.tint2 = i === 2 || i === 3 ? mix(sc.bg, C.kesari, .10) : mix(sc.bg, '#000000', .10);
    const r = rand(97 + i * 31);
    sc.blobs = [0, 1, 2].map(function (k) {
      return { x: [120, 960, 300][k] + r() * 120, y: [380, 900, 1700][k] + r() * 160, r: 220 + r() * 160, ph: r() * 6, sp: .35 + r() * .3 };
    });
    sc.dots = Array.from({ length: 10 }, function () { return { x: 60 + r() * 960, y: r() * H, r: 6 + r() * 10, sp: 18 + r() * 30, ph: r() * 6 }; });
    // શબ્દો
    let inK = false;
    sc.words = sc.say.split(' ').map(function (w) {
      let k = inK;
      if (w.charAt(0) === '*') { w = w.slice(1); k = true; inK = true; }
      if (w.indexOf('*') >= 0) { w = w.replace('*', ''); k = true; inK = false; }
      return { w: w, k: k };
    });
  });

  // સમયપત્રક: [{start, dur, vs, ve}] (સેકન્ડ). vs/ve = અવાજ ક્યારે શરૂ/પૂરો.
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
        ws.forEach(function (w) {
          w.at = p.vs - 0.1 + (cum / total) * (p.ve - p.vs) * 0.85;
          cum += w.w.length + 2;
        });
      });
      for (; wi < sc.words.length; wi++) sc.words[wi].at = s.ve; // વધારાના શબ્દ (ન હોવા જોઈએ)
      if (i === 0) sc.words[0].at = -1; // પહેલા frame માં જ લખાણ
    });
  }
  setTimeline(SCENES.map((s, i) => ({ start: i * 5, dur: 5, vs: i * 5 + 0.2, ve: i * 5 + 3.2 })));

  function layoutHead(ctx, sc) {
    if (sc.lay) return sc.lay;
    const maxW = 900, maxLines = 3;
    for (let size = 112; size >= 64; size -= 4) {
      ctx.font = font(size); ctx.textAlign = 'left';
      const sp = ctx.measureText(' ').width * 1.15;
      const lines = [[]]; let lw = 0;
      sc.words.forEach(function (wd) {
        const m = ctx.measureText(wd.w);
        const ww = m.width;
        if (lines[lines.length - 1].length && lw + sp + ww > maxW) { lines.push([]); lw = 0; }
        const L = lines[lines.length - 1];
        if (L.length) lw += sp;
        L.push({ src: wd, ww: ww, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent, lb: m.actualBoundingBoxLeft, rb: m.actualBoundingBoxRight });
        lw += ww;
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
    const top = sc.head ? sc.head[0] : 250, bot = sc.head ? sc.head[1] : 800;
    const lh = L.size * 1.42;
    const y0 = (top + bot) / 2 - (L.lines.length * lh) / 2;
    L.lines.forEach(function (line, li) {
      const base = y0 + li * lh + L.size * 1.02;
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
          rr(ctx, -w.ww / 2 - 4, maxDesc + L.size * 0.35 + 10, (w.ww + 8) * q, 12, 6);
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

  // ---------- ફોન (દરેક દૃશ્યમાં) ----------
  function phone(ctx, cx, cy, w, h, rot, sc, screen) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.scale(sc || 1, sc || 1);
    ctx.fillStyle = 'rgba(8,14,40,.22)'; rr(ctx, -w / 2 + 16, -h / 2 + 22, w, h, 58); ctx.fill();
    ctx.fillStyle = C.phone; rr(ctx, -w / 2, -h / 2, w, h, 58); ctx.fill();
    const sx = -w / 2 + 14, sy = -h / 2 + 14, sw = w - 28, sh = h - 28;
    ctx.save(); rr(ctx, sx, sy, sw, sh, 46); ctx.clip();
    ctx.fillStyle = '#f5f7fb'; ctx.fillRect(sx, sy, sw, sh);
    screen(ctx, sx, sy, sw, sh);
    ctx.restore();
    ctx.fillStyle = C.phone; rr(ctx, -46, -h / 2 + 22, 92, 22, 11); ctx.fill();
    ctx.restore();
  }
  function logo(ctx, cx, cy, d) {
    if (window.LOGO) ctx.drawImage(window.LOGO, cx - d / 2, cy - d / 2, d, d);
  }
  function header(ctx, sx, sy, sw) {
    ctx.fillStyle = C.navy; ctx.fillRect(sx, sy, sw, 118);
    logo(ctx, sx + 56, sy + 76, 56);
    text(ctx, 'જાણકાર', sx + 96, sy + 90, 34, C.white);
  }
  function row(ctx, x, y, w, h, label, state, p) {
    // state: 'ok' | 'miss' | 'box'
    ctx.fillStyle = state === 'miss' ? C.redSoft : C.white;
    rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = state === 'miss' ? '#f0b3a8' : C.line; ctx.lineWidth = 2; ctx.stroke();
    const cx = x + 42, cy = y + h / 2;
    if (state === 'box') {
      ctx.strokeStyle = '#b9c2d8'; ctx.lineWidth = 3; rr(ctx, cx - 20, cy - 20, 40, 40, 10); ctx.stroke();
      if (p > 0) {
        const s = eBack(clamp(p));
        ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
        ctx.fillStyle = C.greenB; rr(ctx, -21, -21, 42, 42, 10); ctx.fill();
        tick(ctx, 0, 0, 26, C.white, 5); ctx.restore();
      }
    } else {
      ctx.fillStyle = state === 'ok' ? C.greenB : C.red;
      ctx.beginPath(); ctx.arc(cx, cy, 21, 0, 7); ctx.fill();
      if (state === 'ok') tick(ctx, cx, cy, 24, C.white, 5); else cross(ctx, cx, cy, 24, C.white, 5);
    }
    text(ctx, label, x + 78, y + h / 2 + 11, 28, state === 'miss' ? '#9b2f20' : C.ink);
  }
  function paper(ctx, x, y, rot, mark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, -70, -86, 150, 186, 14); ctx.fill();
    ctx.fillStyle = C.white; rr(ctx, -78, -96, 150, 186, 14); ctx.fill();
    ctx.fillStyle = '#d3d9e8';
    [0, 1, 2, 3, 4].forEach(function (k) { rr(ctx, -56, -62 + k * 30, k === 0 ? 70 : 106 - (k % 2) * 30, 12, 6); ctx.fill(); });
    if (mark) { text(ctx, '?', -3, 70, 150, C.red, 'center'); }
    ctx.restore();
  }
  function sparkle(ctx, x, y, s, rot, color, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const r = k % 2 ? s * .32 : s; const an = k * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function bubble(ctx, x, y, r, fill, draw) {
    ctx.fillStyle = 'rgba(8,14,40,.16)'; ctx.beginPath(); ctx.arc(x + 8, y + 10, r, 0, 7); ctx.fill();
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    draw();
  }
  function card(ctx, x, y, w, h, tile, title, bar) {
    ctx.fillStyle = C.white; rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = tile; rr(ctx, x + 14, y + (h - 52) / 2, 52, 52, 14); ctx.fill();
    icon(ctx, 'star', x + 40, y + h / 2, 28, C.white, 2.4);
    text(ctx, title, x + 80, y + h / 2 - 2, 24, C.ink);
    ctx.fillStyle = '#e1e6f0'; rr(ctx, x + 80, y + h / 2 + 12, bar, 10, 5); ctx.fill();
    ctx.strokeStyle = '#9aa4bf'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + w - 30, y + h / 2 - 10); ctx.lineTo(x + w - 20, y + h / 2); ctx.lineTo(x + w - 30, y + h / 2 + 10); ctx.stroke();
  }

  const PH = { cx: 540, cy: 1220, w: 380, h: 680 };
  function bob(lt) { return Math.sin(lt * 2.2) * 9; }

  // 1: પુરાવો ખૂટ્યો
  function artMissing(ctx, lt, t) {
    paper(ctx, 200 + Math.sin(lt * 1.6) * 10, 1060 + Math.sin(lt * 2.1) * 18, -0.18 + Math.sin(lt * 1.3) * 0.08, false);
    paper(ctx, 170, 1390 + Math.sin(lt * 1.8 + 1) * 14, 0.14 + Math.sin(lt * 1.1) * 0.07, false);
    paper(ctx, 885 + Math.sin(lt * 1.4) * 12, 1120 + Math.sin(lt * 2.4) * 22, 0.16 + Math.sin(lt * 1.7) * 0.1, true);
    phone(ctx, PH.cx, PH.cy + bob(lt), PH.w, PH.h, Math.sin(lt * 1.2) * 0.02, 1, function (c, sx, sy, sw) {
      header(c, sx, sy, sw);
      text(c, 'જરૂરી પુરાવા', sx + 26, sy + 176, 30, C.ink);
      const rows = [['આધાર કાર્ડ', 'ok'], ['રેશનકાર્ડ', 'ok'], ['આવકનો દાખલો', 'miss'], ['બેંક પાસબુક', 'ok']];
      rows.forEach(function (r, k) {
        const amp = r[1] === 'miss' ? Math.pow(Math.max(0, Math.sin(lt * 2.6)), 2) * 9 : 0;
        row(c, sx + 18 + Math.sin(lt * 42) * amp, sy + 204 + k * 98, sw - 36, 82, r[0], r[1]);
      });
    });
  }
  // 2: એપ ખોલો
  function splash(c, sx, sy, sw, sh, lt) {
    c.fillStyle = C.navy; c.fillRect(sx, sy, sw, sh);
    const cx = sx + sw / 2, cy = sy + sh * 0.4;
    for (let k = 0; k < 2; k++) {
      const ph = (lt * 0.7 + k * 0.5) % 1;
      c.strokeStyle = 'rgba(255,255,255,' + (0.45 * (1 - ph)).toFixed(3) + ')'; c.lineWidth = 4;
      c.beginPath(); c.arc(cx, cy, 105 + ph * 150, 0, 7); c.stroke();
    }
    logo(c, cx, cy, 200 * (1 + Math.sin(lt * 3) * 0.035));
    text(c, 'જાણકાર', cx, cy + 180, 56, C.white, 'center');
    text(c, 'યોજના · સહાય · દાખલા', cx, cy + 232, 26, '#c9d3f5', 'center', 600);
  }
  function artOpen(ctx, lt) {
    const p = eBack(clamp(lt / 0.75));
    [[190, 1000, 34, 0], [900, 960, 26, 1.3], [160, 1450, 24, 2.2], [910, 1420, 36, 3.1]].forEach(function (s) {
      sparkle(ctx, s[0], s[1] + Math.sin(lt * 2 + s[3]) * 14, s[2] * (0.75 + 0.25 * Math.sin(lt * 4 + s[3])), lt * 0.8 + s[3], C.sun, 1);
    });
    phone(ctx, PH.cx, PH.cy + (1 - p) * 760 + bob(lt), PH.w, PH.h, (1 - p) * 0.15, lerp(.85, 1, p), function (c, sx, sy, sw, sh) {
      splash(c, sx, sy, sw, sh, lt);
    });
  }
  // 3: તમે કોણ છો
  function artWho(ctx, lt) {
    [[195, 1010, 'user', C.kesari, 0], [890, 1060, 'users', C.green, 1.4], [905, 1430, 'search', C.navy, 2.6]].forEach(function (b) {
      const y = b[1] + Math.sin(lt * 2 + b[4]) * 16;
      bubble(ctx, b[0], y, 62, b[3], function () { icon(ctx, b[2], b[0], y, 58, C.white, 2.2); });
    });
    phone(ctx, PH.cx, PH.cy + bob(lt), PH.w, PH.h, 0, 1, function (c, sx, sy, sw) {
      header(c, sx, sy, sw);
      text(c, 'તમે કોણ છો?', sx + 26, sy + 172, 30, C.ink);
      const chips = ['ખેડૂત', 'વિદ્યાર્થી', 'મહિલા', 'વડીલ'];
      const cw = (sw - 52) / 2;
      chips.forEach(function (ch, k) {
        const x = sx + 18 + (k % 2) * (cw + 16), y = sy + 194 + Math.floor(k / 2) * 72;
        const on = k === 0 && lt > 0.9;
        c.fillStyle = on ? C.navy : C.white; rr(c, x, y, cw, 58, 29); c.fill();
        c.strokeStyle = on ? C.navy : C.line; c.lineWidth = 2; c.stroke();
        text(c, ch, x + cw / 2, y + 39, 26, on ? C.white : C.ink, 'center');
        if (k === 0 && lt > 0.9 && lt < 1.6) {
          const q = (lt - 0.9) / 0.7;
          c.fillStyle = 'rgba(255,194,74,' + (0.5 * (1 - q)).toFixed(3) + ')';
          c.beginPath(); c.arc(x + cw / 2, y + 29, 20 + q * 120, 0, 7); c.fill();
        }
      });
      const cards = [[C.kesari, 'કિસાન ક્રેડિટ કાર્ડ', 150], [C.green, 'પાક નુકસાન સહાય', 120], [C.royal, 'સોલર પંપ સહાય', 170]];
      cards.forEach(function (cd, j) {
        const q = eOut(clamp((lt - 1.3 - j * 0.28) / 0.45));
        if (q <= 0) return;
        c.save(); c.globalAlpha = q;
        card(c, sx + 18 + (1 - q) * sw, sy + 352 + j * 94, sw - 36, 80, cd[0], cd[1], cd[2]);
        c.restore();
      });
    });
  }
  // 4: પુરાવા + સરળ ગુજરાતી
  function artProof(ctx, lt) {
    [[190, 1000, 'ક', 0], [895, 1030, 'ખ', 1.1], [175, 1430, 'ગ', 2.1], [900, 1400, 'અ', 3.3]].forEach(function (b) {
      const y = b[1] + Math.sin(lt * 2.1 + b[3]) * 16;
      ctx.save(); ctx.translate(b[0], y); ctx.rotate(Math.sin(lt * 1.5 + b[3]) * 0.12);
      bubble(ctx, 0, 0, 60, C.royal, function () { text(ctx, b[2], 0, 22, 64, C.white, 'center'); });
      ctx.restore();
    });
    phone(ctx, PH.cx, PH.cy + bob(lt), PH.w, PH.h, 0, 1, function (c, sx, sy, sw) {
      header(c, sx, sy, sw);
      text(c, 'કયા પુરાવા જોઈએ?', sx + 26, sy + 172, 30, C.ink);
      ['આધાર કાર્ડ', 'રેશનકાર્ડ', 'આવકનો દાખલો', 'બેંક પાસબુક'].forEach(function (l, k) {
        row(c, sx + 18, sy + 196 + k * 90, sw - 36, 76, l, 'box', (lt - 0.6 - k * 0.45) / 0.35);
      });
      const q = eBack(clamp((lt - 2.4) / 0.4));
      if (q > 0) {
        c.save(); c.translate(sx + sw / 2, sy + 590); c.scale(q, q);
        c.fillStyle = C.kesari; rr(c, -(sw - 36) / 2, -34, sw - 36, 68, 34); c.fill();
        text(c, 'અરજી ક્યાં કરવી', -12, 10, 27, C.white, 'center');
        c.strokeStyle = C.white; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(118, -10); c.lineTo(128, 0); c.lineTo(118, 10); c.stroke();
        c.restore();
      }
    });
  }
  // 5: છેલ્લી તારીખની યાદ
  function artRemind(ctx, lt) {
    ctx.save(); ctx.translate(195, 1010 + Math.sin(lt * 2) * 10);
    ctx.rotate(Math.sin(lt * 7) * 0.28 * (0.6 + 0.4 * Math.sin(lt * 1.3)));
    icon(ctx, 'bell', 0, 0, 150, C.white, 2.2); ctx.restore();
    ctx.save(); ctx.translate(890, 1400 + Math.sin(lt * 2.3 + 1) * 12); ctx.rotate(0.12);
    bubble(ctx, 0, 0, 70, C.white, function () { icon(ctx, 'calendar', 0, 0, 70, C.kesari, 2.4); });
    ctx.restore();
    phone(ctx, PH.cx, PH.cy + bob(lt), PH.w, PH.h, 0, 1, function (c, sx, sy, sw) {
      header(c, sx, sy, sw);
      text(c, 'સેવ કરેલી યોજના', sx + 26, sy + 172, 30, C.ink);
      card(c, sx + 18, sy + 196, sw - 36, 80, C.kesari, 'વ્હાલી દીકરી યોજના', 150);
      card(c, sx + 18, sy + 290, sw - 36, 80, C.green, 'પાક નુકસાન સહાય', 120);
      card(c, sx + 18, sy + 384, sw - 36, 80, C.royal, 'કિસાન ક્રેડિટ કાર્ડ', 170);
      const q = eBack(clamp((lt - 0.5) / 0.5));
      const ny = lerp(sy - 150, sy + 14, q);
      c.fillStyle = 'rgba(8,14,40,.2)'; rr(c, sx + 18, ny + 8, sw - 36, 100, 22); c.fill();
      c.fillStyle = C.white; rr(c, sx + 14, ny, sw - 28, 100, 22); c.fill();
      c.fillStyle = C.kesari; c.beginPath(); c.arc(sx + 64, ny + 50, 30, 0, 7); c.fill();
      c.save(); c.translate(sx + 64, ny + 50); c.rotate(Math.sin(lt * 9) * 0.25 * clamp(lt - 0.8));
      icon(c, 'bell', 0, 0, 34, C.white, 2.4); c.restore();
      text(c, 'છેલ્લી તારીખ નજીક', sx + 108, ny + 45, 26, C.ink);
      text(c, 'ફોર્મ ભરી દો', sx + 108, ny + 79, 22, C.muted, 'left', 600);
    });
  }
  // 6: જાણકાર એપ, મફત + લિંક
  function artCta(ctx, lt, t, boxes, s) {
    const p = eBack(clamp((t - (s.linkAt || (s.start + 1.6))) / 0.45));
    const link = 'jankar.krupadigitalhub.in';
    ctx.font = font(50);
    const tw = ctx.measureText(link).width, pw = tw + 90, ph = 100, py = 610;
    boxes.push({ kind: 'link', s: link, x: 540 - pw / 2, y: py, w: pw, h: ph, a: p > .5 ? 1 : 0 });
    if (p > 0) {
      ctx.save(); ctx.translate(540, py + ph / 2); ctx.scale(lerp(.6, 1, p), lerp(.6, 1, p)); ctx.globalAlpha = clamp(p * 2);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, -pw / 2 + 8, -ph / 2 + 10, pw, ph, 50); ctx.fill();
      ctx.fillStyle = C.white; rr(ctx, -pw / 2, -ph / 2, pw, ph, 50); ctx.fill();
      ctx.save(); rr(ctx, -pw / 2, -ph / 2, pw, ph, 50); ctx.clip();
      const sx = ((lt * 0.6) % 1.6) * (pw + 400) - pw / 2 - 200;
      ctx.fillStyle = 'rgba(255,194,74,.35)';
      ctx.beginPath(); ctx.moveTo(sx, -ph); ctx.lineTo(sx + 70, -ph); ctx.lineTo(sx - 30, ph); ctx.lineTo(sx - 100, ph); ctx.fill();
      ctx.restore();
      text(ctx, link, 0, 17, 50, C.navy, 'center');
      ctx.restore();
    }
    // ભ્રમણકક્ષા + ફોન
    const cy = 1135 + Math.sin(lt * 2.2) * 8;
    ctx.save(); ctx.translate(540, cy); ctx.rotate(lt * 0.5);
    ctx.strokeStyle = C.kesari; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, 300, 300, 0, 0.3, 2.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 300, 300, 0, 3.4, 5.2); ctx.stroke();
    ctx.restore();
    [[200, 900, 30, 0], [880, 980, 24, 1.5], [890, 1330, 32, 2.6], [190, 1300, 22, 3.6]].forEach(function (s2) {
      sparkle(ctx, s2[0], s2[1] + Math.sin(lt * 2 + s2[3]) * 12, s2[2] * (0.7 + 0.3 * Math.sin(lt * 4 + s2[3])), lt + s2[3], C.sun, 1);
    });
    phone(ctx, 540, cy, 330, 560, Math.sin(lt * 1.4) * 0.03, 1, function (c, sx, sy, sw, sh) { splash(c, sx, sy, sw, sh, lt); });
    const note = 'ફક્ત માહિતી · સરકારી એપ નથી';
    ctx.font = font(32, 600);
    const m = ctx.measureText(note);
    boxes.push({ kind: 'note', s: note, x: 540 - m.width / 2, y: 1500 - m.actualBoundingBoxAscent, w: m.width, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, a: 1 });
    text(ctx, note, 540, 1500, 32, 'rgba(255,255,255,.82)', 'center', 600);
  }

  function drawScene(ctx, i, t, boxes) {
    const sc = SCENES[i], s = TL[i], lt = t - s.start;
    drawBg(ctx, sc, t);
    sc.art(ctx, lt, t, boxes, s);
    drawHead(ctx, sc, t, boxes);
  }

  function sceneAt(t) {
    for (let i = TL.length - 1; i >= 0; i--) if (t >= TL[i].start) return i;
    return 0;
  }

  window.REEL = {
    W: W, H: H, SAFE: SAFE, SCENES: SCENES, setTimeline: setTimeline,
    drawFrame: function (t) {
      const ctx = document.getElementById('c').getContext('2d');
      const i = sceneAt(t), s = TL[i];
      const boxes = [];
      const tr = 0.4, q = (t - s.start) / tr;
      if (i > 0 && q < 1) {
        drawScene(ctx, i - 1, s.start - 0.001, []);
        ctx.save();
        ctx.beginPath(); ctx.arc(PH.cx, PH.cy, eInOut(clamp(q)) * 2300, 0, 7); ctx.clip();
        drawScene(ctx, i, t, boxes);
        ctx.restore();
      } else {
        drawScene(ctx, i, t, boxes);
      }
      return { scene: i, boxes: boxes };
    },
  };
})();
