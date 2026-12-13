import { useEffect, useState } from "react";
import { sgAdminFetchPaymentProofObjectUrl } from "@/lib/sg-api-client";
import { SG_BODY } from "@/lib/social-games-ui-classes";

export function SocialGamesAdminPaymentProofThumb({
  bookingId,
  hasProof,
}: {
  bookingId: string;
  hasProof: boolean;
}) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!hasProof) return;
    let cancelled = false;
    void sgAdminFetchPaymentProofObjectUrl(bookingId).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (!url) setFailed(true);
      else setThumbUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [bookingId, hasProof]);

  useEffect(() => {
    return () => {
      if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    };
  }, [thumbUrl]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  if (!hasProof) return <span className="text-on-surface-variant">—</span>;
  if (failed) return <span className="text-on-surface-variant">—</span>;
  if (!thumbUrl) return <span className={`${SG_BODY} text-on-surface-variant`}>…</span>;

  return (
    <>
      <button
        type="button"
        className="block overflow-hidden border border-outline-variant/50 bg-surface"
        onClick={() => setLightboxUrl(thumbUrl)}
        aria-label="View transfer screenshot"
      >
        <img src={thumbUrl} alt="Transfer screenshot" className="h-20 w-20 object-cover" />
      </button>
      {lightboxUrl ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          role="presentation"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative max-h-[90vh] max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={lightboxUrl} alt="Transfer screenshot enlarged" className="max-h-[85vh] max-w-full object-contain" />
            <button
              type="button"
              className="absolute right-0 top-0 -translate-y-full border border-outline-variant/60 bg-surface px-3 py-2 text-label-sm text-on-surface"
              onClick={() => setLightboxUrl(null)}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}