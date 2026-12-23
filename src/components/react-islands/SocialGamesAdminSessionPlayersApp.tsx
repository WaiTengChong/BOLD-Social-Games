import { useEffect, useState } from "react";
import { SocialGamesAdminPaymentProofThumb } from "@/components/react-islands/SocialGamesAdminPaymentProofThumb";
import { SocialGamesAdminShell } from "@/components/react-islands/SocialGamesAdminShell";
import { isSgAdminLoggedIn, sgAdminApiFetch, sgApiEnabled } from "@/lib/sg-api-client";
import { SG_BODY, SG_CTA_OUTLINE, SG_LABEL, SG_PANEL, SG_TOUCH } from "@/lib/social-games-ui-classes";
import { withBase } from "@/lib/utils";

type SessionPlayers = {
  sessionId: string;
  date: string;
  time: string;
  capacity: number;
  players: {
    id: string;
    guestName: string;
    dialCode: string;
    phone: string;
    partySize: number;
    bookingStatus: string;
    paymentStatus: string;
    paymentProofUploaded?: boolean;
    createdAt?: string;
  }[];
};

function sessionIdFromQuery(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("session")?.trim() ?? "";
}

export default function SocialGamesAdminSessionPlayersApp() {
  const [ready, setReady] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [data, setData] = useState<SessionPlayers | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSgAdminLoggedIn()) {
      window.location.replace(withBase("/social-games-admin/login"));
      return;
    }
    const id = sessionIdFromQuery();
    setSessionId(id);
    if (!id || !sgApiEnabled()) {
      setReady(true);
      return;
    }
    void sgAdminApiFetch<SessionPlayers>(`/social-games/admin/sessions/${encodeURIComponent(id)}/players`)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <SocialGamesAdminShell view="slots">
        <p className={SG_BODY}>Loading…</p>
      </SocialGamesAdminShell>
    );
  }

  return (
    <SocialGamesAdminShell view="slots">
      <section className={SG_PANEL}>
        <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Session players</h2>
        {sessionId ? (
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>
            {sessionId}
            {data ? ` · ${data.date} ${data.time}` : ""}
          </p>
        ) : (
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Missing session id in URL.</p>
        )}
        {error ? (
          <p className={`mt-4 ${SG_BODY} text-[#8B1538]`} role="alert">
            {error}
          </p>
        ) : null}
        {data?.players.length ? (
          <>
            <ul className={`mt-4 space-y-3 md:hidden ${SG_BODY}`}>
              {data.players.map((p) => (
                <li key={p.id} className="border border-outline-variant/40 p-4">
                  <p className="text-on-surface">{p.guestName}</p>
                  <p className="mt-1 text-on-surface-variant">
                    +{p.dialCode} {p.phone}
                  </p>
                  <p className="mt-1 text-on-surface-variant">
                    {p.partySize} seats · {p.bookingStatus}
                  </p>
                  <SocialGamesAdminPaymentProofThumb bookingId={p.id} hasProof={Boolean(p.paymentProofUploaded)} />
                </li>
              ))}
            </ul>
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className={`w-full min-w-[48rem] border-collapse text-left ${SG_BODY}`}>
                <thead>
                  <tr className="border-b border-outline-variant/50">
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Booking</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Guest</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Phone</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Seats</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Status</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Payment</th>
                    <th className={`py-3 pr-4 ${SG_LABEL}`}>Created</th>
                    <th className={`py-3 ${SG_LABEL}`}>Proof</th>
                  </tr>
                </thead>
                <tbody>
                  {data.players.map((p) => (
                    <tr key={p.id} className="border-b border-outline-variant/30">
                      <td className="py-3 pr-4">{p.id}</td>
                      <td className="py-3 pr-4">{p.guestName}</td>
                      <td className="py-3 pr-4">
                        +{p.dialCode} {p.phone}
                      </td>
                      <td className="py-3 pr-4">{p.partySize}</td>
                      <td className="py-3 pr-4">{p.bookingStatus}</td>
                      <td className="py-3 pr-4">{p.paymentStatus}</td>
                      <td className="py-3 pr-4">{p.createdAt ? new Date(p.createdAt).toLocaleString() : "—"}</td>
                      <td className="py-3">
                        <SocialGamesAdminPaymentProofThumb bookingId={p.id} hasProof={Boolean(p.paymentProofUploaded)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : data ? (
          <p className={`mt-4 ${SG_BODY} text-on-surface-variant`}>No paid players for this session.</p>
        ) : null}
        <a href={withBase("/social-games-admin/slots")} className={`mt-6 inline-block ${SG_CTA_OUTLINE} ${SG_TOUCH}`}>
          Back to sessions
        </a>
      </section>
    </SocialGamesAdminShell>
  );
}