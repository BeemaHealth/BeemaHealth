/**
 * Turns one prerendered page into Markdown for AI agents. The input is the same
 * HTML people are served, so the Markdown cannot say something the page does
 * not. FAQ answers come from the page's FAQPage JSON-LD because closed
 * accordions do not render their text.
 */
import { Window } from "happy-dom";

const SKIP = new Set(
  "SCRIPT STYLE NOSCRIPT TEMPLATE SVG IMG PICTURE VIDEO AUDIO IFRAME CANVAS BUTTON INPUT SELECT TEXTAREA LABEL FORM NAV HEADER DIALOG".split(
    " ",
  ),
);
const BLOCK = new Set(
  "ADDRESS ARTICLE ASIDE BLOCKQUOTE DD DETAILS DIV DL DT FIGCAPTION FIGURE FOOTER MAIN P SECTION SUMMARY".split(
    " ",
  ),
);

type Node_ = {
  nodeType: number;
  nodeName: string;
  textContent: string | null;
  childNodes: ArrayLike<Node_>;
  getAttribute?: (name: string) => string | null;
};

function render(node: Node_, base: string): string {
  if (node.nodeType === 3) return (node.textContent ?? "").replace(/\s+/g, " ");
  if (node.nodeType !== 1) return "";
  const tag = node.nodeName.toUpperCase();
  if (SKIP.has(tag) || node.getAttribute?.("aria-hidden") === "true") return "";
  if (tag === "BR") return "\n";
  if (tag === "TABLE") return table(node, base);

  const inner = Array.from(node.childNodes, (c) => render(c, base)).join("");
  const text = inner.trim();
  if (!text) return inner.includes(" ") ? " " : "";

  const heading = /^H([1-6])$/.exec(tag);
  if (heading) {
    return `\n\n${"#".repeat(Number(heading[1]))} ${oneLine(text)}\n\n`;
  }
  if (tag === "A") {
    const href = node.getAttribute?.("href");
    if (!href || href.startsWith("#")) return inner;
    return ` [${oneLine(text)}](${new URL(href, base).href}) `;
  }
  if (tag === "LI") return `\n- ${text.replace(/\n{2,}/g, "\n  ")}`;
  if (tag === "UL" || tag === "OL") return `\n${inner}\n\n`;
  if (tag === "STRONG" || tag === "B") return `**${oneLine(text)}**`;
  if (tag === "S" || tag === "DEL") return ` ~~${oneLine(text)}~~ `;
  return BLOCK.has(tag) ? `\n\n${text}\n\n` : inner;
}

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

function table(node: Node_, base: string): string {
  const rows: string[][] = [];
  const walk = (n: Node_) => {
    if (n.nodeName.toUpperCase() === "TR") {
      rows.push(
        Array.from(n.childNodes)
          .filter((c) => c.nodeType === 1)
          .map((c) => oneLine(render(c, base)).replace(/\|/g, "\\|")),
      );
    } else Array.from(n.childNodes).forEach(walk);
  };
  walk(node);
  if (rows.length === 0) return "";
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const [head, ...body] = rows as [string[], ...string[][]];
  return `\n\n${[line(head), line(head.map(() => "---")), ...body.map(line)].join("\n")}\n\n`;
}

/** Text only, so a linked on-page answer matches its plain JSON-LD copy. */
const plain = (s: string) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|~~/g, "")
    .replace(/\s+/g, "");

function faqEntries(jsonLd: string[]): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  for (const raw of jsonLd) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    const faq = data as {
      "@type"?: string;
      mainEntity?: { name?: string; acceptedAnswer?: { text?: string } }[];
    };
    if (faq?.["@type"] !== "FAQPage") continue;
    for (const item of faq.mainEntity ?? []) {
      if (item.name && item.acceptedAnswer?.text) {
        out.push({ q: item.name, a: item.acceptedAnswer.text });
      }
    }
  }
  return out;
}

export function htmlToMarkdown(html: string, url: string): string {
  const window = new Window({ url });
  const doc = new window.DOMParser().parseFromString(html, "text/html");
  const title = oneLine(doc.querySelector("title")?.textContent ?? "");
  const description =
    doc.querySelector('meta[name="description"]')?.getAttribute("content") ??
    "";
  const jsonLd = Array.from(
    doc.querySelectorAll('script[type="application/ld+json"]'),
    (s) => s.textContent ?? "",
  );
  const faq = faqEntries(jsonLd);

  const root = (doc.querySelector("main") ?? doc.body) as unknown as Node_;
  let body = render(root, url);
  // Footer paragraphs carry the required disclosures; its link lists do not.
  const footer = Array.from(doc.querySelectorAll("footer p"), (p) =>
    oneLine(render(p as unknown as Node_, url)),
  ).filter(Boolean);

  // The FAQ is appended below from JSON-LD, so drop the on-page copy of it.
  const repeated = new Set(faq.flatMap((f) => [plain(f.q), plain(f.a)]));
  body = body
    .split("\n")
    .filter((l) => !repeated.has(plain(l.replace(/^#{1,6} /, ""))))
    .join("\n");
  if (faq.length) {
    // The on-page FAQ heading is left empty once its entries are gone.
    body = body.replace(
      /^## (?:Frequently asked questions|FAQ)\s*(?=^## |(?![\s\S]))/gim,
      "",
    );
  }

  const parts = [
    `# ${title}`,
    description ? `> ${description}` : "",
    `Source: ${url}`,
    body,
    faq.length
      ? `## Frequently asked questions\n\n${faq.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}`
      : "",
    footer.join("\n\n"),
  ];
  window.happyDOM.abort();
  return `${parts
    .join("\n\n")
    .replace(/[ \t]+/g, " ")
    .replace(/^ (?! )/gm, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}
