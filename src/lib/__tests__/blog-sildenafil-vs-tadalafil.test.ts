import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getArticle, listArticles } from "@/content/blog/articles";
import { article } from "@/content/blog/articles/sildenafil-vs-tadalafil";
import { segmentBlogBlocks } from "@/content/blog/faq";
import { plainBlogTableText, plainBlogText } from "@/content/blog/parse";
import type { BlogBlock } from "@/content/blog/types";
import { blogArticleJsonLd, blogFaqItems } from "@/lib/blog-seo";
import {
  COMPOUNDED_ED_MINTS_REQUIRED,
  GENERIC_SILDENAFIL_REQUIRED,
  GENERIC_TADALAFIL_REQUIRED,
} from "@/lib/compounded-disclosure";
import { SITE_URL } from "@/lib/seo";

const root = resolve(__dirname, "../../..");
const source = readFileSync(
  resolve(__dirname, "../../content/blog/articles/sildenafil-vs-tadalafil.ts"),
  "utf8",
);
const sitemap = readFileSync(resolve(root, "public/sitemap.xml"), "utf8");
const llms = readFileSync(resolve(root, "public/llms.txt"), "utf8");

function blocksText(blocks: readonly BlogBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === "heading") return block.text;
      if (block.type === "paragraph") return plainBlogText(block.inlines);
      if (block.type === "image") return block.alt;
      if (block.type === "chart") return "";
      if (block.type === "table") return plainBlogTableText(block);
      return block.items.map((item) => plainBlogText(item)).join("\n");
    })
    .join("\n");
}

function hrefs(): string[] {
  const found: string[] = [];
  for (const block of article.blocks) {
    const groups =
      block.type === "list"
        ? block.items
        : block.type === "paragraph"
          ? [block.inlines]
          : [];
    for (const group of groups)
      for (const inline of group)
        if (inline.type === "link") found.push(inline.href);
  }
  return found;
}

const text = blocksText(article.blocks);

describe("sildenafil vs tadalafil article", () => {
  it("has valid metadata and is registered once", () => {
    expect(article.slug).toBe("sildenafil-vs-tadalafil");
    expect(article.title.length).toBeLessThanOrEqual(60);
    expect(article.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(article.metaDescription.length).toBeLessThanOrEqual(160);
    expect(listArticles().map((a) => a.slug)).toContain(article.slug);
    expect(getArticle(article.slug)).toEqual(article);
    const slugs = listArticles().map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const titles = listArticles().map((a) => a.title);
    expect(new Set(titles).size).toBe(titles.length);
    const descriptions = listArticles().map((a) => a.metaDescription);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("answers the title question in the first screen", () => {
    const early = article.blocks
      .slice(0, 3)
      .map((b) => (b.type === "paragraph" ? plainBlogText(b.inlines) : ""))
      .join(" ");
    expect(early).toContain(
      "neither sildenafil nor tadalafil is universally better",
    );
    expect(early).toContain("FDA-approved generics");
  });

  it("has no dashes, review claims, guarantees, or bare Beema", () => {
    expect(source).not.toMatch(/[—–]/);
    const lower = text.toLowerCase();
    expect(lower).not.toContain("medically reviewed");
    expect(lower).not.toContain("clinically proven");
    expect(lower).not.toContain("weekend pill");
    expect(lower).not.toMatch(/\bsafe(ly)? (and|&) effective\b/);
    expect(text).not.toMatch(/\bBeema\b(?! Health)/);
    expect(JSON.stringify(blogArticleJsonLd(article, "/x/"))).not.toContain(
      "reviewedBy",
    );
  });

  it("never states prices, since product pages carry pricing", () => {
    expect(text).not.toMatch(/\$\s?\d/);
    expect(source).not.toMatch(/\$\d/);
    const links = hrefs();
    expect(links).toContain("/sildenafil/");
    expect(links).toContain("/tadalafil/");
  });

  it("uses the site's required disclosures for generics and ED Mints", () => {
    expect(text).toContain(GENERIC_SILDENAFIL_REQUIRED);
    expect(text).toContain(GENERIC_TADALAFIL_REQUIRED);
    expect(text).toContain(COMPOUNDED_ED_MINTS_REQUIRED);
    expect(text).toContain("prescription is never guaranteed");
  });

  it("describes the Beema Health flow as approved by Matt", () => {
    expect(text).toContain(
      "A provider will not prescribe ED Mints to someone who completed the tadalafil or sildenafil questionnaire",
    );
    expect(text).toContain("message your provider");
    expect(text).toContain("cash-pay only");
  });

  it("describes the ED Mints ODT without claiming what oxytocin does", () => {
    expect(text).not.toContain("12mg/60mg");
    expect(text).not.toMatch(/\bRDT\b/);
    expect(text).toContain("50mg/20mg/125 IU");
    expect(text).toContain("oxytocin");
    expect(text).toContain(
      "we are not making claims in this article about what it adds",
    );
    expect(text.toLowerCase()).not.toMatch(
      /oxytocin (improves|boosts|enhances|increases|helps)/,
    );
  });

  it("keeps brand names out of the article except the required disclosures", () => {
    const stripped = text
      .replace(GENERIC_SILDENAFIL_REQUIRED, "")
      .replace(GENERIC_TADALAFIL_REQUIRED, "");
    expect(stripped).not.toMatch(/\b(Viagra|Cialis|Levitra|Stendra)\b/);
  });

  it("has an accessible comparison table introduced by a sentence", () => {
    const idx = article.blocks.findIndex((b) => b.type === "table");
    expect(idx).toBeGreaterThan(0);
    const before = article.blocks[idx - 1];
    expect(before?.type).toBe("paragraph");
    const tableBlock = article.blocks[idx];
    if (tableBlock?.type !== "table") throw new Error("no table");
    expect(tableBlock.caption).toBe("Sildenafil and tadalafil compared");
    expect(tableBlock.headers.map((h) => plainBlogText(h))).toEqual([
      "Feature",
      "Sildenafil",
      "Tadalafil",
    ]);
    for (const row of tableBlock.rows) expect(row).toHaveLength(3);
    expect(blocksText(article.blocks)).toContain("About 17.5 hours");
  });

  it("does not use the unsupported sildenafil 4 hour window, or competitor language", () => {
    expect(text).not.toMatch(/approximately 4 hours/i);
    expect(text.toLowerCase()).not.toMatch(
      /affordable alternative|cheaper than|competitors? (overlook|miss)/,
    );
  });

  it("links home-adjacent pages, a Learn guide, another blog post, and primary sources", () => {
    const links = hrefs();
    for (const href of [
      "/sildenafil/",
      "/tadalafil/",
      "/ed-mints/",
      "/ed/",
      "/sexual-health/",
      "/safety/",
      "/how-it-works/",
      "/faq/",
      "/contact/",
      "/learn/ed/",
      "/learn/ed/sildenafil-dosing/",
      "/learn/ed/tadalafil-dosing/",
      "/blogs/compounded-tirzepatide-vs-brand-name/",
    ]) {
      expect(links).toContain(href);
      expect(sitemap).toContain(`<loc>${SITE_URL}${href}</loc>`);
    }
    for (const href of links.filter((h) => h.startsWith("https://"))) {
      expect(href).not.toMatch(/utm_|chatgpt/);
    }
    expect(links.some((h) => h.startsWith("https://www.fda.gov/"))).toBe(true);
    expect(
      links.some((h) => h.startsWith("https://pubmed.ncbi.nlm.nih.gov/")),
    ).toBe(true);
    expect(links.some((h) => h.startsWith("https://uroweb.org/"))).toBe(true);
  });

  it("never sends readers to a drug maker, brand drug page, or competitor", () => {
    for (const href of hrefs()) {
      expect(href).not.toMatch(
        /lilly|pfizer|viatris|viagra\.|cialis\.|lillydirect|hims|roman|ro\.co|manual/i,
      );
    }
    expect(source).not.toMatch(
      /https?:\/\/\S*(pfizer|viatris|viagra|cialis|hims|lilly)/i,
    );
  });

  it("only links DailyMed to generic labels, not brand prescribing information", () => {
    const daily = hrefs().filter((h) => h.includes("dailymed"));
    expect(daily).toHaveLength(2);
    expect(daily.join(" ")).toContain("824dcd79-bc82-4b3a-8028-3c1bca1a7a0a");
    expect(daily.join(" ")).toContain("eedf3ad9-7d40-496d-b1a9-6200010c18e1");
  });

  it("discloses the industry affiliation of the 2026 meta-analysis", () => {
    expect(text).toContain("pharmaceutical company");
    expect(text).toContain(
      "does not prove sildenafil will work better for you",
    );
  });

  it("ends with the medical disclaimer", () => {
    const last = article.blocks[article.blocks.length - 1];
    expect(last?.type).toBe("paragraph");
    expect(last?.type === "paragraph" && last.disclaimer).toBe(true);
    expect(text).toContain("financial interest");
  });

  it("is in the sitemap and llms.txt", () => {
    const url = `${SITE_URL}/blogs/${article.slug}/`;
    expect(sitemap).toContain(`<loc>${url}</loc>`);
    expect(llms).toContain(url);
  });

  it("does not reference image files that are missing", () => {
    for (const block of article.blocks) {
      if (block.type === "image") {
        expect(existsSync(resolve(root, `public${block.src}.webp`))).toBe(true);
      }
    }
  });

  it("keeps heading order valid with a single template H1", () => {
    const headings = article.blocks.flatMap((b) =>
      b.type === "heading" ? [b] : [],
    );
    expect(headings[0]?.level).toBe(2);
    let last = 1;
    for (const h of headings) {
      expect(h.level - last).toBeLessThanOrEqual(1);
      last = h.level;
    }
  });

  it("emits FAQPage JSON-LD that matches the visible accordion", () => {
    const faqs = blogFaqItems(article.blocks);
    expect(faqs.length).toBe(9);
    const [posting, faq] = blogArticleJsonLd(
      article,
      `/blogs/${article.slug}/`,
    ) as Record<string, unknown>[];
    expect(posting).toMatchObject({ "@type": "BlogPosting" });
    expect(faq).toMatchObject({ "@type": "FAQPage" });
    const accordion = segmentBlogBlocks(article.blocks).find(
      (s) => s.kind === "faq",
    );
    expect(accordion?.kind === "faq" && accordion.entries.length).toBe(9);
  });
});
