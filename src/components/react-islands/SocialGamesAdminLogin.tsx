import { useState } from "react";
import { sgAdminLogin } from "@/lib/sg-api-client";
import { SG_BODY, SG_CTA, SG_INPUT, SG_LABEL, SG_PANEL } from "@/lib/social-games-ui-classes";
import { withBase } from "@/lib/utils";

export default function SocialGamesAdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <main className="min-h-dvh bg-surface px-margin-mobile py-stack-lg pb-[max(1.5rem,env(safe-area-inset-bottom))] md:flex md:items-center md:justify-center">
      <div className="mx-auto w-full max-w-md">
        <header className="bold-page-header">
          <h1>Social Games Admin</h1>
          <p>Administrator sign-in · separate from BOLD /console</p>
        </header>
        <section className={SG_PANEL}>
          <p className={`mb-4 ${SG_BODY} text-on-surface-variant`}>
            Sign in with your Social Games administrator account.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              const res = await sgAdminLogin(username, password);
              setBusy(false);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              window.location.href = withBase("/social-games-admin");
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className={`mb-2 block ${SG_LABEL}`}>Username</span>
              <input id="sg-user" className={SG_INPUT} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
            </label>
            <label className="block">
              <span className={`mb-2 block ${SG_LABEL}`}>Password</span>
              <input
                id="sg-pass"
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
            <button type="submit" disabled={busy} className={`w-full disabled:cursor-not-allowed disabled:opacity-45 ${SG_CTA}`}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}