import assert from "node:assert/strict";
import test from "node:test";
import { fetchRateCard, MALIBU_BASE_URL } from "../src/catalog.mjs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

test("fetchRateCard reads the merged view first", async () => {
  const seen = [];
  const card = await fetchRateCard(async (url) => {
    seen.push(url);
    return json({ rows: { "routed/model": {} } });
  });
  assert.deepEqual(Object.keys(card.rows), ["routed/model"]);
  assert.deepEqual(seen, [`${MALIBU_BASE_URL}/rate-card?include_routed=1`]);
});

test("fetchRateCard falls back to the plain card", async () => {
  for (const merged of [() => json({}, 429), () => json({ error: {} }), () => { throw new Error("down"); }]) {
    const card = await fetchRateCard(async (url) => (url.endsWith("?include_routed=1") ? merged() : json({ rows: { "signed/model": {} } })));
    assert.deepEqual(Object.keys(card.rows), ["signed/model"]);
  }
});

test("fetchRateCard resolves to {} when both fail", async () => {
  assert.deepEqual(await fetchRateCard(async () => json({}, 503)), {});
});
