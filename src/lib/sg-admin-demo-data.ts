import { withBase } from "@/lib/utils";

/** In-memory sample data for the static Social Games admin demo (no API / Postgres). */

export type SgDemoNextSessionPlayer = { guestName: string; dialCode: string; phone: string };

export type SgDemoNextSession = {
  sessionId: string;
  date: string;
  time: string;
  players: SgDemoNextSessionPlayer[];
};

export type SgDemoDashboard = {
  todayBookings: number;
  upcomingBookings: number;
  userCount: number;
  nextSessions: SgDemoNextSession[];
};

export type SgDemoBooking = {
  id: string;
  date: string;
  time: string;
  guestName: string;
  dialCode: string;
  phone: string;
  partySize: number;
  bookingStatus: string;
  sessionId: string;
};

export type SgDemoSession = {
  id: string;
  date: string;
  time: string;
  capacity: number;
  booked: number;
  closed: boolean;
};

export type SgDemoGuest = { displayName: string; dialCode: string; phone: string };

export type SgDemoAudit = { actorLabel: string; action: string; createdAt: string };

const DEMO_TODAY = "2026-12-08";

function sgDemoTomorrowIso(): string {
  const d = new Date(`${DEMO_TODAY}T12:00:00+08:00`);
  d.setDate(d.getDate() + 1);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

const OCCUPIES_SEAT = new Set(["paid", "checked_in"]);

let bookings: SgDemoBooking[] = [
  {
    id: "SG-2401",
    date: DEMO_TODAY,
    time: "10:00",
    guestName: "Alex Chan",
    dialCode: "853",
    phone: "66112233",
    partySize: 2,
    bookingStatus: "paid",
    sessionId: "2026-12-08-10",
  },
  {
    id: "SG-2402",
    date: DEMO_TODAY,
    time: "14:00",
    guestName: "Jordan Ho",
    dialCode: "852",
    phone: "91234567",
    partySize: 4,
    bookingStatus: "checked_in",
    sessionId: "2026-12-08-14",
  },
  {
    id: "SG-2403",
    date: DEMO_TODAY,
    time: "19:00",
    guestName: "Sam Lau",
    dialCode: "853",
    phone: "66889900",
    partySize: 1,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-19",
  },
  {
    id: "SG-2404",
    date: DEMO_TODAY,
    time: "10:00",
    guestName: "陳美玲",
    dialCode: "853",
    phone: "66551234",
    partySize: 3,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-10",
  },
  {
    id: "SG-2405",
    date: DEMO_TODAY,
    time: "14:00",
    guestName: "王志強",
    dialCode: "852",
    phone: "98765432",
    partySize: 2,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-14",
  },
  {
    id: "SG-2406",
    date: DEMO_TODAY,
    time: "14:00",
    guestName: "李曉彤",
    dialCode: "853",
    phone: "66887766",
    partySize: 1,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-14",
  },
  {
    id: "SG-2407",
    date: DEMO_TODAY,
    time: "19:00",
    guestName: "張敏",
    dialCode: "852",
    phone: "61237890",
    partySize: 5,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-19",
  },
  {
    id: "SG-2408",
    date: DEMO_TODAY,
    time: "10:00",
    guestName: "劉家俊",
    dialCode: "853",
    phone: "64443322",
    partySize: 7,
    bookingStatus: "pending_payment",
    sessionId: "2026-12-08-10",
  },
  {
    id: "SG-2410",
    date: "2026-12-09",
    time: "10:00",
    guestName: "Taylor Ng",
    dialCode: "853",
    phone: "66998877",
    partySize: 2,
    bookingStatus: "paid",
    sessionId: "2026-12-09-10",
  },
  {
    id: "SG-2390",
    date: "2026-12-13",
    time: "10:00",
    guestName: "Casey Wong",
    dialCode: "852",
    phone: "61112222",
    partySize: 3,
    bookingStatus: "paid",
    sessionId: "2026-12-13-10",
  },
  {
    id: "SG-2385",
    date: "2026-12-06",
    time: "14:00",
    guestName: "Morgan Lee",
    dialCode: "853",
    phone: "65554433",
    partySize: 2,
    bookingStatus: "cancelled",
    sessionId: "2026-12-06-14",
  },
];

let sessions: SgDemoSession[] = [
  { id: "2026-12-08-10", date: DEMO_TODAY, time: "10:00", capacity: 8, booked: 2, closed: false },
  { id: "2026-12-08-14", date: DEMO_TODAY, time: "14:00", capacity: 8, booked: 4, closed: false },
  { id: "2026-12-08-19", date: DEMO_TODAY, time: "19:00", capacity: 10, booked: 0, closed: false },
  { id: "2026-12-09-10", date: "2026-12-09", time: "10:00", capacity: 8, booked: 2, closed: false },
  { id: "2026-12-13-10", date: "2026-12-13", time: "10:00", capacity: 8, booked: 3, closed: false },
  { id: "2026-12-14-15", date: "2026-12-14", time: "15:00", capacity: 8, booked: 0, closed: true },
];

const guests: SgDemoGuest[] = [
  { displayName: "Alex Chan", dialCode: "853", phone: "66112233" },
  { displayName: "Jordan Ho", dialCode: "852", phone: "91234567" },
  { displayName: "Sam Lau", dialCode: "853", phone: "66889900" },
  { displayName: "陳美玲", dialCode: "853", phone: "66551234" },
  { displayName: "王志強", dialCode: "852", phone: "98765432" },
  { displayName: "李曉彤", dialCode: "853", phone: "66887766" },
  { displayName: "張敏", dialCode: "852", phone: "61237890" },
  { displayName: "劉家俊", dialCode: "853", phone: "64443322" },
  { displayName: "Casey Wong", dialCode: "852", phone: "61112222" },
  { displayName: "Morgan Lee", dialCode: "853", phone: "65554433" },
];

let contentDraft: Record<string, unknown> = {
  venueName: "Social Games Lounge",
  locationText: "Lisboeta Macau — static demo copy for owner walkthrough",
  gallery: [{ url: withBase("/favicon.svg"), caption: "Demo placeholder" }],
};

let audit: SgDemoAudit[] = [
  { actorLabel: "sgadmin", action: "content.publish", createdAt: "2026-12-07T09:15:00.000Z" },
  { actorLabel: "sgadmin", action: "session.close 2026-12-14-15", createdAt: "2026-12-06T16:02:00.000Z" },
  { actorLabel: "sgadmin", action: "booking.status SG-2402 → checked_in", createdAt: "2026-12-08T06:30:00.000Z" },
];

function syncSessionBookedCounts() {
  sessions = sessions.map((s) => ({ ...s, booked: sgDemoOccupancy(s.id).booked }));
}

export function sgDemoOccupancy(sessionId: string): { capacity: number; booked: number; remaining: number } {
  const sess = sessions.find((s) => s.id === sessionId);
  const capacity = sess?.capacity ?? 8;
  const booked = bookings
    .filter((b) => b.sessionId === sessionId && OCCUPIES_SEAT.has(b.bookingStatus))
    .reduce((n, b) => n + b.partySize, 0);
  return { capacity, booked, remaining: Math.max(0, capacity - booked) };
}

export function sgDemoConfirmPayment(id: string): { ok: true } | { ok: false; error: string } {
  const row = bookings.find((b) => b.id === id);
  if (!row) return { ok: false, error: "Booking not found" };
  if (row.bookingStatus !== "pending_payment") return { ok: false, error: "Only pending payment" };
  const { remaining } = sgDemoOccupancy(row.sessionId);
  if (row.partySize > remaining) return { ok: false, error: "位置不足" };
  bookings = bookings.map((b) => (b.id === id ? { ...b, bookingStatus: "paid" } : b));
  syncSessionBookedCounts();
  audit = [{ actorLabel: "sgadmin", action: `confirm_payment ${id}`, createdAt: new Date().toISOString() }, ...audit];
  return { ok: true };
}

export function sgDemoPendingBookingsToday(): SgDemoBooking[] {
  return bookings.filter((b) => b.date === DEMO_TODAY && b.bookingStatus === "pending_payment");
}

export function sgDemoDashboard(): SgDemoDashboard {
  const today = bookings.filter((b) => b.date === DEMO_TODAY).length;
  const upcoming = bookings.filter((b) => b.date > DEMO_TODAY && b.bookingStatus !== "cancelled").length;
  return {
    todayBookings: today,
    upcomingBookings: upcoming,
    userCount: guests.length,
    nextSessions: sgDemoNextSessions(),
  };
}

export function sgDemoNextSessions(): SgDemoNextSession[] {
  const tomorrow = sgDemoTomorrowIso();
  const inWindow = (date: string) => date === DEMO_TODAY || date === tomorrow;
  const active = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const sessionKeys = new Set<string>();
  for (const s of sessions) {
    if (inWindow(s.date)) sessionKeys.add(s.id);
  }
  for (const b of active) {
    if (inWindow(b.date)) sessionKeys.add(b.sessionId);
  }
  const ordered = [...sessionKeys]
    .map((id) => {
      const s = sessions.find((x) => x.id === id);
      const b0 = active.find((b) => b.sessionId === id);
      return {
        sessionId: id,
        date: s?.date ?? b0?.date ?? id.slice(0, 10),
        time: s?.time ?? b0?.time ?? "00:00",
      };
    })
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return ordered.map(({ sessionId, date, time }) => ({
    sessionId,
    date,
    time,
    players: active
      .filter((b) => b.sessionId === sessionId)
      .map((b) => ({ guestName: b.guestName, dialCode: b.dialCode, phone: b.phone })),
  }));
}

export function sgDemoBookingsToday(): SgDemoBooking[] {
  return bookings.filter((b) => b.date === DEMO_TODAY);
}

export function sgDemoBookingsApprove(): SgDemoBooking[] {
  return bookings
    .filter((b) => b.bookingStatus === "pending_payment")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
}

export function sgDemoBookingsPaid(): SgDemoBooking[] {
  return bookings
    .filter((b) => b.bookingStatus === "paid" || b.bookingStatus === "checked_in")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
}

export function sgDemoSearchBookings(q: { phone?: string; name?: string; date?: string; id?: string }): SgDemoBooking[] {
  const phone = (q.phone ?? "").trim();
  const name = (q.name ?? "").trim().toLowerCase();
  const date = (q.date ?? "").trim();
  const id = (q.id ?? "").trim().toLowerCase();
  return bookings.filter((b) => {
    if (phone && !b.phone.includes(phone) && !`${b.dialCode}${b.phone}`.includes(phone)) return false;
    if (name && !b.guestName.toLowerCase().includes(name)) return false;
    if (date && b.date !== date) return false;
    if (id && !b.id.toLowerCase().includes(id)) return false;
    return true;
  });
}

export function sgDemoSessions(): SgDemoSession[] {
  return [...sessions];
}

export function sgDemoAddSession(input: { id: string; date: string; time: string; capacity: number }): void {
  const id = input.id.trim();
  if (!id) return;
  if (sessions.some((s) => s.id === id)) return;
  sessions = [...sessions, { ...input, id, booked: 0, closed: false }];
  audit = [{ actorLabel: "sgadmin", action: `session.add ${id}`, createdAt: new Date().toISOString() }, ...audit];
}

export function sgDemoToggleSessionClosed(id: string): void {
  sessions = sessions.map((s) => (s.id === id ? { ...s, closed: !s.closed } : s));
  const row = sessions.find((s) => s.id === id);
  if (row) {
    audit = [
      { actorLabel: "sgadmin", action: `session.${row.closed ? "close" : "open"} ${id}`, createdAt: new Date().toISOString() },
      ...audit,
    ];
  }
}

export function sgDemoGuests(query: string): SgDemoGuest[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...guests];
  return guests.filter(
    (g) => g.displayName.toLowerCase().includes(q) || g.phone.includes(q) || `${g.dialCode}${g.phone}`.includes(q),
  );
}

export function sgDemoContentDraft(): Record<string, unknown> {
  return structuredClone(contentDraft);
}

export function sgDemoSaveContentDraft(payload: Record<string, unknown>): void {
  contentDraft = structuredClone(payload);
  audit = [{ actorLabel: "sgadmin", action: "content.save_draft", createdAt: new Date().toISOString() }, ...audit];
}

export function sgDemoPublishContent(): void {
  audit = [{ actorLabel: "sgadmin", action: "content.publish (demo)", createdAt: new Date().toISOString() }, ...audit];
}

export function sgDemoAudit(): SgDemoAudit[] {
  return [...audit];
}

if (import.meta.env.DEV) {
  syncSessionBookedCounts();
  if (sgDemoDashboard().todayBookings < 1) throw new Error("sg-admin-demo-data self-check failed");
  if (sgDemoBookingsToday().length !== sgDemoDashboard().todayBookings) throw new Error("sg-admin-demo-data today mismatch");
  if (sgDemoPendingBookingsToday().length < 4) throw new Error("sg-admin-demo-data pending samples missing");
  const latest = sgDemoTomorrowIso();
  for (const s of sgDemoNextSessions()) {
    if (s.date < DEMO_TODAY || s.date > latest) throw new Error("sg-demo next sessions must be today/tomorrow only");
  }
  if (sgDemoNextSessions().some((s) => s.date === "2026-12-13")) throw new Error("sg-demo next sessions leaked future date");
}