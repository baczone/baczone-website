// After `vite build`: write dist/<route>/index.html with each page's original <title>, description and og: tags,
// so link previews and crawlers (which don't run JS) see the same head as the original static site.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const dist = new URL("../dist/", import.meta.url);
const base = readFileSync(new URL("index.html", dist), "utf8");
const routes = ["about", "courses", "course", "teachers", "teacher", "books", "book", "cart", "checkout", "login"];
const swap = (html, meta) => html.replace(/<!--PAGE_META-->[\s\S]*?<!--\/PAGE_META-->/, "<!--PAGE_META-->\n" + meta + "<!--/PAGE_META-->");
for (const r of routes) {
  const meta = readFileSync(new URL("../meta/" + r + ".html", import.meta.url), "utf8");
  mkdirSync(new URL(r + "/", dist), { recursive: true });
  writeFileSync(new URL(r + "/index.html", dist), swap(base, meta));
}
writeFileSync(new URL("404.html", dist), swap(base, readFileSync(new URL("../meta/404.html", import.meta.url), "utf8")));
console.log("meta pages written");
