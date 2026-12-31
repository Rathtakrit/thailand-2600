export type Lang = "en" | "th";
/** Reads the language cookie. Thai unless the visitor has picked English. */
export const toLang = (value: unknown): Lang => (value === "en" ? "en" : "th");
export type CritKey = "impact" | "feasible" | "equity" | "sustain" | "evidence" | "hope";

/** [key, English, Thai] */
export const CATS: [string, string, string][] = [
  ["edu", "Education", "การศึกษา"],
  ["health", "Health", "สุขภาพ"],
  ["env", "Environment", "สิ่งแวดล้อม"],
  ["econ", "Economy and work", "เศรษฐกิจและการทำงาน"],
  ["city", "Cities and transport", "เมืองและการคมนาคม"],
  ["gov", "Government", "รัฐและความโปร่งใส"],
  ["farm", "Farming", "การเกษตร"],
  ["society", "Society and ageing", "สังคมและผู้สูงอายุ"],
];

export const REGIONS: [string, string, string][] = [
  ["all", "Nationwide", "ทั่วประเทศ"],
  ["north", "North", "ภาคเหนือ"],
  ["isan", "Isan", "ภาคอีสาน"],
  ["central", "Central", "ภาคกลาง"],
  ["bkk", "Bangkok", "กรุงเทพฯ"],
  ["east", "East", "ภาคตะวันออก"],
  ["west", "West", "ภาคตะวันตก"],
  ["south", "South", "ภาคใต้"],
];

export const RKEY: Record<string, string> = { N: "north", I: "isan", C: "central", B: "bkk", E: "east", W: "west", S: "south" };

export const CRITERIA: { k: CritKey; en: string; th: string; den: string; dth: string }[] = [
  { k: "impact", en: "Impact", th: "ผลกระทบ", den: "How much better does life get, and for how many people?", dth: "ข้อเสนอนี้ช่วยให้ชีวิตดีขึ้นแค่ไหน แล้วมีคนได้ประโยชน์กี่คน?" },
  { k: "feasible", en: "Feasibility", th: "ความเป็นไปได้", den: "Is there a believable path from today to 2600, with budget, technology and institutions Thailand has or could build?", dth: "มีแผนที่ทำได้จริงจากวันนี้ถึงปี 2600 ไหม เมื่อดูจากงบ เทคโนโลยี และหน่วยงานที่ไทยมีอยู่หรือพัฒนาขึ้นได้?" },
  { k: "equity", en: "Fairness", th: "ความเป็นธรรม", den: "Does it reach people outside Bangkok, people with low incomes, the old and the left out?", dth: "คนที่อยู่นอกกรุงเทพฯ คนรายได้น้อย ผู้สูงอายุ และคนที่มักถูกมองข้าม จะได้ประโยชน์ด้วยไหม?" },
  { k: "sustain", en: "Sustainability", th: "ความยั่งยืน", den: "Will it still work in 30 years, for the land, the water and the public budget?", dth: "อีก 30 ปี วิธีนี้ยังใช้ได้ไหม โดยไม่ทำให้ดินและน้ำเสียหายหรือใช้งบประมาณรัฐเกินตัว?" },
  { k: "evidence", en: "Evidence", th: "หลักฐาน", den: "Is it backed by data, a pilot, or a place where it has already worked?", dth: "มีข้อมูล โครงการนำร่อง หรือตัวอย่างจากที่อื่นที่ทำแล้วได้ผลไหม?" },
  { k: "hope", en: "Imagination", th: "จินตนาการ", den: "Does it widen what people believe Thailand can become?", dth: "ข้อเสนอนี้ช่วยให้คนมองเห็นความเป็นไปได้ใหม่ ๆ ของประเทศไทยไหม?" },
];

export const label = (list: [string, string, string][], key: string, lang: Lang) => {
  const row = list.find((r) => r[0] === key);
  return row ? (lang === "th" ? row[2] : row[1]) : key;
};

/** The language a post is mostly written in. A baht sign or one Thai place name does not make an English post Thai. */
export const textLang = (text: string): Lang => {
  const thai = text.match(/[\u0E01-\u0E3A\u0E40-\u0E4E]/g)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  return thai > 0 && thai * 2 >= latin ? "th" : "en";
};

/** Whether a post is written in the other language, so the reader can ask for a translation. */
export const isForeign = (text: string, lang: Lang) => textLang(text) !== lang;
