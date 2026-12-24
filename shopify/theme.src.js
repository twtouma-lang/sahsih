/* Sahsih theme. build_shopify.py turns this file into assets/theme.js: the @use lines are filled with the same code the website runs.
   Products, prices, addresses and texts come from snippets/store-data.liquid. */
(() => {
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const data = JSON.parse($('#sahsih-data').textContent);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const safe = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const text = (key, fill = {}) => Object.entries(fill).reduce((s, [k, v]) => s.replace(`[${k}]`, () => v), data.text[key]);

/* ---- products ---- */
const WORDS = {{letters}};
const PACK = { night: ['Hangover', 'jelly', 'sticks'], run: ['Running', 'jelly', 'sticks'], hydrate: ['Electrolyte', 'jelly', 'sticks'] };   // printed on the box
const LINES = Object.keys(PACK).map((id) => ({ id, pack: PACK[id], ...data.lines[id] }));
const FLAVOURS = Object.entries(data.flavours).map(([id, name]) => ({ id, name }));
const flavourOf = (id) => FLAVOURS.find((f) => f.id === id);
const lineOf = (id) => LINES.find((l) => l.id === id);
const variantOf = (l, slot) => lineOf(l).variants[slot];
const priceOf = (l, slot) => variantOf(l, slot)?.price ?? (slot === 'set' ? 10500 : 2400);      // the launch price, until the products are in the store
const urlOf = (l, slot) => { const { url } = lineOf(l), v = variantOf(l, slot); return url ? url + (v ? `?variant=${v.id}` : '') : null; };
const label = (l, slot) => `${lineOf(l).name} ${slot === 'set' ? text('full_set') : flavourOf(slot).name}`;
const known = new Map(LINES.flatMap((l) => Object.entries(l.variants).map(([slot, v]) => [v.id, [l.id, slot]])));

/* 123456 cents, as the store writes them, shows where the symbol, the thousands mark and the decimals go */
const money = (() => {
  const sample = new DOMParser().parseFromString(data.money, 'text/html').body.textContent, shown = /\d(?:.*\d)?/.exec(sample), digits = shown[0].replace(/\D/g, ''), marks = shown[0].match(/\D/g) || [], cents = digits.length > 4;
  const point = cents ? marks.pop() : '', group = marks[0] || '', before = sample.slice(0, shown.index), after = sample.slice(shown.index + shown[0].length);
  return (n) => { const [whole, part] = (n / 100).toFixed(cents ? 2 : 0).split('.'); return before + whole.replace(/\B(?=(\d{3})+$)/g, group) + (part ? point + part : '') + after; };
})();

/* @use packs */

const PACKS = {
  box: (l, f) => box(l, f),
  duo: (l, f) => box(l, f) + stick(l, f),
  trio: (l) => FLAVOURS.slice(0, 3).map((f) => stick(l, f.id)).join(''),
  fan: (l) => FLAVOURS.map((f) => stick(l, f.id)).join(''),
};
function fill(el, pack = el.dataset.pack) {
  if (el.dataset.made === pack) return;
  const [kind, l, f] = pack.split(' '); el.dataset.pack = el.dataset.made = pack; el.innerHTML = PACKS[kind](l, f);
}

/* ---- what is chosen ---- */
let line = lineOf(root.dataset.line) ? root.dataset.line : 'night';
let flavour = flavourOf(root.dataset.flavour) ? root.dataset.flavour : 'berry';
const order = { size: 'box', extras: new Set(), qty: 1 };
const isProduct = data.page === 'product', isHome = data.page === 'index';

/* @use press */

/* ---- cart: Shopify keeps it, this only asks and shows ---- */
let cart = data.count ? null : { items: [], item_count: 0, total_price: 0 }, queue = Promise.resolve();
async function ask(url, body) {
  const r = await fetch(`${url}.js`, { cache: 'no-store', method: body ? 'POST' : 'GET', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const answer = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(typeof answer.description === 'string' ? answer.description : answer.message || ''), { fromStore: true });
  return answer;
}
const inTurn = (job) => { const p = queue.then(job); queue = p.catch(() => {}); return p; };     // one request at a time, in the order of the clicks
const refresh = () => inTurn(async () => { cart = await ask(data.routes.cart); renderCart(); });
const wentWrong = (e) => { refresh().catch(() => {}); toast((e.fromStore && e.message) || text('error')); return false; };

async function add(items, said, button) {
  if (items.some((i) => !i.id)) { toast(text(data.design ? 'connect' : 'unavailable')); return false; }
  if (button?.getAttribute('aria-busy')) return false;
  button?.setAttribute('aria-busy', 'true');
  try { await inTurn(() => ask(data.routes.add, { items })); await refresh(); toast(said); return true; } catch (e) { return wentWrong(e); } finally { button?.removeAttribute('aria-busy'); }
}
async function setQuantity(key, quantity, focus) {
  $$('[data-cart-list] .item,[data-co-list] .item').find((li) => li.dataset.key === key)?.setAttribute('aria-busy', 'true');
  try { await inTurn(async () => { cart = await ask(data.routes.change, { id: key, quantity }); renderCart(); }); } catch (e) { wentWrong(e); }
  ($$('[data-line-qty]').find((b) => b.dataset.id === key && b.dataset.lineQty === focus) || $('[data-co-list] button') || $('[data-cart] [data-close]'))?.focus();
}
const cartRows = () => cart.items.map((i) => {
  const [l, slot] = known.get(i.variant_id) || [], set = slot === 'set', name = safe(l ? label(l, slot) : i.product_title);
  const pic = l ? PACKS[set ? 'trio' : 'box'](l, slot) : i.image ? `<img src="${safe(i.image.replace(/(\?|$)/, (m) => (m ? '?width=160&' : '?width=160')))}" alt="" width="70" loading="lazy">` : '';
  const notes = [l ? text(set ? 'set_detail' : 'box_detail') : i.product_has_only_default_variant ? '' : i.variant_title,
    ...Object.entries(i.properties || {}).filter(([k, v]) => v && !k.startsWith('_')).map(([k, v]) => `${k}: ${v}`), i.selling_plan_allocation?.selling_plan.name,
    ...(i.line_level_discount_allocations || []).map((d) => `${d.discount_application.title} (-${money(d.amount)})`)].filter(Boolean);
  const key = safe(i.key), step = (by, sign, say) => `<button type="button" data-line-qty="${by}" data-id="${key}" data-to="${i.quantity + by}" aria-label="${text(say, { item: name })}">${icon(sign)}</button>`;
  return `<li class="item" data-key="${key}"><div class="item-pic">${pic}</div>
    <div><strong>${name}</strong>${notes.map((n) => `<small>${safe(n)}</small>`).join('')}
      <div class="stepper">${step(-1, 'minus', 'fewer')}<output>${i.quantity}</output>${step(1, 'plus', 'more')}</div></div>
    <div class="sum">${i.original_line_price > i.final_line_price ? `<s>${money(i.original_line_price)}</s>` : ''}${money(i.final_line_price)}<button type="button" data-remove="${key}" aria-label="${text('remove', { item: name })}">${icon('trash')}</button></div></li>`;
}).join('');
function renderCart() {
  $$('[data-cart-count]').forEach((el) => {
    if (el.textContent !== String(cart.item_count)) { el.textContent = cart.item_count; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  });
  renderCheckout();
  const list = $('[data-cart-list]'); if (!list) return;
  list.innerHTML = cartRows();
  const empty = !cart.items.length;
  list.hidden = empty; $('[data-cart-foot]').hidden = empty; $('[data-cart-empty]').hidden = !empty;
  $('[data-cart-offers]').innerHTML = (cart.cart_level_discount_applications || []).map((d) => `<li><span>${safe(d.title)}</span><span>-${money(d.total_allocated_amount)}</span></li>`).join('');
  $('[data-subtotal]').textContent = money(cart.total_price);
}
function openCart() {
  const el = $('[data-cart]'); if (!el) return false;
  if (cart) renderCart(); else { ['list', 'foot', 'empty'].forEach((n) => { $(`[data-cart-${n}]`).hidden = true; }); refresh().catch(wentWrong); }
  el.showModal(); return true;
}

/* ---- checkout: the cart page takes the details. With an order service (order-api/) it places the order there, without one it opens Shopify's checkout filled in ---- */
const co = $('[data-co]'), coForm = $('[data-co-form]'), coText = co && JSON.parse($('[data-co-text]').textContent);
const coSay = (key, fill = {}) => Object.entries(fill).reduce((s, [k, v]) => s.replace(`[${k}]`, () => v), coText[key]);
const DRAFT = 'sahsih-checkout', NEEDED = ['email', 'phone', 'first', 'last', 'address1', 'city'], KEPT = [...NEEDED, 'address2', 'region', 'note'];
let totals = null, placed = false, sending = false, asked = 0;
const handsOver = !!co && !co.dataset.api;
function renderCheckout() {
  if (!co || placed) return;
  if (!cart.items.length || (cart.total_discount && !handsOver)) { location.reload(); return; }      // the empty cart, and carts Shopify has to work out, are drawn by the server
  const { fee, freeFrom, tax } = co.dataset, subtotal = cart.total_price, free = handsOver ? 0 : +freeFrom;
  totals = { subtotal, shipping: handsOver ? null : free && subtotal >= free ? 0 : +fee, tax: Math.round(subtotal * tax / 100) };
  totals.total = totals.subtotal + totals.shipping + totals.tax;
  $('[data-co-list]').innerHTML = cartRows(); $('[data-co-list]').removeAttribute('aria-busy');
  const left = $('[data-co-free]'); left.hidden = !free; if (free) left.textContent = totals.shipping ? coSay('free_left', { amount: money(free - subtotal) }) : coSay('free_reached');
  renderSums(); coAlert(''); if (handsOver) askDelivery();
}
/* what Shopify will charge for delivery */
async function askDelivery() {
  const turn = ++asked, mine = totals; let price = null;
  try {
    const r = await fetch(`${data.routes.cart}/shipping_rates.json?${new URLSearchParams({ 'shipping_address[country]': 'Lebanon', 'shipping_address[province]': '', 'shipping_address[zip]': '' })}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
    const { shipping_rates: rates } = await r.json(); if (r.ok && rates.length) price = Math.min(...rates.map((x) => Math.round(parseFloat(x.price) * 100)));
  } catch { /* the next page says it */ }
  if (turn !== asked) return;
  if (price === null) { $('[data-co-shipping]').textContent = coSay('next_page'); return; }
  mine.shipping = price; mine.total = mine.subtotal + price + mine.tax; renderSums();
}
function renderSums() {
  $('[data-co-subtotal]').textContent = money(totals.subtotal); const known = totals.shipping !== null;
  $('[data-co-shipping]').textContent = !known ? '' : totals.shipping ? money(totals.shipping) : coSay('free'); $('[data-co-total-row]').hidden = !known;
  $('[data-co-tax-row]').hidden = !totals.tax; $('[data-co-tax]').textContent = money(totals.tax); $('[data-co-total]').textContent = money(totals.total);
}
function coAlert(said, other) { const el = $('[data-co-alert]'); el.textContent = said; el.hidden = !said; $('[data-co-other]').hidden = !other; }
const phoneDigits = (v) => v.replace(/\D/g, '').replace(/^00/, '').replace(/^961/, '').replace(/^0/, ''), phoneOk = (v) => /^\d{7,8}$/.test(phoneDigits(v));
function coCheck(el) {
  const v = el.value.trim(), bad = !v ? 'missing' : (el.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) || (el.name === 'phone' && !phoneOk(v)) ? 'bad' : '';
  el.setAttribute('aria-invalid', String(!!bad)); $(`#co-${el.name}-err`).textContent = bad && coSay(`${el.name}_${bad}`); return !bad;
}
function coBusy(on) {
  sending = on; $('[data-co-label]').textContent = coSay(handsOver ? (on ? 'opening' : 'go_on') : on ? 'sending' : 'place'); $('[type="submit"]', coForm).setAttribute('aria-busy', String(on));
  $('[data-co-list]').inert = on;
}
async function placeOrder() {
  const f = coForm.elements, wrong = NEEDED.map((n) => f[n]).filter((el) => !coCheck(el));
  if (wrong.length) { coAlert(coSay('details')); wrong[0].focus(); return; }
  if (sending) return;
  if (!totals) { coAlert(coSay('failed'), true); refresh().catch(() => {}); return; }      // the cart has not loaded
  coBusy(true); coAlert('');
  if (handsOver) { handOver(f); return; }
  let r, answer;
  try {
    await queue;                                       // a quantity that is still on its way
    if (!cart.items.length) return;
    r = await fetch(co.dataset.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      ...Object.fromEntries(KEPT.map((n) => [n, f[n].value])), news: f.news.checked, company: f.company.value, expected: totals.total,
      lines: cart.items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })) }) });
    answer = await r.json();
  } catch { coAlert(coSay('offline'), true); return; } finally { coBusy(false); }
  if (!r.ok || !answer.ok) {
    if (answer.totals) { totals = answer.totals; renderSums(); }
    (answer.fields || []).forEach((n) => { if (NEEDED.includes(n)) { f[n].setAttribute('aria-invalid', 'true'); $(`#co-${n}-err`).textContent = coSay(`${n}_missing`); } });
    coAlert(answer.error || coSay('failed'), r.status >= 500); return;
  }
  placed = true;
  try { sessionStorage.removeItem(DRAFT); } catch {}
  $('[data-co-done-text]').textContent = coSay('done', { order: answer.name || '', phone: answer.phone || f.phone.value, amount: money(answer.total ?? totals.total) });
  if (answer.statusUrl) { const a = $('[data-co-status]'); a.href = answer.statusUrl; a.hidden = false; }
  coForm.hidden = $('[data-co-top]').hidden = true; const done = $('[data-co-done]'); done.hidden = false; scrollTo(0, 0); done.focus({ preventScroll: true });
  inTurn(async () => { cart = await ask('/cart/clear', {}); renderCart(); }).catch(() => {});
}
/* Shopify's checkout reads the details from the link. The area and the delivery notes travel as the order's note */
async function handOver(f) {
  try {
    await queue; if (!cart.items.length) { coBusy(false); return; }
    const of = (n) => f[n].value.trim();
    await ask('/cart/update', { note: [of('region') && `Area: ${of('region')}`, of('note')].filter(Boolean).join('\n') });
    const to = { first_name: of('first'), last_name: of('last'), address1: of('address1'), address2: of('address2'), city: of('city'), country: 'LB', phone: `+961${phoneDigits(of('phone'))}` };
    const fill = new URLSearchParams({ 'checkout[email]': of('email') }); Object.entries(to).forEach(([k, v]) => { if (v) fill.set(`checkout[shipping_address][${k}]`, v); });
    location.assign(`${$('[data-co-other] a').getAttribute('href')}?${fill}`);
  } catch { coBusy(false); coAlert(coSay('failed'), true); }
}
if (co) {
  coForm.noValidate = true;
  addEventListener('pageshow', (e) => { if (e.persisted && sending) coBusy(false); });      // back from Shopify's page
  try { const d = JSON.parse(sessionStorage.getItem(DRAFT)) || {}; KEPT.forEach((n) => { if (d[n]) coForm.elements[n].value = d[n]; }); } catch {}
  coForm.addEventListener('input', ({ target: t }) => {
    if (t.getAttribute('aria-invalid') === 'true') coCheck(t);
    try { sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(KEPT.map((n) => [n, coForm.elements[n].value])))); } catch {}
  });
  coForm.addEventListener('focusout', ({ target: t }) => { if (NEEDED.includes(t.name) && t.value) coCheck(t); });
  coForm.addEventListener('submit', (e) => { e.preventDefault(); placeOrder(); });
}

let toastTimer;
function toast(said) {
  const el = $('[data-toast]'); if (!el || !said) return;
  if ($('dialog[open]')) $('dialog[open]').append(el); else if (el.parentElement !== document.body) document.body.append(el);     // an open drawer covers everything that is not in it
  void el.offsetWidth; el.textContent = said; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400 + Math.max(0, said.length - 40) * 45);
}

/* ------------------------------------------------------------------
   Everything that is tied to the page. The theme editor swaps sections while the page is open,
   so this can be stopped and started again.
   ------------------------------------------------------------------ */
let app, opened = false;
function start() {
  const off = new AbortController(), on = (el, type, fn, how) => el.addEventListener(type, fn, { ...how, signal: off.signal });
  const watchers = [], watch = (fn, how, ...els) => { const o = new IntersectionObserver(fn, how); els.forEach((el) => o.observe(el)); watchers.push(o); return o; };
  const hero = $('#hero'), word = $('[data-word]'), panel = $('[data-panel]'), how = $('[data-how]');
  const shot = $('[data-shot]'), lean = $('[data-lean]'), stage = $('[data-stage]');
  const vis = { hero: !!hero, buy: false, how: false }; let settle;
  if (panel) order.size = panel.dataset.size === 'set' ? 'set' : 'box';

  /* @use word */
  /* @use sweep */
  /* @use box */
  /* @use melt */

  on(document, 'click', (e) => { if (sweeping && e.target === root) { missed = [e.clientX, e.clientY]; sweeping.hurry(); } });
  let scrolled = -1e4; ['wheel', 'touchmove'].forEach((t) => on(window, t, () => { scrolled = performance.now(); sweeping?.hurry(); }, { passive: true }));

  /* on a product page the explanation can show another line than the product */
  let reading = null;
  const read = (id) => { reading = id; melt(() => holdPlace(renderLine)); };

  /* puts the whole page in step with the chosen line and flavour */
  function paintPage() {
    root.dataset.line = line; root.dataset.flavour = flavour;
    try { sessionStorage.setItem('sahsih-look', `${line}-${flavour}`); } catch { /* storage blocked: other pages open in the first colours */ }
    const bar = $('meta[name="theme-color"]'); if (bar) bar.content = getComputedStyle(document.body).backgroundColor;
    $$('[data-tabs] input').forEach((i) => { i.checked = i.value === (i.name === 'line-science' ? reading || line : line); });
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === flavour)));
    if (hero) {
      const say = (key, words) => { const el = $(`[data-swap="${key}"] > span`); if (el && el.textContent !== words) el.textContent = words; };
      const { name } = flavourOf(flavour); $('[data-swap="name"]').toggleAttribute('data-long', name.length > 7);
      say('name', name); say('desc', lineOf(line).desc);
      setWord(); rest(); paintPack(); renderPanel();
    }
    renderLine();
    $$('[data-sci-art]').forEach((cut) => {
      const old = cut.lastElementChild; $$('i', cut).slice(0, -1).forEach((n) => n.remove());
      cut.insertAdjacentHTML('beforeend', `<i class="sci-art art a-${flavour}-${line}"></i>`);
      if (!root.classList.contains('glide')) old?.remove();
      else if (old) { cut.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-in-out' }); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => old.remove(), () => {}); }
    });
  }
  /* the parts of the page that follow the chosen line */
  function renderLine() {
    const l = lineOf(line);
    $$('[data-card]').forEach((card) => {
      const f = card.dataset.card, item = label(line, f), link = $('.duo', card), quick = $('[data-quick]', card), v = variantOf(line, f);
      fill(link, `duo ${line} ${f}`); link.href = urlOf(line, f) || '#hero'; link.setAttribute('aria-label', text('make_yours', { item }));
      $('[data-card-price]', card).textContent = money(priceOf(line, f));
      quick.disabled = !!v && !v.ok; quick.setAttribute('aria-label', quick.disabled ? `${item}: ${text('sold_out')}` : text('quick', { item }));
    });
    $$('.set').forEach((set) => {
      const v = variantOf(line, 'set'), gone = !!v && !v.ok, said = $('[data-set-text]', set), button = $('[data-quick]', set), name = $('[data-set-button]', set);
      fill($('.set-fan', set), `fan ${line}`); said.textContent = said.dataset.setText.replace('[line]', l.name);
      $('[data-set-price]', set).textContent = money(priceOf(line, 'set')); button.disabled = gone; name.textContent = gone ? text('sold_out') : name.dataset.setButton;
    });
    $$('[data-for-line]').forEach((el) => { el.hidden = el.dataset.forLine !== (reading || line); });
  }

  function show(next, dir, { byItself = false, top = false } = {}) {
    const was = line + flavour; line = next.line || line; flavour = next.flavour || flavour;
    if (dir && was === line + flavour && !top) return;
    if (dir && !byItself) cycle.hold();
    order.extras.clear();
    $('.hero-copy')?.setAttribute('aria-live', byItself ? 'off' : 'polite');
    if (!dir) paintPage();
    else if (byItself && !vis.hero) melt(() => { holdPlace(paintPage); demo.refresh(); });
    else sweep(() => { if (top) { scrollTo({ top: 0, behavior: 'instant' }); paintPage(); } else holdPlace(paintPage); demo.refresh(); }, dir);
    if (dir) noteVariant();
  }
  const noteVariant = () => { const v = isProduct && !data.design && variantOf(line, slot()); if (v) history.replaceState(history.state, '', `${location.pathname}?variant=${v.id}`); };     // a copied link opens on the same choice
  const at = (list, id) => list.findIndex((x) => x.id === id);
  const step = (d, more) => show({ flavour: FLAVOURS[(at(FLAVOURS, flavour) + d + FLAVOURS.length) % FLAVOURS.length].id }, d, more);
  const goFlavour = (id, more) => show({ flavour: id }, at(FLAVOURS, id) >= at(FLAVOURS, flavour) ? 1 : -1, more);
  const goLine = (id, more) => show({ line: id }, at(LINES, id) >= at(LINES, line) ? 1 : -1, more);

  /* ---- order panel ---- */
  const slot = () => (order.size === 'set' ? 'set' : flavour);
  let shownPrice = priceOf(line, slot()), priceRaf;
  function countTo(target) {
    const el = $('[data-price]'), from = shownPrice, t0 = performance.now();
    cancelAnimationFrame(priceRaf);
    if (calm.matches || from === target) { shownPrice = target; el.textContent = money(target); return; }
    (function tick(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / 420));
      shownPrice = from + (target - from) * (1 - (1 - p) ** 4); el.textContent = money(shownPrice);
      if (p < 1) priceRaf = requestAnimationFrame(tick);
    })(t0);
  }
  function renderPanel() {
    if (!panel) return;
    const f = flavourOf(flavour), l = lineOf(line), set = order.size === 'set', v = variantOf(line, slot()), gone = !!v && !v.ok;
    $$('[name="size"]', panel).forEach((i) => { i.checked = i.value === order.size; });
    $('[data-variant]', panel).value = v?.id || '';
    $('[data-addon-label]', panel).textContent = text('addon', { flavour: f.name });
    $('[data-addons]', panel).innerHTML = LINES.filter((x) => x !== l).map((x) => {
      const w = variantOf(x.id, flavour), out = !!w && !w.ok; if (out) order.extras.delete(x.id);
      return `<label><input type="checkbox" value="${x.id}" ${order.extras.has(x.id) ? 'checked' : ''} ${out ? 'disabled' : ''}><i>${icon('check')}</i>${safe(x.name)}<b>${out ? text('sold_out') : `+${money(priceOf(x.id, flavour))}`}</b></label>`;
    }).join('');
    $('[data-price-unit]').textContent = text(set ? 'all_boxes' : 'box');
    const was = $('[data-was]'); was.hidden = !(v?.was > v?.price); was.textContent = was.hidden ? '' : money(v.was);
    $('[data-bar-name]').textContent = `${l.name}, ${set ? text('full_set') : f.name}`; $('[data-bar-detail]').textContent = text(set ? 'all_flavours' : 'box');
    $$('[data-add],[data-bar-add]').forEach((b) => { b.disabled = gone; }); $$('[data-add-label]').forEach((b) => { b.textContent = text(gone ? 'sold_out' : 'add'); });
    countTo(priceOf(line, slot())); renderTotals();
  }
  function renderTotals() {
    $('[data-qty-out]').textContent = order.qty; $('[data-qty="-1"]').disabled = order.qty <= 1;
    const each = [...order.extras].reduce((n, l) => n + priceOf(l, flavour), priceOf(line, slot()));
    $$('[data-total]').forEach((el) => { el.textContent = money(each * order.qty); });
  }
  async function addOrder(button) {
    const wanted = [[line, slot()], ...[...order.extras].map((l) => [l, flavour])], more = wanted.length - 1, item = label(...wanted[0]);
    const done = await add(wanted.map(([l, s]) => ({ id: variantOf(l, s)?.id, quantity: order.qty })), more ? text('added_more', { item, count: more }) : text('added', { item }), button);
    if (done) { order.qty = 1; order.extras.clear(); renderPanel(); }
  }
  if (panel) {
    on(panel, 'change', ({ target: t }) => {
      if (t.name === 'size') { order.size = t.value; renderPanel(); noteVariant(); }
      else if (t.type === 'checkbox') { order.extras[t.checked ? 'add' : 'delete'](t.value); renderTotals(); }
    });
    on(panel, 'submit', (e) => { e.preventDefault(); addOrder($('[data-add]', panel)); });
  }

  /* ---- drag to turn the box, swipe far enough to change flavour ---- */
  let drag = null;
  if (hero) {
    let sized; const size = new ResizeObserver(() => { clearTimeout(sized); sized = setTimeout(paintPack, 160); }); size.observe(shot); watchers.push(size);
    on(stage, 'pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, dx: 0 }; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
    on(stage, 'pointermove', (e) => { if (!drag) return; drag.dx = e.clientX - drag.x; if (!calm.matches) turnTo(drag.dx * .45); });
    const drop = () => { if (!drag) return; const { dx } = drag; drag = null; stage.classList.remove('dragging'); if (Math.abs(dx) > 56) step(dx < 0 ? -1 : 1); else turnTo(0, 700); };
    on(stage, 'pointerup', drop); on(stage, 'pointercancel', drop);
    on(hero, 'keydown', (e) => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
  }

  /* ---- things that react to scrolling ---- */
  const seen = watch((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); $$(':scope > [data-reveal]', e.target).forEach((n, i) => { n.style.transitionDelay = `${i * 90}ms`; n.classList.add('in'); }); seen.unobserve(e.target); } }), { threshold: .15 },
    ...new Set([...$$('[data-reveal]').map((el) => el.parentElement), ...$$('.lane,.shelf,.set,[data-mark]')]));     // a clipped element never counts as visible, so its parent is watched instead

  const setBeat = (n) => { if (how.dataset.beat !== String(n)) how.dataset.beat = n; };
  function makeDemo() {
    /* @use demo */
    return demo;
  }
  const demo = how ? makeDemo() : { refresh() {}, stop() {} };
  if (how) {
    const near = watch(([e]) => { if (e.isIntersecting) { near.disconnect(); demo.prepare(); } }, { rootMargin: '900px 0px' }, how);
    watch(([e]) => {
      vis.how = e.isIntersecting;
      if (calm.matches) { if (vis.how) { setBeat(2); demo.still(demo.CUE.go); } return; }
      if (vis.how) demo.start(); else demo.stop();
    }, { threshold: .2 }, how);
    on(window, 'resize', () => { demo.fit(); if (calm.matches) demo.refresh(); });
  }

  /* ---- the flavours, and with them all the colours, change by themselves (First screen > Change flavour automatically) ---- */
  const cycle = (() => {
    const button = $('[data-cycle]'); if (!button) return { next: () => false, hold() {}, release() {}, begin() {}, stop() {} };
    const every = (parseFloat(button.dataset.cycle) || 4.5) * 1000; let state = calm.matches ? 'paused' : 'on', timer, wake;
    const busy = () => document.hidden || drag || sweeping || performance.now() - scrolled < 500 || $('dialog[open]') || order.size !== 'box' || order.extras.size || order.qty > 1
      || (vis.hero && (panel?.contains(document.activeElement) || (matchMedia('(hover:hover)').matches && panel?.matches(':hover'))));
    const set = (s) => {
      state = s; clearTimeout(timer); clearTimeout(wake);
      button.setAttribute('aria-label', text(s === 'on' ? 'pause' : 'play')); button.innerHTML = icon(s === 'on' ? 'pause' : 'play');
      if (s === 'on') plan();
      if (s === 'held') wake = setTimeout(set, 60000, 'on');
    };
    const plan = () => { clearTimeout(timer); timer = setTimeout(() => { if (!vis.how || vis.hero) next(); plan(); }, vis.hero ? every : every * 1.5); };
    const next = () => { if (state !== 'on' || busy()) return false; step(1, { byItself: true }); return true; };
    on(button, 'click', () => set(state === 'on' ? 'paused' : 'on'));
    return { next, begin: () => set(state), hold: () => { if (state !== 'paused') set('held'); }, release: () => { if (state === 'held') set('on'); }, stop() { clearTimeout(timer); clearTimeout(wake); } };   // a flavour someone picks stays put while they are in the hero
  })();

  const bar = $('[data-addbar]');
  if (hero && bar) {
    const sync = () => bar.classList.toggle('off', !vis.hero || vis.buy);
    watch(([e]) => { vis.hero = e.isIntersecting; sync(); if (!vis.hero) cycle.release(); }, {}, hero);
    watch(([e]) => { vis.buy = e.isIntersecting; sync(); }, {}, $('.buy', panel));
  }

  /* ---- begin ---- */
  $$('[data-pack]').forEach((el) => fill(el));
  show({}, 0); cycle.begin();
  if (hero) {
    settle = setTimeout(printAhead, 2200);
    press.ready(line, flavour).then(async () => { paintPack(); if (!navigator.connection?.saveData) for (const f of FLAVOURS) await press.ready(line, f.id); });
    if (!calm.matches && !opened) {
      $$('svg path', word).forEach((p, i) => p.animate([{ transform: along(-730) }, { transform: 'none' }], { duration: 700, delay: 120 + i * 45, easing: OUT, fill: 'backwards' }));
      shot.animate([{ transform: 'translateY(110vh)' }, { transform: 'none' }], { duration: 1000, delay: 260, easing: OUT, fill: 'backwards' }); turn = 44; turnTo(0, 1000, 300);
      lean.firstElementChild.animate([{ transform: 'translateY(107%)' }, { transform: 'none' }], { duration: 640, delay: 820, easing: OUT, fill: 'backwards' });
    }
  }
  opened = true;
  return { hero, show, step, read, goFlavour, goLine, addOrder, renderPanel, renderTotals, stop() { off.abort(); watchers.forEach((o) => o.disconnect()); cycle.stop(); demo.stop(); clearTimeout(settle); } };
}

/* ---- clicks ---- */
const toTop = { top: true }, inPlace = () => isHome && app.hero;       // on the home page a choice changes the box, elsewhere its link opens the product
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a');
  if (!t) { if (e.target instanceof HTMLDialogElement) e.target.close(); return; }
  if (t.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
  const d = t.dataset, stay = (go) => { if (inPlace()) { e.preventDefault(); order.size = 'box'; go(); } };
  if (d.step) app.step(+d.step);
  else if (d.pick) app.goFlavour(d.pick);
  else if (d.setLine) stay(() => app.goLine(d.setLine, toTop));
  else if (d.choose) stay(() => app.show({ line: d.choose, flavour: d.flavourChoice }, 1, toTop));
  else if (d.openFlavour) stay(() => app.goFlavour(d.openFlavour, toTop));
  else if (d.qty) { order.qty = Math.min(20, Math.max(1, order.qty + +d.qty)); app.renderTotals(); }
  else if ('barAdd' in d) app.addOrder(t);
  else if (d.quick) add([{ id: variantOf(line, d.quick)?.id, quantity: 1 }], text('added', { item: label(line, d.quick) }), t);
  else if ('openCart' in d) { if (data.page !== 'cart' && openCart()) e.preventDefault(); }
  else if ('openMenu' in d) $('[data-menu]').showModal();
  else if (d.lineQty) setQuantity(d.id, +d.to, d.lineQty);
  else if (d.remove) setQuantity(d.remove, 0);
  if ('close' in d || t.closest('.menu nav')) t.closest('dialog')?.close();
});
document.addEventListener('change', ({ target: t }) => {
  if (isProduct && t.name === 'line-science') app.read(t.value);
  else if (t.matches('[data-tabs] input')) {
    const url = isProduct && !data.design && urlOf(t.value, order.size === 'set' ? 'set' : flavour);
    if (url) location.assign(url); else app.goLine(t.value);
  } else if (t.closest('[data-sort],[data-locale]')) t.form.submit();
  else if (t.matches('[data-item-variant]')) {
    const { price, was } = t.selectedOptions[0].dataset, old = $('[data-item-was]');
    $('[data-item-price]').textContent = money(+price); old.hidden = +was <= +price; old.textContent = money(+was);
    if (!data.design) history.replaceState(history.state, '', `${location.pathname}?variant=${t.value}`);
  }
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches('[data-item-form]')) return;
  e.preventDefault(); const f = new FormData(e.target);
  add([{ id: +f.get('id'), quantity: +f.get('quantity') || 1 }], text('added', { item: $('h1').textContent.trim() }), $('[type="submit"]', e.target));
});
addEventListener('pageshow', (e) => { if (e.persisted) { refresh().catch(() => {}); app.show({}, 0); } });      // back button: the page is as it was left, the cart may not be

app = start();
if (!cart || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') refresh().catch(() => {});      // after the back button the page can be older than the cart

if (data.design) {      // theme editor
  let again; const restart = () => { clearTimeout(again); again = setTimeout(() => { app.stop(); app = start(); }, 30); };
  ['load', 'unload', 'reorder'].forEach((t) => document.addEventListener(`shopify:section:${t}`, restart));
  document.addEventListener('shopify:block:select', (e) => { const l = e.target.dataset.forLine; if (l && l !== line) app.show({ line: l }, 0); });
}
})();
