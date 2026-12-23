import { useEffect, useState, type ReactNode } from "react";
import { SG_ADMIN_NAV, sgAdminHref, type SgViewId } from "@/lib/admin-nav";
import { isSgAdminLoggedIn, sgAdminApiFetch, clearSgAdminToken, sgApiEnabled } from "@/lib/sg-api-client";
import {
  SG_BODY,
  SG_CTA,
  SG_CTA_OUTLINE,
  SG_INPUT,
  SG_LABEL,
  SG_PANEL,
  SG_TOUCH,
} from "@/lib/social-games-ui-classes";
import { SocialGamesAdminShell } from "@/components/react-islands/SocialGamesAdminShell";
import {
  SocialGamesAdminApiBookingsTable,
  SocialGamesAdminBookingsSearch,
  SocialGamesAdminBookingsTabs,
  type SgAdminBookingTab,
} from "@/components/react-islands/SocialGamesAdminBookingsSection";
import { SocialGamesAdminNextSessions, type SgNextSession } from "@/components/react-islands/SocialGamesAdminNextSessions";
import { sgSanitizePublishedContent } from "@/lib/sg-content-display";
import { withBase } from "@/lib/utils";

type Dashboard = {
  todayBookings: number;
  upcomingBookings: number;
  userCount: number;
  pendingApprovalCount?: number;
  pendingApproval?: SgBooking[];
  nextSessions: SgNextSession[];
};
type SgBooking = {
  id: string;
  date: string;
  time: string;
  guestName: string;
  dialCode: string;
  phone: string;
  partySize: number;
  bookingStatus: string;
  sessionId: string;
  paymentProofUploaded?: boolean;
  createdAt?: string;
  remainingSeats?: number;
  capacity?: number;
};

const TITLES: Record<SgViewId, string> = {
  dashboard: "Social Games Admin",
  bookings: "Bookings",
  slots: "Sessions",
  members: "Guests",
  content: "Content",
  audit: "Audit log",
};

export default function SocialGamesAdminApp({ view }: { view: SgViewId }) {
  const [ready, setReady] = useState(false);
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [bookings, setBookings] = useState<SgBooking[]>([]);
  const [sessions, setSessions] = useState<
    { id: string; date: string; time: string; capacity: number; booked: number; closed: boolean }[]
  >([]);
  const [bookingTab, setBookingTab] = useState<SgAdminBookingTab>("approve");
  const [searchQ, setSearchQ] = useState({ phone: "", name: "", date: "", id: "" });
  const [searchActive, setSearchActive] = useState(false);
  const [sessionForm, setSessionForm] = useState({ id: "", date: "", time: "19:00", capacity: 8 });
  const [contentDraft, setContentDraft] = useState("");
  const [guests, setGuests] = useState<{ displayName: string; dialCode: string; phone: string }[]>([]);
  const [guestQ, setGuestQ] = useState("");
  const [audit, setAudit] = useState<{ actorLabel: string; action: string; createdAt: string }[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSgAdminLoggedIn()) {
      window.location.replace(withBase("/social-games-admin/login"));
      return;
    }
    if (!sgApiEnabled()) {
      setReady(true);
      return;
    }
    void load(view);
    setReady(true);
  }, [view]);

  async function load(v: SgViewId) {
    if (v === "dashboard") setDash(await sgAdminApiFetch("/social-games/admin/dashboard"));
    if (v === "bookings") {
      setSearchActive(false);
      setBookingTab("approve");
      setBookings(await fetchBookingsForTab("approve"));
    }
    if (v === "slots") setSessions(await sgAdminApiFetch("/social-games/admin/sessions"));
    if (v === "content") {
      const draft = await sgAdminApiFetch<Record<string, unknown>>("/social-games/admin/content/draft");
      const forDisplay = sgSanitizePublishedContent(draft) ?? draft;
      setContentDraft(JSON.stringify(forDisplay, null, 2));
    }
    if (v === "audit") setAudit(await sgAdminApiFetch("/social-games/admin/audit"));
  }

  async function loadBookingsTab(tab: SgAdminBookingTab) {
    setSearchActive(false);
    setBookingTab(tab);
    setBookings(await fetchBookingsForTab(tab));
  }

  async function confirmPayment(bookingId: string) {
    setMsg(null);
    try {
      await sgAdminApiFetch(`/social-games/admin/bookings/${bookingId}/confirm-payment`, { method: "POST" });
      setBookings(await refreshBookingsList(searchActive, searchQ, bookingTab));
      if (view === "dashboard") setDash(await sgAdminApiFetch("/social-games/admin/dashboard"));
    } catch (e) {
      const text = e instanceof Error ? e.message : "Confirm failed";
      setMsg(text.includes("位置不足") ? `${text} — 請聯絡客人` : text);
    }
  }

  async function cancelBooking(bookingId: string) {
    setMsg(null);
    try {
      await sgAdminApiFetch(`/social-games/admin/bookings/${bookingId}/cancel`, { method: "POST" });
      setBookings(await refreshBookingsList(searchActive, searchQ, bookingTab));
      if (view === "dashboard") setDash(await sgAdminApiFetch("/social-games/admin/dashboard"));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Cancel failed");
      throw e;
    }
  }

  if (!ready) {
    return (
      <SocialGamesAdminShell view={view}>
        <p className={SG_BODY}>Loading…</p>
      </SocialGamesAdminShell>
    );
  }

  if (!sgApiEnabled()) {
    return (
      <SocialGamesAdminShell view={view}>
        <SgPanel>
          <p className={SG_BODY}>Configure PUBLIC_SG_API_BASE and docker compose for UAT.</p>
        </SgPanel>
      </SocialGamesAdminShell>
    );
  }

  return (
    <SocialGamesAdminShell view={view}>
      {msg ? (
        <p className={`mb-stack-md ${SG_BODY} text-[#8B1538]`} role="alert">
          {msg}
        </p>
      ) : null}

      {view === "dashboard" && dash ? (
        <div className="space-y-stack-md">
          <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Today's bookings" value={dash.todayBookings} />
            <Kpi label="Upcoming" value={dash.upcomingBookings} />
            <Kpi label="Awaiting approval" value={dash.pendingApprovalCount ?? 0} />
            <Kpi label="Guests" value={dash.userCount} />
          </div>
          {(dash.pendingApproval?.length ?? 0) > 0 ? (
            <SgPanel>
              <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Awaiting approval</h2>
              <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>
                Transfer screenshots uploaded — confirm payment on the Bookings tab.
              </p>
              <SocialGamesAdminApiBookingsTable
                bookings={dash.pendingApproval ?? []}
                tab="approve"
                onConfirmPayment={(id) => void confirmPayment(id)}
                onCancelBooking={(id) => cancelBooking(id)}
              />
            </SgPanel>
          ) : null}
          <SocialGamesAdminNextSessions sessions={dash.nextSessions ?? []} />
        </div>
      ) : null}

      {view === "bookings" ? (
        <div className="space-y-stack-md">
          <SocialGamesAdminBookingsTabs
            tab={bookingTab}
            onTab={(t) => {
              void loadBookingsTab(t);
            }}
          />
          <SocialGamesAdminBookingsSearch
            searchQ={searchQ}
            onSearchQ={setSearchQ}
            onRunSearch={async () => {
              const q = new URLSearchParams(searchQ as Record<string, string>);
              setSearchActive(true);
              setBookings(await sgAdminApiFetch(`/social-games/admin/bookings/search?${q}`));
            }}
            onClearSearch={() => {
              void loadBookingsTab(bookingTab);
            }}
          />
          <SgPanel>
            <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Bookings</h2>
            <SocialGamesAdminApiBookingsTable
              bookings={bookings}
              tab={searchActive ? "approve" : bookingTab}
              onConfirmPayment={(id) => void confirmPayment(id)}
              onCancelBooking={(id) => cancelBooking(id)}
            />
          </SgPanel>
        </div>
      ) : null}

      {view === "slots" ? (
        <SgPanel>
          <h2 className="sg-font-heading font-display text-headline-sm uppercase text-primary">Sessions</h2>
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Add dates, close sessions, change capacity</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input className={SG_INPUT} placeholder="Session id" value={sessionForm.id} onChange={(e) => setSessionForm((s) => ({ ...s, id: e.target.value }))} />
            <input type="date" className={SG_INPUT} value={sessionForm.date} onChange={(e) => setSessionForm((s) => ({ ...s, date: e.target.value }))} />
            <input className={SG_INPUT} value={sessionForm.time} onChange={(e) => setSessionForm((s) => ({ ...s, time: e.target.value }))} />
            <input
              type="number"
              className={SG_INPUT}
              value={sessionForm.capacity}
              onChange={(e) => setSessionForm((s) => ({ ...s, capacity: Number(e.target.value) }))}
            />
            <button
              type="button"
              className={`${SG_CTA} ${SG_TOUCH} sm:col-span-2 lg:col-span-1`}
              onClick={async () => {
                await sgAdminApiFetch("/social-games/admin/sessions", {
                  method: "POST",
                  body: JSON.stringify(sessionForm),
                });
                setSessions(await sgAdminApiFetch("/social-games/admin/sessions"));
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
                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href={withBase(`/social-games-admin/session-players?session=${encodeURIComponent(s.id)}`)}
                    className={`text-center ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
                  >
                    Player
                  </a>
                  <button
                    type="button"
                    className={`w-full ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
                    onClick={async () => {
                      await sgAdminApiFetch(`/social-games/admin/sessions/${s.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ closed: !s.closed }),
                      });
                      setSessions(await sgAdminApiFetch("/social-games/admin/sessions"));
                    }}
                  >
                    {s.closed ? "Open" : "Close"}
                  </button>
                </div>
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
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={withBase(`/social-games-admin/session-players?session=${encodeURIComponent(s.id)}`)}
                          className={SG_CTA_OUTLINE}
                        >
                          Player
                        </a>
                        <button
                          type="button"
                          className={SG_CTA_OUTLINE}
                          onClick={async () => {
                            await sgAdminApiFetch(`/social-games/admin/sessions/${s.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ closed: !s.closed }),
                            });
                            setSessions(await sgAdminApiFetch("/social-games/admin/sessions"));
                          }}
                        >
                          {s.closed ? "Open" : "Close"}
                        </button>
                      </div>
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
          <button
            type="button"
            className={`mt-3 w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`}
            onClick={async () => {
              setGuests(await sgAdminApiFetch(`/social-games/admin/guests?q=${encodeURIComponent(guestQ)}`));
            }}
          >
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
          <p className={`mt-2 ${SG_BODY} text-on-surface-variant`}>Draft hidden on /social-games until publish</p>
          <textarea
            className={`mt-4 min-h-48 w-full border border-outline-variant/60 bg-surface p-4 font-mono text-xs outline-none focus:border-primary`}
            value={contentDraft}
            onChange={(e) => setContentDraft(e.target.value)}
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              className={`w-full sm:w-auto ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
              onClick={async () => {
                const payload = JSON.parse(contentDraft) as unknown;
                await sgAdminApiFetch("/social-games/admin/content/draft", {
                  method: "PUT",
                  body: JSON.stringify(payload),
                });
                setMsg("Draft saved");
              }}
            >
              Save draft
            </button>
            <button
              type="button"
              className={`w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`}
              onClick={async () => {
                await sgAdminApiFetch("/social-games/admin/content/publish", { method: "POST" });
                setMsg("Published to UAT guest content API");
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

async function fetchBookingsForTab(tab: SgAdminBookingTab): Promise<SgBooking[]> {
  const path =
    tab === "approve"
      ? "/social-games/admin/bookings/approve"
      : tab === "paid"
        ? "/social-games/admin/bookings/paid"
        : "/social-games/admin/bookings/refund";
  return sgAdminApiFetch(path);
}

async function refreshBookingsList(
  searchActive: boolean,
  searchQ: { phone: string; name: string; date: string; id: string },
  tab: SgAdminBookingTab,
): Promise<SgBooking[]> {
  if (searchActive) {
    const q = new URLSearchParams(searchQ as Record<string, string>);
    return sgAdminApiFetch(`/social-games/admin/bookings/search?${q}`);
  }
  return fetchBookingsForTab(tab);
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

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className={SG_PANEL}>
      <p className={SG_LABEL}>{label}</p>
      <p className="sg-font-heading mt-2 font-display text-display-md text-primary">{value}</p>
    </div>
  );
}