import { easternTimestampForUsDate } from "./game-rules.js";
import { easternEquityClock, equityCloseHours, isEquityTradingDate } from "./us-equity-calendar.js";

export const MARKET_SNAPSHOT_MAX_AGE_MS = 60 * 60 * 1_000;

export function marketSnapshotIsFresh(snapshot, nowMs = Date.now()) {
  const generatedAt = Date.parse(snapshot?.generatedAt ?? "");
  return (
    snapshot?.mode !== "demo" &&
    Number.isFinite(generatedAt) &&
    generatedAt <= nowMs + 60_000 &&
    nowMs - generatedAt <= MARKET_SNAPSHOT_MAX_AGE_MS
  );
}

export function newestQuotesBySymbol(quotes) {
  const selected = new Map();
  for (const quote of quotes) {
    const previous = selected.get(quote.symbol);
    if (
      !previous ||
      Date.parse(quote.generatedAt) > Date.parse(previous.generatedAt)
    ) {
      selected.set(quote.symbol, quote);
    }
  }
  return [...selected.values()];
}

export function quoteIsStale(quote, nowMs = Date.now()) {
  const at = Date.parse(quote?.generatedAt ?? "");
  if (!(Number(quote?.priceCents) > 0) || !Number.isFinite(at) || at > nowMs + 60_000) return true;
  const age = nowMs - at;
  if (String(quote.symbol).endsWith("-USD")) return age > 15 * 60_000;
  const { date, hour } = easternEquityClock(nowMs);
  const tradingDay = isEquityTradingDate(date);
  // Give the first pre-market hour time to publish a trade. After that, prices
  // must keep moving through the actual (including half-day) session window.
  if (tradingDay && hour >= 5 && hour < equityCloseHours(date).extended) return age > 60 * 60_000;
  if (tradingDay && hour < equityCloseHours(date).extended) date.setUTCDate(date.getUTCDate() - 1);
  while (!isEquityTradingDate(date)) date.setUTCDate(date.getUTCDate() - 1);
  const midnight = easternTimestampForUsDate(`${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`);
  const lastClose = midnight + equityCloseHours(date).regular * 3_600_000;
  return at < lastClose - 60 * 60_000;
}
