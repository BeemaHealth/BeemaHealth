import { article as semaglutideOnline } from "@/content/blog/articles/can-i-get-semaglutide-prescribed-online";
import { article as compoundedVsBrand } from "@/content/blog/articles/compounded-tirzepatide-vs-brand-name";
import { article as newYearsResolutions } from "@/content/blog/articles/new-years-weight-loss-resolutions";
import { article as peptideChoice } from "@/content/blog/articles/how-to-choose-the-right-peptide-for-your-goals";
import { article as peptideSideEffects } from "@/content/blog/articles/peptide-side-effects-bpc-157-tb-500-ghk-cu-mots-c-sermorelin";
import { article as sildenafilVsTadalafil } from "@/content/blog/articles/sildenafil-vs-tadalafil";
import type { BlogArticle } from "@/content/blog/types";

const articles: readonly BlogArticle[] = [
  semaglutideOnline,
  sildenafilVsTadalafil,
  peptideSideEffects,
  peptideChoice,
  compoundedVsBrand,
  newYearsResolutions,
];

/** Newest first. Same-day posts keep a stable slug order. */
function compareArticlesNewestFirst(a: BlogArticle, b: BlogArticle): number {
  const byDate = b.date.localeCompare(a.date);
  if (byDate !== 0) return byDate;
  return a.slug.localeCompare(b.slug);
}

export function listArticles(): readonly BlogArticle[] {
  return [...articles].sort(compareArticlesNewestFirst);
}

export function getArticle(slug: string): BlogArticle | undefined {
  return articles.find((article) => article.slug === slug);
}
