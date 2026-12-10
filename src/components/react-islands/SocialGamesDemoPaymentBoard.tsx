import {
  sgDemoConfirmPayment,
  sgDemoOccupancy,
  type SgDemoBooking,
} from "@/lib/sg-admin-demo-data";
import {
  SG_BODY,
  SG_CTA,
  SG_LABEL,
  SG_PANEL,
  SG_TOUCH,
} from "@/lib/social-games-ui-classes";

function formatOccupancy(booked: number, capacity: number, remaining: number): string {
  return `( ${booked}/${capacity} ) · ${remaining} left`;
}

export function SocialGamesDemoPaymentBoard({
  bookings,
  showConfirm = true,
  onChange,
  onMessage,
}: {
  bookings: SgDemoBooking[];
  showConfirm?: boolean;
  onChange: () => void;
  onMessage: (text: string | null) => void;
}) {
  const sorted = [...bookings].sort((a, b) => {
    const ap = a.bookingStatus === "pending_payment" ? 0 : 1;
    const bp = b.bookingStatus === "pending_payment" ? 0 : 1;
    return ap - bp || a.time.localeCompare(b.time);
  });

  return (
    <div className="space-y-stack-md">
      <p className={`${SG_BODY} text-on-surface-variant`}>
        Static demo — tap 確認收款 to simulate bank-transfer confirmation (no API).
      </p>
      <ul className="space-y-4">
        {sorted.map((b) => {
          const occ = sgDemoOccupancy(b.sessionId);
          const pending = b.bookingStatus === "pending_payment";
          const wouldOverflow = pending && b.partySize > occ.remaining;
          return (
            <li key={b.id} className={SG_PANEL}>
              <p className={`${SG_LABEL}`}>{b.id}</p>
              <p className="sg-font-heading mt-2 font-display text-headline-sm uppercase text-primary">{b.guestName}</p>
              <p className={`mt-2 ${SG_BODY} text-on-surface`}>
                +{b.dialCode} {b.phone}
              </p>
              <p className={`mt-1 ${SG_BODY} text-on-surface-variant`}>
                {b.date} · {b.time}
              </p>
              <p className="sg-font-heading mt-4 font-display text-display-md text-primary">{b.partySize}</p>
              <p className={`${SG_LABEL}`}>Party size</p>
              <p className={`mt-3 ${SG_BODY} text-on-surface`}>
                {formatOccupancy(occ.booked, occ.capacity, occ.remaining)}
              </p>
              <p className={`mt-1 ${SG_LABEL}`}>Session booked / capacity · remaining</p>
              <p className={`mt-3 inline-block border border-outline-variant/50 px-2 py-1 text-label-sm uppercase tracking-wide text-on-surface-variant`}>
                {pending ? "待付款" : b.bookingStatus}
              </p>
              {showConfirm && pending ? (
                <button
                  type="button"
                  className={`mt-4 w-full ${SG_CTA} ${SG_TOUCH}`}
                  onClick={() => {
                    const res = sgDemoConfirmPayment(b.id);
                    if (!res.ok) {
                      onMessage(res.error.includes("位置不足") ? `${res.error} — 請聯絡客人` : res.error);
                      return;
                    }
                    onMessage(`Confirmed ${b.id} (demo)`);
                    onChange();
                  }}
                >
                  確認收款
                </button>
              ) : null}
              {pending && wouldOverflow ? (
                <p className={`mt-2 ${SG_BODY} text-[#8B1538]`}>位置不足 if confirmed now</p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}