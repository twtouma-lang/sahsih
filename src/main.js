/* ------------------------------------------------------------------
   Edit here: prices, checkout, lines, flavours.
   ------------------------------------------------------------------ */
const CONFIG = {
  currency: '$',
  boxPrice: 24,          // one box, 10 sticks
  setPrice: 105,         // The Full Set, five boxes of one line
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
    $$('path', prev).forEach((p, i) => p.animate([{ transform: 'none' }, { transform: along(730) }], { duration: 300, delay: i * 18, easing: IN, fill: 'forwards' }));
    setTimeout(() => prev.remove(), 560);
  }
  $$('path', next).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: 620, delay: (prev ? 240 : 80) + i * 42, easing: OUT, fill: 'backwards' }));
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

/* ---- hero: the box turns to the new print, the stick is swapped along its length ---- */
const spin = $('[data-spin]'), lean = $('[data-lean]'), stage = $('[data-stage]');
const REST = -29;
let turn = 0;
spin.innerHTML = `<i class="wall w0"></i><i class="wall w1"></i><i class="wall w2"></i><i class="wall w3"></i>
  ${[0, 1].map((back) => SLOTS.map((k) => `<div class="slot" data-back="${back}" style="--x:${back ? k.x + 45.9 : k.x};--z:${k.z};--a:${k.row};--b:${4 - k.row};--turn:${back * 180}deg"></div>`).join('')).join('')}
  <div class="face f0"></div><div class="face f1"></div><div class="face s0"></div><div class="face s1"></div>`;
const angle = (extra = 0) => `rotateX(-11deg) rotateY(${turn * 180 + REST + extra}deg)`;
function setPack(dir) {
  turn += dir;
  const face = $(turn & 1 ? '.f1' : '.f0', spin), other = $(turn & 1 ? '.f0' : '.f1', spin);
  face.innerHTML = front(line, flavour); face.dataset.f = flavour; face.removeAttribute('aria-hidden'); other.setAttribute('aria-hidden', 'true');
  $$('.s0,.s1,.wall', spin).forEach((s) => { s.dataset.f = flavour; if (s.matches('.face')) s.innerHTML = side(line) + stamp; });
  // the sticks are printed on both sides, so the far side carries the next flavour before the box turns
  $$(`.slot[data-back="${turn & 1}"]`, spin).forEach((s) => { s.innerHTML = peek(line, flavour); });
  spin.classList.toggle('flip', !!(turn & 1));   // the rows trade heights on the way round, so the tall ones always end up at the back
  spin.style.transform = angle();
  const old = $$('.stick', lean); old.slice(0, -1).forEach((n) => n.remove());
  const prev = old.at(-1);
  lean.insertAdjacentHTML('beforeend', stick(line, flavour));
  if (!dir || calm.matches) { prev?.remove(); return; }
  prev?.animate([{ transform: 'none' }, { transform: 'translateY(-150vh)' }], { duration: 380, easing: IN, fill: 'forwards' }).finished.then(() => prev.remove(), () => {});
  lean.lastElementChild.animate([{ transform: 'translateY(130vh)' }, { transform: 'none' }], { duration: 640, delay: 220, easing: OUT, fill: 'backwards' });
}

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

function show(next, dir) {
  const newLine = next.line && next.line !== line, newFlavour = next.flavour && next.flavour !== flavour;
  if (dir && !newLine && !newFlavour) return;
  const from = getComputedStyle(hero).backgroundColor;
  line = next.line || line; flavour = next.flavour || flavour;
  root.dataset.line = line; root.dataset.flavour = flavour;
  $('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
  if (dir) closeShutter(from);
  if (newLine || !dir) setWord(!!dir); else kickWord();
  setPack(dir);
  const nameEl = $('[data-swap="name"]'); nameEl.toggleAttribute('data-long', flavourOf(flavour).name.length > 7);
  swapText(nameEl, flavourOf(flavour).name, dir, 0);
  swapText($('[data-swap="desc"]'), lineOf(line).desc, dir, 60);
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === flavour)));
  $$('[data-tabs] input').forEach((i) => { i.checked = i.value === line; });
  order.extras.clear();
  if (newLine || !dir) renderLine(!!dir);
  $('[data-sci-art]').className = `sci-art art a-${flavour}-${line}`;
  $('[data-demo]').innerHTML = `<div class="demo-stick"><div class="jelly"></div><div class="cut top">${stick(line, flavour)}</div><div class="cut body">${stick(line, flavour)}</div></div>`;
  renderPanel();
}
const step = (d) => { const i = FLAVOURS.findIndex((f) => f.id === flavour); show({ flavour: FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id }, d); };
const goFlavour = (id) => show({ flavour: id }, FLAVOURS.findIndex((f) => f.id === id) >= FLAVOURS.findIndex((f) => f.id === flavour) ? 1 : -1);
const goLine = (id) => show({ line: id }, LINES.findIndex((l) => l.id === id) >= LINES.findIndex((l) => l.id === line) ? 1 : -1);

/* ---- the parts of the page that follow the chosen line ---- */
function renderLine(animate) {
  const l = lineOf(line);
  $('[data-shelf]').innerHTML = FLAVOURS.map((f, i) => `
    <article class="item-card" style="--i:${i}">
      <button class="duo" type="button" data-open-flavour="${f.id}" aria-label="Make Sahsih ${l.name} ${f.name} yours">${box(l.id, f.id)}${stick(l.id, f.id)}</button>
      <div class="item-foot"><div><h3>${f.name}</h3><p>${money(CONFIG.boxPrice)}<small>box of 10</small></p></div>
      <button class="ico plus" type="button" data-quick="${f.id}" aria-label="Add a box of ${l.name} ${f.name} to cart">${icon('plus')}</button></div>
    </article>`).join('');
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
  if (!calm.matches) spin.style.transform = angle(drag.dx * .45);
});
function endDrag() {
  if (!drag) return;
  const { dx } = drag; drag = null; stage.classList.remove('dragging');
  if (Math.abs(dx) > 56) step(dx < 0 ? -1 : 1); else spin.style.transform = angle();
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

const how = $('[data-how]'); let beat = 0, beatTimer;
const setBeat = (n) => { beat = n; how.dataset.beat = n; };
new IntersectionObserver(([e]) => {   // tear, squeeze, carry on: only runs while it is on screen
  clearInterval(beatTimer);
  if (!e.isIntersecting || calm.matches) { setBeat(calm.matches ? 2 : 0); return; }
  setBeat(1); beatTimer = setInterval(() => setBeat((beat + 1) % 4), 1300);
}, { threshold: .35 }).observe(how);

const bar = $('[data-addbar]'), vis = { hero: true, buy: false };
const barSync = () => bar.classList.toggle('off', !vis.hero || vis.buy);
new IntersectionObserver(([e]) => { vis.hero = e.isIntersecting; barSync(); }).observe(hero);
new IntersectionObserver(([e]) => { vis.buy = e.isIntersecting; barSync(); }).observe($('.buy', panel));

/* ---- start ---- */
$('[data-set-price]').textContent = money(CONFIG.setPrice);
show({}, 0);
renderCart();
phone.addEventListener('change', () => setWord(false));
if (!calm.matches) {
  $$('svg path', word).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: 700, delay: 120 + i * 45, easing: OUT, fill: 'backwards' }));
  spin.animate([{ transform: `translateY(110vh) rotateX(-3deg) rotateY(${REST - 200}deg)` }, { transform: `translateY(0) ${angle()}` }], { duration: 1000, delay: 260, easing: OUT, fill: 'backwards' });
  lean.firstElementChild.animate([{ transform: 'translateY(130vh)' }, { transform: 'none' }], { duration: 720, delay: 620, easing: OUT, fill: 'backwards' });
}
