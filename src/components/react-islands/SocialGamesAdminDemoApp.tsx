import { useEffect, useState, type ReactNode } from "react";
import { sgAdminDemoHref, sgAdminDemoLoginHref, type SgViewId } from "@/lib/sg-admin-demo-nav";
import { clearSgAdminDemoSession, isSgAdminDemoLoggedIn } from "@/lib/sg-admin-demo-auth";
import {
  sgDemoAddSession,
  sgDemoAudit,
  sgDemoBookingsApprove,
  sgDemoBookingsPaid,
  sgDemoContentDraft,
  sgDemoDashboard,
  sgDemoGuests,
  sgDemoPublishContent,
  sgDemoSaveContentDraft,
  sgDemoSearchBookings,
  sgDemoSessions,
  sgDemoToggleSessionClosed,
  type SgDemoAudit,
  type SgDemoBooking,
  type SgDemoDashboard,
  type SgDemoGuest,
  type SgDemoSession,
} from "@/lib/sg-admin-demo-data";
import { SocialGamesAdminShell } from "@/components/react-islands/SocialGamesAdminShell";
import {
  SocialGamesAdminBookingsSearch,
  SocialGamesAdminBookingsTabs,
  type SgAdminBookingTab,
} from "@/components/react-islands/SocialGamesAdminBookingsSection";
import { SocialGamesAdminNextSessions } from "@/components/react-islands/SocialGamesAdminNextSessions";
import { SocialGamesDemoPaymentBoard } from "@/components/react-islands/SocialGamesDemoPaymentBoard";
import {
  SG_BODY,
  SG_CTA,
  SG_CTA_OUTLINE,
  SG_INPUT,
  SG_LABEL,
  SG_PANEL,
  SG_TOUCH,
} from "@/lib/social-games-ui-classes";

const demoShellProps = {
  hrefFor: sgAdminDemoHref,
  brandDetail: "Session admin · demo",
  onSignOut: () => {
    clearSgAdminDemoSession();
    window.location.href = sgAdminDemoLoginHref();
  },
};

export default function SocialGamesAdminDemoApp({ view }: { view: SgViewId }) {
  const [authOk, setAuthOk] = useState(false);
  const [dash, setDash] = useState<SgDemoDashboard | null>(null);
  const [bookings, setBookings] = useState<SgDemoBooking[]>([]);
  const [sessions, setSessions] = useState<SgDemoSession[]>([]);
  const [bookingTab, setBookingTab] = useState<SgAdminBookingTab>("approve");
  const [searchActive, setSearchActive] = useState(false);
  const [searchQ, setSearchQ] = useState({ phone: "", name: "", date: "", id: "" });
  const [sessionForm, setSessionForm] = useState({ id: "", date: "", time: "19:00", capacity: 8 });
  const [contentDraft, setContentDraft] = useState("");
  const [guests, setGuests] = useState<SgDemoGuest[]>([]);
  const [guestQ, setGuestQ] = useState("");
  const [audit, setAudit] = useState<SgDemoAudit[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSgAdminDemoLoggedIn()) {
      window.location.replace(sgAdminDemoLoginHref());
      return;
    }
    setAuthOk(true);
    refresh(view);
  }, [view]);

  function refresh(v: SgViewId) {
    if (v === "dashboard") setDash(sgDemoDashboard());
    if (v === "bookings") {
      setSearchActive(false);
      setBookingTab("approve");
      setBookings(sgDemoBookingsApprove());
    }
    if (v === "slots") setSessions(sgDemoSessions());
    if (v === "content") setContentDraft(JSON.stringify(sgDemoContentDraft(), null, 2));
    if (v === "members") setGuests(sgDemoGuests(""));
    if (v === "audit") setAudit(sgDemoAudit());
  }

  if (!authOk) {
    return (
      <SocialGamesAdminShell view={view} {...demoShellProps}>
        <p className={SG_BODY}>Loading…</p>
      </SocialGamesAdminShell>
    );
  }

  return (
    <SocialGamesAdminShell view={view} {...demoShellProps}>
      <p className={`mb-stack-md border border-dashed border-outline-variant/50 bg-surface px-4 py-3 ${SG_BODY} text-on-surface-variant`}>
        Static demo — sample data in browser memory only. No API or database.
      </p>
      {msg ? <p className={`mb-stack-md ${SG_BODY} text-primary`}>{msg}</p> : null}

      {view === "dashboard" && dash ? (
        <div className="space-y-stack-md">
          <div className="grid gap-stack-md sm:grid-cols-3">
            <Kpi label="Today's bookings" value={dash.todayBookings} />
            <Kpi label="Upcoming" value={dash.upcomingBookings} />
            <Kpi label="Guests" value={dash.userCount} />
          </div>
          <SocialGamesAdminNextSessions sessions={dash.nextSessions} />
        </div>
      ) : null}

      {view === "bookings" ? (
        <div className="space-y-stack-md">
          <SocialGamesAdminBookingsTabs
            tab={bookingTab}
            onTab={(t) => {
              setSearchActive(false);
              setBookingTab(t);
              setBookings(t === "approve" ? sgDemoBookingsApprove() : sgDemoBookingsPaid());
            }}
          />
          <SocialGamesAdminBookingsSearch
            searchQ={searchQ}
            onSearchQ={setSearchQ}
            onRunSearch={() => {
              setSearchActive(true);
              setBookings(sgDemoSearchBookings(searchQ));
            }}
            onClearSearch={() => {
              setSearchActive(false);
              setBookings(bookingTab === "approve" ? sgDemoBookingsApprove() : sgDemoBookingsPaid());
            }}
          />
          <SgPanel>
            <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Payment confirmation</h2>
            <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Demo display for bank-transfer 確認收款 walkthrough</p>
            <div className="mt-4">
              <SocialGamesDemoPaymentBoard
                bookings={bookings}
                showConfirm={searchActive || bookingTab === "approve"}
                onChange={() => {
                  setBookings(
                    searchActive
                      ? sgDemoSearchBookings(searchQ)
                      : bookingTab === "approve"
                        ? sgDemoBookingsApprove()
                        : sgDemoBookingsPaid(),
                  );
                }}
                onMessage={setMsg}
              />
            </div>
          </SgPanel>
        </div>
      ) : null}

      {view === "slots" ? (
        <SgPanel>
          <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Sessions</h2>
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Add dates, close sessions, change capacity (demo — in memory)</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input className={SG_INPUT} placeholder="Session id" value={sessionForm.id} onChange={(e) => setSessionForm((s) => ({ ...s, id: e.target.value }))} />
            <input type="date" className={SG_INPUT} value={sessionForm.date} onChange={(e) => setSessionForm((s) => ({ ...s, date: e.target.value }))} />
            <input className={SG_INPUT} value={sessionForm.time} onChange={(e) => setSessionForm((s) => ({ ...s, time: e.target.value }))} />
            <input type="number" className={SG_INPUT} value={sessionForm.capacity} onChange={(e) => setSessionForm((s) => ({ ...s, capacity: Number(e.target.value) }))} />
            <button
              type="button"
              className={`${SG_CTA} ${SG_TOUCH} sm:col-span-2 lg:col-span-1`}
              onClick={() => {
                sgDemoAddSession(sessionForm);
                setSessions(sgDemoSessions());
                setMsg("Session added (demo)");
              }}
            >
              Add session
            </button>
          </div>
          <ul className={`mt-stack-md space-y-3 md:hidden ${SG_BODY}`}>
            {sessions.map((s) => (
              <li key={s.id} className="border border-outline-variant/40 p-4">
                <p className="text-on-surface">{s.id}</p>
                <p className="mt-1 text-on-surface-variant">
                  {s.date} · {s.time}
                </p>
                <p className="mt-1 text-on-surface-variant">
                  Cap {s.capacity} · Booked {s.booked}
                </p>
                <button
                  type="button"
                  className={`mt-3 w-full ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
                  onClick={() => {
                    sgDemoToggleSessionClosed(s.id);
                    setSessions(sgDemoSessions());
                  }}
                >
                  {s.closed ? "Open" : "Close"}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-stack-md hidden overflow-x-auto md:block">
            <table className={`w-full min-w-[32rem] border-collapse text-left ${SG_BODY}`}>
              <thead>
                <tr className="border-b border-outline-variant/50">
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>ID</th>
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>Date</th>
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>Cap</th>
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>Booked</th>
                  <th className={`py-3 ${SG_LABEL}`} />
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id} className="border-b border-outline-variant/30">
                    <td className="py-3 pr-4">{s.id}</td>
                    <td className="py-3 pr-4">
                      {s.date} {s.time}
                    </td>
                    <td className="py-3 pr-4">{s.capacity}</td>
                    <td className="py-3 pr-4">{s.booked}</td>
                    <td className="py-3">
                      <button
                        type="button"
                        className={SG_CTA_OUTLINE}
                        onClick={() => {
                          sgDemoToggleSessionClosed(s.id);
                          setSessions(sgDemoSessions());
                        }}
                      >
                        {s.closed ? "Open" : "Close"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SgPanel>
      ) : null}

      {view === "members" ? (
        <SgPanel>
          <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Guest lookup</h2>
          <input className={`mt-4 ${SG_INPUT}`} value={guestQ} onChange={(e) => setGuestQ(e.target.value)} placeholder="Phone or name" />
          <button type="button" className={`mt-3 w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`} onClick={() => setGuests(sgDemoGuests(guestQ))}>
            Search
          </button>
          <ul className={`mt-stack-md space-y-3 md:hidden ${SG_BODY}`}>
            {guests.map((g, i) => (
              <li key={i} className="border border-outline-variant/40 p-4">
                <p className="text-on-surface">{g.displayName}</p>
                <p className="mt-1 text-on-surface-variant">
                  +{g.dialCode} {g.phone}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-stack-md hidden overflow-x-auto md:block">
            <table className={`w-full border-collapse ${SG_BODY}`}>
              <thead>
                <tr className="border-b border-outline-variant/50">
                  <th className={`py-3 pr-4 text-left ${SG_LABEL}`}>Name</th>
                  <th className={`py-3 text-left ${SG_LABEL}`}>Phone</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g, i) => (
                  <tr key={i} className="border-b border-outline-variant/30">
                    <td className="py-3 pr-4">{g.displayName}</td>
                    <td className="py-3">
                      +{g.dialCode} {g.phone}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SgPanel>
      ) : null}

      {view === "content" ? (
        <SgPanel>
          <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Draft → publish</h2>
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Draft hidden on /social-games until publish (live UAT only)</p>
          <textarea
            className="mt-4 min-h-48 w-full border border-outline-variant/60 bg-surface p-4 font-mono text-xs outline-none focus:border-primary"
            value={contentDraft}
            onChange={(e) => setContentDraft(e.target.value)}
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              className={`w-full sm:w-auto ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
              onClick={() => {
                try {
                  const payload = JSON.parse(contentDraft) as Record<string, unknown>;
                  sgDemoSaveContentDraft(payload);
                  setMsg("Draft saved (demo)");
                } catch {
                  setMsg(null);
                  window.alert("Invalid JSON");
                }
              }}
            >
              Save draft
            </button>
            <button
              type="button"
              className={`w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`}
              onClick={() => {
                sgDemoPublishContent();
                setMsg("Published (demo — no guest API)");
              }}
            >
              Publish
            </button>
          </div>
        </SgPanel>
      ) : null}

      {view === "audit" ? (
        <SgPanel>
          <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Audit</h2>
          <ul className={`mt-4 space-y-3 md:hidden ${SG_BODY}`}>
            {audit.map((a) => (
              <li key={a.createdAt + a.action} className="border border-outline-variant/40 p-4">
                <p className="text-on-surface-variant">{new Date(a.createdAt).toLocaleString()}</p>
                <p className="mt-1 text-on-surface">{a.actorLabel}</p>
                <p className="mt-1 text-on-surface-variant">{a.action}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className={`w-full min-w-[28rem] border-collapse text-left ${SG_BODY}`}>
              <thead>
                <tr className="border-b border-outline-variant/50">
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>When</th>
                  <th className={`py-3 pr-4 ${SG_LABEL}`}>Who</th>
                  <th className={`py-3 ${SG_LABEL}`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.createdAt + a.action} className="border-b border-outline-variant/30">
                    <td className="py-3 pr-4">{new Date(a.createdAt).toLocaleString()}</td>
                    <td className="py-3 pr-4">{a.actorLabel}</td>
                    <td className="py-3">{a.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SgPanel>
      ) : null}
    </SocialGamesAdminShell>
  );
}

function SgPanel({ children }: { children: ReactNode }) {
  return <section className={SG_PANEL}>{children}</section>;
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className={SG_PANEL}>
      <p className={SG_LABEL}>{label}</p>
      <p className="sg-font-heading mt-2 font-display text-display-md text-primary">{value}</p>
    </div>
  );
}