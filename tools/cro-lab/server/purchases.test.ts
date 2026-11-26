import test from "node:test";
import assert from "node:assert/strict";
import { fetchPurchases } from "./purchases.ts";
import { baskAttribution } from "./ga4.ts";

const BASK = "https://q.beemahealth.com/start-online-visit/tadalafil";
const PAID =
  "utm_source=META&utm_medium=paid_social&utm_campaign=Sale&utm_content=Ad+A&src_page=%2Ftadalafil%2F";
const hit = (
  at: string,
  event: string,
  url: string,
  device = ["Springfield", "iOS", "Safari", "META / paid_social"],
  revenue = 0,
) => ({
  dimensionValues: [at, event, url, ...device].map((value) => ({ value })),
  metricValues: [{ value: String(revenue) }],
});
const thankYou = (query: string) =>
  `${BASK}/thank-you?id=pi_abc123&n=Product%252016&${query}`;

test("a purchase is tied to the signup with the same ad click id", async () => {
  const [p] = await fetchPurchases(async () => [
    // Same device, different click: not this buyer.
    hit("202611241900", "signup", `${BASK}?${PAID}&fbclid=other`),
    hit("202611241820", "signup", `${BASK}?${PAID}&fbclid=mine`, [
      "Elsewhere",
      "iOS",
      "Safari",
      "META / paid_social",
    ]),
    hit("202611241930", "begin_checkout", `${BASK}?${PAID}&fbclid=mine`),
    hit(
      "202611241931",
      "purchase",
      thankYou(`${PAID}&fbclid=mine`),
      undefined,
      249,
    ),
  ]);
  assert.equal(p.signupMatch, "click-id");
  assert.equal(p.signupAt, "2026-11-25T01:20:00.000Z");
  assert.equal(p.checkoutMatch, "click-id");
  assert.equal(p.orderId, "pi_abc123");
  assert.equal(p.product, "Product 16");
  assert.equal(p.value, 249);
  assert.equal(p.pageId, "tadalafil");
  assert.equal(p.sourceMedium, "META / paid_social");
  assert.equal(p.ad, "Ad A");
});

test("the record carries no click id, city or raw URL", async () => {
  const out = await fetchPurchases(async () => [
    hit("202611241931", "purchase", thankYou(`${PAID}&fbclid=secretclick`)),
  ]);
  assert.doesNotMatch(JSON.stringify(out), /secretclick|Springfield|https:/);
});

test("without a click id, only a single same-device signup is matched", async () => {
  const buy = hit("202611241931", "purchase", thankYou(""));
  const one = hit("202611241800", "signup", BASK);
  const [matched] = await fetchPurchases(async () => [one, buy]);
  assert.equal(matched.signupMatch, "device");

  const [ambiguous] = await fetchPurchases(async () => [
    one,
    hit("202611241900", "signup", BASK),
    buy,
  ]);
  assert.equal(ambiguous.signupAt, null);

  const [stale] = await fetchPurchases(async () => [
    hit("202611221800", "signup", BASK),
    buy,
  ]);
  assert.equal(stale.signupAt, null);

  const [later] = await fetchPurchases(async () => [
    hit("202611242000", "signup", BASK),
    buy,
  ]);
  assert.equal(later.signupAt, null);
});

test("repeat thank-you views count once and draft pages are skipped", async () => {
  const out = await fetchPurchases(async () => [
    hit("202611241931", "purchase", thankYou(PAID)),
    hit("202611242005", "purchase", thankYou(PAID)),
    hit(
      "202611242010",
      "purchase",
      "https://q.beemahealth.com/start-online-visit/draft-1?id=pi_draft",
    ),
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].purchasedAt, "2026-11-25T02:31:00.000Z");
});

test("a hostile order id is dropped", async () => {
  const [p] = await fetchPurchases(async () => [
    hit(
      "202611241931",
      "purchase",
      `${BASK}?id=%3Cscript%3Ealert(1)%3C%2Fscript%3E`,
    ),
  ]);
  assert.equal(p.orderId, null);
});

test("baskAttribution prefers URL utm values and falls back to first user", () => {
  assert.deepEqual(baskAttribution(`${BASK}?${PAID}`, "x / y", "z"), {
    sourceMedium: "META / paid_social",
    campaign: "Sale",
  });
  assert.deepEqual(
    baskAttribution(
      `${BASK}?utm_source=chatgpt.com`,
      "chatgpt.com / ai-assistant",
      "",
    ),
    { sourceMedium: "chatgpt.com / ai-assistant", campaign: "(not set)" },
  );
});

test("the report asks for eventCount so zero-revenue signups are returned", async () => {
  let request = "";
  await fetchPurchases(async (req) => {
    request = JSON.stringify(req);
    return [];
  });
  assert.match(request, /"eventCount"/);
});
