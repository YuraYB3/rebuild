// Turns /content/<domain>/<slug>.md into the catalog the app imports and the search index it
// fetches. Runs before `dev`, `build` and `test`, and fails loudly on a malformed lesson.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const root = path.resolve(import.meta.dirname, "..");
const DOMAINS = ["flutter", "english", "psychology", "discover"];
const LEVELS = ["intro", "intermediate", "advanced"];
const plain = (md) => md.replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`|[\]]/g, " ").replace(/\(https?:[^)]+\)/g, " ").replace(/\s+/g, " ").trim();
const ukCategories = JSON.parse(fs.readFileSync(path.join(root, "content/uk/categories.json"), "utf8"));
const errors = [];
const lessons = [];
const search = [];

for (const domain of DOMAINS) {
  const dir = path.join(root, "content", domain);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const id = file.replace(/\.md$/, "");
    const { data, content } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
    const bad = (m) => errors.push(`content/${domain}/${file}: ${m}`);
    for (const key of ["title", "category", "difficulty", "minutes", "summary"]) if (!data[key]) bad(`missing "${key}"`);
    if (!LEVELS.includes(data.difficulty)) bad(`difficulty must be one of ${LEVELS.join(", ")}`);
    const quiz = data.quiz ?? [];
    if (quiz.length < 2) bad("needs at least 2 quiz questions");
    quiz.forEach((q, i) => {
      if (!q.q || !Array.isArray(q.options) || !(q.answer in q.options) || !q.why) bad(`quiz question ${i + 1} is incomplete`);
      if (Array.isArray(q.options) && q.options.some((o) => typeof o !== "string")) bad(`quiz question ${i + 1} has an unquoted option`);
    });
    if (lessons.some((l) => l.id === id)) bad("the file name is already used by another lesson");
    // An optional Ukrainian version: the same texts, with the same quiz in the same order.
    const ukFile = path.join(root, "content/uk", domain, file);
    let uk, ukText;
    if (fs.existsSync(ukFile)) {
      const t = matter(fs.readFileSync(ukFile, "utf8"));
      const q = t.data.quiz ?? [];
      if (!ukCategories[data.category]) bad(`content/uk/categories.json has no "${data.category}"`);
      for (const key of ["title", "summary"]) if (!t.data[key]) bad(`the Ukrainian version is missing "${key}"`);
      if (q.length !== quiz.length || q.some((x, i) => !x.q || !x.why || x.options?.length !== quiz[i].options.length || x.options.some((o) => typeof o !== "string"))) bad("the quiz of the Ukrainian version doesn't match");
      uk = { title: t.data.title, category: ukCategories[data.category], summary: t.data.summary, quiz: q.map((x, i) => ({ q: x.q, options: x.options, answer: quiz[i].answer, why: x.why })) };
      ukText = plain(t.content);
    }
    lessons.push({
      id, domain, title: data.title, category: data.category, difficulty: data.difficulty, minutes: data.minutes,
      summary: data.summary, order: data.order ?? 999, related: data.related ?? [], quiz, uk,
    });
    search.push({ id, text: plain(content), uk: ukText });
  }
}
const ids = new Set(lessons.map((l) => l.id));
for (const l of lessons) for (const r of l.related) if (!ids.has(r)) errors.push(`content/${l.domain}/${l.id}.md: related lesson "${r}" does not exist`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
lessons.sort((a, b) => DOMAINS.indexOf(a.domain) - DOMAINS.indexOf(b.domain) || a.order - b.order);
fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
fs.writeFileSync(path.join(root, "src/generated/catalog.json"), JSON.stringify(lessons));
fs.writeFileSync(path.join(root, "public/search-index.json"), JSON.stringify(search));
console.log(`content: ${lessons.length} lessons (${DOMAINS.map((d) => `${d} ${lessons.filter((l) => l.domain === d).length}`).join(", ")})`);
