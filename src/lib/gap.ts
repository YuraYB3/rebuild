/** Finds a term in its example sentence, also in another form: "to mitigate" in "mitigated". Null if it isn't there. */
export function findWord(sentence: string, term: string): { before: string; after: string } | null {
  const word = term.replace(/^to /, "").replace(/\s*\(.*?\)/g, "").trim();
  if (!word) return null;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const [head, ...rest] = word.split(" ");
  const stem = head.length > 4 ? head.replace(/(e|y)$/, "") : head;
  const forms = [esc(word) + "s?", `${esc(stem)}\\p{L}{0,4}${rest.map((r) => ` ${esc(r)}`).join("")}`];
  for (const f of forms) {
    const m = new RegExp(`(?<![\\p{L}-])${f}(?![\\p{L}-])`, "iu").exec(sentence);
    if (m) return { before: sentence.slice(0, m.index), after: sentence.slice(m.index + m[0].length) };
  }
  return null;
}
