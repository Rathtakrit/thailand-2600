/**
 * Reads one text field, trimmed and cut to `max`. Browsers send each line break as two characters but
 * count it as one in the form, so without joining them first a long text would lose its ending.
 */
export const formText = (form: FormData, key: string, max: number) =>
  String(form.get(key) ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
