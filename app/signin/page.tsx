import type { Metadata } from "next";
import { dict } from "@/lib/content";
import { redirect } from "next/navigation";
import { signInWith } from "@/app/actions";
import { hasDevSignIn, hasGoogle, hasLine } from "@/auth";
import Ticket from "@/components/Ticket";
import { currentBeYear } from "@/lib/queries";
import { getContext, getLang } from "@/lib/session";
import { safeNext } from "@/lib/next-path";

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.signIn, robots: { index: false } };
}

export default async function SignIn({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ stale, next }, { t, userId }] = await Promise.all([searchParams, getContext()]);
  const year = currentBeYear();
  const returnTo = safeNext(typeof next === "string" ? next : "/");
  // "stale" means the session points at an account that no longer exists, so let them sign in again.
  if (userId && !stale) redirect(returnTo);

  return (
    <div className="signin">
      <div className="wrap signin-layout">
        <Ticket year={year} labels={t.siTicket} />
        <div className="signin-panel">
          <h1>{t.siTitle}</h1>
          <p className="signin-lede muted">{t.siLede}</p>
          <form action={signInWith}>
            <input type="hidden" name="next" value={returnTo} />
            <input type="hidden" name="provider" value="line" />
            <button className="btn signin-provider signin-line" type="submit" disabled={!hasLine}>
              <span className="signin-line-badge" aria-hidden="true">LINE</span>
              <span>{t.siLine}{hasLine ? "" : ` (${t.siNotSet})`}</span>
            </button>
          </form>
          <form action={signInWith}>
            <input type="hidden" name="next" value={returnTo} />
            <input type="hidden" name="provider" value="google" />
            <button className="btn signin-provider" type="submit" disabled={!hasGoogle}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285f4" />
                <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34a853" />
                <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#fbbc05" />
                <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z" fill="#ea4335" />
              </svg>
              <span>{t.siGoogle}{hasGoogle ? "" : ` (${t.siNotSet})`}</span>
            </button>
          </form>
          <div className="signin-notes muted small">
            <p>{t.siPrivacyShort}</p>
            <details>
              <summary>{t.siPrivacyHead}</summary>
              <p>{t.siPrivacy}</p>
            </details>
            {hasDevSignIn ? (
              <details>
                <summary>{t.siDev}</summary>
                <form className="form" action={signInWith}>
                  <input type="hidden" name="next" value={returnTo} />
                  <input type="hidden" name="provider" value="dev" />
                  <p>{t.siDevHint}</p>
                  <div className="field"><label htmlFor="devName">{t.siDevName}</label><input type="text" id="devName" name="name" required maxLength={40} /></div>
                  <button className="btn primary" type="submit">{t.siDevGo}</button>
                </form>
              </details>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
