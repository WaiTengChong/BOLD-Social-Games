/** Elapsed time since booking submission for staff Approve queue (days + hours, non-negative). */
export function formatBookingWaitingSince(createdAtIso: string | undefined, now: Date = new Date()): string {
  if (!createdAtIso?.trim()) return "—";
  const created = new Date(createdAtIso);
  if (Number.isNaN(created.getTime())) return "—";

  let elapsedMs = now.getTime() - created.getTime();
  if (elapsedMs < 0) elapsedMs = 0;

  const totalHours = Math.floor(elapsedMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  if (totalHours < 1) return "不足1小時";
  return `${days}天 ${hours}小時`;
}

/** ponytail: `npx tsx -e "import { sgAdminBookingWaitingSelfCheck } from './src/lib/sg-admin-booking-waiting.ts'; sgAdminBookingWaitingSelfCheck()"` */
export function sgAdminBookingWaitingSelfCheck(): void {
  const t = (iso: string, nowIso: string, expected: string) => {
    const got = formatBookingWaitingSince(iso, new Date(nowIso));
    if (got !== expected) throw new Error(`got ${got}, want ${expected} for ${iso} @ ${nowIso}`);
  };
  t("2026-12-15T10:00:00.000Z", "2026-12-15T16:00:00.000Z", "0天 6小時");
  t("2026-12-15T10:00:00.000Z", "2026-12-16T16:00:00.000Z", "1天 6小時");
  t("2026-12-15T10:00:00.000Z", "2026-12-16T10:00:00.000Z", "1天 0小時");
  t("2026-12-16T09:30:00.000Z", "2026-12-16T10:00:00.000Z", "不足1小時");
  t("2026-12-17T10:00:00.000Z", "2026-12-16T10:00:00.000Z", "不足1小時");
  t("", "2026-12-16T10:00:00.000Z", "—");
  t("not-a-date", "2026-12-16T10:00:00.000Z", "—");
}