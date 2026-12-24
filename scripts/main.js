/* Sahsih — site behaviour.
 *
 * The page is static HTML. This file handles what moves: switching
 * between the home, shop and checkout views, the cart, and sending
 * cash-on-delivery orders to Netlify Forms.
 */

// Editable in one place. Prices are also written into the markup as fallback
// text so the page still reads correctly with JavaScript disabled.
const CONFIG = {
  currency: '$',
  boxPrice: 24,
  bundlePrice: 105,
  bundleSize: 5, // boxes in the set, as counted in the header
};

const PRODUCTS = {
  berry: { name: 'Berry', img: 'box-berry.png', price: CONFIG.boxPrice, boxes: 1 },
  mango: { name: 'Mango', img: 'box-mango.png', price: CONFIG.boxPrice, boxes: 1 },
  pineapple: { name: 'Pineapple', img: 'box-pineapple.png', price: CONFIG.boxPrice, boxes: 1 },
  watermelon: { name: 'Watermelon', img: 'box-watermelon.png', price: CONFIG.boxPrice, boxes: 1 },
  citrus: { name: 'Citrus', img: 'box-citrus.png', price: CONFIG.boxPrice, boxes: 1 },
  set: { name: 'The Full Set', img: 'all-boxes.png', price: CONFIG.bundlePrice, boxes: CONFIG.bundleSize },
};

const CART_KEY = 'sahsih-cart';
const MAX_QTY = 99;

// Storage can be unavailable (private mode) or hold anything; keep only
// products we sell in quantities that make sense.
function loadCart() {
  const cart = {};
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) || {};
    for (const id of Object.keys(PRODUCTS)) {
      const qty = saved[id];
      if (Number.isInteger(qty) && qty > 0) cart[id] = Math.min(qty, MAX_QTY);
    }
  } catch { /* start empty */ }
  return cart;
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  } catch { /* the cart still works for this visit */ }
}

const state = {
  view: 'home',
  cart: loadCart(), // product id -> quantity
  ordered: false, // show the confirmation instead of the cart
  sending: false,
};

const views = {
  home: document.getElementById('view-home'),
  shop: document.getElementById('view-shop'),
  checkout: document.getElementById('view-checkout'),
};

const orderForm = document.getElementById('order-form');
const orderError = document.getElementById('order-error');
const cartLines = document.getElementById('cart-lines');

const money = (n) => `${CONFIG.currency}${n}`;
const lines = () => Object.entries(state.cart).map(([id, qty]) => ({ id, qty, ...PRODUCTS[id] }));
const cartTotal = () => lines().reduce((sum, l) => sum + l.qty * l.price, 0);
const cartCount = () => lines().reduce((sum, l) => sum + l.qty * l.boxes, 0);

function bind(name, value) {
  document.querySelectorAll(`[data-bind="${name}"]`).forEach((el) => {
    el.textContent = String(value);
  });
}

function renderCheckout() {
  const empty = lines().length === 0;
  document.getElementById('checkout-done').hidden = !state.ordered;
  document.getElementById('checkout-empty').hidden = state.ordered || !empty;
  document.getElementById('checkout-body').hidden = state.ordered || empty;
  document.getElementById('checkout-title').textContent = state.ordered ? 'Thank you.' : 'Your order.';

  const off = state.sending ? 'disabled' : '';
  cartLines.innerHTML = lines().map((l) => `
    <li class="co-line">
      <img src="assets/img/${l.img}" alt="">
      <div class="co-name">${l.name}<small>${money(l.price)} each</small></div>
      <div class="co-qty">
        <button type="button" data-on-click="removeOne" data-id="${l.id}" aria-label="Remove one ${l.name}" ${off}>−</button>
        <span>${l.qty}</span>
        <button type="button" data-on-click="addOne" data-id="${l.id}" aria-label="Add one ${l.name}" ${off || (l.qty >= MAX_QTY ? 'disabled' : '')}>+</button>
      </div>
      <div class="co-price">${money(l.qty * l.price)}</div>
    </li>`).join('');

  const submit = orderForm.querySelector('[type="submit"]');
  submit.disabled = state.sending;
  submit.textContent = state.sending ? 'Sending…' : 'Place order';
}

function render() {
  for (const [name, el] of Object.entries(views)) {
    if (el) el.hidden = name !== state.view;
  }
  bind('cartCount', cartCount());
  bind('cartTotal', money(cartTotal()));
  bind('boxPrice', money(CONFIG.boxPrice));
  bind('bundlePrice', money(CONFIG.bundlePrice));
  renderCheckout();
}

function setView(view, { scroll = true } = {}) {
  if (state.view === view) return;
  state.view = view;
  render();
  if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
}

function addToCart(id, n) {
  if (!PRODUCTS[id] || state.sending) return;
  const qty = Math.min((state.cart[id] || 0) + n, MAX_QTY);
  if (qty > 0) state.cart[id] = qty;
  else delete state.cart[id];
  state.ordered = false;
  saveCart();
  render();
}

// Re-rendering replaces the +/− buttons, so put keyboard focus back.
function changeQty(button, n) {
  const { id, onClick } = button.dataset;
  addToCart(id, n);
  const next = cartLines.querySelector(`[data-id="${id}"][data-on-click="${onClick}"]:enabled`);
  (next || document.getElementById('checkout-title')).focus({ preventScroll: true });
}

async function placeOrder(event) {
  event.preventDefault();
  if (state.sending || lines().length === 0) return;

  orderForm.elements.items.value = lines().map((l) => `${l.qty} x ${l.name}`).join(', ');
  orderForm.elements.total.value = `${money(cartTotal())} before delivery`;
  const body = new URLSearchParams(new FormData(orderForm)).toString();

  state.sending = true;
  orderError.hidden = true;
  render();
  try {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) throw new Error(`Order failed: ${res.status}`);
    state.cart = {};
    state.ordered = true;
    saveCart();
    orderForm.reset();
  } catch (error) {
    console.error(error);
    orderError.hidden = false;
  }
  state.sending = false;
  render();
  if (state.ordered && state.view === 'checkout') {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.getElementById('checkout-title').focus({ preventScroll: true });
  }
}

orderForm.addEventListener('submit', placeOrder);

const actions = {
  goHome: () => setView('home'),
  goShop: () => setView('shop'),
  goCheckout: () => {
    if (state.view !== 'checkout') state.ordered = false;
    setView('checkout');
  },
  addBox: (el) => addToCart(el.dataset.flavour, 1),
  addBundle: () => addToCart('set', 1),
  addOne: (el) => changeQty(el, 1),
  removeOne: (el) => changeQty(el, -1),
};

// One delegated listener for every [data-on-click] element in the page.
document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-on-click]');
  if (target) {
    const action = actions[target.dataset.onClick];
    if (action) {
      action(target);
      return;
    }
  }

  // The #science and #when anchors live in the home view, but the footer that
  // links to them is always on screen. Go home first, then jump.
  const link = event.target.closest('a[href^="#"]');
  if (link && state.view !== 'home') {
    const id = link.getAttribute('href').slice(1);
    if (document.getElementById(id)) {
      event.preventDefault();
      setView('home', { scroll: false });
      document.getElementById(id).scrollIntoView();
    }
  }
});

// Clickable divs and spans are not focusable by default; make the ones that
// act as buttons reachable by keyboard.
document.querySelectorAll('[data-on-click]').forEach((el) => {
  if (el.tagName === 'A' || el.tagName === 'BUTTON') return;
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      el.click();
    }
  });
});

render();
