import { useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { SocialGamesAdminBookingCancelDialog } from "@/components/react-islands/SocialGamesAdminBookingCancelDialog";
import { SocialGamesAdminPaymentProofThumb } from "@/components/react-islands/SocialGamesAdminPaymentProofThumb";
import { formatBookingWaitingSince } from "@/lib/sg-admin-booking-waiting";
import {
  SG_BODY,
  SG_CTA,
  SG_CTA_OUTLINE,
  SG_INPUT,
  SG_LABEL,
  SG_PANEL,
  SG_TOUCH,
} from "@/lib/social-games-ui-classes";

export type SgAdminBookingTab = "approve" | "paid" | "refund";

export type SgAdminBookingRow = {
  id: string;
  date: string;
  time: string;
  guestName: string;
  dialCode: string;
  phone: string;
  partySize: number;
  bookingStatus: string;
  paymentProofUploaded?: boolean;
  createdAt?: string;
  remainingSeats?: number;
  capacity?: number;
};

type SearchQ = { phone: string; name: string; date: string; id: string };

const TAB_BTN =
  "min-h-11 flex-1 border px-4 py-2.5 text-center text-label-sm font-medium uppercase tracking-wide transition-colors";

function bookingStatusLabel(b: SgAdminBookingRow): string {
  if (b.bookingStatus === "pending_payment") {
    return b.paymentProofUploaded ? "預約正在處理中" : "待付款";
  }
  if (b.bookingStatus === "cancelled") return "已取消";
  return b.bookingStatus;
}

function seatCapacityLabel(b: SgAdminBookingRow): string | null {
  const cap = b.capacity;
  const rem = b.remainingSeats;
  if (cap == null || rem == null) return null;
  return `(${rem}／${cap})`;
}

export function SocialGamesAdminBookingsTabs({
  tab,
  onTab,
}: {
  tab: SgAdminBookingTab;
  onTab: (t: SgAdminBookingTab) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Bookings queue">
      {(
        [
          ["approve", "Approve"],
          ["paid", "Paid"],
          ["refund", "Refund"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          className={`${TAB_BTN} min-w-[5.5rem] ${tab === id ? "border-primary bg-primary text-on-primary" : "border-outline-variant/50 bg-surface text-on-surface-variant"}`}
          onClick={() => onTab(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function SocialGamesAdminBookingsSearch({
  searchQ,
  onSearchQ,
  onRunSearch,
  onClearSearch,
}: {
  searchQ: SearchQ;
  onSearchQ: (q: SearchQ) => void;
  onRunSearch: () => void;
  onClearSearch: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <SgPanel>
      {!open ? (
        <button
          type="button"
          className={`inline-flex w-full items-center justify-center gap-2 sm:w-auto ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
          onClick={() => setOpen(true)}
        >
          <Search className="h-4 w-4" aria-hidden />
          Want to search?
        </button>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Search</h2>
            <button
              type="button"
              className={`shrink-0 ${SG_CTA_OUTLINE} ${SG_TOUCH} !px-3 !py-2`}
              aria-label="Close search"
              onClick={() => {
                setOpen(false);
                onClearSearch();
              }}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SgField label="Phone">
              <input
                className={SG_INPUT}
                placeholder="Phone"
                value={searchQ.phone}
                onChange={(e) => onSearchQ({ ...searchQ, phone: e.target.value })}
              />
            </SgField>
            <SgField label="Name">
              <input
                className={SG_INPUT}
                placeholder="Name"
                value={searchQ.name}
                onChange={(e) => onSearchQ({ ...searchQ, name: e.target.value })}
              />
            </SgField>
            <SgField label="Date">
              <input
                type="date"
                className={SG_INPUT}
                value={searchQ.date}
                onChange={(e) => onSearchQ({ ...searchQ, date: e.target.value })}
              />
            </SgField>
            <SgField label="ID">
              <input
                className={SG_INPUT}
                placeholder="Order id"
                value={searchQ.id}
                onChange={(e) => onSearchQ({ ...searchQ, id: e.target.value })}
              />
            </SgField>
          </div>
          <div className="mt-4">
            <button type="button" className={`w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`} onClick={onRunSearch}>
              Search
            </button>
          </div>
        </>
      )}
    </SgPanel>
  );
}

export function SocialGamesAdminApiBookingsTable({
  bookings,
  tab,
  onConfirmPayment,
  onCancelBooking,
}: {
  bookings: SgAdminBookingRow[];
  tab: SgAdminBookingTab;
  onConfirmPayment: (id: string) => void;
  onCancelBooking: (id: string) => void | Promise<void>;
}) {
  const showConfirm = tab === "approve";
  const showWaiting = tab === "approve";
  const showProof = tab === "approve" || tab === "paid" || tab === "refund";
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const cancelRow = cancelId ? bookings.find((b) => b.id === cancelId) : null;

  async function confirmCancel() {
    if (!cancelId) return;
    setCancelBusy(true);
    try {
      await onCancelBooking(cancelId);
      setCancelId(null);
    } finally {
      setCancelBusy(false);
    }
  }

  return (
    <>
      {cancelRow ? (
        <SocialGamesAdminBookingCancelDialog
          bookingId={cancelRow.id}
          hasProof={Boolean(cancelRow.paymentProofUploaded)}
          busy={cancelBusy}
          onBack={() => setCancelId(null)}
          onConfirm={() => void confirmCancel()}
        />
      ) : null}
      <ul className={`mt-4 space-y-3 pb-4 md:hidden ${SG_BODY}`}>
        {bookings.map((b) => (
          <li key={b.id} className="border border-outline-variant/40 bg-surface p-4">
            <p className="break-all text-on-surface">{b.id}</p>
            <p className="mt-1 text-on-surface-variant">
              {b.date} · {b.time}
            </p>
            <p className="mt-1 text-on-surface">
              {b.guestName} (+{b.dialCode} {b.phone})
            </p>
            <p className="mt-1 text-on-surface-variant">
              {b.partySize} seats
              {seatCapacityLabel(b) ? ` ${seatCapacityLabel(b)}` : ""} ·{" "}
              <span className="text-on-surface">{bookingStatusLabel(b)}</span>
            </p>
            {showWaiting ? (
              <p className="mt-2 leading-relaxed text-on-surface-variant">
                <span className="block">已等候</span>
                <span className="block text-on-surface">{formatBookingWaitingSince(b.createdAt)}</span>
              </p>
            ) : null}
            {showProof ? (
              <div className="mt-3">
                <SocialGamesAdminPaymentProofThumb bookingId={b.id} hasProof={Boolean(b.paymentProofUploaded)} />
              </div>
            ) : null}
            {showConfirm && b.bookingStatus === "pending_payment" ? (
              <div className="mt-3 flex flex-col gap-2">
                <button type="button" className={`w-full ${SG_CTA} ${SG_TOUCH}`} onClick={() => onConfirmPayment(b.id)}>
                  確認收款
                </button>
                <button type="button" className={`w-full ${SG_CTA_OUTLINE} ${SG_TOUCH}`} onClick={() => setCancelId(b.id)}>
                  取消
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className={`w-full min-w-[40rem] border-collapse text-left ${SG_BODY}`}>
          <thead>
            <tr className="border-b border-outline-variant/50">
              <th className={`py-3 pr-4 ${SG_LABEL}`}>ID</th>
              <th className={`py-3 pr-4 ${SG_LABEL}`}>Date</th>
              <th className={`py-3 pr-4 ${SG_LABEL}`}>Guest</th>
              <th className={`py-3 pr-4 ${SG_LABEL}`}>Seats</th>
              <th className={`py-3 pr-4 ${SG_LABEL}`}>Status</th>
              {showWaiting ? <th className={`py-3 pr-4 ${SG_LABEL}`}>Waiting</th> : null}
              <th className={`py-3 pr-4 ${SG_LABEL}`}>Proof</th>
              <th className={`py-3 ${SG_LABEL}`} />
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-b border-outline-variant/30">
                <td className="py-3 pr-4 text-on-surface">{b.id}</td>
                <td className="py-3 pr-4 text-on-surface">
                  {b.date} {b.time}
                </td>
                <td className="py-3 pr-4 text-on-surface">
                  {b.guestName} (+{b.dialCode} {b.phone})
                </td>
                <td className="py-3 pr-4 text-on-surface">
                  {b.partySize}
                  {seatCapacityLabel(b) ? ` ${seatCapacityLabel(b)}` : ""}
                </td>
                <td className="py-3 pr-4">
                  <span className="inline-block border border-outline-variant/50 bg-surface px-2 py-1 text-label-sm uppercase tracking-wide text-on-surface-variant">
                    {bookingStatusLabel(b)}
                  </span>
                </td>
                {showWaiting ? (
                  <td className="py-3 pr-4 whitespace-nowrap text-on-surface">
                    {formatBookingWaitingSince(b.createdAt)}
                  </td>
                ) : null}
                <td className="py-3 pr-4 align-top">
                  {showProof ? (
                    <SocialGamesAdminPaymentProofThumb bookingId={b.id} hasProof={Boolean(b.paymentProofUploaded)} />
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-3">
                  {showConfirm && b.bookingStatus === "pending_payment" ? (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={`${SG_CTA} ${SG_TOUCH}`} onClick={() => onConfirmPayment(b.id)}>
                        確認收款
                      </button>
                      <button type="button" className={`${SG_CTA_OUTLINE} ${SG_TOUCH}`} onClick={() => setCancelId(b.id)}>
                        取消
                      </button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SgPanel({ children }: { children: ReactNode }) {
  return <section className={SG_PANEL}>{children}</section>;
}

function SgField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={`mb-2 block ${SG_LABEL}`}>{label}</span>
      {children}
    </label>
  );
}