/*
 * Sahsih order service. The theme's checkout page (shopify/theme/sections/main-cart.liquid) posts the cart and
 * the shopper's details here, and this creates a cash-on-delivery order in Shopify: payment pending, the usual
 * confirmation email, stock decremented. Prices come from Shopify, delivery and tax from the settings below,
 * never from the browser.
 *
 * Environment variables (Netlify > Project configuration > Environment variables):
 *   SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET  the Dev Dashboard app's credentials
 *                                             (scopes: write_orders, read_products, write_customers)
 *   DELIVERY_FEE   dollars, 4 if not set
 *   FREE_FROM      subtotal in dollars from which delivery is free, never if not set
 *   TAX_PERCENT    added to the products, not to delivery, 10 if not set
 * The last three must be the same as in Theme settings > Checkout.
 */
const env = (name: string) => process.env[name]?.trim() || ""
const dollars = (name: string, fallback: number) => {
  const n = env(name) === "" ? fallback : Number(env(name))
  if (!Number.isFinite(n) || n < 0) throw new Error(`${name} is not a number`)
  return n
}

const STORE = "yyx1dj-3r.myshopify.com"
const ORIGINS = ["https://eatsahsih.co", "https://www.eatsahsih.co", `https://${STORE}`]
const API_VERSION = "2026-01"
const CURRENCY = "USD"
const COUNTRY = "LB"
const GATEWAY = "Cash on Delivery (COD)"
const HELP = "hello@sahsih.com"
const MAX_BOXES = 50
const FAILED = `We couldn't place your order. Please try again, or email ${HELP}.`

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      // the checkout page lives on the store's domain and calls this one
      ...(origin && ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    },
  })

// client credentials grant: a token lasts 24 hours, so keep one per warm instance
let token: { value: string; until: number } | null = null
async function accessToken() {
  if (token && token.until > Date.now()) return token.value
  const id = env("SHOPIFY_CLIENT_ID"), secret = env("SHOPIFY_CLIENT_SECRET")
  if (!id || !secret) throw new Error("SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET are not set")
  const res = await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  })
  if (!res.ok) throw new Error(`token request failed: ${res.status} ${await res.text()}`)
  const data = await res.json() as any
  token = { value: data.access_token, until: Date.now() + Math.max(60, (data.expires_in || 86400) - 300) * 1000 }
  return token.value
}

async function admin(query: string, variables: Record<string, unknown>): Promise<any> {
  const res = await fetch(`https://${STORE}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": await accessToken() },
    body: JSON.stringify({ query, variables }),
  })
  const data = await res.json() as any
  if (!res.ok || data.errors) throw new Error(`Admin API: ${res.status} ${JSON.stringify(data.errors || data)}`)
  return data.data
}

const VARIANTS = `query ($ids: [ID!]!) { nodes(ids: $ids) { ... on ProductVariant { id title price availableForSale product { title status } } } }`
const CREATE = `mutation ($order: OrderCreateOrderInput!, $options: OrderCreateOptionsInput) {
  orderCreate(order: $order, options: $options) { order { id name statusPageUrl } userErrors { field message } }
}`

const text = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "")
const cents = (amount: string) => Math.round(parseFloat(amount) * 100)
const amount = (c: number) => (c / 100).toFixed(2)
const money = (c: number) => ({ shopMoney: { amount: amount(c), currencyCode: CURRENCY } })
// Lebanese numbers come in as 03 123 456, 3123456, +961 3 123 456 or 00961...; Shopify wants +961...
function lebanesePhone(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^00/, "").replace(/^961/, "").replace(/^0/, "")
  return d.length >= 7 && d.length <= 8 ? "+961" + d : ""
}

export default async (req: Request) => {
  const origin = req.headers.get("origin")
  if (!origin || !ORIGINS.includes(origin)) return json({ error: "Not allowed." }, 403, origin)
  if (req.method === "OPTIONS") return json(null, 204, origin)

  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 10000) throw new Error("too large")
    body = JSON.parse(raw)
    if (!body || typeof body !== "object") throw new Error("not an object")
  } catch {
    return json({ error: FAILED }, 400, origin)
  }
  // a field people never see; bots fill it in
  if (text(body.company)) return json({ ok: true }, 200, origin)

  const f = {
    email: text(body.email, 200).toLowerCase(),
    phone: lebanesePhone(text(body.phone, 40)),
    first: text(body.first, 60),
    last: text(body.last, 60),
    address1: text(body.address1, 160),
    address2: text(body.address2, 160),
    city: text(body.city, 80),
    region: text(body.region, 80),
    note: text(body.note, 500),
  }
  const missing: string[] = []
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) missing.push("email")
  if (!f.phone) missing.push("phone")
  for (const k of ["first", "last", "address1", "city"] as const) if (!f[k]) missing.push(k)
  if (missing.length) return json({ error: "A few details are missing.", fields: missing }, 422, origin)

  // anything odd in the cart stops the order: leaving a line out would send the wrong boxes
  const qty = new Map<string, number>()
  for (const l of Array.isArray(body.lines) ? body.lines : []) {
    const id = String(l?.variant_id ?? ""), n = Number(l?.quantity)
    if (!/^\d{1,20}$/.test(id) || !Number.isInteger(n) || n < 1) return json({ error: FAILED }, 422, origin)
    qty.set(id, (qty.get(id) || 0) + n)
  }
  if (!qty.size) return json({ error: "Your cart is empty." }, 422, origin)
  if ([...qty.values()].reduce((a, b) => a + b, 0) > MAX_BOXES) return json({ error: `For more than ${MAX_BOXES} items, email ${HELP}.` }, 422, origin)

  try {
    const fee = Math.round(dollars("DELIVERY_FEE", 4) * 100), freeFrom = Math.round(dollars("FREE_FROM", 0) * 100), taxPercent = dollars("TAX_PERCENT", 10)
    const items = [...qty].map(([id, quantity]) => ({ variantId: `gid://shopify/ProductVariant/${id}`, quantity }))
    const { nodes } = await admin(VARIANTS, { ids: items.map((i) => i.variantId) })
    let subtotal = 0
    for (const [i, item] of items.entries()) {
      const v = nodes[i]
      if (!v?.product || v.product.status !== "ACTIVE" || !v.availableForSale || !(cents(v.price) > 0)) {
        const name = v?.product && `${v.product.title}${v.title === "Default Title" ? "" : ` ${v.title}`}`
        return json({ error: name ? `${name} is sold out. Remove it from your cart to continue.` : "Something in your cart is no longer available." }, 409, origin)
      }
      subtotal += cents(v.price) * item.quantity
    }
    const shipping = freeFrom && subtotal >= freeFrom ? 0 : fee
    const tax = Math.round(subtotal * taxPercent / 100)
    const total = subtotal + shipping + tax
    // the shopper only ever orders at the total they saw
    if (body.expected !== total) {
      return json({ error: `Your total is now $${amount(total)}. Place the order again to accept it.`, totals: { subtotal, shipping, tax, total } }, 409, origin)
    }

    const address = {
      firstName: f.first, lastName: f.last, address1: f.address1, address2: f.address2 || undefined,
      city: f.city, countryCode: COUNTRY, phone: f.phone,
    }
    const order = {
      currency: CURRENCY,
      email: f.email,
      phone: f.phone,
      buyerAcceptsMarketing: body.news === true,
      customer: { toUpsert: { email: f.email, firstName: f.first, lastName: f.last } },
      lineItems: items,
      shippingAddress: address,
      billingAddress: address,
      shippingLines: [{ title: "Standard", code: "standard", priceSet: money(shipping) }],
      taxesIncluded: false,
      ...(tax ? { taxLines: [{ title: "Tax", rate: String(taxPercent / 100), priceSet: money(tax) }] } : {}),
      financialStatus: "PENDING",
      transactions: [{ kind: "SALE", status: "PENDING", gateway: GATEWAY, amountSet: money(total) }],
      note: [f.region && `Area: ${f.region}`, f.note].filter(Boolean).join("\n") || undefined,
      tags: ["sahsih-site", "cash-on-delivery"],
    }
    const options = { sendReceipt: true, inventoryBehaviour: "DECREMENT_OBEYING_POLICY" }

    let { orderCreate } = await admin(CREATE, { order, options })
    // a phone number Shopify won't take shouldn't lose the order: keep it in the note instead
    if (orderCreate.userErrors.some((e: any) => /phone/i.test(`${e.message} ${e.field}`))) {
      const plain = { ...address, phone: undefined }
      const retry = { ...order, phone: undefined, shippingAddress: plain, billingAddress: plain, note: [`Phone: ${f.phone}`, order.note].filter(Boolean).join("\n") }
      ;({ orderCreate } = await admin(CREATE, { order: retry, options }))
    }
    if (orderCreate.userErrors.length || !orderCreate.order) throw new Error(`orderCreate: ${JSON.stringify(orderCreate.userErrors)}`)
    return json({ ok: true, name: orderCreate.order.name, statusUrl: orderCreate.order.statusPageUrl, total, phone: f.phone }, 200, origin)
  } catch (err) {
    console.error(err)
    return json({ error: FAILED }, 502, origin)
  }
}

export const config = {
  path: "/order",
  method: ["POST", "OPTIONS"],
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
