import React from 'react';
import { Clock, Eye, Sparkles, ChevronRight, Zap, Shield } from 'lucide-react';
import { SocialShareBar } from './SocialShareBar';
import { SafeNewsImage } from './SafeNewsImage';
import { filterOutArticles } from '../lib/dedup';
import type { Article } from '../types';

interface HeroSectionProps {
  primaryArticle: Article | undefined;
  secondaryArticles: Article[];
  onSelectArticle: (article: Article) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  primaryArticle,
  secondaryArticles,
  onSelectArticle,
}) => {
  if (!primaryArticle) return null;

  const cleanSecondary = filterOutArticles(secondaryArticles || [], [primaryArticle]).slice(0, 4);

  const formatPSTDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('en-PK', {
        timeZone: 'Asia/Karachi',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return '';
    }
  };

  return (
    <section className="mb-10 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main Hero Article (Left 7 cols on desktop) */}
        <div
          id="hero-primary-article"
          onClick={() => onSelectArticle(primaryArticle)}
          className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl transition-all duration-300 hover:border-rose-500/50 hover:shadow-rose-950/20 lg:col-span-7 flex flex-col justify-between"
        >
          {/* Image Container with Gradient Overlay */}
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
            <SafeNewsImage
              src={primaryArticle.imageUrl}
              alt={primaryArticle.imageAlt}
              category={primaryArticle.category}
              loading="eager"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent pointer-events-none" />

            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 pointer-events-none">
              {primaryArticle.isBreaking && (
                <span className="flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white shadow-lg animate-pulse">
                  <Zap className="h-3 w-3 fill-white" />
                  Breaking News
                </span>
              )}
              <span className="rounded-md bg-slate-900/90 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-rose-400 border border-slate-700/60 uppercase">
                {primaryArticle.category}
              </span>
              <span className="rounded-md bg-rose-950/90 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-white border border-rose-600/50 uppercase flex items-center gap-1">
                <Shield className="h-3 w-3" />
                Sports Pulse Special
              </span>
            </div>

            <div className="absolute bottom-4 right-4 rounded-md bg-slate-950/80 backdrop-blur-md px-2 py-1 text-[11px] font-medium text-slate-300 border border-slate-800 pointer-events-none">
              {primaryArticle.imageCredit}
            </div>
          </div>

          {/* Text Content */}
          <div className="p-6 flex-1 flex flex-col justify-between bg-slate-900/90">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-rose-500" />
                  {primaryArticle.readTimeMinutes} min read
                </span>
                <span>•</span>
                <span className="text-slate-300 font-bold">Sports Pulse Newsroom</span>
                <span>•</span>
                <span>{formatPSTDate(primaryArticle.publishedAt)} (PST)</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black leading-tight text-white group-hover:text-rose-400 transition-colors">
                {primaryArticle.title}
              </h1>

              <p className="mt-3 text-sm sm:text-base text-slate-300 line-clamp-3 leading-relaxed">
                {primaryArticle.summary}
              </p>

              {/* AI Key Insights pill summary */}
              {primaryArticle.teamsOrAthletes && primaryArticle.teamsOrAthletes.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-800/80">
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-400" /> Key Figures:
                  </span>
                  {primaryArticle.teamsOrAthletes.map((team) => (
                    <span
                      key={team}
                      className="rounded bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-200 border border-slate-700/60"
                    >
                      {team}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between pt-4 border-t border-slate-800 gap-3">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Read Full Story <ChevronRight className="h-4 w-4" />
                </span>

                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {primaryArticle.views.toLocaleString()} views
                </span>
              </div>

              <div onClick={(e) => e.stopPropagation()}>
                <SocialShareBar article={primaryArticle} variant="compact" showLabel={false} />
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Top Stories Grid (Right 5 cols on desktop) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-500"></span>
              Sports Pulse Top Stories
            </h2>
            <span className="text-[11px] text-slate-400">Live Wire (24h)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 flex-1">
            {cleanSecondary.map((art) => (
              <div
                key={art.id}
                id={`secondary-story-${art.id}`}
                onClick={() => onSelectArticle(art)}
                className="group flex cursor-pointer gap-3.5 rounded-xl border border-slate-800/90 bg-slate-900/70 p-3 hover:border-slate-700 hover:bg-slate-900 transition-all shadow-sm"
              >
                {/* Thumbnail */}
                <div className="relative h-20 w-24 sm:h-24 sm:w-28 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                  <SafeNewsImage
                    src={art.imageUrl}
                    alt={art.imageAlt}
                    category={art.category}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {art.isBreaking && (
                    <span className="absolute top-1 left-1 rounded bg-rose-600 px-1 py-0.2 text-[9px] font-bold uppercase text-white">
                      Alert
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex flex-col justify-between flex-1 min-w-0">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400 mb-1">
                      <span className="text-rose-400 uppercase font-bold">{art.category}</span>
                      <span>•</span>
                      <span>{art.readTimeMinutes} min read</span>
                    </div>

                    <h3 className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                    <span className="text-slate-300 font-medium">Sports Pulse Wire</span>
                    <span>{formatPSTDate(art.publishedAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
