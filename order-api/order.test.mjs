// npm test. Shopify is replaced by a stand-in, no order is ever placed.
import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import handler from "./netlify/functions/order.mts"

process.env.SHOPIFY_CLIENT_ID = "id"; process.env.SHOPIFY_CLIENT_SECRET = "secret"
let created, phoneRefused, soldOut
beforeEach(() => { created = []; phoneRefused = soldOut = false; for (const k of ["DELIVERY_FEE", "FREE_FROM", "TAX_PERCENT"]) delete process.env[k] })
globalThis.fetch = async (url, { body }) => {
  if (String(url).endsWith("access_token")) return Response.json({ access_token: "t", expires_in: 86400 })
  const { query, variables: v } = JSON.parse(body)
  if (query.startsWith("query")) return Response.json({ data: { nodes: v.ids.map((id) => ({ id, title: "Berry", price: id.endsWith("/9") ? "105.00" : "24.00", availableForSale: !soldOut, product: { title: "Sahsih Night", status: "ACTIVE" } })) } })
  created.push(v.order)
  const bad = phoneRefused && v.order.phone
  return Response.json({ data: { orderCreate: bad ? { order: null, userErrors: [{ field: ["order", "phone"], message: "Phone is invalid" }] } : { order: { id: "1", name: "#1001", statusPageUrl: "https://x" }, userErrors: [] } } })
}
const who = { email: "A@b.co", phone: "03 123 456", first: "Test", last: "Person", address1: "Street 1", city: "Beirut", region: "Hamra", note: "Ring" }
const send = async (extra = {}, origin = "https://eatsahsih.co") => {
  const r = await handler(new Request("https://o/order", { method: "POST", headers: { origin }, body: JSON.stringify({ ...who, lines: [{ variant_id: 1, quantity: 1 }], expected: 3040, ...extra }) }))
  return { status: r.status, cors: r.headers.get("access-control-allow-origin"), ...(await r.json()) }
}

test("creates the order with the same total as the Shopify checkout", async () => {
  const r = await send()
  assert.equal(r.status, 200); assert.equal(r.total, 3040); assert.equal(r.cors, "https://eatsahsih.co")
  const o = created[0]
  assert.equal(o.phone, "+9613123456"); assert.equal(o.email, "a@b.co"); assert.equal(o.financialStatus, "PENDING"); assert.equal(o.note, "Area: Hamra\nRing")
  assert.equal(o.taxLines[0].priceSet.shopMoney.amount, "2.40"); assert.equal(o.transactions[0].amountSet.shopMoney.amount, "30.40")
})
test("never orders at a total the shopper did not see", async () => {
  const r = await send({ expected: 100 })
  assert.equal(r.status, 409); assert.equal(r.totals.total, 3040); assert.equal(created.length, 0)
})
test("free delivery and tax follow the settings", async () => {
  Object.assign(process.env, { FREE_FROM: "45", TAX_PERCENT: "0" })
  assert.equal((await send({ lines: [{ variant_id: 1, quantity: 2 }], expected: 4800 })).status, 200)
  assert.equal(created[0].taxLines, undefined)
})
test("all 18 variants fit in one order", async () => {
  const lines = Array.from({ length: 18 }, (_, i) => ({ variant_id: 100 + i * 10, quantity: 1 }))
  assert.equal((await send({ lines, expected: 18 * 2640 + 400 })).status, 200); assert.equal(created[0].lineItems.length, 18)
})
test("a broken line stops the order instead of being left out", async () => {
  assert.equal((await send({ lines: [{ variant_id: 1, quantity: 1 }, { variant_id: "x", quantity: 1 }] })).status, 422)
  assert.equal((await send({ lines: [{ variant_id: 1, quantity: 51 }] })).status, 422); assert.equal(created.length, 0)
})
test("missing details, sold out, bots and other websites place nothing", async () => {
  assert.deepEqual((await send({ phone: "12", city: " " })).fields, ["phone", "city"])
  assert.equal((await send({ company: "bot" })).status, 200)
  assert.equal((await send({}, "https://evil.example")).status, 403)
  soldOut = true; assert.match((await send()).error, /Sahsih Night Berry is sold out/)
  assert.equal(created.length, 0)
})
test("a phone number Shopify refuses is kept in the note", async () => {
  phoneRefused = true; assert.equal((await send()).status, 200)
  assert.equal(created[1].phone, undefined); assert.match(created[1].note, /^Phone: \+9613123456/)
})
