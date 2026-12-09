import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/auth";
import { dict, type Lang } from "./content";
import { isModerator } from "./moderation";

export const getLang = cache(async (): Promise<Lang> => {
  return (await cookies()).get("lang")?.value === "th" ? "th" : "en";
});

/** Language, its dictionary and the signed-in user's id (or null), for one request. */
export const getContext = cache(async () => {
  // Everything here is per-request, so opt out of prerendering before touching the session.
  await connection();
  const [lang, session] = await Promise.all([getLang(), auth()]);
  return { lang, t: dict(lang), userId: session?.user?.id ?? null, moderator: isModerator(session?.user?.id ?? null), userName: session?.user?.name ?? null, userImage: session?.user?.image ?? null };
});

export const fmtDate = (d: Date, lang: Lang) =>
  d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
