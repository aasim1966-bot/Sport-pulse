import React, { useState, useEffect } from 'react';
import { Zap, ChevronRight, ChevronLeft, Flame } from 'lucide-react';
import { deduplicateArticles } from '../lib/dedup';
import type { Article } from '../types';

interface BreakingTickerProps {
  breakingArticles: Article[];
  onSelectArticle: (article: Article) => void;
}

export const BreakingTicker: React.FC<BreakingTickerProps> = ({
  breakingArticles,
  onSelectArticle,
}) => {
  const uniqueBreaking = deduplicateArticles(breakingArticles || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Rotate through breaking articles every 4.5 seconds if not paused
  useEffect(() => {
    if (!uniqueBreaking || uniqueBreaking.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % uniqueBreaking.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [uniqueBreaking, isPaused]);

  if (!uniqueBreaking || uniqueBreaking.length === 0) return null;

  const currentArticle = uniqueBreaking[currentIndex] || uniqueBreaking[0];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + uniqueBreaking.length) % uniqueBreaking.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % uniqueBreaking.length);
  };

  return (
    <div
      id="breaking-news-ticker"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative z-30 w-full bg-gradient-to-r from-rose-950 via-red-900/90 to-slate-950 border-b border-rose-700/50 py-2 px-3 sm:px-4 shadow-md overflow-hidden"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4">
        {/* Left: Breaking Badge & Animated Marquee Headline */}
        <div className="flex items-center gap-2 sm:gap-3 overflow-hidden flex-1 min-w-0">
          {/* Breaking badge with pulse */}
          <div className="flex shrink-0 items-center gap-1.5 rounded-md bg-rose-600 px-2.5 py-1 text-[10px] sm:text-[11px] font-black tracking-wider text-white uppercase shadow-sm shadow-rose-900/50 animate-pulse">
            <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-white" />
            <span>BREAKING NEWS</span>
          </div>

          {/* Headline link with smooth slide/fade transition */}
          <button
            onClick={() => onSelectArticle(currentArticle)}
            className="flex-1 min-w-0 text-left text-xs sm:text-sm font-semibold text-white hover:text-rose-200 transition flex items-center gap-2 group truncate"
          >
            <span className="shrink-0 rounded bg-rose-950/90 border border-rose-600/70 px-1.5 py-0.5 text-[9px] sm:text-[10px] uppercase font-bold text-rose-300">
              {currentArticle.category}
            </span>
            <span className="truncate group-hover:underline underline-offset-2 tracking-wide font-medium">
              {currentArticle.title}
            </span>
          </button>
        </div>

        {/* Right Controls: Article Carousel Count, Prev/Next & Read Full Story */}
        <div className="flex shrink-0 items-center gap-2">
          {breakingArticles.length > 1 && (
            <div className="hidden md:flex items-center gap-1 bg-rose-950/60 rounded-md p-0.5 border border-rose-800/40 text-[10px] text-rose-300">
              <button
                type="button"
                onClick={handlePrev}
                className="p-1 hover:bg-rose-800/60 rounded transition text-rose-200"
                title="Previous breaking story"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <span className="px-1 font-bold">
                {currentIndex + 1}/{breakingArticles.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="p-1 hover:bg-rose-800/60 rounded transition text-rose-200"
                title="Next breaking story"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}

          <button
            onClick={() => onSelectArticle(currentArticle)}
            className="hidden sm:flex shrink-0 items-center gap-1 rounded bg-rose-800/50 hover:bg-rose-700/80 border border-rose-600/50 px-2.5 py-1 text-xs font-bold text-white transition group shadow-sm"
          >
            <span>Read Story</span>
            <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
