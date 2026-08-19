import type { Article } from '../types';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
  'from', 'up', 'about', 'into', 'over', 'after', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'can', 'could', 'vs', 'v', 'against', 'as', 'it', 'its', 'their',
  'this', 'that', 'these', 'those', 'new', 'live', 'update', 'updates', 'report', 'reports',
]);

/**
 * Normalizes a title or headline string by removing punctuation, source suffixes,
 * bracket tags, and collapsing extra whitespace.
 */
export function normalizeHeadline(title: string): string {
  if (!title) return '';
  return title
    .toLowerCase()
    // Remove bracket tags like [Live], (BBC), [Update], etc.
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\([^)]*\)/g, '')
    // Remove common trailing news wire source attributions
    .replace(/\s*[-|–—]\s*(bbc|espn|sky sports|reuters|ap|the athletic|cricinfo|marca|goal).*$/i, '')
    // Keep only alphanumeric characters and spaces
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts a set of meaningful keyword tokens for similarity comparison.
 */
export function getKeywordTokens(title: string): Set<string> {
  const normalized = normalizeHeadline(title);
  const words = normalized.split(' ').filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

/**
 * Calculates Jaccard token similarity between two headlines (0.0 to 1.0).
 */
export function calculateHeadlineSimilarity(title1: string, title2: string): number {
  const set1 = getKeywordTokens(title1);
  const set2 = getKeywordTokens(title2);

  if (set1.size === 0 || set2.size === 0) return 0;

  let intersection = 0;
  for (const word of set1) {
    if (set2.has(word)) {
      intersection++;
    }
  }

  const union = set1.size + set2.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Determines whether two article objects represent the same or substantially identical story.
 */
export function areArticlesDuplicates(a: Article, b: Article): boolean {
  if (!a || !b) return false;
  if (a.id && b.id && a.id === b.id) return true;
  if (a.slug && b.slug && a.slug.toLowerCase() === b.slug.toLowerCase()) return true;

  // Exact normalized title match
  const normA = normalizeHeadline(a.title);
  const normB = normalizeHeadline(b.title);
  if (normA && normB && normA === normB) return true;

  // Exact original URL match (if not placeholder)
  if (
    a.originalUrl &&
    b.originalUrl &&
    !a.originalUrl.includes('sportspulse.network') &&
    a.originalUrl === b.originalUrl
  ) {
    return true;
  }

  // Semantic keyword token overlap similarity >= 0.70
  const similarity = calculateHeadlineSimilarity(a.title, b.title);
  if (similarity >= 0.70) return true;

  return false;
}

/**
 * Deduplicates a list of articles, preserving order and keeping only the first unique occurrence.
 */
export function deduplicateArticles(articles: Article[]): Article[] {
  if (!Array.isArray(articles) || articles.length === 0) return [];

  const uniqueArticles: Article[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenNormTitles = new Set<string>();

  for (const article of articles) {
    if (!article || !article.title) continue;

    const id = article.id || '';
    const slug = (article.slug || '').toLowerCase();
    const normTitle = normalizeHeadline(article.title);

    // Fast-path set checks
    if (id && seenIds.has(id)) continue;
    if (slug && seenSlugs.has(slug)) continue;
    if (normTitle && seenNormTitles.has(normTitle)) continue;

    // Check similarity against already accepted unique articles
    let isDuplicate = false;
    for (const existing of uniqueArticles) {
      if (areArticlesDuplicates(existing, article)) {
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      if (id) seenIds.add(id);
      if (slug) seenSlugs.add(slug);
      if (normTitle) seenNormTitles.add(normTitle);
      uniqueArticles.push(article);
    }
  }

  return uniqueArticles;
}

/**
 * Filters a source list of articles to exclude any articles that appear in or are duplicates
 * of articles in the `excluded` list.
 */
export function filterOutArticles(
  sourceArticles: Article[],
  excludedArticles: (Article | undefined | null)[]
): Article[] {
  if (!Array.isArray(sourceArticles) || sourceArticles.length === 0) return [];
  const validExcluded = (excludedArticles || []).filter((a): a is Article => Boolean(a && a.title));
  if (validExcluded.length === 0) return deduplicateArticles(sourceArticles);

  const excludedIds = new Set<string>();
  const excludedSlugs = new Set<string>();
  const excludedNormTitles = new Set<string>();

  for (const ex of validExcluded) {
    if (ex.id) excludedIds.add(ex.id);
    if (ex.slug) excludedSlugs.add(ex.slug.toLowerCase());
    const norm = normalizeHeadline(ex.title);
    if (norm) excludedNormTitles.add(norm);
  }

  const result: Article[] = [];
  const cleanSource = deduplicateArticles(sourceArticles);

  for (const art of cleanSource) {
    const id = art.id || '';
    const slug = (art.slug || '').toLowerCase();
    const norm = normalizeHeadline(art.title);

    if (id && excludedIds.has(id)) continue;
    if (slug && excludedSlugs.has(slug)) continue;
    if (norm && excludedNormTitles.has(norm)) continue;

    // Check similarity against excluded items
    let isExcluded = false;
    for (const ex of validExcluded) {
      if (areArticlesDuplicates(ex, art)) {
        isExcluded = true;
        break;
      }
    }

    if (!isExcluded) {
      result.push(art);
    }
  }

  return result;
}
