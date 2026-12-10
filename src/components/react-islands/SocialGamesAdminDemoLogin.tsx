import { useState } from "react";
import { sgAdminDemoLogin } from "@/lib/sg-admin-demo-auth";
import { sgAdminDemoHref } from "@/lib/sg-admin-demo-nav";
import { SG_BODY, SG_CTA, SG_INPUT, SG_LABEL, SG_PANEL } from "@/lib/social-games-ui-classes";

export default function SocialGamesAdminDemoLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="min-h-dvh bg-surface px-margin-mobile py-stack-lg pb-[max(1.5rem,env(safe-area-inset-bottom))] md:flex md:items-center md:justify-center">
      <div className="mx-auto w-full max-w-md">
        <header className="bold-page-header">
          <h1>Social Games Admin</h1>
          <p>Administrator sign-in · static demo</p>
        </header>
        <section className={SG_PANEL}>
          <p className={`mb-4 ${SG_BODY} text-on-surface-variant`}>
            Owner walkthrough with sample data only — no API calls. Use the same UAT administrator account documented in{" "}
            <code className="border border-outline-variant/40 bg-surface px-1 text-xs">api/README.md</code>.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              const res = sgAdminDemoLogin(username, password);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              window.location.href = sgAdminDemoHref("dashboard");
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className={`mb-2 block ${SG_LABEL}`}>Username</span>
              <input id="sg-demo-user" className={SG_INPUT} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
            </label>
            <label className="block">
              <span className={`mb-2 block ${SG_LABEL}`}>Password</span>
              <input
                id="sg-demo-pass"
                type="password"
                className={SG_INPUT}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            {error ? (
              <p className={`${SG_BODY} text-[#8B1538]`} role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className={`w-full ${SG_CTA}`}>
              Sign in
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}