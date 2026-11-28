import assert from "node:assert/strict";
import test from "node:test";
import { isEquityTradingDate, equityCloseHours, equitySessionIsOpen } from "../lib/us-equity-calendar.js";

test("scheduled 2026 US equity holidays are closed", () => {
  for (const day of ["01-01", "01-19", "02-16", "04-03", "05-25", "06-19", "07-03", "09-07", "11-26", "12-25"]) {
    assert.equal(isEquityTradingDate(new Date(`2026-${day}T00:00:00Z`)), false, day);
  }
  assert.equal(isEquityTradingDate(new Date("2026-11-27T00:00:00Z")), true);
});

test("half-days use the 1pm regular / 5pm extended close", () => {
  assert.deepEqual(equityCloseHours(new Date("2026-11-27T00:00:00Z")), { regular: 13, extended: 17 });
  assert.deepEqual(equityCloseHours(new Date("2026-12-24T00:00:00Z")), { regular: 13, extended: 17 });
  assert.deepEqual(equityCloseHours(new Date("2026-11-25T00:00:00Z")), { regular: 16, extended: 20 });
});

test("observed holidays and Good Friday work beyond the current year", () => {
  for (const day of ["2027-03-26", "2027-06-18", "2027-07-05", "2027-12-24", "2028-04-14"]) {
    assert.equal(isEquityTradingDate(new Date(`${day}T00:00:00Z`)), false, day);
  }
  assert.equal(isEquityTradingDate(new Date("2027-12-31T00:00:00Z")), true);
});

test("a closed weekend or holiday is not reported as a broken live feed", () => {
  assert.equal(equitySessionIsOpen(Date.parse("2026-11-26T18:00:00Z")), false);
  assert.equal(equitySessionIsOpen(Date.parse("2026-11-27T21:59:00Z")), true);
  assert.equal(equitySessionIsOpen(Date.parse("2026-11-27T22:00:00Z")), false);
  assert.equal(equitySessionIsOpen(Date.parse("2026-11-28T14:00:00Z")), false);
});
