/** Static demo session — separate from `bold_sg_admin_api_token` (live UAT admin). */

const DEMO_SESSION_KEY = "bold_sg_admin_demo_session";

/** Username matches `sg_admins` seed row in `api/src/database/seed.ts`. */
export const SG_ADMIN_DEMO_USERNAME = "sgadmin";

/**
 * Password matches Social Games admin in `api/README.md` (same bcrypt input as seed `SG_ADMIN_HASH`).
 * Client-side check only — static GitHub Pages demo, not a secret from the server's point of view.
 */
export const SG_ADMIN_DEMO_PASSWORD = "admin1234";

export function isSgAdminDemoLoggedIn(): boolean {
  if (typeof sessionStorage === "undefined") return false;
  return sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
}

export function sgAdminDemoLogin(username: string, password: string): { ok: true } | { ok: false; error: string } {
  const u = username.trim();
  if (u !== SG_ADMIN_DEMO_USERNAME || password !== SG_ADMIN_DEMO_PASSWORD) {
    return { ok: false, error: "Invalid username or password" };
  }
  sessionStorage.setItem(DEMO_SESSION_KEY, "1");
  return { ok: true };
}

export function clearSgAdminDemoSession(): void {
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}

if (import.meta.env.DEV) {
  const rejects =
    "wrong" !== SG_ADMIN_DEMO_USERNAME || "wrong" === SG_ADMIN_DEMO_PASSWORD;
  if (!rejects) throw new Error("sg-admin-demo-auth self-check failed");
}