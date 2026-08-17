import React from 'react';
import { Clock, Eye, Heart, Sparkles, ExternalLink, Zap, Shield } from 'lucide-react';
import { SocialShareBar } from './SocialShareBar';
import { SafeNewsImage } from './SafeNewsImage';
import type { Article } from '../types';

interface ArticleCardProps {
  article: Article;
  onSelect: (article: Article) => void;
  layout?: 'grid' | 'horizontal' | 'compact';
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  onSelect,
  layout = 'grid',
}) => {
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

  const isOldArticle = (dateString: string) => {
    return Date.now() - new Date(dateString).getTime() > 24 * 60 * 60 * 1000;
  };

  if (layout === 'horizontal') {
    return (
      <div
        id={`article-card-${article.id}`}
        onClick={() => onSelect(article)}
        className="group flex flex-col sm:flex-row cursor-pointer gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 transition-all duration-200 hover:border-slate-700 hover:bg-slate-900 shadow-sm"
      >
        <div className="relative aspect-[16/10] sm:w-56 shrink-0 overflow-hidden rounded-lg bg-slate-950">
          <SafeNewsImage
            src={article.imageUrl}
            alt={article.imageAlt}
            category={article.category}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {article.isBreaking && (
            <span className="absolute top-2 left-2 rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md animate-pulse">
              Breaking
            </span>
          )}
          {isOldArticle(article.publishedAt) && !article.isBreaking && (
            <span className="absolute top-2 left-2 rounded bg-slate-700/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-slate-200 shadow-md">
              Archive
            </span>
          )}
          <span className="absolute bottom-2 right-2 rounded bg-slate-950/80 backdrop-blur-md px-1.5 py-0.5 text-[9px] text-slate-300">
            {article.imageCredit}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
              <span className="text-rose-400 font-bold uppercase">{article.category}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {article.readTimeMinutes} min read
              </span>
              <span>•</span>
              <span className="text-slate-300 font-bold flex items-center gap-1">
                <Shield className="h-3 w-3 text-rose-500" />
                Sports Pulse Desk
              </span>
            </div>

            <h3 className="font-display text-base sm:text-lg font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">
              {article.title}
            </h3>

            <p className="mt-2 text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
              {article.summary}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between border-t border-slate-800/80 pt-2 text-xs text-slate-400 gap-2">
            <span className="text-[11px] text-slate-400">
              Published: {formatPSTDate(article.publishedAt)}
            </span>

            <div className="flex items-center gap-3 text-[11px]" onClick={(e) => e.stopPropagation()}>
              <SocialShareBar article={article} variant="compact" showLabel={false} />
              <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {article.views.toLocaleString()}
                </span>
                <span className="flex items-center gap-1 text-rose-400 font-semibold">
                  <Heart className="h-3 w-3" /> {article.likes}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`article-card-${article.id}`}
      onClick={() => onSelect(article)}
      className="group flex flex-col cursor-pointer overflow-hidden rounded-xl border border-slate-800 bg-slate-900/80 transition-all duration-200 hover:border-slate-700 hover:bg-slate-900 shadow-sm"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
        <SafeNewsImage
          src={article.imageUrl}
          alt={article.imageAlt}
          category={article.category}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {article.isBreaking && (
            <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase text-white shadow-md animate-pulse">
              Breaking
            </span>
          )}
          {isOldArticle(article.publishedAt) && !article.isBreaking && (
            <span className="rounded bg-slate-700/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-slate-200 shadow-md border border-slate-600/60">
              Archive
            </span>
          )}
          <span className="rounded bg-slate-900/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-rose-400 uppercase border border-slate-700/60">
            {article.category}
          </span>
        </div>

        <span className="absolute bottom-2 right-2 rounded bg-slate-950/80 backdrop-blur-md px-1.5 py-0.5 text-[9px] text-slate-300">
          {article.imageCredit}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 mb-1.5">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-rose-400" /> {article.readTimeMinutes} min read
            </span>
            <span>•</span>
            <span className="text-slate-300 font-bold truncate">Sports Pulse Wire</span>
          </div>

          <h3 className="font-display text-base font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">
            {article.title}
          </h3>

          <p className="mt-2 text-xs text-slate-300 line-clamp-2 leading-relaxed">
            {article.summary}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400 gap-2">
          <span>
            {formatPSTDate(article.publishedAt)}
          </span>

          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <SocialShareBar article={article} variant="compact" showLabel={false} />
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <span className="flex items-center gap-1 text-slate-400">
                <Eye className="h-3 w-3" /> {article.views}
              </span>
              <span className="flex items-center gap-1 text-rose-400 font-medium">
                <Heart className="h-3 w-3" /> {article.likes}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
