/** Static Pages demo phones for My booking — no API required. */
export const SG_MY_BOOKING_DEMO_PHONE_SUCCESS = "91234567";
export const SG_MY_BOOKING_DEMO_PHONE_WAITING = "98888888";
/** Seven orders (5 + 2 older) for horizontal swipe demo — newest is index 0 (leftmost). */
export const SG_MY_BOOKING_DEMO_PHONE_MULTI = "95555555";

export type SgMyBookingKind = "success" | "waiting";

export type SgMyBookingPaymentPhase = "awaiting_payment" | "processing" | "confirmed";

export type SgMyBookingRecord = {
  id: string;
  kind: SgMyBookingKind;
  paymentPhase: SgMyBookingPaymentPhase;
  dateIso: string;
  time24: string;
  partySize: number;
  remainingSeats: number;
  /** ISO timestamp — newer = larger, sorted desc then displayed left-to-right */
  createdAtIso: string;
  paymentProofUploaded?: boolean;
};

export type SgMyBookingSearchResult = { kind: "not_found" } | { kind: "found"; orders: SgMyBookingRecord[] };

const MULTI_ORDERS: SgMyBookingRecord[] = [
  {
    id: "SG-DEMO-7",
    kind: "success",
    paymentPhase: "confirmed",
    dateIso: "2026-12-12",
    time24: "18:00",
    partySize: 2,
    remainingSeats: 4,
    createdAtIso: "2026-12-08T18:00:00.000Z",
  },
  {
    id: "SG-DEMO-6",
    kind: "waiting",
    paymentPhase: "processing",
    paymentProofUploaded: true,
    dateIso: "2026-12-11",
    time24: "14:00",
    partySize: 3,
    remainingSeats: 2,
    createdAtIso: "2026-12-07T14:00:00.000Z",
  },
  {
    id: "SG-DEMO-5",
    kind: "success",
    paymentPhase: "confirmed",
    dateIso: "2026-12-10",
    time24: "11:00",
    partySize: 4,
    remainingSeats: 1,
    createdAtIso: "2026-12-06T11:00:00.000Z",
  },
  {
    id: "SG-DEMO-4",
    kind: "success",
    paymentPhase: "confirmed",
    dateIso: "2026-12-09",
    time24: "10:00",
    partySize: 2,
    remainingSeats: 5,
    createdAtIso: "2026-12-05T10:00:00.000Z",
  },
  {
    id: "SG-DEMO-3",
    kind: "waiting",
    paymentPhase: "awaiting_payment",
    dateIso: "2026-12-08",
    time24: "16:00",
    partySize: 5,
    remainingSeats: 0,
    createdAtIso: "2026-12-04T16:00:00.000Z",
  },
  {
    id: "SG-DEMO-2",
    kind: "success",
    paymentPhase: "confirmed",
    dateIso: "2026-12-07",
    time24: "09:00",
    partySize: 3,
    remainingSeats: 3,
    createdAtIso: "2026-12-03T09:00:00.000Z",
  },
  {
    id: "SG-DEMO-1",
    kind: "success",
    paymentPhase: "confirmed",
    dateIso: "2026-12-06",
    time24: "10:00",
    partySize: 4,
    remainingSeats: 2,
    createdAtIso: "2026-12-01T10:00:00.000Z",
  },
];

const DEMO_BY_PHONE: Record<string, SgMyBookingRecord[]> = {
  [SG_MY_BOOKING_DEMO_PHONE_SUCCESS]: [
    {
      id: "SG-DEMO-OK",
      kind: "success",
      paymentPhase: "confirmed",
      dateIso: "2026-12-06",
      time24: "10:00",
      partySize: 4,
      remainingSeats: 2,
      createdAtIso: "2026-12-05T10:00:00.000Z",
    },
  ],
  [SG_MY_BOOKING_DEMO_PHONE_WAITING]: [
    {
      id: "SG-DEMO-WAIT",
      kind: "waiting",
      paymentPhase: "awaiting_payment",
      dateIso: "2026-12-06",
      time24: "14:00",
      partySize: 3,
      remainingSeats: 1,
      createdAtIso: "2026-12-05T14:00:00.000Z",
    },
  ],
  [SG_MY_BOOKING_DEMO_PHONE_MULTI]: MULTI_ORDERS,
};

/** Newest first → leftmost card in the horizontal row. */
export function sgMyBookingSortNewestFirst(orders: SgMyBookingRecord[]): SgMyBookingRecord[] {
  return [...orders].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export const SG_MY_BOOKING_DISPLAY_MAX = 5;

/** Newest left, at most five cards (older orders beyond five are omitted). */
export function sgMyBookingOrdersForDisplay(orders: SgMyBookingRecord[]): SgMyBookingRecord[] {
  return sgMyBookingSortNewestFirst(orders).slice(0, SG_MY_BOOKING_DISPLAY_MAX);
}

export function sgMyBookingDemoLookup(phone: string): SgMyBookingSearchResult {
  const digits = phone.replace(/\s/g, "");
  const rows = DEMO_BY_PHONE[digits];
  if (!rows?.length) return { kind: "not_found" };
  return { kind: "found", orders: rows };
}

export function sgMyBookingPaymentPhase(bookingStatus: string, paymentProofUploaded?: boolean): SgMyBookingPaymentPhase {
  if (bookingStatus !== "pending_payment") return "confirmed";
  return paymentProofUploaded ? "processing" : "awaiting_payment";
}

export function sgMyBookingRecordFromGuestOrder(order: {
  id: string;
  date: string;
  time: string;
  partySize: number;
  bookingStatus: string;
  paymentProofUploaded?: boolean;
  remainingSeats?: number;
  createdAt?: string;
}): SgMyBookingRecord {
  const paymentPhase = sgMyBookingPaymentPhase(order.bookingStatus, order.paymentProofUploaded);
  const kind: SgMyBookingKind = paymentPhase === "confirmed" ? "success" : "waiting";
  const time24 = String(order.time).slice(0, 5);
  return {
    id: order.id,
    kind,
    paymentPhase,
    dateIso: order.date,
    time24,
    partySize: order.partySize,
    remainingSeats: order.remainingSeats ?? 0,
    createdAtIso: order.createdAt ?? `${order.date}T${time24}:00.000Z`,
    paymentProofUploaded: order.paymentProofUploaded,
  };
}

void (function sgMyBookingDemoSelfCheck() {
  const multi = sgMyBookingDemoLookup(SG_MY_BOOKING_DEMO_PHONE_MULTI);
  if (multi.kind !== "found" || multi.orders.length !== 7) throw new Error("sgMyBookingDemoSelfCheck: multi count");
  const shown = sgMyBookingOrdersForDisplay(multi.orders);
  if (shown.length !== 5 || shown[0]!.id !== "SG-DEMO-7" || shown[4]!.id !== "SG-DEMO-3") {
    throw new Error("sgMyBookingDemoSelfCheck: display cap");
  }
  if (sgMyBookingDemoLookup("000").kind !== "not_found") throw new Error("sgMyBookingDemoSelfCheck: not found");
})();