// Scheduled NYSE/Nasdaq equity holidays and half-days. An exchange can also
// announce an exceptional closure; these rules do not infer such closures.
// Calendar reference: https://www.nyse.com/trade/hours-calendars
const holidayCache = new Map();
const easternFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric",
  hour: "numeric", hourCycle: "h23",
});

function key(date) { return date.toISOString().slice(0, 10); }
function nthWeekday(year, month, weekday, occurrence) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  return new Date(Date.UTC(year, month - 1, 1 + (weekday - first.getUTCDay() + 7) % 7 + (occurrence - 1) * 7));
}
function observed(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() - 1);
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date;
}
function goodFriday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return new Date(Date.UTC(year, month - 1, (h + l - 7 * m + 114) % 31 - 1));
}
function holidays(year) {
  if (holidayCache.has(year)) return holidayCache.get(year);
  const memorial = new Date(Date.UTC(year, 5, 0));
  memorial.setUTCDate(memorial.getUTCDate() - (memorial.getUTCDay() + 6) % 7);
  const newYear = new Date(Date.UTC(year, 0, 1));
  // Unlike other fixed holidays, a Saturday New Year does not close Dec 31.
  if (newYear.getUTCDay() === 0) newYear.setUTCDate(2);
  const dates = [newYear, nthWeekday(year, 1, 1, 3), nthWeekday(year, 2, 1, 3),
    goodFriday(year), memorial, observed(year, 6, 19), observed(year, 7, 4),
    nthWeekday(year, 9, 1, 1), nthWeekday(year, 11, 4, 4), observed(year, 12, 25)];
  const result = new Set(dates.map(key));
  holidayCache.set(year, result);
  return result;
}
export function isEquityTradingDate(date) {
  return ![0, 6].includes(date.getUTCDay()) && !holidays(date.getUTCFullYear()).has(key(date));
}
export function equityCloseHours(date) {
  const month = date.getUTCMonth() + 1, day = date.getUTCDate();
  const thanksgivingFriday = nthWeekday(date.getUTCFullYear(), 11, 4, 4).getUTCDate() + 1;
  const halfDay = (month === 11 && day === thanksgivingFriday) || (month === 12 && day === 24) || (month === 7 && day === 3);
  return { regular: halfDay ? 13 : 16, extended: halfDay ? 17 : 20 };
}
export function easternEquityClock(nowMs) {
  const parts = Object.fromEntries(easternFormatter.formatToParts(nowMs).map((part) => [part.type, part.value]));
  return { date: new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))), hour: Number(parts.hour) };
}

export function equitySessionIsOpen(nowMs = Date.now()) {
  const { date, hour } = easternEquityClock(nowMs);
  return isEquityTradingDate(date) && hour >= 4 && hour < equityCloseHours(date).extended;
}
