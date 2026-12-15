import Link from "next/link";
import { setLang, signOutNow } from "@/app/actions";
import { aboutText } from "@/lib/about";
import { getContext } from "@/lib/session";
import NavTabs from "./NavTabs";
import DocumentLang from "./DocumentLang";
import { SignInLink } from "./SignInLink";
import TabBar from "./TabBar";
import BrandMark from "./BrandMark";

export default async function Header() {
  const { lang, t, userId, userName, userImage, moderator } = await getContext();
  const tabs = { problems: t.tabProblems, visuals: t.tabVisuals, about: aboutText(lang).tab, label: t.sectionsLabel };
  const nextLang = lang === "th" ? "en" : "th";
  const avatar = (
    <span className="avatar" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {userImage ? <img src={userImage} alt="" referrerPolicy="no-referrer" /> : Array.from(userName ?? "")[0] ?? "?"}
    </span>
  );
  const signOut = (
    <form action={signOutNow}><button className="toptext" type="submit">{t.signOut}</button></form>
  );
  return (
    <>
      <header className="top">
        <DocumentLang lang={lang} />
        <div className="wrap topin">
          <Link className="brand" href="/" draggable={false}><BrandMark /></Link>
          <NavTabs {...tabs} />
          <div className="topactions">
            <form action={setLang}>
              <input type="hidden" name="lang" value={nextLang} />
              <button className="toptext lang-toggle" type="submit" lang={nextLang}>{t.switchLang}</button>
            </form>
            {moderator && <Link className="btn ghost desktop-account" href="/moderate" prefetch={false}>{t.modTab}</Link>}
            {userId ? (
              <>
                <div className="desktop-account">
                  <span className="me">{avatar}<span className="account-name">{userName}</span></span>
                  {signOut}
                </div>
                <details className="phone-account">
                  <summary className="account-trigger" aria-label={t.accountMenu}>{avatar}</summary>
                  <div className="account-panel">
                    {userName && <b>{userName}</b>}
                    {signOut}
                    {moderator && <Link className="toptext" href="/moderate" prefetch={false}>{t.modTab}</Link>}
                  </div>
                </details>
              </>
            ) : <SignInLink label={t.signIn} />}
            <Link className="btn primary top-propose" href="/new" prefetch={false}><span aria-hidden="true">+ </span>{t.propose}</Link>
          </div>
        </div>
      </header>
      <TabBar {...tabs} home={t.tabHome} propose={t.propose} />
    </>
  );
}
