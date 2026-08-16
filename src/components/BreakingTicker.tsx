import React from 'react';
import { Flame, ChevronRight, Zap } from 'lucide-react';
import type { Article } from '../types';

interface BreakingTickerProps {
  breakingArticles: Article[];
  onSelectArticle: (article: Article) => void;
}

export const BreakingTicker: React.FC<BreakingTickerProps> = ({
  breakingArticles,
  onSelectArticle,
}) => {
  if (!breakingArticles || breakingArticles.length === 0) return null;

  const currentBreaking = breakingArticles[0];

  return (
    <div
      id="breaking-news-ticker"
      className="relative z-30 w-full bg-gradient-to-r from-rose-950/90 via-red-900/80 to-slate-950 border-b border-rose-800/40 py-2 px-4 shadow-inner"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Breaking badge */}
          <div className="flex shrink-0 items-center gap-1.5 rounded bg-rose-600 px-2.5 py-1 text-[11px] font-black tracking-wider text-white uppercase shadow-sm animate-pulse">
            <Zap className="h-3 w-3 fill-white" />
            <span>BREAKING NEWS</span>
          </div>

          {/* Headline link */}
          <button
            onClick={() => onSelectArticle(currentBreaking)}
            className="truncate text-left text-xs sm:text-sm font-semibold text-white hover:text-rose-200 transition flex items-center gap-2 group"
          >
            <span className="rounded bg-rose-950/80 border border-rose-700/60 px-1.5 py-0.5 text-[10px] uppercase font-bold text-rose-300">
              {currentBreaking.category}
            </span>
            <span className="truncate group-hover:underline underline-offset-2">
              {currentBreaking.title}
            </span>
          </button>
        </div>

        {/* Action button */}
        <button
          onClick={() => onSelectArticle(currentBreaking)}
          className="hidden sm:flex shrink-0 items-center gap-1 text-xs font-bold text-rose-300 hover:text-white transition group"
        >
          <span>Read Full Story</span>
          <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
