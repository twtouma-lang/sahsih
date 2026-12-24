/* ------------------------------------------------------------------
   Edit here: prices, checkout, lines, flavours.
   ------------------------------------------------------------------ */
const CONFIG = {
  currency: '$',
  boxPrice: 24,          // one box, 10 sticks
  setPrice: 105,         // The Full Set, five boxes of one line
  changeEvery: 4.5,      // seconds between flavours while the page changes colour by itself
  email: 'hello@sahsih.com',
  checkoutUrl: '',       // paste a checkout link here; while empty, the cart opens an email with the order in it
};

const TBC = 'Full ingredients and allergen statement to be confirmed before launch.';
const LINES = [
  { id: 'night', name: 'Night', flavour: 'berry', pack: ['Hangover', 'jelly', 'sticks'],
    desc: 'For hangovers. Milk thistle, electrolytes and B\u00a0vitamins in one 15\u00a0g jelly stick.',
    lane: 'For hangovers.', gives: 'Milk thistle, electrolytes and B\u00a0vitamins.', take: 'On the way out, or first thing in the morning.',
    when: 'On the way out, between rounds or the morning after.',
    title: 'Three jobs, one stick.', intro: 'A big night costs you fluids, salts and B\u00a0vitamins, and gives your liver extra work. Night is built around that.',
    facts: [
      ['Milk thistle', 'The classic botanical for liver support, and the headline ingredient in every stick.'],
      ['Electrolytes', 'The salts a night out takes off you, without a pint of liquid you can\u2019t face.'],
      ['B1, B6, B12', 'The vitamins that run low after a late one. The least glamorous part, and the most useful.'],
    ] },
  { id: 'run', name: 'Run', flavour: 'citrus', pack: ['Running', 'jelly', 'sticks'],
    desc: 'For runners. One 15\u00a0g jelly stick that fits a shorts pocket and needs no water.',
    lane: 'For runners.', gives: 'A flat stick that fits a shorts pocket. No water, nothing to mix.', take: 'Before you set off, on the move or at the finish.',
    when: 'Before you set off, on the move or at the finish.',
    title: 'Made for runners.', intro: 'Most of a run happens a long way from a kitchen. Run is made to be taken on the move.',
    facts: [
      ['One hand', 'Tear it, squeeze it, keep your pace. There is nothing to mix and nothing to unscrew.'],
      ['No water', 'Soft jelly goes down on its own, wherever the next tap happens to be.'],
      ['Pocket size', '15\u00a0g and flat, so it fits a shorts pocket or a running belt.'],
    ] },
  { id: 'hydrate', name: 'Hydrate', flavour: 'watermelon', pack: ['Electrolyte', 'jelly', 'sticks'],
    desc: 'Full of electrolytes. One 15\u00a0g jelly stick for hot days, long flights and hard training.',
    lane: 'Full of electrolytes.', gives: 'The salts you lose when you sweat, such as sodium and potassium.', take: 'On hot days, on long flights and after hard training.',
    when: 'At your desk, on the beach or halfway through a flight.',
    title: 'Full of electrolytes.', intro: 'Sweat takes salts as well as water. Hydrate puts the salts first.',
    facts: [
      ['Electrolytes', 'The minerals you lose when you sweat, such as sodium and potassium. They are the point of this stick.'],
      ['Soft jelly', 'No tablet to dissolve, and no salty drink to finish.'],
      ['Any time', 'Take one whenever the day runs hot, and drink water alongside it as you normally would.'],
    ] },
];

const FLAVOURS = [
  { id: 'berry',      name: 'Berry' },
  { id: 'mango',      name: 'Mango' },
  { id: 'pineapple',  name: 'Pineapple' },
  { id: 'watermelon', name: 'Watermelon' },
  { id: 'citrus',     name: 'Citrus' },
];

/* ---- helpers ---- */
const WORDS = {{letters}};
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => CONFIG.currency + n.toFixed(2);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const flavourOf = (id) => FLAVOURS.find((f) => f.id === id);
const lineOf = (id) => LINES.find((l) => l.id === id);
root.classList.add('js');

/* The blocks between @shared marks are also used by the Shopify theme, see build_shopify.py. */

/* @shared packs */
/* The logo leans 12.5 degrees. Everything that moves, moves along that lean. */
const LEAN = 0.2217;
const OUT = 'cubic-bezier(.12,.9,.2,1)';
const along = (pct) => `translate(${(pct * LEAN).toFixed(2)}px, ${-pct}px)`;

/* ---- the packs ---- */
const front = (l, f) => `
  <svg class="bx-logo"><use href="#w-sahsih"/></svg>
  <svg class="bx-line" style="--lw:${(21 * WORDS[l].w / 695).toFixed(1)}"><use href="#w-${l}"/></svg>
  <span class="bx-desc" style="--lw:${(21 * WORDS[l].w / 695).toFixed(1)}">${lineOf(l).pack.join('<br>')}</span>
  <i class="bx-art art a-${f}-${l}"></i>
  <svg class="bx-name"><use href="#w-${f}"/></svg>`;
const side = (l) => `<span class="turned"><svg><use href="#c-${l}"/></svg></span>`;
const stamp = '<b class="bx-count">10<small>x 15 g</small></b>';

/* Ten sticks stand in every box: two across, five deep. Each row further back stands a little taller, so all ten show. */
const BOX = { w: 100, h: 280, d: 50 };
const SLOTS = [4, 3, 2, 1, 0].flatMap((row) => [0, 1].map((col) => ({ row, x: 3.4 + col * 47.4, z: 19 - row * 9.5 })));   // back row first
const peek = (l, f, attrs = '') => `<i class="peek a-foil-shape" data-f="${f}" ${attrs}><span class="turned"><svg><use href="#c-${l}"/></svg></span><i class="foil a-foil-shade"></i></i>`;

/* A box that stands still is drawn flat, in the same view as the one that turns: every side is one 2D matrix, so it stays sharp and cheap. */
const box = (() => {
  const yaw = -25 * Math.PI / 180, pitch = 13 * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const view = (x, y, z) => [x * c + z * s, y * cp + (z * c - x * s) * sp], n = (v) => +v.toFixed(3);
  const [hw, hh, hd] = [BOX.w / 2, BOX.h / 2, BOX.d / 2], ox = view(-hw, 0, hd)[0], oy = view(-hw, -hh, -hd)[1];
  const put = ([x, y], m, rise = '') => `style="transform:translate(calc(${n(x - ox)}*var(--u)),calc(${n(y - oy)}*var(--u)${rise})) matrix(${m.map(n)},0,0)"`;
  const facing = [c, -s * sp, 0, cp];
  return (l, f) => `<div class="box" data-f="${f}">
    <i class="mouth" ${put(view(-hw, -hh, -hd), [c, -s * sp, s, c * sp])}></i>
    ${SLOTS.map((k) => peek(l, f, put(view(k.x - hw, -hh, k.z), facing, ` - var(--up,1)*${n((22 + k.row * 11.5) * cp)}*var(--u)`))).join('')}
    <div class="face flank" ${put(view(hw, -hh, hd), [-s, -c * sp, 0, cp])}>${side(l)}${stamp}</div>
    <div class="face" ${put(view(-hw, -hh, hd), facing)}>${front(l, f)}</div></div>`;
})();
const stick = (l, f) => `<div class="stick a-foil-shape" data-f="${f}"><span class="turned"><svg><use href="#c-${l}"/></svg></span><i class="st-art art a-${f}-stick"></i><b>15 g</b><i class="foil a-foil-shade"></i></div>`;
/* @end */

/* ---- build the repeated markup ---- */
$$('[data-tabs]').forEach((el) => {
  el.innerHTML = LINES.map((l) => `<label><input type="radio" name="line-${el.dataset.tabs}" value="${l.id}"><span>${l.name}</span></label>`).join('');
});
$('[data-thumbs]').innerHTML = FLAVOURS.map((f) =>
  `<button type="button" data-pick="${f.id}" data-f="${f.id}" aria-pressed="false"><span class="chip"><i class="art a-${f.id}-stick"></i></span>${f.name}</button>`).join('');
$('[data-ticker]').innerHTML = [...LINES, ...LINES, ...LINES, ...LINES].map((l) => `<svg viewBox="0 0 ${1531 + WORDS[l.id].w} 695"><use href="#c-${l.id}"/></svg>`).join('');

$('[data-science]').innerHTML = LINES.map((l) => `
  <div data-for-line="${l.id}" hidden><header><h2>${l.title}</h2><p>${l.intro}</p></header>
    <dl>${l.facts.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`).join('');
$('[data-science]').insertAdjacentHTML('afterend', `<p class="fine">${TBC}</p>`);

$('[data-lanes]').innerHTML = LINES.map((l) => `
  <article class="lane" data-line="${l.id}" data-f="${l.flavour}">
    <h3 aria-label="Sahsih ${l.name}"><svg viewBox="0 0 ${WORDS[l.id].w} 695" style="--ar:${WORDS[l.id].w / 695}"><use href="#w-${l.id}"/></svg></h3>
    <p class="lane-lead">${l.lane}</p>
    <dl><div><dt>What you get</dt><dd>${l.gives}</dd></div><div><dt>When to take it</dt><dd>${l.take}</dd></div></dl>
    <button class="btn" type="button" data-choose="${l.id}"><span>Choose ${l.name}</span></button>
  </article>`).join('');

$('[data-mark]').innerHTML = `<svg viewBox="0 0 1561 695">${WORDS.sahsih.d.map((d, i) => `<path class="base" d="${d}"/>`).join('')}${WORDS.sahsih.d.map((d, i) => `<path class="fill" data-f="${FLAVOURS[i % 5].id}" style="--i:${i}" d="${d}"/>`).join('')}</svg>`;

/* ---- state ---- */
const vis = { hero: true, buy: false, how: false };
let line = 'night', flavour = 'berry';
const order = { size: 'box', extras: new Set(), qty: 1 };
let cart = [];
try { cart = JSON.parse(localStorage.getItem('sahsih-cart')) || []; } catch { /* storage blocked: cart lasts for this visit */ }
const valid = (id) => { const [l, f] = String(id).split('-'); return lineOf(l) && (f === 'set' || flavourOf(f)); };
cart = (Array.isArray(cart) ? cart : [])
  .map((l) => (l && (l.id === 'set' || flavourOf(l.id)) ? { ...l, id: `night-${l.id}` } : l))   // carts saved before the three lines existed
  .filter((l) => l && valid(l.id) && l.qty > 0);

/* ---- hero: giant word ---- */
const word = $('[data-word]');
/* @shared word */
function letters(ids) {
  let x = 0; const out = [];
  ids.forEach((id) => { WORDS[id].d.forEach((d) => out.push(`<g transform="translate(${x} 0)"><path d="${d}"/></g>`)); x += WORDS[id].w - 30; });
  return `<svg viewBox="0 0 ${x + 30} 695" preserveAspectRatio="xMinYMax meet" style="aspect-ratio:${x + 30}/695" aria-hidden="true">${out.join('')}</svg>`;
}
function setWord() {
  if (!word || word.dataset.made === line) return;
  word.dataset.made = line; word.setAttribute('aria-label', `Sahsih ${lineOf(line).name}`);
  word.innerHTML = letters(['sahsih', line]);
}
/* @end */
const hero = $('#hero');

/* @shared sweep */
/* ---- a change is one sweep ----
   The browser holds a picture of the old page while the new one is put together behind it, then a single leaning
   edge wipes across. Colours, words, box and stick all change exactly where the edge is, so nothing can fall out of step. */
let sweeping = null, again = null, missed = null;
function sweep(paint, dir) {
  if (sweeping) { again = [paint, dir]; sweeping.hurry(); return; }     // quick clicks: finish this one fast, then go to the last choice
  if (calm.matches || document.hidden) { paint(); return; }
  if (!document.startViewTransition) { melt(paint); return; }           // older browsers
  const me = sweeping = { fast: false, run: null, hurry() { me.fast = true; me.run?.updatePlaybackRate(4); } };
  const done = () => {
    if (sweeping !== me) return;
    me.run?.cancel(); sweeping = null;
    const next = again, at = missed; again = missed = null;
    if (at) document.elementFromPoint(...at)?.closest('button,a,label,input')?.click();
    if (next) sweep(...next); else if (!sweeping) printAhead();
  };
  Promise.race([press.ready(line, flavour), new Promise((r) => { setTimeout(r, 1200); })]).then(() => {   // never wait long for a slow connection
    const change = document.startViewTransition(paint);
    change.ready.then(() => {
      const w = innerWidth, h = innerHeight * 1.25, l = h * LEAN, far = w + l + 4, px = (...p) => `polygon(${p.map((v) => `${v.toFixed(1)}px`).join(' ').replace(/(\S+ \S+) /g, '$1,')})`;
      const edge = dir < 0 ? (x) => px(x, 0, far + l, 0, far + l, h, x - l, h) : (x) => px(-l - 4, 0, x, 0, x - l, h, -l - 4, h);
      me.run = root.animate({ clipPath: dir < 0 ? [edge(far), edge(-4)] : [edge(-4), edge(far)] }, { duration: 900, easing: 'cubic-bezier(.42,.02,.34,1)', fill: 'both', pseudoElement: '::view-transition-new(root)' });
      if (me.fast) me.hurry();
    }).catch(() => {});
    change.finished.then(done, done);
  });
}
/* @end */
// while the edge moves, the browser gives every click to the page as a whole: finish fast, then pass the click on
document.addEventListener('click', (e) => { if (sweeping && e.target === root) { missed = [e.clientX, e.clientY]; sweeping.hurry(); } });
// scrolling must never have to wait for a sweep
let scrolled = -1e4; ['wheel', 'touchmove'].forEach((t) => addEventListener(t, () => { scrolled = performance.now(); sweeping?.hurry(); }, { passive: true }));

/* @shared press */
/* ---- the hero prints are painted to canvas, so a side is finished before it turns into view (as live HTML it could flash empty) ---- */
const press = (() => {
  const art = new Map(), marks = new Map(), colours = new Map();
  const load = (src) => { const i = new Image(); if (!src.startsWith('data:')) i.crossOrigin = 'anonymous'; i.src = src; return i.decode().then(() => i); };
  const probe = (cls, read) => { const el = document.createElement('i'); el.className = cls; el.style.display = 'none'; document.body.append(el); const v = read(getComputedStyle(el), el); el.remove(); return v; };
  const url = (s) => s.replace(/^url\(["']?|["']?\)$/g, '');
  function fetchArt(name) {       // the prints already live in the stylesheet
    if (!art.has(name)) art.set(name, load(probe(`a-${name}`, (s) => url(name === 'foil-shade' ? s.backgroundImage : s.maskImage || s.webkitMaskImage))).then((i) => { art.set(name, i); return i; }, () => { art.delete(name); }));
    return art.get(name);
  }
  const has = (...names) => names.every((n) => art.get(n) instanceof Image);
  const ready = (l, f) => Promise.all([`${f}-${l}`, `${f}-stick`, 'foil-shade', 'foil-shape'].map(fetchArt).concat(document.fonts.load('400 11px Anton'), document.fonts.load('italic 800 7px "JetBrains Mono"')));
  const hex = (h) => h.trim().match(/[\da-f]{2}/gi).map((x) => parseInt(x, 16));
  const mix = (a, b, n) => a.map((v, i) => Math.round(v * n + b[i] * (1 - n)));
  const css = (c, a = 1) => `rgb(${c.join(' ')} / ${a})`;
  function ink(f) {
    if (!colours.has(f)) { const el = document.createElement('i'); el.dataset.f = f; document.body.append(el); const s = getComputedStyle(el); colours.set(f, { stock: hex(s.getPropertyValue('--stock')), ink: hex(s.getPropertyValue('--ink')) }); el.remove(); }
    return colours.get(f);
  }
  function mark(id) {
    if (!marks.has(id)) {
      const s = $(`#${id}`), v = s.viewBox.baseVal, p = new Path2D();
      const add = (el, dx) => { for (const c of el.children) { if (c.tagName === 'g') add(c, dx + c.transform.baseVal[0].matrix.e); else p.addPath(new Path2D(c.getAttribute('d')), new DOMMatrix([1, 0, 0, 1, dx, 0])); } };
      add(s, 0); marks.set(id, { w: v.width, h: v.height, p });
    }
    return marks.get(id);
  }
  const sheet = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); return [c, x]; };
  function word(x, id, l, t, w, h, stretch) {
    const m = mark(id), kx = stretch ? w / m.w : Math.min(w / m.w, h / m.h), ky = stretch ? h / m.h : kx;
    x.save(); x.translate(l + (w - m.w * kx) / 2, t + (h - m.h * ky) / 2); x.scale(kx, ky); x.fill(m.p); x.restore();
  }
  const turned = (x, id, cx, cy, len, tall) => { x.save(); x.translate(cx, cy); x.rotate(-Math.PI / 2); word(x, id, -len / 2, -tall / 2, len, tall); x.restore(); };
  function print(x, name, colour, l, t, w, h, k, cover) {   // one-colour artwork: the picture is only a mask
    if (!has(name)) return;
    const i = art.get(name), s = (cover ? Math.max : Math.min)(w / i.naturalWidth, h / i.naturalHeight), [c, y] = sheet(w, h, k); y.imageSmoothingQuality = 'high';
    y.drawImage(i, (w - i.naturalWidth * s) / 2, (h - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = css(colour); y.fillRect(0, 0, w, h); x.drawImage(c, l, t, w, h);
  }
  const rim = (x, w, h, stock) => { x.strokeStyle = css(mix(stock, [255, 255, 255], .72)); x.lineWidth = 1; x.strokeRect(0, 0, w, h); };
  function face(l, f, k) {
    const c = ink(f), [out, x] = sheet(100, 280, k), lw = 21 * WORDS[l].w / 695, small = l === 'hydrate';
    x.fillStyle = css(c.stock); x.fillRect(0, 0, 100, 280); x.fillStyle = css(c.ink);
    word(x, 'w-sahsih', 4, 9, 92, 41); word(x, `w-${l}`, 4, 54, lw, 21);
    x.font = `italic 800 ${small ? 4.5 : 6.8}px "JetBrains Mono"`;
    lineOf(l).pack.forEach((t, i) => x.fillText(t.toUpperCase(), lw + 5.5, 54.4 + i * 7.2 + (small ? 5.22 : 6.05)));
    print(x, `${f}-${l}`, c.ink, 0, 80, 100, 151, k, true); x.fillStyle = css(c.ink); word(x, `w-${f}`, 5, 238, 90, 31, true);
    rim(x, 100, 280, c.stock); return out;
  }
  function flank(l, f, k) {
    const c = ink(f), [out, x] = sheet(50, 280, k);
    x.fillStyle = css(mix(c.stock, c.ink, .82)); x.fillRect(0, 0, 50, 280); x.fillStyle = css(c.ink);
    turned(x, `c-${l}`, 25, 110, 176, 30); x.textAlign = 'center';
    x.font = 'italic 400 31px Anton'; x.fillText('10', 25, 250.1); x.font = 'italic 400 11.5px Anton'; x.fillText('x 15 g', 25, 265.1);
    rim(x, 50, 280, c.stock); return out;
  }
  function label(l, f, k) {       // what is printed on a stick
    const c = ink(f), [out, x] = sheet(51, 267, k); x.fillStyle = css(c.ink);
    turned(x, `c-${l}`, 25.5, 92, 122, 29.5); print(x, `${f}-stick`, c.ink, 5, 161, 41, 66, k);
    x.fillStyle = css(c.ink); x.textAlign = 'center'; x.font = '400 11px Anton'; x.fillText('15 g', 25.5, 242.2); return out;
  }
  function stick(l, f, k) {
    const [out, x] = sheet(51, 267, k); x.fillStyle = css(ink(f).stock); x.fillRect(0, 0, 51, 267); x.drawImage(label(l, f, k), 0, 0, 51, 267);
    if (has('foil-shade', 'foil-shape')) { x.drawImage(art.get('foil-shade'), 0, 0, 51, 267); x.globalCompositeOperation = 'destination-in'; x.drawImage(art.get('foil-shape'), 0, 0, 51, 267); }
    return out;
  }
  function pair(l, f, k) {        // two sticks standing in the box, darker towards the opening
    const c = ink(f), [out, x] = sheet(93.3, 88.2, k), one = stick(l, f, k * .9), deep = mix(c.stock, c.ink, .44), g = x.createLinearGradient(0, 8.1, 0, 28.8);
    x.drawImage(one, 0, 0, 45.9, 240.3); x.drawImage(one, 47.4, 0, 45.9, 240.3);
    g.addColorStop(0, css(deep, 0)); g.addColorStop(1, css(deep, .88)); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, 93.3, 88.2); return out;
  }
  /* prints are kept, and the likely next ones are made in idle moments, so a change never has to wait for the press */
  const shop = new Map(), jobs = []; let idle = 0;
  function edge(l, f, k) {        // a stick seen from the side
    const c = ink(f), [out, x] = sheet(8, 70, k), g = x.createLinearGradient(0, 0, 8, 0);
    [.62, .88, .56].forEach((n, i) => g.addColorStop(i / 2, css(mix(c.stock, c.ink, n)))); x.fillStyle = g;
    x.beginPath(); x.moveTo(3.4, 0); x.lineTo(4.6, 0); x.lineTo(4.6, 9); x.bezierCurveTo(5, 15, 8, 20, 8, 34); x.lineTo(8, 70); x.lineTo(0, 70); x.lineTo(0, 34); x.bezierCurveTo(0, 20, 3, 15, 3.4, 9); x.fill();
    const deep = x.createLinearGradient(0, 14, 0, 52); deep.addColorStop(0, css(c.ink, 0)); deep.addColorStop(1, css(c.ink, .5)); x.globalCompositeOperation = 'source-atop'; x.fillStyle = deep; x.fillRect(0, 0, 8, 70); return out;
  }
  /* everything is printed larger than it is shown, because turning a picture softens it a little */
  const over = (part, more) => (l, f, k) => part(l, f, k * more), parts = { face: over(face, 1.4), flank: over(flank, 1.4), pair: over(pair, 1.4), edge: over(edge, 1.4), stick: over(stick, 1.2) };
  function get(part, l, f, k) {
    const key = `${part} ${l} ${f} ${k}`; let made = shop.get(key); shop.delete(key);
    if (!made) made = parts[part](l, f, k);
    if (has(`${f}-${l}`, `${f}-stick`, 'foil-shade', 'foil-shape')) { shop.set(key, made); if (shop.size > 35) shop.delete(shop.keys().next().value); }
    return made;
  }
  const later = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 1200 }) : (fn) => setTimeout(fn, 120);
  function work() { idle = 0; const j = jobs.shift(); if (!j) return; if (!shop.has(j.join(' '))) get(...j); idle = later(work); }
  function ahead(list, k) {
    jobs.length = 0;
    Promise.all(list.map(([l, f]) => ready(l, f))).then(() => { list.forEach(([l, f]) => Object.keys(parts).forEach((p) => jobs.push([p, l, f, k]))); if (!idle) idle = later(work); });
  }
  return { load, ink, mix, css, has, ready, label, stick, get, ahead };
})();
/* @end */

/* ---- hero: the box and the loose stick ---- */
const shot = $('[data-shot]'), lean = $('[data-lean]'), stage = $('[data-stage]');
/* @shared box */
/* One canvas, every side projected here. With 3D transforms browsers may flatten the box while a colour sweeps across it, and then its back shows through, mirrored.
   Units are the same as in the CSS: the front is 100 x 280, the box 50 deep, and 0,0,0 is its middle. */
const REST = -29, PITCH = -11, EYE = { x: 22, y: -26, z: 900 }, ROWS = [4, 3, 2, 1, 0], SHOT = { x: -30, y: -88, w: 148, h: 396 };       // SHOT is the part of the scene the canvas shows, see .shot
let look = null, turn = 0, turning = 0;       // what is printed on the box, and how far it is turned away from its resting view
function drawBox() {
  if (!look) return;
  const { k, face, flank, pair, edge, wall, lip, cast, shift } = look, x = shot.getContext('2d');
  const rad = Math.PI / 180, ca = Math.cos((REST + turn) * rad), sa = Math.sin((REST + turn) * rad), cb = Math.cos(PITCH * rad), sb = Math.sin(PITCH * rad);
  const at = (px, py, pz) => {
    const h = px * ca + pz * sa, d = pz * ca - px * sa, v = py * cb - d * sb, s = EYE.z / (EYE.z - py * sb - d * cb);
    return [(50 + EYE.x + (h - EYE.x) * s - SHOT.x) * k, (140 + EYE.y + (v - EYE.y) * s - SHOT.y) * k];
  };
  /* one flat side: starts at o, u runs along its top edge and v down its left one. Sides that face away are left out. */
  function side(ink, o, u, v, nx = 1, ny = 1, grow = 0) {
    const p = (s, t) => at(o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t), a = p(0, 0), b = p(1, 0), c = p(0, 1);
    if ((b[0] - a[0]) * (c[1] - a[1]) <= (b[1] - a[1]) * (c[0] - a[0])) return;
    if (typeof ink === 'string') {
      x.setTransform(1, 0, 0, 1, grow && shift[0], grow && shift[1]); x.beginPath(); [a, b, p(1, 1), c].forEach((q) => x.lineTo(...q)); x.closePath(); x.fillStyle = ink; x.fill();
      if (grow) { x.strokeStyle = ink; x.lineWidth = grow; x.stroke(); }
      return;
    }
    const W = ink.width, H = ink.height, cx = (i) => Math.round(W * i / nx), cy = (i) => Math.round(H * i / ny);       // a print is laid on in small tiles, so it follows the perspective
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const l = cx(i), t = cy(j), w = cx(i + 1) - l, h = cy(j + 1) - t, q = p(l / W, t / H), r = p((l + w) / W, t / H), m = p(l / W, (t + h) / H), n = p((l + w) / W, (t + h) / H);
      const ux = (r[0] - q[0] + n[0] - m[0]) / 2, uy = (r[1] - q[1] + n[1] - m[1]) / 2, vx = (m[0] - q[0] + n[0] - r[0]) / 2, vy = (m[1] - q[1] + n[1] - r[1]) / 2;
      const mx = (q[0] + r[0] + m[0] + n[0]) / 4, my = (q[1] + r[1] + m[1] + n[1]) / 4, ow = w + (i < nx - 1 ? 2 : 0), oh = h + (j < ny - 1 ? 2 : 0);       // tiles overlap a little, so no seam shows
      x.setTransform(ux / w, uy / w, vx / h, vy / h, mx - (ux + vx) / 2, my - (uy + vy) / 2); x.drawImage(ink, l, t, ow, oh, 0, 0, ow, oh);
    }
  }
  const top = (row) => -162 - 11.5 * row, deep = (row) => 19 - row * 9.5, rows = ca > 0 ? ROWS : [...ROWS].reverse();       // far rows first
  const sides = (f, s, ...how) => { side(f, [-50, -140, 25], [100, 0, 0], [0, 280, 0], 6, 10, ...how); side(f, [50, -140, -25], [-100, 0, 0], [0, 280, 0], 6, 10, ...how); side(s, [50, -140, 25], [0, 0, -50], [0, 280, 0], 3, 10, ...how); side(s, [-50, -140, -25], [0, 0, 50], [0, 280, 0], 3, 10, ...how); };
  const sticks = (p, e, tall, ...how) => rows.forEach((r) => {
    const y = top(r), z = deep(r); side(p, [-46.6, y, z], [93.3, 0, 0], [0, tall || 88.2, 0], 4, 2, ...how); side(p, [46.7, y, z], [-93.3, 0, 0], [0, tall || 88.2, 0], 4, 2, ...how);
    side(e, [46.7, y, z + 4], [0, 0, -8], [0, tall || 70, 0], 1, 2, ...how); side(e, [-46.7, y, z - 4], [0, 0, 8], [0, tall || 70, 0], 1, 2, ...how);
  });
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, shot.width, shot.height);
  sides(cast, cast, 1); sticks(cast, cast, 88, 1);                          // the hard shadow
  for (const [ink, tall] of [[wall, 80], [lip, 1.4]]) {                     // the inside of the box
    side(ink, [-50, -140, -24.8], [100, 0, 0], [0, tall, 0]); side(ink, [50, -140, 24.8], [-100, 0, 0], [0, tall, 0]); side(ink, [-49.8, -140, 25], [0, 0, -50], [0, tall, 0]); side(ink, [49.8, -140, -25], [0, 0, 50], [0, tall, 0]);
  }
  sticks(pair, edge); sides(face, flank);
}
/* no time given: with the next frame, as while dragging. Otherwise it swings there and settles. */
function turnTo(to = 0, ms = 0, wait = 0) {
  cancelAnimationFrame(turning); const from = turn; let t0;
  turning = requestAnimationFrame(function tick(t) {
    t0 ??= t + wait; const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1;
    turn = from + (to - from) * (1 - (1 - p) ** 4); drawBox(); if (p < 1) turning = requestAnimationFrame(tick);
  });
}
const rest = () => { cancelAnimationFrame(turning); turn = 0; };
const unitPx = () => shot && parseFloat(getComputedStyle(shot).width) / SHOT.w * Math.min(devicePixelRatio, 3);
function paintPack() {
  const k = unitPx(); if (!k) return;
  const l = line, f = flavour, art = [`${f}-${l}`, `${f}-stick`, 'foil-shade', 'foil-shape'], { stock, ink } = press.ink(f), { mix, css } = press, get = (part) => press.get(part, l, f, k), px = k * SHOT.w / parseFloat(getComputedStyle(shot).width);
  look = { k, shift: [-13 * px, 7 * px], cast: getComputedStyle(shot).color, wall: css(mix(stock, ink, .4)), lip: css(mix(stock, [255, 255, 255], .64)), face: get('face'), flank: get('flank'), pair: get('pair'), edge: get('edge') };
  const w = Math.round(SHOT.w * k), h = Math.round(SHOT.h * k); if (shot.width !== w || shot.height !== h) { shot.width = w; shot.height = h; }
  drawBox(); shot.dataset.print = `${l}-${f}`;
  const loose = $('.loose', lean); loose.dataset.print = `${l}-${f}`; $('canvas', loose)?.remove(); loose.append(get('stick'));
  if (!press.has(...art)) press.ready(l, f).then(() => { if (l === line && f === flavour && press.has(...art)) paintPack(); });   // the picture arrived late
}
function printAhead() {          // the next and previous flavour, and this flavour in the other two lines
  if (!unitPx()) return;
  const i = FLAVOURS.findIndex((f) => f.id === flavour), at = (d) => FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id;
  press.ahead([[line, at(1)], [line, at(-1)], ...LINES.filter((l) => l.id !== line).map((l) => [l.id, flavour])], unitPx());
}
/* @end */
let sized; new ResizeObserver(() => { clearTimeout(sized); sized = setTimeout(paintPack, 160); }).observe(shot);

/* puts the whole page in step with the chosen line and flavour */
function paintPage() {
  root.dataset.line = line; root.dataset.flavour = flavour;
  $('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
  $$('[data-tabs] input').forEach((i) => { i.checked = i.value === line; });
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === flavour)));
  const say = (key, text) => { const el = $(`[data-swap="${key}"] > span`); if (el.textContent !== text) el.textContent = text; };
  const { name } = flavourOf(flavour); $('[data-swap="name"]').toggleAttribute('data-long', name.length > 7);
  say('name', name); say('desc', lineOf(line).desc);
  setWord(); rest(); paintPack(); renderLine(); renderPanel();
  const cut = $('[data-sci-art]'), old = cut.lastElementChild; $$('i', cut).slice(0, -1).forEach((n) => n.remove());
  cut.insertAdjacentHTML('beforeend', `<i class="sci-art art a-${flavour}-${line}"></i>`);
  if (!root.classList.contains('glide')) old?.remove();
  else if (old) { cut.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-in-out' }); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => old.remove(), () => {}); }
}
function show(next, dir, { byItself = false, top = false } = {}) {
  const was = line + flavour; line = next.line || line; flavour = next.flavour || flavour;
  if (dir && was === line + flavour && !top) return;
  if (dir && !byItself) cycle.hold();
  order.extras.clear();
  $('.hero-copy').setAttribute('aria-live', byItself ? 'off' : 'polite');
  if (!dir) paintPage();
  else if (byItself && !vis.hero) melt(() => { holdPlace(paintPage); demo.refresh(); });
  else sweep(() => { if (top) { scrollTo({ top: 0, behavior: 'instant' }); paintPage(); } else holdPlace(paintPage); demo.refresh(); }, dir);
}
/* @shared melt */
function holdPlace(paint) {      // Safari lets the page slide when something further up changes height: put what is on screen back where it was
  const mid = innerHeight / 2, here = !CSS.supports('overflow-anchor: auto') && $$('section').find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  const was = here ? here.getBoundingClientRect().top : 0;
  paint();
  const slid = here ? here.getBoundingClientRect().top - was : 0; if (slid) scrollBy({ top: slid, behavior: 'instant' });
}
let melted;
function melt(paint) {           // further down the page, where people are reading, the colours just melt into each other
  clearTimeout(melted); if (!calm.matches) root.classList.add('glide');
  paint(); printAhead();
  melted = setTimeout(() => root.classList.remove('glide'), 800);
}
/* @end */
const step = (d, how) => { const i = FLAVOURS.findIndex((f) => f.id === flavour); show({ flavour: FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id }, d, how); };
const goFlavour = (id, how) => show({ flavour: id }, FLAVOURS.findIndex((f) => f.id === id) >= FLAVOURS.findIndex((f) => f.id === flavour) ? 1 : -1, how);
const goLine = (id, how) => show({ line: id }, LINES.findIndex((l) => l.id === id) >= LINES.findIndex((l) => l.id === line) ? 1 : -1, how);

/* ---- the parts of the page that follow the chosen line ---- */
function renderLine() {
  const l = lineOf(line), shelf = $('[data-shelf]'); if (shelf.dataset.made === line) return;
  shelf.dataset.made = line;
  const card = (f, i) => `
    <article class="item-card" style="--i:${i}">
      <button class="duo" type="button" data-open-flavour="${f.id}" aria-label="Make Sahsih ${l.name} ${f.name} yours">${box(l.id, f.id)}${stick(l.id, f.id)}</button>
      <div class="item-foot"><div><h3>${f.name}</h3><p>${money(CONFIG.boxPrice)}<small>box of 10</small></p></div>
      <button class="ico plus" type="button" data-quick="${f.id}" aria-label="Add a box of ${l.name} ${f.name} to cart">${icon('plus')}</button></div>
    </article>`;
  shelf.innerHTML = FLAVOURS.map(card).join('');
  $('[data-set-fan]').innerHTML = FLAVOURS.map((f) => stick(l.id, f.id)).join('');
  $('[data-set-text]').textContent = `All five flavours of ${l.name}. Five boxes, 50 sticks.`;
  $('[data-when]').textContent = l.when;
  $$('[data-for-line]').forEach((el) => { el.hidden = el.dataset.forLine !== line; });
}

/* ---- configurator ---- */
const unit = () => (order.size === 'set' ? CONFIG.setPrice : CONFIG.boxPrice);
const total = () => (unit() + order.extras.size * CONFIG.boxPrice) * order.qty;
let shownPrice = CONFIG.boxPrice, priceRaf;
function countTo(target) {
  const el = $('[data-price]'), from = shownPrice, t0 = performance.now();
  cancelAnimationFrame(priceRaf);
  if (calm.matches || from === target) { shownPrice = target; el.textContent = money(target); return; }
  (function tick(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / 420));
    shownPrice = from + (target - from) * (1 - (1 - p) ** 4);
    el.textContent = money(shownPrice);
    if (p < 1) priceRaf = requestAnimationFrame(tick);
  })(t0);
}
function renderPanel() {
  const f = flavourOf(flavour), l = lineOf(line), set = order.size === 'set';
  $('[data-addon-label]').textContent = `Add a box of ${f.name} from`;
  $('[data-addons]').innerHTML = LINES.filter((x) => x !== l).map((x) =>
    `<label><input type="checkbox" value="${x.id}" ${order.extras.has(x.id) ? 'checked' : ''}><i>${icon('check')}</i>${x.name}<b>+${money(CONFIG.boxPrice)}</b></label>`).join('');
  $('[data-price-unit]').textContent = set ? 'all five boxes' : 'box of 10';
  $('[data-bar-name]').textContent = set ? `${l.name}, Full Set` : `${l.name}, ${f.name}`;
  $('[data-bar-detail]').textContent = set ? 'All five flavours' : 'Box of 10';
  countTo(unit());
  renderTotals();
}
function renderTotals() {
  $('[data-qty-out]').textContent = order.qty;
  $('[data-qty="-1"]').disabled = order.qty <= 1;
  $$('[data-total]').forEach((el) => { el.textContent = money(total()); });
}
const panel = $('[data-panel]');
panel.addEventListener('change', ({ target: t }) => {
  if (t.name === 'size') { order.size = t.value; renderPanel(); }
  else if (t.type === 'checkbox') { order.extras[t.checked ? 'add' : 'delete'](t.value); renderTotals(); }
});
panel.addEventListener('submit', (e) => { e.preventDefault(); addOrder(); });
$$('[data-tabs]').forEach((el) => el.addEventListener('change', (e) => goLine(e.target.value)));
function addOrder() {
  const main = `${line}-${order.size === 'set' ? 'set' : flavour}`, extras = [...order.extras].map((l) => `${l}-${flavour}`);
  [main, ...extras].forEach((id) => addLine(id, order.qty));
  toast(`${label(main)}${extras.length ? ` + ${extras.length} more` : ''} added to your cart`);
  order.qty = 1; order.extras.clear(); renderPanel(); saveCart();
}

/* ---- cart ---- */
const isSet = (id) => id.endsWith('-set');
const label = (id) => { const [l, f] = id.split('-'); return `${lineOf(l).name} ${f === 'set' ? 'Full Set' : flavourOf(f).name}`; };
const priceOf = (id) => (isSet(id) ? CONFIG.setPrice : CONFIG.boxPrice);
const subtotal = () => cart.reduce((n, l) => n + priceOf(l.id) * l.qty, 0);
function addLine(id, qty) {
  const item = cart.find((l) => l.id === id);
  if (item) item.qty += qty; else cart.push({ id, qty });
}
function saveCart() {
  try { localStorage.setItem('sahsih-cart', JSON.stringify(cart)); } catch { /* storage blocked */ }
  renderCart();
}
function renderCart() {
  const n = cart.reduce((s, l) => s + l.qty, 0);
  $$('[data-cart-count]').forEach((el) => {
    if (el.textContent !== String(n)) { el.textContent = n; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  });
  $('[data-cart-list]').innerHTML = cart.map((l) => {
    const [ln, f] = l.id.split('-');
    return `<li class="item"><div class="item-pic">${isSet(l.id) ? FLAVOURS.slice(0, 3).map((x) => stick(ln, x.id)).join('') : box(ln, f)}</div>
      <div><strong>${label(l.id)}</strong><small>${isSet(l.id) ? '5 boxes, 50 sticks' : 'Box of 10 sticks'}</small>
        <div class="stepper"><button type="button" data-line-qty="-1" data-id="${l.id}" aria-label="One fewer ${label(l.id)}">${icon('minus')}</button><output>${l.qty}</output><button type="button" data-line-qty="1" data-id="${l.id}" aria-label="One more ${label(l.id)}">${icon('plus')}</button></div></div>
      <div class="sum">${money(priceOf(l.id) * l.qty)}<button type="button" data-remove="${l.id}" aria-label="Remove ${label(l.id)}">${icon('trash')}</button></div></li>`;
  }).join('');
  const empty = !cart.length;
  $('[data-cart-list]').hidden = empty; $('[data-cart-foot]').hidden = empty; $('[data-cart-empty]').hidden = !empty;
  $('[data-subtotal]').textContent = money(subtotal());
  const link = $('[data-checkout]');
  if (CONFIG.checkoutUrl) { link.href = CONFIG.checkoutUrl; $('[data-checkout-label]').textContent = 'Checkout'; } else {
    const body = `Hi Sahsih,\n\nI'd like to order:\n${cart.map((l) => `${l.qty} x Sahsih ${label(l.id)} (${money(priceOf(l.id) * l.qty)})`).join('\n')}\n\nSubtotal: ${money(subtotal())}\n\nDeliver to:\n`;
    link.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Sahsih order')}&body=${encodeURIComponent(body)}`;
  }
}

let toastTimer;
function toast(text) {
  const el = $('[data-toast]');
  el.textContent = text; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---- clicks ---- */
const dialogs = { cart: $('[data-cart]'), menu: $('[data-menu]') };
const toBox = () => { order.size = 'box'; $('[name="size"][value="box"]').checked = true; };
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a');
  if (!t) { if (e.target instanceof HTMLDialogElement) e.target.close(); return; }
  const d = t.dataset;
  if (d.step) step(+d.step);
  else if (d.pick) goFlavour(d.pick);
  else if (d.setLine) { e.preventDefault(); goLine(d.setLine, { top: true }); }
  else if (d.choose) { toBox(); show({ line: d.choose, flavour: lineOf(d.choose).flavour }, 1, { top: true }); }
  else if (d.qty) { order.qty = Math.min(20, Math.max(1, order.qty + +d.qty)); renderTotals(); }
  else if ('barAdd' in d) addOrder();
  else if (d.quick) { const id = `${line}-${d.quick}`; addLine(id, 1); saveCart(); toast(`${label(id)} added to your cart`); }
  else if (d.openFlavour) { toBox(); goFlavour(d.openFlavour, { top: true }); }
  else if ('openCart' in d) dialogs.cart.showModal();
  else if ('openMenu' in d) dialogs.menu.showModal();
  else if (d.lineQty) { const l = cart.find((x) => x.id === d.id); l.qty += +d.lineQty; if (l.qty < 1) cart = cart.filter((x) => x !== l); saveCart(); refocus(d.id, d.lineQty); }
  else if (d.remove) { cart = cart.filter((x) => x.id !== d.remove); saveCart(); $('[data-close]', dialogs.cart).focus(); }
  if ('close' in d || t.closest('.menu nav')) t.closest('dialog').close();
});
function refocus(id, dir) { ($(`[data-line-qty="${dir}"][data-id="${id}"]`) || $('[data-close]', dialogs.cart)).focus(); }

/* ---- drag to turn the box, swipe far enough to change flavour ---- */
let drag = null;
stage.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, dx: 0 }; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x;
  if (!calm.matches) turnTo(drag.dx * .45);
});
function endDrag() {
  if (!drag) return;
  const { dx } = drag; drag = null; stage.classList.remove('dragging');
  if (Math.abs(dx) > 56) step(dx < 0 ? -1 : 1); else turnTo(0, 700);
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
hero.addEventListener('keydown', (e) => {
  if (e.target.matches('input')) return;
  if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
});

/* ---- things that react to scrolling ---- */
const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); $$(':scope > [data-reveal]', e.target).forEach((n, i) => { n.style.transitionDelay = `${i * 90}ms`; n.classList.add('in'); }); seen.unobserve(e.target); } }), { threshold: .15 });
// a clipped element never counts as visible, so its parent is watched instead
new Set([...$$('[data-reveal]').map((el) => el.parentElement), ...$$('.lane,.shelf,.set,[data-mark]')]).forEach((el) => seen.observe(el));

const how = $('[data-how]');
const setBeat = (n) => { if (how.dataset.beat !== String(n)) how.dataset.beat = n; };
/* @shared demo */
/* ---- tear and squeeze: 3D renders of the pack and the jelly, printed and tinted here for the chosen stick ----
   Units are the same as in the CSS: a stick is 51 x 267, v runs down from its top edge. */
const SQ = { n: 48,
  pack: { src: '{{data:squeeze/pack.webp}}', w: 168, h: 780, cols: 12, scale: 3, x: -2.5, v: 12 },
  jelly: { src: '{{data:squeeze/jelly.webp}}', w: 256, h: 316, cols: 8, scale: 4, x: -6.5, v: -48 } };
const demo = (() => {
  const view = $('[data-demo] canvas'), ctx = view.getContext('2d');
  const FIELD = { x: -52, v: -66, w: 156, h: 340 }, PPU = 5;      // the part of the scene the canvas shows
  const CUE = { land: 620, tear: 820, off: 1260, gone: 1800, press: 1900, rest: 3800, go: 4800, end: 5350 };   // milliseconds
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const clamp = (n) => Math.min(1, Math.max(0, n)), ease = (n) => n * n * (3 - 2 * n), part = (t, a, b) => clamp((t - a) / (b - a));
  let film, gel, ready, print, whole, tint, lastBody = -1, lastGel = -1, raf = 0, clock = 0, prevT = 0, scale = 0, dressed = '';
  const body = canvas(56 * PPU, 260 * PPU), bx = body.getContext('2d');
  const blob = canvas(SQ.jelly.w, SQ.jelly.h), gx = blob.getContext('2d'), pixels = gx.createImageData(SQ.jelly.w, SQ.jelly.h);

  const decode = (src) => fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => press.load(src));   // off the main thread, so scrolling stays smooth
  function prepare() {
    return ready ||= Promise.all([decode(SQ.pack.src), decode(SQ.jelly.src)])
      .then(([p, j]) => {
        film = p;
        const c = canvas(SQ.jelly.w * SQ.jelly.cols, SQ.jelly.h * Math.ceil(SQ.n / SQ.jelly.cols)), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(j, 0, 0); gel = x.getImageData(0, 0, c.width, c.height);
      });
  }
  async function dress() {  // print the stick and mix the jelly colour
    const key = `${line}-${flavour}`, l = line, f = flavour;
    await Promise.all([prepare(), press.ready(l, f)]);
    if (key !== `${line}-${flavour}` || key === dressed) return;
    const { stock, ink } = press.ink(f), mix = press.mix, white = [255, 255, 255];
    print = press.label(l, f, PPU); whole = press.stick(l, f, PPU);
    const stops = [[0, mix(stock, ink, .5)], [.2, mix(stock, ink, .8)], [.4, stock], [.62, mix(stock, white, .74)], [.8, mix(stock, white, .42)], [1, white]];
    tint = new Uint8ClampedArray(768);
    for (let i = 0, s = 0; i < 256; i++) { const v = i / 255; while (v > stops[s + 1][0]) s++; const [[p0, c0], [p1, c1]] = [stops[s], stops[s + 1]]; tint.set(mix(c1, c0, (v - p0) / (p1 - p0)), i * 3); }
    dressed = key; lastBody = lastGel = -1; bx.fillStyle = press.css(stock);
  }

  /* the same outline the 3D model has, so the print follows the film as it narrows and flattens */
  const smooth = (a, b, v) => ease(clamp((v - a) / (b - a)));
  function halfWidth(v, s) {
    const k = smooth(0, .24, s) * .8 + .2, front = 268 - s * 128;
    const rest = smooth(255, 224, v) * (smooth(11, 46, v) * (1 - k) + (1 - .16 * smooth(74, 26, v)) * k);
    const full = rest * (1 + .3 * s * smooth(front - 150, front - 60, v)) * (1 - .9 * smooth(front - 34, front + 8, v));
    return 25.5 - 1.75 * full ** 1.5;
  }
  const swing = (v, s) => -2.6 * s * smooth(150, 267, v) ** 2;
  function drawBody(i) {
    if (i === lastBody) return; lastBody = i;
    const s = i / (SQ.n - 1), P = SQ.pack, sx = (i % P.cols) * P.w, sy = Math.floor(i / P.cols) * P.h, H = body.height, row = 3;
    bx.globalCompositeOperation = 'source-over'; bx.fillRect(0, 0, body.width, H);
    for (let y = 0; y < H; y += row) { const v = P.v + y / PPU, w = halfWidth(v, s); bx.drawImage(print, 0, v * PPU, print.width, row, (28 + swing(v, s) - w) * PPU, y, 2 * w * PPU, row); }
    bx.globalCompositeOperation = 'hard-light'; bx.drawImage(film, sx, sy, P.w, P.h, 0, 0, body.width, H);
    bx.globalCompositeOperation = 'destination-in'; bx.drawImage(film, sx, sy, P.w, P.h, 0, 0, body.width, H);
  }
  function drawGel(i) {
    if (i === lastGel) return; lastGel = i;
    const J = SQ.jelly, out = pixels.data, src = gel.data, W = gel.width; let o = 0, r = (Math.floor(i / J.cols) * J.h * W + (i % J.cols) * J.w) * 4;
    for (let y = 0; y < J.h; y++, r += (W - J.w) * 4) for (let x = 0; x < J.w; x++, r += 4, o += 4) { const n = src[r] * 3; out[o] = tint[n]; out[o + 1] = tint[n + 1]; out[o + 2] = tint[n + 2]; out[o + 3] = src[r + 3]; }
    gx.putImageData(pixels, 0, 0);
  }
  const rip = (x) => { const c = x - 25.5; return 26 - .05 * c + .8 * Math.sin(c * .31 + 1.3) + .35 * Math.sin(c * .83 + 2) * Math.sin(c * .29) + .1 * Math.sin(c * 2.9 + .4) + 1.35 * Math.sqrt(Math.max(0, 1 - (c / 25.5) ** 2)); };
  const ripLine = (c, to = 51) => { for (let x = 0; x <= to; x += .75) c.lineTo(x, rip(x)); };

  function draw(t) {
    const torn = ease(part(t, CUE.tear, CUE.off)), fly = part(t, CUE.off, CUE.gone), s = ease(part(t, CUE.press, CUE.rest)), i = Math.round(s * (SQ.n - 1));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, view.width, view.height);
    ctx.setTransform(scale, 0, 0, scale, -FIELD.x * scale, -FIELD.v * scale);
    if (!torn) { ctx.drawImage(whole, 0, 0, 51, 267); return; }
    // jelly first, then the pack in front of it. When the pressing stops the jelly keeps wobbling for a moment.
    const J = SQ.jelly, after = Math.max(0, t - CUE.rest + 260) / 1000, wobble = .055 * s * Math.sin(after * 17) * Math.exp(-after * 3.4);
    drawGel(i); ctx.save(); ctx.translate(25.5, 27); ctx.transform(1, 0, wobble, 1, 0, 0); ctx.drawImage(blob, J.x - 25.5, J.v - 27, J.w / J.scale, J.h / J.scale); ctx.restore();
    const blend = clamp(s / .05);
    if (blend < 1) { ctx.save(); ctx.beginPath(); ctx.moveTo(0, 267); ripLine(ctx); ctx.lineTo(51, 267); ctx.clip(); ctx.drawImage(whole, 0, 0, 51, 267); ctx.restore(); }
    if (blend > 0) { drawBody(i); ctx.globalAlpha = blend; ctx.drawImage(body, -2.5, SQ.pack.v, 56, 260); ctx.globalAlpha = 1; }
    ctx.lineWidth = .55; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
    if (blend < 1) { ctx.globalAlpha = 1 - blend; ctx.beginPath(); ripLine(ctx, 51 * clamp(torn * 1.25)); ctx.stroke(); ctx.globalAlpha = 1; }
    if (fly < 1) {   // the top rips from left to right, hangs on for a moment, then flies off
      ctx.save(); ctx.globalAlpha = 1 - ease(part(fly, .62, 1)); ctx.translate(fly * 62, fly * -46 + fly * fly * 74);
      ctx.translate(51, rip(51)); ctx.rotate(torn * .62 + fly * 1.9); ctx.translate(-51, -rip(51));
      ctx.beginPath(); ctx.moveTo(51, -2); ctx.lineTo(0, -2); ripLine(ctx); ctx.closePath(); ctx.clip(); ctx.drawImage(whole, 0, 0, 51, 267);
      ctx.beginPath(); ripLine(ctx); ctx.lineWidth = 1.1; ctx.stroke(); ctx.restore();
    }
  }
  function fit() {
    const u = parseFloat(getComputedStyle(view).width) / FIELD.w; if (!u) return;
    scale = Math.min(PPU, u * devicePixelRatio); view.width = Math.round(FIELD.w * scale); view.height = Math.round(FIELD.h * scale);
  }
  function frame(now) {
    clock += Math.min(50, now - prevT); prevT = now;
    if (clock >= CUE.end) {     // each new stick is the next flavour
      clock = 0; view.style.transform = 'translate(0,300vh)'; raf = 0;
      if (!cycle.next()) { raf = requestAnimationFrame(frame); return; }
      dress().then(() => { if (on && !raf) { prevT = performance.now(); raf = requestAnimationFrame(frame); } }); return;
    }
    const inn = 1 - (1 - part(clock, 0, CUE.land)) ** 4, out = part(clock, CUE.go, CUE.end - 60) ** 3;
    view.style.transform = `translate(${((1 - inn) * -26 + out * 44).toFixed(2)}vh,${((1 - inn) * 120 - out * 190).toFixed(2)}vh) rotate(12.5deg)`;
    draw(clock);
    setBeat(clock < CUE.tear - 60 || clock >= CUE.go - 250 ? 3 : clock < CUE.press - 60 ? 1 : 2);
    raf = requestAnimationFrame(frame);
  }
  let on = false;
  return {
    prepare, CUE,
    async start() { if (on) return; on = true; await dress(); if (!on || raf) return; fit(); prevT = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { on = false; cancelAnimationFrame(raf); raf = 0; },
    async still(t) { await dress(); fit(); draw(t); view.style.transform = 'rotate(12.5deg)'; },
    async refresh() { if (on || calm.matches && scale) { await dress(); if (calm.matches) draw(CUE.go); } },
    fit,
  };
})();
/* @end */
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); demo.prepare(); } }, { rootMargin: '900px 0px' }).observe(how);
setTimeout(() => (window.requestIdleCallback || setTimeout)(() => demo.prepare()), 3000);
new IntersectionObserver(([e]) => {   // runs only while it is on screen
  vis.how = e.isIntersecting;
  if (calm.matches) { if (vis.how) { setBeat(2); demo.still(demo.CUE.go); } return; }
  if (vis.how) demo.start(); else demo.stop();
}, { threshold: .2 }).observe(how);
addEventListener('resize', () => { demo.fit(); if (calm.matches) demo.refresh(); });

/* ---- the flavours, and with them all the colours, change by themselves ---- */
const cycle = (() => {
  const button = $('[data-cycle]'); let state = calm.matches ? 'paused' : 'on', timer, wake;
  const busy = () => document.hidden || drag || sweeping || performance.now() - scrolled < 500 || $('dialog[open]') || order.size !== 'box' || order.extras.size || order.qty > 1
    || (vis.hero && (panel.contains(document.activeElement) || (matchMedia('(hover:hover)').matches && panel.matches(':hover'))));
  const set = (s) => {
    state = s; clearTimeout(timer); clearTimeout(wake);
    button.setAttribute('aria-label', s === 'on' ? 'Pause the changing colours' : 'Play the changing colours');
    button.innerHTML = icon(s === 'on' ? 'pause' : 'play');
    if (s === 'on') plan();
    if (s === 'held') wake = setTimeout(set, 60000, 'on');
  };
  const plan = () => { clearTimeout(timer); timer = setTimeout(() => { if (!vis.how || vis.hero) next(); plan(); }, vis.hero ? CONFIG.changeEvery * 1000 : CONFIG.changeEvery * 1500); };
  const next = () => { if (state !== 'on' || busy()) return false; step(1, { byItself: true }); return true; };
  button.addEventListener('click', () => set(state === 'on' ? 'paused' : 'on'));
  return { next, plan, start: () => set(state), hold: () => { if (state !== 'paused') set('held'); }, release: () => { if (state === 'held') set('on'); } };   // a flavour someone picks stays put while they are in the hero
})();

const bar = $('[data-addbar]');
const barSync = () => bar.classList.toggle('off', !vis.hero || vis.buy);
new IntersectionObserver(([e]) => { vis.hero = e.isIntersecting; barSync(); if (!vis.hero) cycle.release(); }).observe(hero);
new IntersectionObserver(([e]) => { vis.buy = e.isIntersecting; barSync(); }).observe($('.buy', panel));

/* ---- start ---- */
$('[data-set-price]').textContent = money(CONFIG.setPrice);
show({}, 0);
renderCart();
cycle.start();
setTimeout(printAhead, 2200);
press.ready(line, flavour).then(async () => { paintPack(); for (const l of [line, ...LINES.map((x) => x.id)]) for (const f of FLAVOURS) await press.ready(l, f.id); });   // have every print at hand before it is needed
if (!calm.matches) {
  $$('svg path', word).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: 700, delay: 120 + i * 45, easing: OUT, fill: 'backwards' }));
  shot.animate([{ transform: 'translateY(110vh)' }, { transform: 'none' }], { duration: 1000, delay: 260, easing: OUT, fill: 'backwards' }); turn = 44; turnTo(0, 1000, 300);
  lean.firstElementChild.animate([{ transform: 'translateY(107%)' }, { transform: 'none' }], { duration: 640, delay: 820, easing: OUT, fill: 'backwards' });
}
