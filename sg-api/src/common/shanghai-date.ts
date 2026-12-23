/** Today’s calendar date in Asia/Shanghai as YYYY-MM-DD */
export function shanghaiTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

/** Tomorrow relative to {@link shanghaiTodayIso} in Asia/Shanghai */
export function shanghaiTomorrowIso(): string {
  const today = shanghaiTodayIso();
  const d = new Date(`${today}T12:00:00+08:00`);
  d.setDate(d.getDate() + 1);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

/** Calendar YYYY-MM-DD from a PostgreSQL `date` (node-pg returns UTC midnight). */
export function pgDateToIso(d: Date | string): string {
  if (!(d instanceof Date)) return String(d).slice(0, 10);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Session start instant from stored date + HH:MM in Asia/Shanghai. */
export function shanghaiSessionStartMs(dateIso: string, time24: string): number {
  const [h, m] = time24.split(":").map((x) => Number.parseInt(x, 10));
  const hh = Number.isFinite(h) ? h : 0;
  const mm = Number.isFinite(m) ? m : 0;
  return new Date(`${dateIso}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+08:00`).getTime();
}

export function isSessionUpcoming(dateIso: string, time24: string, now: Date = new Date()): boolean {
  return shanghaiSessionStartMs(dateIso, time24) > now.getTime();
}

/** ponytail: node-pg DATE at UTC midnight — `toISOString().slice(0,10)` is wrong in UTC+8. */
export function pgDateToIsoSelfCheck(): void {
  const d = new Date("2026-12-14T00:00:00.000Z");
  if (pgDateToIso(d) !== "2026-12-14") {
    throw new Error(`pgDateToIso expected 2026-12-14, got ${pgDateToIso(d)}`);
  }
  if (pgDateToIso("2026-12-14") !== "2026-12-14") throw new Error("pgDateToIso string");
}