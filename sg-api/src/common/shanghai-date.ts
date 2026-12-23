/** Calendar dates for Social Games (venue operates on Macau local dates, UTC+8). */
export const MACAU_TZ = "Asia/Macau";

const macauDateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: MACAU_TZ });

/** Today’s calendar date in Asia/Macau as YYYY-MM-DD */
export function shanghaiTodayIso(): string {
  return macauDateFormatter.format(new Date());
}

/** Tomorrow relative to {@link shanghaiTodayIso} in Asia/Macau */
export function shanghaiTomorrowIso(): string {
  const today = shanghaiTodayIso();
  const d = new Date(`${today}T12:00:00+08:00`);
  d.setDate(d.getDate() + 1);
  return macauDateFormatter.format(d);
}

/** Calendar YYYY-MM-DD from a PostgreSQL `date` (node-pg encoding depends on process TZ). */
export function pgDateToIso(d: Date | string): string {
  if (!(d instanceof Date)) return String(d).slice(0, 10);
  return macauDateFormatter.format(d);
}

/** Session start instant from stored date + HH:MM in Asia/Macau (UTC+8). */
export function shanghaiSessionStartMs(dateIso: string, time24: string): number {
  const [h, m] = time24.split(":").map((x) => Number.parseInt(x, 10));
  const hh = Number.isFinite(h) ? h : 0;
  const mm = Number.isFinite(m) ? m : 0;
  return new Date(`${dateIso}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+08:00`).getTime();
}

export function isSessionUpcoming(dateIso: string, time24: string, now: Date = new Date()): boolean {
  return shanghaiSessionStartMs(dateIso, time24) > now.getTime();
}

/** ponytail: node-pg DATE may be UTC midnight or local (+8) midnight — use Macau calendar, not getUTC*. */
export function pgDateToIsoSelfCheck(): void {
  const utcMidnight = new Date("2026-12-14T00:00:00.000Z");
  if (pgDateToIso(utcMidnight) !== "2026-12-14") {
    throw new Error(`pgDateToIso UTC midnight expected 2026-12-14, got ${pgDateToIso(utcMidnight)}`);
  }
  const macauLocalMidnight = new Date("2026-12-13T16:00:00.000Z");
  if (pgDateToIso(macauLocalMidnight) !== "2026-12-14") {
    throw new Error(`pgDateToIso +08 midnight expected 2026-12-14, got ${pgDateToIso(macauLocalMidnight)}`);
  }
  if (pgDateToIso("2026-12-14") !== "2026-12-14") throw new Error("pgDateToIso string");
}

void (function runPgDateToIsoSelfCheck() {
  pgDateToIsoSelfCheck();
})();