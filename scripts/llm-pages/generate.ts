/**
 * Post-build step: writes `index.md` next to every sitemap page in dist/client
 * and links it from the page's <head>. Run by `npm run build`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { htmlToMarkdown } from "./html-to-markdown.ts";

const dist = resolve(import.meta.dirname, "../../dist/client");
const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf-8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

let written = 0;
const missing: string[] = [];
for (const url of urls) {
  const dir = join(dist, new URL(url).pathname);
  const file = join(dir, "index.html");
  if (!existsSync(file)) {
    missing.push(url);
    continue;
  }
  const html = readFileSync(file, "utf-8");
  writeFileSync(join(dir, "index.md"), htmlToMarkdown(html, url));
  const link = `<link rel="alternate" type="text/markdown" href="${new URL("index.md", url).href}"/>`;
  if (!html.includes(link)) {
    writeFileSync(file, html.replace("</head>", `${link}</head>`));
  }
  written++;
}

console.log(`llm-pages: wrote ${written} Markdown files`);
if (missing.length) {
  console.warn(`llm-pages: no prerendered HTML for ${missing.join(", ")}`);
}
if (written === 0) process.exit(1);
