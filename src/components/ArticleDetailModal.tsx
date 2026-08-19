import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Calendar,
  ExternalLink,
  Heart,
  Eye,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Zap,
  Shield,
  Award,
} from 'lucide-react';
import { SocialShareBar } from './SocialShareBar';
import { SafeNewsImage } from './SafeNewsImage';
import { updateClientOpenGraphMeta } from '../lib/share';
import { deduplicateArticles, filterOutArticles } from '../lib/dedup';
import type { Article } from '../types';

interface ArticleDetailModalProps {
  slug: string | null;
  onClose: () => void;
  onSelectArticle: (article: Article) => void;
}

interface ArticleResponse {
  article: Article;
  related: Article[];
  prev: { slug: string; title: string; category: string; imageUrl: string } | null;
  next: { slug: string; title: string; category: string; imageUrl: string } | null;
}

export const ArticleDetailModal: React.FC<ArticleDetailModalProps> = ({
  slug,
  onClose,
  onSelectArticle,
}) => {
  const [data, setData] = useState<ArticleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setLiked(false);

    fetch(`/api/news/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Article not found');
        return res.json();
      })
      .then((resData: ArticleResponse) => {
        const cleanRelated = filterOutArticles(resData.related || [], [resData.article]);
        setData({
          ...resData,
          related: cleanRelated,
        });
        setLikeCount(resData.article.likes);
        setLoading(false);
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Update document title and Open Graph & Twitter meta tags for live page
        updateClientOpenGraphMeta({
          title: resData.article.title,
          slug: resData.article.slug,
          summary: resData.article.summary,
          imageUrl: resData.article.imageUrl,
          category: resData.article.category,
          publishedAt: resData.article.publishedAt,
        });
      })
      .catch((err) => {
        setError(err.message || 'Failed to load article');
        setLoading(false);
      });
  }, [slug]);

  if (!slug) return null;

  const handleLike = async () => {
    if (!data || liked) return;
    setLiked(true);
    setLikeCount((prev) => prev + 1);

    try {
      await fetch(`/api/articles/${data.article.id}/like`, { method: 'POST' });
    } catch (e) {
      console.error('Like failed:', e);
    }
  };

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md">
      <div className="min-h-screen px-4 py-6 sm:px-6 md:py-10 flex justify-center">
        <div className="relative w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden flex flex-col">
          {/* Top Bar with Close button */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800/90 bg-slate-900/95 px-6 py-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <button
                onClick={onClose}
                className="hover:text-white transition flex items-center gap-1 font-display font-black text-rose-500"
              >
                SPORTS PULSE
              </button>
              <span>/</span>
              {data && (
                <span className="text-rose-400 font-bold uppercase">
                  {data.article.category}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {data && (
                <div className="hidden sm:block">
                  <SocialShareBar article={data.article} variant="compact" showLabel={false} />
                </div>
              )}
              <button
                onClick={onClose}
                className="rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition"
                title="Close article (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center justify-center p-20 text-slate-400">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-rose-500 border-t-transparent" />
              <p className="mt-4 text-sm font-semibold">Connecting to Sports Pulse Wire...</p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="p-12 text-center">
              <p className="text-rose-400 font-bold text-lg">{error}</p>
              <button
                onClick={onClose}
                className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white"
              >
                Return to Newsroom
              </button>
            </div>
          )}

          {/* Article Content */}
          {data && !loading && (
            <article className="p-6 sm:p-10 space-y-6">
              {/* Category & Breaking Pill */}
              <div className="flex flex-wrap items-center gap-2.5">
                {data.article.isBreaking && (
                  <span className="flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white animate-pulse">
                    <Zap className="h-3.5 w-3.5 fill-white" />
                    Breaking News
                  </span>
                )}
                <span className="rounded bg-rose-950/80 border border-rose-700/60 px-2.5 py-1 text-xs font-bold uppercase text-rose-300">
                  {data.article.category}
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-rose-500" />
                  {data.article.readTimeMinutes} min read
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-950/40 border border-rose-800/50 rounded px-2 py-0.5">
                  <Shield className="h-3 w-3" />
                  Sports Pulse Verified Dispatch
                </span>
              </div>

              {/* Headline */}
              <h1 className="font-display text-2xl sm:text-4xl font-black text-white leading-tight">
                {data.article.title}
              </h1>

              {/* Attribution & Timestamps Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-y border-slate-800 py-3.5 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
                    <Award className="h-4 w-4 text-rose-500" />
                    <span>Reported by: Sports Pulse Newsroom</span>
                  </div>

                  <span className="text-slate-700 hidden sm:inline">|</span>

                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Published: {formatPSTDate(data.article.publishedAt)} (PST)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-400">
                    Wire verification: {data.article.originalSource}
                  </span>
                  <a
                    href={data.article.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-bold text-rose-400 hover:bg-slate-700 hover:text-rose-300 transition"
                  >
                    <span>View Wire</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Hero Image with Legal Source Credit */}
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <div className="relative aspect-[16/9] w-full">
                  <SafeNewsImage
                    src={data.article.imageUrl}
                    alt={data.article.imageAlt}
                    category={data.article.category}
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute bottom-3 right-3 rounded bg-slate-950/90 backdrop-blur-md px-2 py-1 text-[11px] font-medium text-slate-300 border border-slate-800 pointer-events-none">
                    Photo: {data.article.imageCredit}
                  </div>
                </div>
                <p className="p-3 text-xs italic text-slate-400 border-t border-slate-800/80 bg-slate-950/60">
                  {data.article.imageAlt}
                </p>
              </div>

              {/* AI Key Insights Box */}
              <div className="rounded-xl border border-rose-500/20 bg-gradient-to-r from-rose-950/30 via-slate-900 to-slate-900 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider mb-2">
                  <Sparkles className="h-4 w-4" />
                  <span>Sports Pulse Executive Summary</span>
                </div>
                <p className="text-sm font-medium text-slate-200 leading-relaxed">
                  {data.article.summary}
                </p>
              </div>

              {/* Full Rewritten Article Content */}
              <div className="prose prose-invert max-w-none space-y-4 text-slate-200 text-base sm:text-lg leading-relaxed pt-2">
                {data.article.content.split('\n\n').map((paragraph, index) => (
                  <p key={index} className="leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Sign-off by Sports Pulse */}
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 text-xs text-slate-400 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                  <span className="font-semibold text-slate-300">
                    Dispatched by Sports Pulse Global News Desk
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Real-time 24/7 sports coverage
                </span>
              </div>

              {/* Tags and Key Entities */}
              {data.article.tags && data.article.tags.length > 0 && (
                <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Keywords & Hashtags:</span>
                  <span className="rounded-full bg-rose-950/60 border border-rose-700/60 px-3 py-1 text-xs font-bold text-rose-300">
                    #SportsPulse
                  </span>
                  {data.article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 border border-slate-700/60"
                    >
                      #{tag.replace(/\s+/g, '')}
                    </span>
                  ))}
                </div>
              )}

              {/* Social Sharing & Engagement Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-y border-slate-800 py-4 bg-slate-950/40 rounded-xl px-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleLike}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      liked
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-800 text-rose-400 hover:bg-slate-700'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${liked ? 'fill-white' : ''}`} />
                    <span>{likeCount} Likes</span>
                  </button>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 pl-2">
                    <Eye className="h-4 w-4" />
                    <span>{data.article.views.toLocaleString()} Total Views</span>
                  </div>
                </div>

                {/* Social Share Bar with Facebook, Twitter, Instagram, LinkedIn & More */}
                <SocialShareBar article={data.article} variant="expanded" showLabel={true} />
              </div>

              {/* Prev / Next Article Bar */}
              {(data.prev || data.next) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {data.prev ? (
                    <button
                      onClick={() => onSelectArticle(data.prev as unknown as Article)}
                      className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-left hover:border-slate-700 transition"
                    >
                      <ChevronLeft className="h-5 w-5 text-rose-500 shrink-0 group-hover:-translate-x-1 transition-transform" />
                      <div className="overflow-hidden">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          Previous Story
                        </span>
                        <p className="font-display text-xs font-bold text-white truncate group-hover:text-rose-400">
                          {data.prev.title}
                        </p>
                      </div>
                    </button>
                  ) : <div />}

                  {data.next ? (
                    <button
                      onClick={() => onSelectArticle(data.next as unknown as Article)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-right hover:border-slate-700 transition"
                    >
                      <div className="overflow-hidden">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          Next Story
                        </span>
                        <p className="font-display text-xs font-bold text-white truncate group-hover:text-rose-400">
                          {data.next.title}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-rose-500 shrink-0 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ) : <div />}
                </div>
              )}

              {/* Related Stories in Category */}
              {data.related && data.related.length > 0 && (
                <div className="pt-8 border-t border-slate-800">
                  <h3 className="font-display text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                    More {data.article.category} Stories from Sports Pulse
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {data.related.map((rel) => (
                      <div
                        key={rel.id}
                        onClick={() => onSelectArticle(rel)}
                        className="group flex cursor-pointer gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 hover:border-slate-700 transition"
                      >
                        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                          <SafeNewsImage
                            src={rel.imageUrl}
                            alt={rel.imageAlt}
                            category={rel.category}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-semibold text-rose-400 uppercase">
                            {rel.category}
                          </span>
                          <h4 className="font-display text-xs font-bold text-white line-clamp-2 group-hover:text-rose-400 transition-colors">
                            {rel.title}
                          </h4>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {rel.readTimeMinutes} min read • Sports Pulse
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
};
