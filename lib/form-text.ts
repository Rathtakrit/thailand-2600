// Control characters (the database refuses some), and characters that show nothing or flip the text around them.
const HIDDEN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u061C\u115F\u1160\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\u3164\uFEFF\uFFA0]/g;
// These two join letters or emoji, so they only count between other characters.
const LONE_JOINER = /(?<=^|[\s\u200C\u200D])[\u200C\u200D]+|[\u200C\u200D]+(?=\s|$)/g;

/** Trims, removes hidden characters, and allows at most one empty line in a row. */
export const cleanText = (text: string) =>
  text.replace(/\r\n?/g, "\n").replace(HIDDEN, "").replace(LONE_JOINER, "").replace(/\n(?:[ \t]*\n){2,}/g, "\n\n").trim();

/**
 * Reads one text field, trimmed and cut to `max`. Browsers send each line break as two characters but
 * count it as one in the form, so without joining them first a long text would lose its ending.
 */
export const formText = (form: FormData, key: string, max: number) =>
  cleanText(String(form.get(key) ?? "")).slice(0, max);
