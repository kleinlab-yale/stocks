import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../site/game.js", import.meta.url), "utf8")
  .replace("  capturePrivateLinks();", "  globalThis.recoveryHooks = { refresh, apiRequest };\n  capturePrivateLinks();");
const flush = () => new Promise((resolve) => setImmediate(resolve));
function stateResponse(name = "Family league") {
  return { ok: true, json: async () => ({
    game: { name, status: "lobby", durationDays: 0, startingCashCents: 10000000 },
    you: { playerName: "Grandma", seatNumber: 3 }, seats: [],
  }) };
}
function boot(fetchImpl) {
  let now = Date.parse("2026-11-28T14:00:00Z");
  let timerId = 0;
  const timers = new Map(), intervals = [], documentEvents = new Map(), windowEvents = new Map();
  const root = { innerHTML: "", addEventListener() {} };
  const notice = { textContent: "", hidden: true, classList: { toggle() {} } };
  const values = new Map();
  const document = {
    visibilityState: "visible", body: { append() {} },
    createElement: () => ({ remove() {}, setAttribute() {} }),
    addEventListener: (name, fn) => documentEvents.set(name, fn),
    querySelector(selector) {
      if (selector === "#game-root") return root;
      if (selector === "#game-sync-status") return notice;
      if (selector === "#role-switch") return { addEventListener() {}, hidden: true };
      if (selector === "#game-session-chip") return { classList: { toggle() {} } };
      if (selector === "#game-session-label") return { textContent: "" };
      if (selector.startsWith("meta[")) return { getAttribute: () => "https://example.test/api/game" };
      return null;
    },
  };
  class ClockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const context = {
    URL, URLSearchParams, AbortController, console, Date: ClockDate, document, fetch: fetchImpl,
    history: { replaceState() {} },
    localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) },
    window: {
      location: { hostname: "kleinlab-yale.github.io", protocol: "https:", search: "?game=family&invite=test-invitation", href: "https://kleinlab-yale.github.io/stocks/game.html?game=family&invite=test-invitation" },
      addEventListener: (name, fn) => windowEvents.set(name, fn), scrollTo() {},
      setTimeout(fn, delay) { const id = ++timerId; timers.set(id, { fn, delay }); return id; },
      clearTimeout: (id) => timers.delete(id),
      setInterval: (fn) => { intervals.push(fn); return intervals.length; }, clearInterval() {},
    },
  };
  vm.runInNewContext(source, context);
  return {
    root, notice, document, documentEvents, windowEvents, intervals, hooks: context.recoveryHooks,
    advance: (ms) => { now += ms; },
    expireRequest() {
      const timer = [...timers.values()].find((item) => item.delay === 20000);
      assert.ok(timer, "request has a bounded deadline");
      now += 20001; timer.fn();
    },
  };
}

test("a hanging connection times out and the next automatic refresh can succeed", async () => {
  let calls = 0, firstSignal;
  const h = boot(async (_url, options) => {
    if (++calls === 1) { firstSignal = options.signal; return new Promise(() => {}); }
    return stateResponse("Recovered league");
  });
  h.expireRequest(); await flush();
  assert.equal(firstSignal.aborted, true);
  assert.match(h.root.innerHTML, /timed out/);
  h.intervals[0](); await flush();
  assert.equal(calls, 2);
  assert.match(h.root.innerHTML, /Recovered league/);
  assert.equal(h.notice.hidden, true);
});

test("the response-body read is covered by the same deadline", async () => {
  const h = boot(async () => ({ ok: true, json: () => new Promise(() => {}) }));
  await flush(); h.expireRequest(); await flush();
  assert.match(h.root.innerHTML, /timed out/);
});

test("failed background updates keep the portfolio visible with a persistent stale warning", async () => {
  let calls = 0;
  const h = boot(async () => ++calls === 2 ? new Promise(() => {}) : stateResponse());
  await flush(); const displayed = h.root.innerHTML;
  h.intervals[0](); await flush(); h.expireRequest(); await flush();
  assert.equal(h.root.innerHTML, displayed);
  assert.equal(h.notice.hidden, false);
  assert.match(h.notice.textContent, /Last successful check/);
  h.intervals[0](); await flush();
  assert.equal(h.notice.hidden, true);
});

test("returning to a suspended phone page replaces an overdue request and ignores its late result", async () => {
  let calls = 0, finishOld;
  const h = boot(async () => ++calls === 1 ? new Promise((resolve) => { finishOld = resolve; }) : stateResponse("Fresh league"));
  h.advance(60000); h.documentEvents.get("visibilitychange")(); await flush();
  assert.equal(calls, 2);
  assert.match(h.root.innerHTML, /Fresh league/);
  finishOld(stateResponse("Obsolete response")); await flush();
  assert.doesNotMatch(h.root.innerHTML, /Obsolete response/);
});

test("focus, online, and back-forward-cache restore refresh immediately, with duplicate-event throttling", async () => {
  let calls = 0;
  const h = boot(async () => { calls++; return stateResponse(); });
  await flush();
  h.windowEvents.get("focus")(); await flush();
  assert.equal(calls, 2);
  h.windowEvents.get("online")(); await flush();
  assert.equal(calls, 2);
  h.advance(1001); h.windowEvents.get("online")(); await flush();
  assert.equal(calls, 3);
  h.advance(1001); h.windowEvents.get("pageshow")({ persisted: true }); await flush();
  assert.equal(calls, 4);
  h.document.visibilityState = "hidden";
  h.advance(1001); h.windowEvents.get("focus")(); await flush();
  assert.equal(calls, 4);
});

test("manual refresh supersedes a hanging read without issuing duplicate trade actions", async () => {
  let calls = 0;
  const h = boot(async () => ++calls === 1 ? new Promise(() => {}) : stateResponse("Manually recovered"));
  await h.hooks.refresh();
  assert.equal(calls, 2);
  assert.match(h.root.innerHTML, /Manually recovered/);
});

test("a timed-out trade is never automatically replayed and tells the player to check their portfolio", async () => {
  const actions = [];
  const h = boot(async (_url, options) => {
    if (options.method === "GET") return stateResponse();
    actions.push(JSON.parse(options.body).action); return new Promise(() => {});
  });
  await flush();
  const request = h.hooks.apiRequest("POST", { action: "trade", gameId: "family" });
  const rejected = assert.rejects(request, /check whether it completed/);
  h.expireRequest(); await rejected;
  assert.deepEqual(actions, ["trade"]);
});
