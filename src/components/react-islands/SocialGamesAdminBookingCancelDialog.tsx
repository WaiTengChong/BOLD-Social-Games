import { SocialGamesAdminPaymentProofThumb } from "@/components/react-islands/SocialGamesAdminPaymentProofThumb";
import { SG_BODY, SG_CTA, SG_CTA_OUTLINE, SG_TOUCH } from "@/lib/social-games-ui-classes";

export function SocialGamesAdminBookingCancelDialog({
  bookingId,
  hasProof,
  busy,
  onConfirm,
  onBack,
}: {
  bookingId: string;
  hasProof: boolean;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-4 sm:items-center" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sg-cancel-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto border border-outline-variant/40 bg-surface p-margin-mobile md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="sg-cancel-title" className="sg-font-heading font-display text-headline-sm uppercase text-primary">
          取消預約 · Cancel booking
        </h2>
        <p className={`mt-4 ${SG_BODY} text-on-surface`}>請將款項退回給客人</p>
        <p className={`mt-1 ${SG_BODY} text-on-surface-variant`}>Please refund the payment to the guest.</p>
        <div className="mt-4">
          {hasProof ? (
            <SocialGamesAdminPaymentProofThumb bookingId={bookingId} hasProof />
          ) : (
            <p className={`${SG_BODY} text-on-surface-variant`}>未上傳轉帳截圖</p>
          )}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button type="button" className={`w-full sm:w-auto ${SG_CTA_OUTLINE} ${SG_TOUCH}`} disabled={busy} onClick={onBack}>
            返回 · Back
          </button>
          <button type="button" className={`w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`} disabled={busy} onClick={onConfirm}>
            {busy ? "處理中…" : "確認取消 · Confirm cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}