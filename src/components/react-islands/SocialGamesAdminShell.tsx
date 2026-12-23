import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ClipboardList, LayoutDashboard, Menu, Users, X } from "lucide-react";
import { SG_ADMIN_NAV, sgAdminHref, type SgViewId } from "@/lib/admin-nav";
import { clearSgAdminToken } from "@/lib/sg-api-client";
import { SG_BODY, SG_CTA_OUTLINE, SG_LABEL, SG_TOUCH } from "@/lib/social-games-ui-classes";
import { cn, withBase } from "@/lib/utils";

const TITLES: Record<SgViewId, string> = {
  dashboard: "Social Games Admin",
  bookings: "Bookings",
  slots: "Sessions",
  members: "Guests",
  content: "Content",
  audit: "Audit log",
};

const MOBILE_TABS: { id: SgViewId | "more"; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "bookings", label: "Bookings", icon: ClipboardList },
  { id: "slots", label: "Sessions", icon: CalendarDays },
  { id: "members", label: "Guests", icon: Users },
  { id: "more", label: "More", icon: Menu },
];

export type SocialGamesAdminShellProps = {
  view: SgViewId;
  children: ReactNode;
  /** Default: live `/social-games-admin` routes */
  hrefFor?: (id: SgViewId) => string;
  brandDetail?: string;
  onSignOut?: () => void;
};

export function SocialGamesAdminShell({
  view,
  children,
  hrefFor = sgAdminHref,
  brandDetail = "Session admin",
  onSignOut,
}: SocialGamesAdminShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [view]);

  useEffect(() => {
    if (!drawerOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface md:flex-row">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-outline-variant/40 bg-surface-container-lowest px-margin-mobile pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
        <button
          type="button"
          className={`${SG_TOUCH} flex items-center justify-center border border-outline-variant/60 bg-surface`}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <h1 className="sg-font-heading min-w-0 flex-1 truncate font-display text-headline-sm uppercase text-primary">
          {TITLES[view].split(" ")[0] ?? TITLES[view]}
        </h1>
      </header>

      <aside className="hidden md:flex md:w-56 md:flex-col md:border-r md:border-outline-variant/40 md:bg-surface-container-lowest">
        <SidebarBrand brandDetail={brandDetail} />
        <DesktopNav view={view} hrefFor={hrefFor} />
        <SignOutBlock className="mt-auto border-t border-outline-variant/40 p-3" onSignOut={onSignOut} />
      </aside>

      <main className="min-w-0 flex-1 px-margin-mobile py-stack-md pb-[max(7rem,calc(5.5rem+env(safe-area-inset-bottom)))] md:px-margin-desktop md:py-stack-lg md:pb-stack-lg">
        <header className="bold-page-header hidden md:block">
          <h1>{TITLES[view]}</h1>
        </header>
        <div key={view} className="sg-admin-page-enter">
          {children}
        </div>
      </main>

      <nav
        className="sg-admin-tab-bar fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant/40 bg-surface-container-lowest md:hidden"
        aria-label="Admin sections"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id !== "more" && view === tab.id;
            if (tab.id === "more") {
              return (
                <li key="more">
                  <button
                    type="button"
                    className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 ${SG_TOUCH} text-label-sm uppercase tracking-wide text-on-surface-variant`}
                    onClick={() => setDrawerOpen(true)}
                  >
                    <Icon className="size-5" aria-hidden />
                    <span>{tab.label}</span>
                  </button>
                </li>
              );
            }
            return (
              <li key={tab.id}>
                <a
                  href={hrefFor(tab.id)}
                  className={cn(
                    "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-label-sm uppercase tracking-wide transition-colors",
                    active ? "bg-primary-container/40 text-primary" : "text-on-surface-variant",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  <span>{tab.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {mounted && drawerOpen
        ? createPortal(
            <div className="fixed inset-0 z-[100] md:hidden" role="presentation">
              <div
                className="sg-admin-drawer-backdrop absolute inset-0 bg-black/50"
                role="presentation"
                onClick={() => setDrawerOpen(false)}
              />
              <div
                className="sg-admin-drawer-panel absolute left-0 top-0 z-10 flex h-full w-[min(100%,18rem)] flex-col border-r border-outline-variant/40 bg-surface-container-lowest shadow-lg"
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
              >
                <div className="flex items-center justify-between border-b border-outline-variant/40 px-4 py-3">
                  <SidebarBrand compact brandDetail={brandDetail} />
                  <button
                    type="button"
                    className={`${SG_TOUCH} flex items-center justify-center border border-outline-variant/60 bg-surface`}
                    aria-label="Close menu"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </div>
                <nav className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
                  {SG_ADMIN_NAV.map((item) => (
                    <a
                      key={item.id}
                      href={hrefFor(item.id)}
                      className={cn(
                        "block min-h-11 border px-4 py-3 text-label-md uppercase tracking-wide transition-colors",
                        view === item.id
                          ? "border-primary bg-primary-container/30 text-on-surface"
                          : "border-outline-variant/50 bg-surface text-on-surface-variant",
                      )}
                      onClick={() => setDrawerOpen(false)}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
                <SignOutBlock className="border-t border-outline-variant/40 p-3" onSignOut={onSignOut} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function SidebarBrand({ compact, brandDetail }: { compact?: boolean; brandDetail: string }) {
  return (
    <div className={cn("border-b border-outline-variant/40", compact ? "px-0 py-0" : "px-4 py-stack-md")}>
      <p className={SG_LABEL}>Social Games</p>
      {!compact ? <p className={`mt-1 ${SG_BODY} text-on-surface`}>{brandDetail}</p> : null}
    </div>
  );
}

function DesktopNav({ view, hrefFor }: { view: SgViewId; hrefFor: (id: SgViewId) => string }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 p-2">
      {SG_ADMIN_NAV.map((item) => (
        <a
          key={item.id}
          href={hrefFor(item.id)}
          className={cn(
            "min-h-11 border px-3 py-3 text-label-md uppercase tracking-wide transition-colors",
            view === item.id
              ? "border-primary bg-primary-container/30 text-on-surface"
              : "border-outline-variant/50 bg-surface text-on-surface-variant hover:border-outline-variant",
          )}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

function SignOutBlock({ className, onSignOut }: { className?: string; onSignOut?: () => void }) {
  return (
    <div className={className}>
      <button
        type="button"
        className={`w-full ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
        onClick={() => {
          if (onSignOut) {
            onSignOut();
            return;
          }
          clearSgAdminToken();
          window.location.href = withBase("/social-games-admin/login");
        }}
      >
        Sign out
      </button>
    </div>
  );
}