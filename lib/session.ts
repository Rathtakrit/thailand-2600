import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { dict, type Lang } from "./content";
import { isModerator } from "./moderation";

export const getLang = cache(async (): Promise<Lang> => {
  return (await cookies()).get("lang")?.value === "th" ? "th" : "en";
});

/** Language, its dictionary and the signed-in user's id (or null), for one request. */
export const getContext = cache(async () => {
  const jar = await cookies();
  const lang: Lang = jar.get("lang")?.value === "th" ? "th" : "en";
  // Skip NextAuth when no session cookie is present (most public page loads).
  const hasSession = jar.getAll().some((c) => c.name.includes("session-token"));
  let session = null;
  if (hasSession) {
    await connection();
    const { auth } = await import("@/auth");
    session = await auth();
  }
  return { lang, t: dict(lang), userId: session?.user?.id ?? null, moderator: isModerator(session?.user?.id ?? null), userName: session?.user?.name ?? null, userImage: session?.user?.image ?? null };
});

export const fmtDate = (d: Date | string, lang: Lang) =>
  (d instanceof Date ? d : new Date(d)).toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
