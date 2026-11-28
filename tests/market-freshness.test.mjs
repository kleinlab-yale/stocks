import assert from "node:assert/strict";
import test from "node:test";
import {
  marketSnapshotIsFresh,
  newestQuotesBySymbol,
  quoteIsStale,
} from "../lib/market-freshness.js";

test("a frozen September snapshot cannot block October live quote refreshes", () => {
  const now = Date.parse("2026-10-25T15:00:00Z");
  assert.equal(marketSnapshotIsFresh({
    generatedAt: "2026-09-30T19:39:54Z", mode: "live",
  }, now), false);
  assert.equal(marketSnapshotIsFresh({
    generatedAt: "2026-10-25T14:45:00Z", mode: "live",
  }, now), true);
});

test("portfolio valuation uses a newer cached quote over a frozen shared quote", () => {
  const oldQuote = {
    symbol: "NVDA", priceCents: 23067, generatedAt: "2026-09-30T19:39:54Z",
  };
  const newQuote = {
    symbol: "NVDA", priceCents: 24000, generatedAt: "2026-10-23T19:59:00Z",
  };
  assert.deepEqual(newestQuotesBySymbol([oldQuote, newQuote]), [newQuote]);
  assert.deepEqual(newestQuotesBySymbol([newQuote, oldQuote]), [newQuote]);
});

test("last known prices remain available while the live quote refresh is pending", () => {
  const oldQuote = {
    symbol: "NVDA", priceCents: 23067, generatedAt: "2026-09-30T19:39:54Z",
  };
  assert.deepEqual(newestQuotesBySymbol([oldQuote]), [oldQuote]);
});

test("a recent overall feed cannot hide a frozen SpaceX holding", () => {
  const now = Date.parse("2026-11-05T18:00:00Z");
  assert.equal(quoteIsStale({ symbol: "SPCX", priceCents: 14749, generatedAt: "2026-10-22T00:00:00Z" }, now), true);
  assert.equal(quoteIsStale({ symbol: "SPCX", priceCents: 12329, generatedAt: "2026-11-05T17:59:00Z" }, now), false);
  assert.equal(quoteIsStale(undefined, now), true);
});

test("Friday closing prices remain usable on weekends, but crypto must keep updating", () => {
  const now = Date.parse("2026-11-07T18:00:00Z");
  const quote = { symbol: "SPCX", priceCents: 12329, generatedAt: "2026-11-06T21:00:00Z" };
  assert.equal(quoteIsStale(quote, now), false);
  assert.equal(quoteIsStale({ ...quote, symbol: "BTC-USD" }, now), true);
});

test("an hour-old stock quote is visibly delayed during trading hours", () => {
  const now = Date.parse("2026-11-05T18:00:00Z");
  assert.equal(quoteIsStale({ symbol: "SPCX", priceCents: 12329, generatedAt: "2026-11-05T16:00:00Z" }, now), true);
});

test("Thanksgiving accepts Wednesday's close, but the following open session needs current prices", () => {
  const quote = { symbol: "SPCX", priceCents: 12744, generatedAt: "2026-11-25T21:00:00Z" };
  assert.equal(quoteIsStale(quote, Date.parse("2026-11-26T18:00:00Z")), false);
  assert.equal(quoteIsStale(quote, Date.parse("2026-11-27T17:00:00Z")), true);
});

test("the Thanksgiving half-day closing price remains valid overnight and on Saturday", () => {
  const quote = { symbol: "SPCX", priceCents: 13263, generatedAt: "2026-11-27T18:00:00Z" };
  assert.equal(quoteIsStale(quote, Date.parse("2026-11-27T23:00:00Z")), false);
  assert.equal(quoteIsStale(quote, Date.parse("2026-11-28T14:00:00Z")), false);
  assert.equal(quoteIsStale({ ...quote, generatedAt: "2026-11-23T23:32:01Z" }, Date.parse("2026-11-28T14:00:00Z")), true);
});

test("an old quote is not hidden just because it is a weekend", () => {
  const now = Date.parse("2026-11-28T14:00:00Z");
  assert.equal(quoteIsStale({ symbol: "NVDA", priceCents: 16554, generatedAt: "2026-11-23T23:32:04Z" }, now), true);
});
