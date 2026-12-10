import { withBase } from "@/lib/utils";

export const ADMIN_NAV_ITEMS = [
  { id: "dashboard", label: "DASHBOARD", icon: "dashboard" },
  { id: "schedule", label: "SCHEDULE", icon: "calendar_today" },
  { id: "bookings", label: "BOOKINGS", icon: "book_online" },
  { id: "slots", label: "SLOTS", icon: "event_busy" },
  { id: "members", label: "MEMBERS", icon: "groups" },
  { id: "content", label: "CONTENT", icon: "photo_library" },
  { id: "inventory", label: "INVENTORY", icon: "storefront" },
  { id: "audit", label: "AUDIT", icon: "history" },
  { id: "settings", label: "SETTINGS", icon: "settings" },
] as const;

export type ViewId = (typeof ADMIN_NAV_ITEMS)[number]["id"];

export const ADMIN_TITLES: Record<ViewId, string> = {
  dashboard: "DASHBOARD",
  schedule: "SCHEDULE",
  bookings: "BOOKINGS",
  slots: "SLOTS",
  members: "MEMBERS",
  content: "CONTENT",
  inventory: "INVENTORY",
  audit: "AUDIT",
  settings: "SETTINGS",
};

export function adminHref(id: ViewId) {
  return withBase(id === "dashboard" ? "/console" : `/console/${id}`);
}

export function viewFromPath(pathname: string): ViewId {
  const path = pathname.replace(/\/+$/, "");
  for (const item of ADMIN_NAV_ITEMS) {
    if (item.id === "dashboard") continue;
    if (path.endsWith(`/console/${item.id}`)) return item.id;
  }
  return "dashboard";
}

export function samePath(a: string, b: string) {
  return a.replace(/\/+$/, "") === b.replace(/\/+$/, "");
}

export const SG_ADMIN_NAV = [
  { id: "dashboard", label: "Dashboard" },
  { id: "bookings", label: "Bookings" },
  { id: "slots", label: "Sessions" },
  { id: "members", label: "Guests" },
  { id: "content", label: "Content" },
  { id: "audit", label: "Audit" },
] as const;

export type SgViewId = (typeof SG_ADMIN_NAV)[number]["id"];

export function sgAdminHref(id: SgViewId) {
  return withBase(id === "dashboard" ? "/social-games-admin" : `/social-games-admin/${id}`);
}