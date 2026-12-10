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