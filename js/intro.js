// "એપ કેવી રીતે વાપરવી" (યુઝર 21/12/26)
// પહેલી વાર હોમ ખૂલે ત્યારે સ્ક્રીનની વચ્ચે પૉપઅપ: "હા, બતાવો" / "પછી" / "ક્યારેય નહીં".
//   હા = 4 પગલાંની ટૂર: હોમના સાચા ભાગ પર કેસરી કિનારી + એક લીટી. ટૂર જોઈ કે છોડી = ફરી પૂછવું નહીં.
//   પછી (કે બહાર ટચ / પાછા બટન) = બીજા દિવસે ફરી પૂછે. ક્યારેય નહીં = ક્યારેય નહીં.
// વોટ્સએપની લિંકથી સીધું કોઈ પેજ ખૂલે ત્યારે નહીં: હોમ પર આવે ત્યારે (app.js ફક્ત હોમ પર બોલાવે).
// મેનુમાં "એપ કેવી રીતે વાપરવી" થી ટૂર ગમે ત્યારે (data-tour).
// ફોનનું પાછળ બટન = પૉપઅપ / ટૂર બંધ (એક history entry, એ જ URL).
// Play Store ના ફોટા અને ટેસ્ટ (navigator.webdriver) માં પૉપઅપ આપોઆપ નહીં.

import { store } from './store.js';
import { trackEvent } from './analytics.js';

const ASK_AFTER_MS = 1000;

let root = null; // #intro: પૉપઅપ કે ટૂર ખુલ્લી હોય ત્યારે
let pushed = false; // પાછળ બટન માટે history માં ઉમેર્યું
let asked = false; // આ વખતે (એપ ખૂલી ત્યારથી) પૂછી લીધું
let waiting = false;
let tour = null; // { steps, i, timer }

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

function shouldAsk() {
  const st = store.getIntro();
  if (!st) return true;
  return st.s === 'later' && st.d !== today();
}

const onHome = () => !location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];

// બીજું કંઈ ખુલ્લું છે કે યુઝર લખે છે: પછી ફરી જોવું
function busy() {
  const d = document;
  const a = d.activeElement;
  return (
    d.hidden ||
    d.documentElement.classList.contains('splash-on') ||
    (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.value) ||
    Boolean(d.getElementById('modal').innerHTML) ||
    Boolean(d.getElementById('drawer').innerHTML) ||
    !d.getElementById('pm-panel').hidden ||
    Boolean(d.querySelector('.viewer'))
  );
}

/** app.js: હોમ દોરાય ત્યારે. પૂછવાનું હોય તો 1 સેકન્ડ પછી પૂછે. */
export function introOnHome() {
  if (asked || waiting || root || navigator.webdriver || !shouldAsk()) return;
  waiting = true;
  const tryAsk = () => {
    if (!onHome() || root) {
      waiting = false;
      return;
    }
    if (busy()) return setTimeout(tryAsk, 1500);
    waiting = false;
    asked = true;
    openAsk();
  };
  setTimeout(tryAsk, ASK_AFTER_MS);
}

function mount(html, cls) {
  if (!root) {
    root = document.createElement('div');
    root.id = 'intro';
    document.body.appendChild(root);
    if (!pushed) {
      history.pushState(Object.assign({}, history.state, { intro: 1 }), '');
      pushed = true;
    }
  }
  root.className = cls;
  root.innerHTML = html;
}

// back = false: પાછળ બટનથી બંધ થયું (history પહેલેથી પાછી ગઈ) કે બીજું પેજ ખૂલ્યું
function unmount(back) {
  if (tour) {
    clearInterval(tour.timer);
    tour = null;
  }
  window.removeEventListener('resize', place);
  window.removeEventListener('scroll', place, true);
  if (root) root.remove();
  root = null;
  const wasPushed = pushed;
  pushed = false;
  if (back && wasPushed && history.state && history.state.intro) history.back();
}

function save(s) {
  store.setIntro({ s, d: today() });
}

// ---------- પૉપઅપ ----------

function openAsk() {
  mount(
    `<div class="overlay" data-intro-out>
      <div class="dialog intro" role="dialog" aria-modal="true" aria-labelledby="intro-h">
        <img class="intro-logo" src="icons/logo.webp" alt="" width="64" height="64">
        <h2 id="intro-h">જાણકારમાં તમારું સ્વાગત છે 🙏</h2>
        <p>એપ કેવી રીતે વાપરવી તે 10 સેકન્ડમાં જોવું છે?</p>
        <div class="intro-act">
          <button class="btn btn-primary btn-lg btn-block" type="button" data-intro="yes">હા, બતાવો</button>
          <div class="intro-two">
            <button class="btn" type="button" data-intro="later">પછી</button>
            <button class="btn" type="button" data-intro="never">ક્યારેય નહીં</button>
          </div>
        </div>
      </div>
    </div>`,
    'intro-ask'
  );
  root.querySelector('[data-intro="yes"]').focus();
}

function answer(choice) {
  trackEvent('intro', { choice });
  if (choice === 'yes') {
    save('done');
    return startTour(true);
  }
  save(choice === 'never' ? 'never' : 'later');
  unmount(true);
}

// ---------- ટૂર ----------

const wide = () => {
  const t = document.getElementById('tabs');
  return !t || getComputedStyle(t).display === 'none';
};
const routes = (box, list) => () => list.map((r) => document.querySelector(`${box} a[data-route="${r}"]`));

function stepList() {
  const search = () => [document.querySelector('#view .search-big')];
  const find = () => [document.querySelector('#view .find-cta')];
  if (wide())
    return [
      [search, 'શું જાણવું છે?', 'અહીં યોજના કે દાખલાનું નામ લખો, જેમ કે વિધવા સહાય કે આવકનો દાખલો.'],
      [find, 'તમારા માટે યોજના શોધો', 'તમે કોણ છો અને આવક પસંદ કરો, એટલે તમને લાગુ પડતી યોજના દેખાશે.'],
      [routes('#side-nav', ['all', 'docs', 'events', 'find', 'sathi', 'saved', 'help', 'kendra']), 'ડાબી બાજુનું મેનુ', 'યોજના, દસ્તાવેજ, જીવનના પ્રસંગ, જરૂરી ફોન નંબર અને ફોર્મ ક્યાં ભરાવવું, બધું અહીં.'],
      [() => [document.getElementById('fab')], 'જાણકાર સાથી', 'કંઈ ન સમજાય તો અહીં તમારો સવાલ ગુજરાતીમાં પૂછો.'],
    ];
  return [
    [search, 'શું જાણવું છે?', 'અહીં યોજના કે દાખલાનું નામ લખો, જેમ કે વિધવા સહાય કે આવકનો દાખલો.'],
    [find, 'તમારા માટે યોજના શોધો', 'તમે કોણ છો અને આવક પસંદ કરો, એટલે તમને લાગુ પડતી યોજના દેખાશે.'],
    [routes('#tabs', ['all', 'docs', 'events']), 'નીચેનું મેનુ', 'યોજના, દસ્તાવેજ અને જીવનના પ્રસંગની બધી માહિતી અહીં.'],
    [() => [document.getElementById('more-btn')], 'વધુ', 'જાણકાર સાથી (સવાલ પૂછો), જરૂરી ફોન નંબર અને ફોર્મ ક્યાં ભરાવવું.'],
  ];
}

/** મેનુનું "એપ કેવી રીતે વાપરવી" (હોમ પર) કે પૉપઅપનું "હા, બતાવો" */
export function startTour(fromAsk) {
  if (!fromAsk) {
    if (root) unmount(false);
    // મેનુમાંથી જોઈ લીધી: પૉપઅપમાં ફરી પૂછવું નહીં
    asked = true;
    save('done');
    trackEvent('intro', { choice: 'menu' });
  }
  window.scrollTo(0, 0);
  mount(
    `<div class="tour-block"></div>
    <div class="tour-hole" aria-hidden="true"></div>
    <div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-h" aria-describedby="tour-p">
      <p class="tour-n"></p>
      <h2 id="tour-h"></h2>
      <p id="tour-p"></p>
      <div class="tour-act">
        <button class="btn" type="button" data-tour-go="end">છોડો</button>
        <span class="tour-gap"></span>
        <button class="btn" type="button" data-tour-go="-1">પાછળ</button>
        <button class="btn btn-primary" type="button" data-tour-go="1"></button>
      </div>
    </div>`,
    'tour'
  );
  tour = { steps: stepList(), i: 0, timer: setInterval(place, 400) };
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  show(0);
}

function show(i) {
  tour.i = i;
  const n = tour.steps.length;
  const [, title, text] = tour.steps[i];
  root.querySelector('.tour-n').textContent = `પગલું ${i + 1} / ${n}`;
  root.querySelector('#tour-h').textContent = title;
  root.querySelector('#tour-p').textContent = text;
  root.querySelector('[data-tour-go="-1"]').hidden = i === 0;
  const next = root.querySelector('[data-tour-go="1"]');
  next.textContent = i === n - 1 ? 'પૂરું' : 'આગળ';
  // ભાગ સ્ક્રીનની બહાર હોય તો વચ્ચે લાવો (ઉપરની પટ્ટી અને નીચેના મેનુની નીચે ન રહે)
  const els = targets();
  if (els.length && getComputedStyle(els[0]).position !== 'fixed') {
    const r = els[0].getBoundingClientRect();
    if (r.top < 72 || r.bottom > window.innerHeight - 88) els[0].scrollIntoView({ block: 'center' });
  }
  place();
  next.focus();
}

function targets() {
  return tour.steps[tour.i][0]().filter((el) => el && el.getClientRects().length);
}

// કેસરી કિનારી ભાગ પર, લખાણનું કાર્ડ એની નીચે / ઉપર / બાજુમાં (જ્યાં જગ્યા હોય)
function place() {
  if (!tour || !root) return;
  const hole = root.querySelector('.tour-hole');
  const card = root.querySelector('.tour-card');
  const W = window.innerWidth;
  const H = window.innerHeight;
  const els = targets();
  root.classList.toggle('no-hole', !els.length);
  if (!els.length) {
    hole.style.display = 'none';
    card.style.left = `${Math.max(12, (W - card.offsetWidth) / 2)}px`;
    card.style.top = `${Math.max(12, (H - card.offsetHeight) / 2)}px`;
    return;
  }
  const rs = els.map((el) => el.getBoundingClientRect());
  const pad = 6;
  const r = {
    l: Math.max(4, Math.min.apply(null, rs.map((x) => x.left)) - pad),
    t: Math.max(4, Math.min.apply(null, rs.map((x) => x.top)) - pad),
    r: Math.min(W - 4, Math.max.apply(null, rs.map((x) => x.right)) + pad),
    b: Math.min(H - 4, Math.max.apply(null, rs.map((x) => x.bottom)) + pad),
  };
  hole.style.display = '';
  hole.style.left = `${r.l}px`;
  hole.style.top = `${r.t}px`;
  hole.style.width = `${r.r - r.l}px`;
  hole.style.height = `${r.b - r.t}px`;

  const cw = card.offsetWidth;
  const ch = card.offsetHeight;
  const gap = 14;
  const clampX = (x) => Math.max(12, Math.min(W - cw - 12, x));
  const clampY = (y) => Math.max(12, Math.min(H - ch - 12, y));
  const midX = clampX((r.l + r.r) / 2 - cw / 2);
  let x;
  let y;
  if (H - r.b - gap >= ch + 12) {
    x = midX;
    y = r.b + gap;
  } else if (r.t - gap >= ch + 12) {
    x = midX;
    y = r.t - gap - ch;
  } else if (W - r.r - gap >= cw + 12) {
    x = r.r + gap;
    y = clampY((r.t + r.b) / 2 - ch / 2);
  } else if (r.l - gap >= cw + 12) {
    x = r.l - gap - cw;
    y = clampY((r.t + r.b) / 2 - ch / 2);
  } else {
    x = midX;
    y = clampY(H - ch - 12);
  }
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
}

function go(d) {
  if (d === 'end' || tour.i + Number(d) >= tour.steps.length) {
    trackEvent('tour_end', { step: tour.i + 1, done: d !== 'end' });
    window.scrollTo(0, 0);
    return unmount(true);
  }
  show(Math.max(0, tour.i + Number(d)));
}

// ---------- ઘટનાઓ ----------

document.addEventListener('click', (e) => {
  if (!root) return;
  const a = e.target.closest('[data-intro]');
  if (a) return answer(a.dataset.intro);
  // પૉપઅપની બહાર (કાળા ભાગમાં) ટચ = પછી
  if (e.target.hasAttribute('data-intro-out')) return answer('later');
  const t = e.target.closest('[data-tour-go]');
  if (t) go(t.dataset.tourGo);
});

document.addEventListener('keydown', (e) => {
  if (!root || e.key !== 'Escape') return;
  e.stopPropagation();
  if (tour) go('end');
  else answer('later');
}, true);

window.addEventListener('popstate', () => {
  if (!root || (history.state && history.state.intro)) return;
  pushed = false;
  if (!tour) {
    trackEvent('intro', { choice: 'back' });
    save('later');
  }
  unmount(false);
});

/** app.js: બીજું પેજ ખૂલ્યું (hashchange) */
export function introClose() {
  if (root) unmount(false);
}
