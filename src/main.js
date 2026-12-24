/* ------------------------------------------------------------------
   Edit here: prices, checkout, flavours.
   ------------------------------------------------------------------ */
const CONFIG = {
  currency: '$',
  boxPrice: 24,          // one box, 10 sticks
  setPrice: 105,         // The Full Set, five boxes
  email: 'hello@sahsih.com',
  checkoutUrl: '',       // paste a checkout link here; while empty, the cart opens an email with the order in it
};

const FLAVOURS = [
  { id: 'berry',      name: 'Berry',      word: 'Berry',     tag: 'Deep and jammy.',   line: 'Dark fruit, soft jelly, zero chalk.',      bg: '#6a2c91', size: [27, 45, 11.4, 41] },
  { id: 'mango',      name: 'Mango',      word: 'Mango',     tag: 'Thick and golden.', line: 'All of the fruit, none of the sticky hands.', bg: '#bd5600', size: [25, 42, 10.4, 38] },
  { id: 'pineapple',  name: 'Pineapple',  word: 'Pineapple', tag: 'Sharp, tropical.',  line: 'The loud one, and not sorry about it.',    bg: '#efb800', size: [17.5, 26, 6.4, 23] },
  { id: 'watermelon', name: 'Watermelon', word: 'Melon',     tag: 'Light, cooling.',   line: 'The easy one. It tends to go first.',      bg: '#bf2c53', size: [26, 43, 10.8, 39] },
  { id: 'citrus',     name: 'Citrus',     word: 'Citrus',    tag: 'Clean and bright.', line: 'The tidy one. Tastes like a fresh start.', bg: '#28752f', size: [24.5, 40, 10.2, 36] },
];
const COMMON = 'Milk thistle, electrolytes and B vitamins in 15\u00a0g. No water needed.';
const TIPS = {
  before: 'One stick on the way out.',
  during: 'Between the second round and the taxi.',
  after:  'Bedside, or the morning after.',
};

/* ---- helpers ---- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (n) => CONFIG.currency + n.toFixed(2);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const byId = (id) => FLAVOURS.find((f) => f.id === id);
document.documentElement.classList.add('js');

/* ---- build the repeated markup ---- */
$('[data-thumbs]').innerHTML = FLAVOURS.map((f) =>
  `<button type="button" data-pick="${f.id}" aria-pressed="false" aria-label="${f.name}" style="--c:${f.bg}"><img data-img="${f.id}" alt=""></button>`).join('');

$('[data-cards]').innerHTML = FLAVOURS.map((f, i) => `
  <article class="card" data-theme="${f.id}" data-reveal style="--dl:${(i % 3) * 0.09}s;--cw:${f.size[2]}vw;--cwm:${f.size[3]}vw">
    <div class="card-word" aria-hidden="true">${f.word}</div>
    <div class="card-pack"><img data-img="${f.id}" alt="Sahsih ${f.name} jelly stick" loading="lazy"></div>
    <h3>${f.name}</h3><p class="tag">${f.tag}</p>
    <button class="card-open" type="button" data-open-flavour="${f.id}" aria-label="Make ${f.name} yours"></button>
    <div class="card-foot"><p><strong>${money(CONFIG.boxPrice)}</strong><small>box of 10</small></p>
      <button class="plus" type="button" data-quick="${f.id}" aria-label="Add a box of ${f.name} to cart">${icon('plus')}</button></div>
  </article>`).join('') + `
  <article class="card set" id="full-set" data-reveal style="--dl:.18s">
    <div class="card-pack"><div class="fan">${FLAVOURS.map((f, i) => `<img data-img="${f.id}-pack" alt="" loading="lazy" style="--i:${i}">`).join('')}</div></div>
    <h3>The Full Set</h3><p class="tag">All five flavours, 50 sticks.</p>
    <button class="card-open" type="button" data-open-set aria-label="Choose The Full Set"></button>
    <div class="card-foot"><p><strong>${money(CONFIG.setPrice)}</strong><small>five boxes</small></p>
      <button class="plus" type="button" data-quick="set" aria-label="Add The Full Set to cart">${icon('plus')}</button></div>
  </article>`;

const shot = (img, alt, title, sub, quick) => `
  <figure class="shot"><button class="photo" type="button" data-zoom="${img}" aria-label="See ${title} up close"><img data-img="${img}" alt="${alt}" loading="lazy"></button>
  <figcaption><span>${title}<small>${sub}</small></span>${quick ? `<button class="pill ghost" type="button" data-quick="${quick}">Add</button>` : ''}</figcaption></figure>`;
$('[data-rail-track]').innerHTML =
  FLAVOURS.map((f) => shot(`box-${f.id}`, `Sahsih ${f.name} box, ten jelly sticks`, f.name, `10 × 15 g, ${money(CONFIG.boxPrice)}`, f.id)).join('') +
  shot('line-up', 'All five Sahsih jelly sticks with their fruit', 'The Full Set', `All five boxes, ${money(CONFIG.setPrice)}`, 'set');

const LETTERS = {{letters}};
const LIQUID = ['#b56cff', '#ff962b', '#ffd42a', '#ff5479', '#62d653', '#4a7dff'];
const liquid = $('[data-liquid]');
liquid.style.setProperty('--lr', LETTERS.ratio);
liquid.innerHTML = LETTERS.boxes.map(([x, y, w, h], i) =>
  `<div class="lt" style="--i:${i};--c:${LIQUID[i]};left:${x}%;top:${y}%;width:${w}%;height:${h}%;-webkit-mask-image:url(${IMG['l' + i]});mask-image:url(${IMG['l' + i]})"><div class="fill"></div><img src="${IMG['l' + i]}" alt=""></div>`).join('');

$$('img[data-img]').forEach((el) => { el.src = IMG[el.dataset.img]; });

/* ---- state ---- */
let current = 0;
const order = { size: 'box', when: 'before', extras: new Set(), qty: 1 };
let cart = [];
try { cart = JSON.parse(localStorage.getItem('sahsih-cart')) || []; } catch { /* storage blocked: cart lasts for this visit */ }
cart = Array.isArray(cart) ? cart.filter((l) => (l.id === 'set' || byId(l.id)) && l.qty > 0) : [];

/* ---- hero: swapping a flavour ---- */
const packHolder = $('[data-pack]'), ghost = $('[data-ghost]'), floats = $('[data-floats]'), stage = $('[data-stage]');
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)', EASE_IN = 'cubic-bezier(.55,0,.9,.4)';

function swapLine(el, text, dir, delay) {
  const old = $$(':scope > span', el);
  old.slice(0, -1).forEach((n) => n.remove());
  const out = old.at(-1), next = document.createElement('span');
  next.textContent = text;
  el.append(next);
  if (!out) return;
  if (calm.matches || !dir) { out.remove(); return; }
  out.setAttribute('aria-hidden', 'true');
  out.animate([{ transform: 'none' }, { transform: 'translateY(-112%)' }], { duration: 340, delay: delay * .4, easing: EASE_IN, fill: 'forwards' }).onfinish = () => out.remove();
  next.animate([{ transform: 'translateY(112%)' }, { transform: 'none' }], { duration: 760, delay: 330 + delay, easing: EASE_OUT, fill: 'backwards' });
}

function swapPack(f, dir) {
  const old = $$('img', packHolder);
  old.slice(0, -1).forEach((n) => n.remove());
  const out = old.at(-1), next = new Image();
  next.src = IMG[f.id]; next.alt = `Sahsih ${f.name} jelly stick`; next.draggable = false;
  packHolder.append(next);
  if (!out || calm.matches || !dir) { out?.remove(); return; }
  out.alt = '';
  out.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-46 * dir}%) rotate(${-13 * dir}deg) scale(.84)`, opacity: 0 }],
    { duration: 430, easing: EASE_IN, fill: 'forwards' }).onfinish = () => out.remove();
  next.animate([{ transform: `translateX(${64 * dir}%) rotate(${15 * dir}deg) scale(.82)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }],
    { duration: 1050, delay: 270, easing: EASE_OUT, fill: 'backwards' });
}

function swapWord(f, dir) {
  const old = $$(':scope > div', ghost);
  old.slice(0, -1).forEach((n) => n.remove());
  const out = old.at(-1), next = document.createElement('div');
  next.innerHTML = [...f.word].map((c) => `<b><i>${c}</i></b>`).join('');
  next.style.fontSize = `var(--w-${f.id})`;
  ghost.append(next);
  if (!out || calm.matches || !dir) { out?.remove(); return; }
  $$('i', out).forEach((n, i) => n.animate([{ transform: 'none' }, { transform: 'translateY(-104%)' }], { duration: 380, delay: i * 26, easing: EASE_IN, fill: 'forwards' }));
  setTimeout(() => out.remove(), 380 + 26 * 10);
  $$('i', next).forEach((n, i) => n.animate([{ transform: 'translateY(104%)' }, { transform: 'none' }], { duration: 850, delay: 360 + i * 48, easing: EASE_OUT, fill: 'backwards' }));
}

// x%, y%, size px, blur px, parallax depth, seconds, kind
const FLOATS = [
  [31, 20, 46, 0, 26, 9, 'cube'], [67.5, 24, 30, 0, 18, 7, 'drop'], [69, 47, 38, 0, 34, 8, 'cube'], [34, 66, 34, 1, 40, 10, 'drop'],
  [70, 76, 74, 4, 62, 11, 'cube'], [41, 11, 22, 0, 14, 8, 'drop'], [27.5, 80, 60, 3, 54, 12, 'drop'], [61, 12, 18, 0, 12, 9, 'drop'],
];
function swapFloats(f, dir) {
  floats.innerHTML = FLOATS.map(([x, y, s, b, d, t, k]) =>
    `<div class="float" style="left:${x}%;top:${y}%;width:${s}px;--d:${d};--t:${t}s;${b ? `filter:blur(${b}px);` : ''}">${k === 'cube' ? '<div class="cube"></div>' : `<img src="${IMG['drop-' + f.id]}" alt="">`}</div>`).join('');
  if (calm.matches) return;
  [...floats.children].forEach((n, i) => n.animate([{ transform: `translateX(${(dir || 1) * 90}px) scale(0)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 1000, delay: (dir ? 420 : 200) + i * 60, easing: EASE_OUT, fill: 'backwards' }));
}

function show(index, dir) {
  const next = (index + FLAVOURS.length) % FLAVOURS.length;
  if (dir && next === current) return;
  current = next;
  const f = FLAVOURS[current];
  document.documentElement.dataset.flavour = f.id;
  $('meta[name="theme-color"]').content = f.bg;
  swapPack(f, dir); swapWord(f, dir); swapFloats(f, dir);
  swapLine($('[data-line="name"]'), f.name, dir, 0);
  $('[data-line="name"]').lastElementChild.style.fontSize = f.name.length > 8 ? '.84em' : '';
  swapLine($('[data-line="tag"]'), f.tag, dir, 60);
  swapLine($('[data-line="desc"]'), `${f.line} ${COMMON}`, dir, 120);
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === f.id)));
  $('[data-bar]').style.transform = `translateX(${current * 100}%)`;
  $$('[data-img-current]').forEach((el) => { el.src = IMG[f.id]; });
  order.extras.clear();
  renderPanel();
}
const step = (d) => show(current + d, d);
const go = (id) => { const i = FLAVOURS.findIndex((f) => f.id === id); show(i, i >= current ? 1 : -1); };

/* ---- configurator ---- */
const unit = () => (order.size === 'set' ? CONFIG.setPrice : CONFIG.boxPrice);
const total = () => (unit() + order.extras.size * CONFIG.boxPrice) * order.qty;
let shownPrice = CONFIG.boxPrice, priceRaf;

function countTo(target) {
  const el = $('[data-price]'), from = shownPrice, t0 = performance.now();
  cancelAnimationFrame(priceRaf);
  if (calm.matches || from === target) { shownPrice = target; el.textContent = money(target); return; }
  (function tick(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / 600));
    shownPrice = from + (target - from) * (1 - (1 - p) ** 3);
    el.textContent = money(shownPrice);
    if (p < 1) priceRaf = requestAnimationFrame(tick);
  })(t0);
}

function renderPanel() {
  const f = FLAVOURS[current], set = order.size === 'set';
  $('[data-addons]').innerHTML = FLAVOURS.filter((x) => x !== f).map((x) =>
    `<label><input type="checkbox" value="${x.id}" ${order.extras.has(x.id) ? 'checked' : ''}><i>${icon('check')}</i>${x.name}<b>+${money(CONFIG.boxPrice)}</b></label>`).join('');
  $('[data-price-unit]').textContent = set ? 'all five boxes' : 'box of 10';
  $('[data-bar-name]').textContent = set ? 'The Full Set' : f.name;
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
  else if (t.name === 'when') { order.when = t.value; $('[data-tip]').textContent = TIPS[t.value]; }
  else if (t.type === 'checkbox') { order.extras[t.checked ? 'add' : 'delete'](t.value); renderTotals(); }
});
panel.addEventListener('submit', (e) => { e.preventDefault(); addOrder(); });
function addOrder() {
  const main = order.size === 'set' ? 'set' : FLAVOURS[current].id;
  const extras = [...order.extras];
  [main, ...extras].forEach((id) => addLine(id, order.qty));
  toast(`${label(main)}${extras.length ? ` + ${extras.length} more` : ''} added to your cart`);
  order.qty = 1; order.extras.clear(); renderPanel(); saveCart();
}

/* ---- cart ---- */
const label = (id) => (id === 'set' ? 'The Full Set' : byId(id).name);
const priceOf = (id) => (id === 'set' ? CONFIG.setPrice : CONFIG.boxPrice);
const subtotal = () => cart.reduce((n, l) => n + priceOf(l.id) * l.qty, 0);
function addLine(id, qty) {
  const line = cart.find((l) => l.id === id);
  if (line) line.qty += qty; else cart.push({ id, qty });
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
  $('[data-cart-list]').innerHTML = cart.map((l) => `
    <li class="item"><div class="item-pic" ${l.id === 'set' ? 'style="--bg:#17111d;--glow:#46305a"' : `data-theme="${l.id}"`}><img src="${IMG[l.id === 'set' ? 'berry-pack' : l.id]}" alt=""></div>
      <div><strong>${label(l.id)}</strong><small>${l.id === 'set' ? '5 boxes, 50 sticks' : 'Box of 10 sticks'}</small>
        <div class="stepper"><button type="button" data-line-qty="-1" data-id="${l.id}" aria-label="One fewer ${label(l.id)}">${icon('minus')}</button><output>${l.qty}</output><button type="button" data-line-qty="1" data-id="${l.id}" aria-label="One more ${label(l.id)}">${icon('plus')}</button></div></div>
      <div class="sum">${money(priceOf(l.id) * l.qty)}<button type="button" data-remove="${l.id}" aria-label="Remove ${label(l.id)}">${icon('trash')}</button></div></li>`).join('');
  const empty = !cart.length;
  $('[data-cart-list]').hidden = empty; $('[data-cart-foot]').hidden = empty; $('[data-cart-empty]').hidden = !empty;
  $('[data-subtotal]').textContent = money(subtotal());
  const link = $('[data-checkout]');
  if (CONFIG.checkoutUrl) { link.href = CONFIG.checkoutUrl; $('[data-checkout-label]').textContent = 'Checkout'; } else {
    const body = `Hi Sahsih,\n\nI'd like to order:\n${cart.map((l) => `${l.qty} x ${label(l.id)} (${money(priceOf(l.id) * l.qty)})`).join('\n')}\n\nSubtotal: ${money(subtotal())}\n\nDeliver to:\n`;
    link.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Sahsih order')}&body=${encodeURIComponent(body)}`;
  }
}

let toastTimer;
function toast(text) {
  const el = $('[data-toast]');
  el.textContent = text; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---- clicks ---- */
const dialogs = { cart: $('[data-cart]'), menu: $('[data-menu]'), box: $('[data-lightbox]') };
const toHero = () => $('#hero').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a');
  if (!t) { if (e.target instanceof HTMLDialogElement) e.target.close(); return; }
  const d = t.dataset;
  if (d.step) step(+d.step);
  else if (d.pick) go(d.pick);
  else if (d.qty) { order.qty = Math.min(20, Math.max(1, order.qty + +d.qty)); renderTotals(); }
  else if ('barAdd' in d) addOrder();
  else if (d.quick) { addLine(d.quick, 1); saveCart(); toast(`${label(d.quick)} added to your cart`); }
  else if (d.openFlavour) { $('[name="size"][value="box"]').checked = true; order.size = 'box'; go(d.openFlavour); renderPanel(); toHero(); }
  else if ('openSet' in d) { $('[name="size"][value="set"]').checked = true; order.size = 'set'; renderPanel(); toHero(); }
  else if ('openCart' in d) dialogs.cart.showModal();
  else if ('openMenu' in d) dialogs.menu.showModal();
  else if (d.lineQty) { const l = cart.find((x) => x.id === d.id); l.qty += +d.lineQty; if (l.qty < 1) cart = cart.filter((x) => x !== l); saveCart(); refocus(d.id, d.lineQty); }
  else if (d.remove) { cart = cart.filter((x) => x.id !== d.remove); saveCart(); $('[data-close]', dialogs.cart).focus(); }
  else if (d.zoom) { const im = $('[data-lightbox-img]'); im.src = IMG[d.zoom]; im.alt = $('img', t).alt; dialogs.box.showModal(); }
  else if (d.rail) rail.scrollBy({ left: +d.rail * rail.clientWidth * .6, behavior: calm.matches ? 'auto' : 'smooth' });
  if ('close' in d || t.closest('.menu nav')) t.closest('dialog').close();
});
function refocus(id, dir) { ($(`[data-line-qty="${dir}"][data-id="${id}"]`) || $('[data-close]', dialogs.cart)).focus(); }

/* ---- drag, swipe and arrow keys ---- */
let drag = null;
stage.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, dx: 0 }; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x;
  if (!calm.matches) packHolder.style.transform = `translateX(${drag.dx * .55}px) rotate(${drag.dx * .03}deg)`;
});
function endDrag() {
  if (!drag) return;
  const { dx } = drag; drag = null; stage.classList.remove('dragging');
  const from = packHolder.style.transform; packHolder.style.transform = '';
  if (from && !calm.matches) packHolder.animate([{ transform: from }, { transform: 'none' }], { duration: 620, easing: EASE_OUT });
  if (Math.abs(dx) > 56) step(dx < 0 ? 1 : -1);
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
$('#hero').addEventListener('keydown', (e) => {
  if (e.target.matches('input')) return;
  if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
});

/* ---- gentle parallax, desktop pointers only ---- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const loop = () => {
    x += (tx - x) * .08; y += (ty - y) * .08;
    floats.style.setProperty('--px', `${x.toFixed(3)}px`); floats.style.setProperty('--py', `${y.toFixed(3)}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .003 ? requestAnimationFrame(loop) : 0;
  };
  $('#hero').addEventListener('pointermove', (e) => {
    if (calm.matches) return;
    tx = .5 - e.clientX / innerWidth; ty = .5 - e.clientY / innerHeight;
    raf ||= requestAnimationFrame(loop);
  });
}

/* ---- things that react to scrolling ---- */
const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });
$$('[data-reveal]').forEach((el) => seen.observe(el));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { liquid.classList.add('go'); o.disconnect(); } }, { threshold: .35 }).observe(liquid);

const bar = $('[data-addbar]'), vis = { hero: true, buy: false };
const barSync = () => bar.classList.toggle('off', !vis.hero || vis.buy);
new IntersectionObserver(([e]) => { vis.hero = e.isIntersecting; barSync(); }).observe($('#hero'));
new IntersectionObserver(([e]) => { vis.buy = e.isIntersecting; barSync(); }).observe($('.buy', panel));

const rail = $('[data-rail-track]');
const railEnds = [$('.shot', rail), $$('.shot', rail).at(-1)];
const railWatch = new IntersectionObserver((list) => list.forEach((e) => {
  $(`[data-rail="${e.target === railEnds[0] ? -1 : 1}"]`).disabled = e.intersectionRatio > .95;
}), { root: rail, threshold: [0, .95, 1] });
railEnds.forEach((el) => railWatch.observe(el));

/* ---- start ---- */
const sizes = FLAVOURS.map((f) => `--w-${f.id}:${f.size[0]}vw`).join(';'), small = FLAVOURS.map((f) => `--w-${f.id}:${f.size[1]}vw`).join(';');
document.head.append(Object.assign(document.createElement('style'), { textContent: `.ghost-word{${sizes}}@media (max-width:860px){.ghost-word{${small}}}` }));
$('[data-line="name"]').innerHTML = $('[data-line="tag"]').innerHTML = $('[data-line="desc"]').innerHTML = '';
show(0, 0);
renderCart();
if (!calm.matches) packHolder.firstElementChild.animate([{ transform: 'translateY(60px) scale(.86) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, easing: EASE_OUT, fill: 'backwards' });
