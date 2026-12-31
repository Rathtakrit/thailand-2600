import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createProblem } from "@/app/actions";
import SubmitButton from "@/components/SubmitButton";
import TopicIcon from "@/components/TopicIcon";
import { dict, CATS, label, REGIONS } from "@/lib/content";
import { getContext, getLang } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.propose, robots: { index: false } };
}

export default async function NewProblem() {
  const { lang, t, userId } = await getContext();
  if (!userId) redirect("/signin?next=%2Fnew");
  return (
    <div className="wrap page">
      <form className="form problem-form" action={createProblem}>
        <h1>{t.dpTitle}</h1>
        <div className="field">
          <label htmlFor="pTitle">{t.dpName}</label>
          <input type="text" id="pTitle" name="title" required minLength={6} maxLength={160} />
        </div>
        <div className="field">
          <label htmlFor="pBody">{t.dpBody}</label>
          <textarea id="pBody" name="body" required minLength={30} maxLength={3000} rows={4} placeholder={t.dpBodyHint} />
        </div>
        <fieldset>
          <legend>{t.fCat}</legend>
          <div className="problem-topics">
            {CATS.map(([key], i) => (
              <div key={key}>
                <input className="sr-only" type="radio" name="cat" id={`cat-${key}`} value={key} required defaultChecked={i === 0} />
                <label className={`topic-${key}`} htmlFor={`cat-${key}`}>
                  <TopicIcon cat={key} />
                  {label(CATS, key, lang)}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t.fRegion}</legend>
          <div className="problem-regions">
            {REGIONS.map(([key], i) => (
              <div key={key}>
                <input className="sr-only" type="radio" name="region" id={`region-${key}`} value={key} required defaultChecked={i === 0} />
                <label className="btn" htmlFor={`region-${key}`}>{label(REGIONS, key, lang)}</label>
              </div>
            ))}
          </div>
        </fieldset>
        <div><SubmitButton className="btn primary">{t.dpSubmit}</SubmitButton></div>
      </form>
    </div>
  );
}
