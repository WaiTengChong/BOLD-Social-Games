import type { ReactNode } from "react";
import { SG_BODY, SG_LABEL, SG_PANEL } from "@/lib/social-games-ui-classes";

export type SgNextSession = {
  sessionId: string;
  date: string;
  time: string;
  players: { guestName: string; dialCode: string; phone: string }[];
};

export function SocialGamesAdminNextSessions({ sessions }: { sessions: SgNextSession[] }) {
  if (sessions.length === 0) {
    return (
      <SgPanel>
        <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Next sessions</h2>
        <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>No upcoming sessions scheduled.</p>
      </SgPanel>
    );
  }

  return (
    <SgPanel>
      <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Next sessions</h2>
      <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Today and tomorrow — date, time, and guests from bookings</p>
      <ul className="mt-stack-md space-y-4">
        {sessions.map((s) => (
          <li key={s.sessionId} className="border border-outline-variant/40 bg-surface p-4">
            <p className={`${SG_LABEL}`}>{s.sessionId}</p>
            <p className="sg-font-heading mt-2 font-display text-headline-sm text-primary">
              {s.date} · {s.time}
            </p>
            {s.players.length === 0 ? (
              <p className={`mt-3 ${SG_BODY} text-on-surface-variant`}>No bookings yet</p>
            ) : (
              <ul className={`mt-3 space-y-2 ${SG_BODY}`}>
                {s.players.map((p, i) => (
                  <li key={`${p.dialCode}-${p.phone}-${i}`} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                    <span className="text-on-surface">{p.guestName}</span>
                    <span className="text-on-surface-variant">
                      +{p.dialCode} {p.phone}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </SgPanel>
  );
}

function SgPanel({ children }: { children: ReactNode }) {
  return <section className={SG_PANEL}>{children}</section>;
}