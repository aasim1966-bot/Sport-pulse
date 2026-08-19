import React from 'react';
import { ChevronRight } from 'lucide-react';
import { deduplicateArticles, filterOutArticles } from '../lib/dedup';
import type { Article, SportCategory } from '../types';

interface CategorySectionProps {
  title: string;
  category: SportCategory;
  articles: Article[];
  onSelectArticle: (article: Article) => void;
  onViewCategory: (cat: SportCategory) => void;
}

export const CategorySection: React.FC<CategorySectionProps> = ({
  title,
  category,
  articles,
  onSelectArticle,
  onViewCategory,
}) => {
  const uniqueArticles = deduplicateArticles(articles || []);
  if (uniqueArticles.length === 0) return null;

  const leadArticle = uniqueArticles[0];
  const otherArticles = filterOutArticles(uniqueArticles.slice(1), [leadArticle]).slice(0, 3);

  return (
    <section className="mb-12 border-t border-slate-800/80 pt-8">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="h-6 w-1.5 rounded-full bg-rose-600" />
          <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white">
            {title}
          </h2>
        </div>

        <button
          onClick={() => onViewCategory(category)}
          className="flex items-center gap-1 text-xs font-bold text-rose-400 hover:text-rose-300 transition group"
        >
          <span>More {category} News</span>
          <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Grid: 1 Lead feature + 2 or 3 secondary cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Lead Feature */}
        <div
          onClick={() => onSelectArticle(leadArticle)}
          className="group relative cursor-pointer overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-md transition hover:border-slate-700 lg:col-span-6 flex flex-col justify-between"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
            <img
              src={leadArticle.imageUrl}
              alt={leadArticle.imageAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
            <span className="absolute bottom-2 right-2 rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] text-slate-300">
              {leadArticle.imageCredit}
            </span>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
                <span className="text-rose-400 font-bold uppercase">{leadArticle.category}</span>
                <span>•</span>
                <span>{leadArticle.readTimeMinutes} min read</span>
                <span>•</span>
                <span>{leadArticle.originalSource}</span>
              </div>

              <h3 className="font-display text-lg sm:text-xl font-bold text-white group-hover:text-rose-400 transition-colors leading-snug">
                {leadArticle.title}
              </h3>

              <p className="mt-2 text-xs sm:text-sm text-slate-300 line-clamp-3 leading-relaxed">
                {leadArticle.summary}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>{new Date(leadArticle.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
              <span className="text-rose-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                Read Analysis <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Secondary Column */}
        {otherArticles.length > 0 ? (
          <div className="lg:col-span-6 flex flex-col gap-4">
            {otherArticles.map((art) => (
              <div
                key={art.id}
                onClick={() => onSelectArticle(art)}
                className="group flex cursor-pointer gap-3.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 hover:border-slate-700 hover:bg-slate-900 transition shadow-sm flex-1"
              >
                <div className="relative h-20 w-24 sm:h-24 sm:w-32 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                  <img
                    src={art.imageUrl}
                    alt={art.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col justify-between flex-1 min-w-0">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 mb-1">
                      <span className="text-rose-400 uppercase">{art.category}</span>
                      <span>•</span>
                      <span>{art.readTimeMinutes} min read</span>
                    </div>

                    <h4 className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h4>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                    <span className="truncate">{art.originalSource}</span>
                    <span>{new Date(art.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
};
