/** Session start in Asia/Macau (UTC+8) from stored YYYY-MM-DD + HH:MM. */
export function sgSessionStartMs(dateIso: string, time24: string): number {
  const [h, m] = time24.split(":").map((x) => Number.parseInt(x, 10));
  const hh = Number.isFinite(h) ? h : 0;
  const mm = Number.isFinite(m) ? m : 0;
  return new Date(
    `${dateIso}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+08:00`,
  ).getTime();
}

export function sgSessionIsUpcoming(dateIso: string, time24: string, now = Date.now()): boolean {
  return sgSessionStartMs(dateIso, time24) > now;
}