import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getArticle, listArticles } from "@/content/blog/articles";
import { article } from "@/content/blog/articles/can-i-get-semaglutide-prescribed-online";
import { plainBlogTableText, plainBlogText } from "@/content/blog/parse";
import type { BlogBlock } from "@/content/blog/types";
import { blogArticleJsonLd, blogFaqItems } from "@/lib/blog-seo";
import { SITE_URL } from "@/lib/seo";

const root = resolve(__dirname, "../../..");
const source = readFileSync(
  resolve(
    __dirname,
    "../../content/blog/articles/can-i-get-semaglutide-prescribed-online.ts",
  ),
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

describe("semaglutide online prescription article", () => {
  it("has valid metadata and is registered once", () => {
    expect(article.title.length).toBeLessThanOrEqual(60);
    expect(article.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(article.metaDescription.length).toBeLessThanOrEqual(160);
    expect(getArticle(article.slug)).toEqual(article);
    const slugs = listArticles().map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has no dashes, brand names, review claims, or bare Beema", () => {
    expect(source).not.toMatch(/[\u2013\u2014]/);
    expect(text).not.toMatch(/\b(Wegovy|Ozempic|Rybelsus|Zepbound|Mounjaro)\b/);
    expect(text.toLowerCase()).not.toContain("medically reviewed");
    expect(text).not.toMatch(/\bBeema\b(?! Health)/);
    expect(JSON.stringify(blogArticleJsonLd(article, "/x/"))).not.toContain(
      "reviewedBy",
    );
  });

  it("never states prices and sends readers to the pricing page", () => {
    expect(text).not.toMatch(/\$\s?\d/);
    expect(hrefs()).toContain("/semaglutide/");
  });

  it("says compounded semaglutide is not FDA-approved or guaranteed", () => {
    expect(text).toContain("Compounded semaglutide is not FDA-approved");
    expect(text).toContain("prescription approval is never guaranteed");
  });

  it("keeps every internal link in the sitemap and avoids drug makers", () => {
    for (const href of hrefs()) {
      if (href.startsWith("/"))
        expect(sitemap).toContain(`<loc>${SITE_URL}${href}</loc>`);
      expect(href).not.toMatch(
        /novonordisk|novo-?care|lilly|hims|ro\.co|utm_/i,
      );
    }
  });

  it("has FAQ structured data and ends with the medical disclaimer", () => {
    expect(blogFaqItems(article.blocks)).toHaveLength(12);
    const last = article.blocks[article.blocks.length - 1];
    expect(last?.type === "paragraph" && last.disclaimer).toBe(true);
  });

  it("is in the sitemap and llms.txt", () => {
    const url = `${SITE_URL}/blogs/${article.slug}/`;
    expect(sitemap).toContain(`<loc>${url}</loc>`);
    expect(llms).toContain(url);
  });
});
