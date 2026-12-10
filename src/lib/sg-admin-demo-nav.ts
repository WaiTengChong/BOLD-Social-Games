import { withBase } from "@/lib/utils";
import { SG_ADMIN_NAV, type SgViewId } from "@/lib/admin-nav";

export { SG_ADMIN_NAV, type SgViewId };

const DEMO_ROOT = "/social-games-admin-demo";

export function sgAdminDemoHref(id: SgViewId) {
  return withBase(id === "dashboard" ? DEMO_ROOT : `${DEMO_ROOT}/${id}`);
}

export function sgAdminDemoLoginHref() {
  return withBase(`${DEMO_ROOT}/login`);
}