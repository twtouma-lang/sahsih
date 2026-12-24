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
    lane: 'For hangovers.', laneText: 'Take it on the way out, or first thing in the morning.',
    when: 'On the way out, between rounds or the morning after.',
    title: 'Three jobs, one stick.', intro: 'A big night costs you fluids, salts and B\u00a0vitamins, and gives your liver extra work. Night is built around that.',
    facts: [
      ['Milk thistle', 'The classic botanical for liver support, and the headline ingredient in every stick.'],
      ['Electrolytes', 'The salts a night out takes off you, without a pint of liquid you can\u2019t face.'],
      ['B1, B6, B12', 'The vitamins that run low after a late one. The least glamorous part, and the most useful.'],
    ] },
  { id: 'run', name: 'Run', flavour: 'citrus', pack: ['Running', 'jelly', 'sticks'],
    desc: 'For runners. One 15\u00a0g jelly stick that fits a shorts pocket and needs no water.',
    lane: 'For runners.', laneText: 'Tear it, squeeze it and keep your pace.',
    when: 'Before you set off, on the move or at the finish.',
    title: 'Made for runners.', intro: 'Most of a run happens a long way from a kitchen. Run is made to be taken on the move.',
    facts: [
      ['One hand', 'Tear it, squeeze it, keep your pace. There is nothing to mix and nothing to unscrew.'],
      ['No water', 'Soft jelly goes down on its own, wherever the next tap happens to be.'],
      ['Pocket size', '15\u00a0g and flat, so it fits a shorts pocket or a running belt.'],
    ] },
  { id: 'hydrate', name: 'Hydrate', flavour: 'watermelon', pack: ['Electrolyte', 'jelly', 'sticks'],
    desc: 'Full of electrolytes. One 15\u00a0g jelly stick for hot days, long flights and hard training.',
    lane: 'Full of electrolytes.', laneText: 'For hot days, long flights and hard training.',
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
const phone = matchMedia('(max-width: 860px)');
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const flavourOf = (id) => FLAVOURS.find((f) => f.id === id);
const lineOf = (id) => LINES.find((l) => l.id === id);
root.classList.add('js');

/* The logo leans 12.5 degrees. Everything that moves, moves along that lean. */
const LEAN = 0.2217;
const OUT = 'cubic-bezier(.12,.9,.2,1)', IN = 'cubic-bezier(.7,0,.9,.35)', SNAP = 'cubic-bezier(.2,1.25,.3,1)';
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

/* ---- build the repeated markup ---- */
$$('[data-tabs]').forEach((el) => {
  el.innerHTML = LINES.map((l) => `<label><input type="radio" name="line-${el.dataset.tabs}" value="${l.id}"><span>${l.name}</span></label>`).join('');
});
$('[data-thumbs]').innerHTML = FLAVOURS.map((f) =>
  `<button type="button" data-pick="${f.id}" data-f="${f.id}" aria-pressed="false"><span class="chip"><i class="art a-${f.id}-stick"></i></span>${f.name}</button>`).join('');
$('[data-ticker]').innerHTML = [...LINES, ...LINES, ...LINES, ...LINES].map((l) => `<svg viewBox="0 0 ${1531 + WORDS[l.id].w} 695"><use href="#c-${l.id}"/></svg>`).join('');

$('[data-lanes]').innerHTML = LINES.map((l) => `
  <article class="lane" data-line="${l.id}" data-f="${l.flavour}"><div class="lane-in">
    <i class="lane-art art a-${l.flavour}-${l.id}" aria-hidden="true"></i>
    <div class="lane-pack" aria-hidden="true">${box(l.id, l.flavour)}</div>
    <div class="lane-copy">
      <h3 aria-label="Sahsih ${l.name}"><svg viewBox="0 0 ${WORDS[l.id].w} 695" style="--ar:${WORDS[l.id].w / 695}"><use href="#w-${l.id}"/></svg></h3>
      <p><strong>${l.lane}</strong> ${l.laneText}</p>
      <button class="btn" type="button" data-choose="${l.id}"><span>Choose ${l.name}</span></button>
    </div>
  </div></article>`).join('');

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
function letters(ids) {
  let x = 0; const out = [];
  ids.forEach((id) => { WORDS[id].d.forEach((d) => out.push(`<g transform="translate(${x} 0)"><path d="${d}"/></g>`)); x += WORDS[id].w - 30; });
  return `<svg viewBox="0 0 ${x + 30} 695" aria-hidden="true">${out.join('')}</svg>`;
}
function setWord(animate) {
  word.setAttribute('aria-label', `Sahsih ${lineOf(line).name}`);
  const old = $$('svg', word); old.slice(0, -1).forEach((n) => n.remove());
  const prev = old.at(-1);
  word.insertAdjacentHTML('beforeend', letters(phone.matches ? [line] : ['sahsih', line]));
  const next = word.lastElementChild;
  if (!animate || calm.matches) { prev?.remove(); return; }
  if (prev) {
    $$('path', prev).forEach((p, i) => p.animate([{ transform: 'none' }, { transform: along(730) }], { duration: 460, delay: i * 20, easing: OUT, fill: 'forwards' }));
    setTimeout(() => prev.remove(), 800);
  }
  $$('path', next).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: prev ? 460 : 620, delay: prev ? 40 + i * 20 : 80 + i * 42, easing: OUT, fill: 'backwards' }));
}
function kickWord() { // same line, new flavour: the letters hop along their own lean
  if (calm.matches) return;
  $$('svg:last-child path', word).forEach((p, i) => p.animate([{ transform: 'none' }, { transform: along(74), offset: .3 }, { transform: 'none' }], { duration: 460, delay: i * 26, easing: OUT }));
}

/* ---- hero: background changes as seven leaning bars, like the stems of the logo ---- */
const hero = $('#hero'), shutter = $('[data-shutter]');
let shutterEnd;
function closeShutter(from) {
  clearTimeout(shutterEnd); shutter.replaceChildren();
  if (calm.matches) { hero.style.backgroundColor = ''; return; }
  hero.style.backgroundColor = from;
  shutter.innerHTML = '<i></i>'.repeat(7);
  [...shutter.children].forEach((b, i) => b.animate([{ transform: 'translateY(101%)' }, { transform: 'none' }], { duration: 380, delay: i * 38, easing: OUT, fill: 'backwards' }));
  shutterEnd = setTimeout(() => { hero.style.backgroundColor = ''; shutter.replaceChildren(); }, 700);
}

/* A new line can go from dark to pale. Each piece of text keeps its old colour until the bar behind it has passed. */
const held = new Map();
const letGo = (el) => { clearTimeout(held.get(el)); held.delete(el); el.style.color = ''; };
function holdColours() {
  if (calm.matches) return () => {};
  [...held.keys()].forEach(letGo);
  const list = [...$$('.nav-logo,.nav-links,.nav .ico,.name > span,.desc > span,.price,.picker .ico,.thumbs button,.stage + .tabs label'), word.lastElementChild].filter(Boolean);
  const old = list.map((el) => [el, getComputedStyle(el).color, el.getBoundingClientRect()]);
  return () => old.forEach(([el, color, r]) => {
    if (el === word.firstElementChild) { el.style.color = color; return; }
    if (el.matches('label') && $('input', el).checked) return;
    const x = (r.left + r.width / 2 + (r.top / innerHeight - .5) * -innerHeight * LEAN) / innerWidth;
    el.style.color = color; held.set(el, setTimeout(letGo, 35 + clamp01(x) * 228 + (1 - r.top / innerHeight) * 80, el));
  });
}
const clamp01 = (n) => Math.min(1, Math.max(0, n));

/* ---- the hero prints are painted to canvas, so a side is finished before it turns into view (as live HTML it could flash empty) ---- */
const press = (() => {
  const art = new Map(), marks = new Map(), colours = new Map();
  const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  const probe = (cls, read) => { const el = document.createElement('i'); el.className = cls; el.style.display = 'none'; document.body.append(el); const v = read(getComputedStyle(el), el); el.remove(); return v; };
  const url = (s) => s.replace(/^url\(["']?|["']?\)$/g, '');
  function fetchArt(name) {       // the prints already live in the stylesheet
    if (!art.has(name)) art.set(name, load(probe(`a-${name}`, (s) => url(name === 'foil-shade' ? s.backgroundImage : s.maskImage || s.webkitMaskImage))).then((i) => { art.set(name, i); return i; }));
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
    const i = art.get(name), s = (cover ? Math.max : Math.min)(w / i.naturalWidth, h / i.naturalHeight), [c, y] = sheet(w, h, k);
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
  const five = (c) => [c, copy(c), copy(c), copy(c), copy(c)];
  const parts = { face, flank, edge: (...a) => five(edge(...a)), stick: (l, f, k) => stick(l, f, k * 332 / 380), pair: (...a) => five(pair(...a)) };
  function get(part, l, f, k) {
    const key = `${part} ${l} ${f} ${k}`; let made = shop.get(key); shop.delete(key);
    if (!made) made = parts[part](l, f, k);
    if (has(`${f}-${l}`, `${f}-stick`, 'foil-shade', 'foil-shape')) { shop.set(key, made); if (shop.size > 40) shop.delete(shop.keys().next().value); }
    return made;
  }
  const later = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 1200 }) : (fn) => setTimeout(fn, 120);
  function work() { idle = 0; const j = jobs.shift(); if (!j) return; if (!shop.has(j.join(' '))) get(...j); idle = later(work); }
  function ahead(list, k) {
    jobs.length = 0;
    Promise.all(list.map(([l, f]) => ready(l, f))).then(() => { list.forEach(([l, f]) => Object.keys(parts).forEach((p) => jobs.push([p, l, f, k]))); if (!idle) idle = later(work); });
  }
  const copy = (c) => { const [o, x] = sheet(c.width, c.height, 1); x.drawImage(c, 0, 0); return o; };
  return { load, ink, mix, css, has, ready, label, stick, copy, get, ahead };
})();

/* ---- hero: the box turns to the new print, the stick is swapped along its length ---- */
const spin = $('[data-spin]'), lean = $('[data-lean]'), stage = $('[data-stage]');
const turners = $$('.spin', stage);         // the box, plus the flat shapes behind it that make its shadow
const REST = -29, ROWS = [4, 3, 2, 1, 0], rowAt = (row) => `--z:${19 - row * 9.5};--a:${row};--b:${4 - row}`;
let turn = 0;
const turnTo = (extra) => turners.forEach((t) => { t.style.transform = angle(extra); });
spin.innerHTML = `<i class="wall w0"></i><i class="wall w1"></i><i class="wall w2"></i><i class="wall w3"></i>
  ${[0, 1].map((back) => ROWS.map((row) => `<div class="slot" data-back="${back}" style="${rowAt(row)};--turn:${back * 180}deg"></div>`).join('')).join('')}
  ${[0, 1].map((end) => `<div class="edge e${end}">${ROWS.map((row) => `<i style="${rowAt(row)}"></i>`).join('')}</div>`).join('')}
  <div class="core"><i class="f0"></i><i class="f1"></i><i class="s0"></i><i class="s1"></i></div>
  <div class="face f0"></div><div class="face f1"></div><div class="face s0"></div><div class="face s1"></div>`;
const angle = (extra = 0) => `rotateX(-11deg) rotateY(${turn * 180 + REST + extra}deg)`;
const unitPx = () => parseFloat(getComputedStyle(spin).width) / 100 * Math.min(devicePixelRatio, 2.5);
function paint(el, c) { el.replaceChildren(c); el.dataset.f = flavour; el.dataset.print = `${line}-${flavour}`; }
function paintSide(side, k, as = (c) => c) {
  const put = (el, part, i) => { const c = press.get(part, line, flavour, k); paint(el, as(i === undefined ? c : c[i])); };
  put($(`.face.f${side}`, spin), 'face'); put($(`.face.s${side}`, spin), 'flank');
  $$(`.slot[data-back="${side}"]`, spin).forEach((s, i) => put(s, 'pair', i)); $$(`.e${side} i`, spin).forEach((s, i) => put(s, 'edge', i));
}
function paintPack() {
  const k = unitPx(); paintSide(turn & 1, k);       // only the side that comes into view: the old one keeps its print until it is gone
  [$('.core', spin), ...$$('.wall', spin)].forEach((s) => { s.dataset.f = flavour; });
  const loose = lean.lastElementChild; if (loose) { $('canvas', loose)?.remove(); loose.append(press.get('stick', line, flavour, k)); loose.dataset.print = `${line}-${flavour}`; }
}
let aheadTimer;
function printAhead() {          // the far side, in case someone drags the box round; then the next and previous flavour, and this flavour in the other two lines
  paintSide(1 - (turn & 1), unitPx(), press.copy);
  const i = FLAVOURS.findIndex((f) => f.id === flavour), at = (d) => FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id;
  press.ahead([[line, at(1)], [line, at(-1)], ...LINES.filter((l) => l.id !== line).map((l) => [l.id, flavour])], unitPx());
}
function setPack(dir) {
  turn += dir;
  const old = $$('.loose', lean); old.slice(0, -1).forEach((n) => n.remove());
  const prev = old.at(-1);
  lean.insertAdjacentHTML('beforeend', '<div class="loose"><i class="cast"></i><i class="gap"></i></div>');
  paintPack();
  if (!press.has(`${flavour}-${line}`, `${flavour}-stick`, 'foil-shade')) { const l = line, f = flavour; press.ready(l, f).then(() => { if (l === line && f === flavour) paintPack(); }); }
  turners.forEach((t) => t.classList.toggle('flip', !!(turn & 1)));   // the rows trade heights on the way round, so the tall ones always end up at the back
  turnTo();
  clearTimeout(aheadTimer); aheadTimer = setTimeout(printAhead, 1100);
  if (!dir || calm.matches) { prev?.remove(); return; }
  prev?.animate([{ transform: 'none' }, { transform: 'translateY(-150vh)' }], { duration: 340, easing: IN, fill: 'forwards' }).finished.then(() => prev.remove(), () => {});
  // the next stick rises out of the line the box stands on, so it never crosses the picker
  lean.lastElementChild.animate([{ transform: 'translateY(107%)' }, { transform: 'none' }], { duration: 560, delay: 230, easing: OUT, fill: 'backwards' });
}
let sized; new ResizeObserver(() => { clearTimeout(sized); sized = setTimeout(paintPack, 160); }).observe(spin);

function swapText(el, text, dir, delay) {
  const old = $$(':scope > span', el); old.slice(0, -1).forEach((n) => n.remove());
  const prev = old.at(-1), next = document.createElement('span');
  if (prev?.textContent === text) return;
  next.textContent = text; el.append(next);
  if (!prev) return;
  if (calm.matches || !dir) { prev.remove(); return; }
  prev.setAttribute('aria-hidden', 'true');
  const h = el.offsetHeight + 6;
  prev.animate([{ transform: 'none' }, { transform: along(h) }], { duration: 220, delay: delay * .4, easing: IN, fill: 'forwards' }).onfinish = () => prev.remove();
  next.animate([{ transform: along(-h) }, { transform: 'none' }], { duration: 480, delay: 200 + delay, easing: OUT, fill: 'backwards' });
}

let shelfTimer;
function show(next, dir, byItself = false) {
  const newLine = next.line && next.line !== line, newFlavour = next.flavour && next.flavour !== flavour;
  if (dir && !newLine && !newFlavour) return;
  if (dir && !byItself) cycle.hold();
  const move = vis.hero ? dir : 0;                 // nothing in the hero needs to animate while it is out of sight
  const from = getComputedStyle(hero).backgroundColor, release = move && newLine ? holdColours() : null;
  $('.hero-copy').setAttribute('aria-live', byItself ? 'off' : 'polite');
  line = next.line || line; flavour = next.flavour || flavour;
  root.dataset.line = line; root.dataset.flavour = flavour;
  $('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
  $$('[data-tabs] input').forEach((i) => { i.checked = i.value === line; });
  if (move) closeShutter(from);
  if (newLine || !dir) setWord(!!move); else if (move) kickWord();
  release?.();
  setPack(move);
  const nameEl = $('[data-swap="name"]'); nameEl.toggleAttribute('data-long', flavourOf(flavour).name.length > 7);
  swapText(nameEl, flavourOf(flavour).name, move, 0);
  swapText($('[data-swap="desc"]'), lineOf(line).desc, move, 60);
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === flavour)));
  order.extras.clear();
  if (newLine || !dir) {                           // the shelf is a lot of drawing, so it waits until the hero has settled
    clearTimeout(shelfTimer);
    if (move) shelfTimer = setTimeout(renderLine, 820, false, true); else renderLine(!!dir);
  }
  sciArt(!!dir && !vis.hero);
  if (dir) demo.refresh();
  renderPanel();
}
function sciArt(animate) {       // the print slides over the old one along the lean
  const cut = $('[data-sci-art]'), prev = $$('i', cut); prev.slice(0, -1).forEach((n) => n.remove());
  const next = document.createElement('i'); next.className = `sci-art art a-${flavour}-${line}`;
  const last = prev.at(-1);
  if (!animate || calm.matches || !last) { cut.replaceChildren(next); return; }
  cut.append(next); last.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => last.remove();
  next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
}
const step = (d, byItself) => { const i = FLAVOURS.findIndex((f) => f.id === flavour); show({ flavour: FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id }, d, byItself); };
const goFlavour = (id) => show({ flavour: id }, FLAVOURS.findIndex((f) => f.id === id) >= FLAVOURS.findIndex((f) => f.id === flavour) ? 1 : -1);
const goLine = (id) => show({ line: id }, LINES.findIndex((l) => l.id === id) >= LINES.findIndex((l) => l.id === line) ? 1 : -1);

/* ---- the parts of the page that follow the chosen line ---- */
function renderLine(animate, spread) {
  const l = lineOf(line), shelf = $('[data-shelf]');
  const card = (f, i) => `
    <article class="item-card" style="--i:${i}">
      <button class="duo" type="button" data-open-flavour="${f.id}" aria-label="Make Sahsih ${l.name} ${f.name} yours">${box(l.id, f.id)}${stick(l.id, f.id)}</button>
      <div class="item-foot"><div><h3>${f.name}</h3><p>${money(CONFIG.boxPrice)}<small>box of 10</small></p></div>
      <button class="ico plus" type="button" data-quick="${f.id}" aria-label="Add a box of ${l.name} ${f.name} to cart">${icon('plus')}</button></div>
    </article>`;
  if (spread) FLAVOURS.forEach((f, i) => { shelfTimer = setTimeout(() => { if (l.id === line) shelf.children[i].outerHTML = card(f, i); }, i * 60); });
  else shelf.innerHTML = FLAVOURS.map(card).join('');
  if (animate && !calm.matches) $$('.duo > *').forEach((el, i) => el.animate([{ transform: along(-60), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: i * 30, easing: OUT, fill: 'backwards' }));
  $('[data-set-fan]').innerHTML = FLAVOURS.map((f) => stick(l.id, f.id)).join('');
  $('[data-set-text]').textContent = `All five flavours of ${l.name}. Five boxes, 50 sticks.`;
  $('[data-when]').textContent = l.when;
  $('[data-science]').innerHTML = `<header><h2>${l.title}</h2><p>${l.intro}</p></header>
    <dl>${l.facts.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl><p class="fine">${TBC}</p>`;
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
const toHero = () => hero.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
const toBox = () => { order.size = 'box'; $('[name="size"][value="box"]').checked = true; };
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a');
  if (!t) { if (e.target instanceof HTMLDialogElement) e.target.close(); return; }
  const d = t.dataset;
  if (d.step) step(+d.step);
  else if (d.pick) goFlavour(d.pick);
  else if (d.setLine) goLine(d.setLine);
  else if (d.choose) { toBox(); show({ line: d.choose, flavour: lineOf(d.choose).flavour }, 1); renderPanel(); toHero(); }
  else if (d.qty) { order.qty = Math.min(20, Math.max(1, order.qty + +d.qty)); renderTotals(); }
  else if ('barAdd' in d) addOrder();
  else if (d.quick) { const id = `${line}-${d.quick}`; addLine(id, 1); saveCart(); toast(`${label(id)} added to your cart`); }
  else if (d.openFlavour) { toBox(); goFlavour(d.openFlavour); renderPanel(); toHero(); }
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
  if (Math.abs(dx) > 56) step(dx < 0 ? -1 : 1); else turnTo();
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
/* ---- tear and squeeze: 3D renders of the pack and the jelly, printed and tinted here for the chosen stick ----
   Units are the same as in the CSS: a stick is 51 x 267, v runs down from its top edge. */
const SQ = { n: 48,
  pack: { src: '{{data:squeeze/pack.webp}}', w: 168, h: 780, cols: 12, scale: 3, x: -2.5, v: 12 },
  jelly: { src: '{{data:squeeze/jelly.webp}}', w: 256, h: 316, cols: 8, scale: 4, x: -6.5, v: -48 } };
const demo = (() => {
  const view = $('[data-demo] canvas'), ctx = view.getContext('2d');
  const FIELD = { x: -52, v: -66, w: 156, h: 340 }, PPU = 4;      // the part of the scene the canvas shows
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
    const s = i / (SQ.n - 1), P = SQ.pack, sx = (i % P.cols) * P.w, sy = Math.floor(i / P.cols) * P.h, H = body.height, row = 4;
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
  const busy = () => document.hidden || drag || $('dialog[open]') || order.size !== 'box' || order.extras.size || order.qty > 1
    || (vis.hero && (panel.contains(document.activeElement) || (matchMedia('(hover:hover)').matches && panel.matches(':hover'))));
  const set = (s) => {
    state = s; clearTimeout(timer); clearTimeout(wake);
    button.setAttribute('aria-label', s === 'on' ? 'Pause the changing colours' : 'Play the changing colours');
    button.innerHTML = icon(s === 'on' ? 'pause' : 'play');
    if (s === 'on') plan();
    if (s === 'held') wake = setTimeout(set, 60000, 'on');
  };
  const plan = () => { clearTimeout(timer); timer = setTimeout(() => { if (!vis.how || vis.hero) next(); plan(); }, vis.hero ? CONFIG.changeEvery * 1000 : CONFIG.changeEvery * 1500); };
  const next = () => { if (state !== 'on' || busy()) return false; step(1, true); return true; };
  button.addEventListener('click', () => set(state === 'on' ? 'paused' : 'on'));
  return { next, plan, start: () => set(state), hold: () => { if (state !== 'paused') set('held'); }, release: () => { if (state === 'held') set('on'); } };   // a flavour someone picks stays put while they are in the hero
})();

const bar = $('[data-addbar]');
const barSync = () => bar.classList.toggle('off', !vis.hero || vis.buy);
new IntersectionObserver(([e]) => { vis.hero = e.isIntersecting; document.body.classList.toggle('glide', !vis.hero); barSync(); if (!vis.hero) cycle.release(); }).observe(hero);
new IntersectionObserver(([e]) => { vis.buy = e.isIntersecting; barSync(); }).observe($('.buy', panel));

/* ---- start ---- */
$('[data-set-price]').textContent = money(CONFIG.setPrice);
show({}, 0);
renderCart();
cycle.start();
press.ready(line, flavour).then(async () => { for (const l of [line, ...LINES.map((x) => x.id)]) for (const f of FLAVOURS) await press.ready(l, f.id); });   // have every print at hand before it is needed
phone.addEventListener('change', () => setWord(false));
if (!calm.matches) {
  $$('svg path', word).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: 700, delay: 120 + i * 45, easing: OUT, fill: 'backwards' }));
  turners.forEach((t) => t.animate([{ transform: `translateY(110vh) rotateX(-3deg) rotateY(${REST - 200}deg)` }, { transform: `translateY(0) ${angle()}` }], { duration: 1000, delay: 260, easing: OUT, fill: 'backwards' }));
  lean.firstElementChild.animate([{ transform: 'translateY(107%)' }, { transform: 'none' }], { duration: 640, delay: 820, easing: OUT, fill: 'backwards' });
}
