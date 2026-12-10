import { article as semaglutideOnline } from "@/content/blog/articles/can-i-get-semaglutide-prescribed-online";
import { article as compoundedVsBrand } from "@/content/blog/articles/compounded-tirzepatide-vs-brand-name";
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
];

export function listArticles(): readonly BlogArticle[] {
  return articles;
}

export function getArticle(slug: string): BlogArticle | undefined {
  return articles.find((article) => article.slug === slug);
}
