import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { BreakingTicker } from './components/BreakingTicker';
import { LiveScoreboard } from './components/LiveScoreboard';
import { HeroSection } from './components/HeroSection';
import { ArticleCard } from './components/ArticleCard';
import { CategorySection } from './components/CategorySection';
import { ArticleDetailModal } from './components/ArticleDetailModal';
import { SearchModal } from './components/SearchModal';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import {
  Flame,
  Clock,
  TrendingUp,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { Article, LiveMatch, LeagueStanding, SportCategory } from './types';

export default function App() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);
  const [standings, setStandings] = useState<Record<string, LeagueStanding[]>>({});
  const [currentCategory, setCurrentCategory] = useState<SportCategory | 'All'>('All');
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScoresDrawerOpen, setIsScoresDrawerOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isAutoIngesting, setIsAutoIngesting] = useState(false);
  const [lastSuccessfulSync, setLastSuccessfulSync] = useState<string | null>(null);
  const [displayCount, setDisplayCount] = useState(12);

  // Load all initial data from server
  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/news?limit=50').then((r) => r.json()),
      fetch('/api/scores').then((r) => r.json()),
      fetch('/api/standings').then((r) => r.json()),
      fetch('/api/automation/status').then((r) => r.json()).catch(() => null),
    ])
      .then(([newsRes, scoreRes, standRes, statusRes]) => {
        // Robust deduplication pass
        const rawArticles: Article[] = newsRes.articles || [];
        const seenIds = new Set<string>();
        const seenSlugs = new Set<string>();
        const seenTitles = new Set<string>();
        const uniqueArticles: Article[] = [];

        for (const art of rawArticles) {
          const normTitle = art.title.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!seenIds.has(art.id) && !seenSlugs.has(art.slug) && !seenTitles.has(normTitle)) {
            seenIds.add(art.id);
            seenSlugs.add(art.slug);
            seenTitles.add(normTitle);
            uniqueArticles.push(art);
          }
        }

        setArticles(uniqueArticles);
        setLiveMatches(scoreRes.matches || []);
        setStandings(standRes.standings || {});
        if (statusRes) {
          setIsAutoIngesting(statusRes.isRunning);
          setLastSuccessfulSync(statusRes.lastSuccessfulRun || statusRes.lastRunTime);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load Sports Pulse data:', err);
        setLoading(false);
      });
  }, []);

  const handleRunSyncNow = async () => {
    setIsAutoIngesting(true);
    try {
      await fetch('/api/automation/run', { method: 'POST' });
      loadData();
    } catch (e) {
      console.error('Run sync now failed:', e);
    } finally {
      setIsAutoIngesting(false);
    }
  };

  useEffect(() => {
    loadData();

    // Check automation status periodically
    const statusInterval = setInterval(() => {
      fetch('/api/automation/status')
        .then((r) => r.json())
        .then((st) => {
          setIsAutoIngesting(st.isRunning);
          if (st.lastSuccessfulRun || st.lastRunTime) {
            setLastSuccessfulSync(st.lastSuccessfulRun || st.lastRunTime);
          }
        })
        .catch(() => {});
    }, 10000);

    return () => clearInterval(statusInterval);
  }, [loadData]);

  // Handle URL pathname & hash routing (/article/:slug, #article/:slug, #category/:cat)
  useEffect(() => {
    const handleLocationChange = () => {
      const pathname = window.location.pathname;
      const hash = window.location.hash;

      if (pathname.startsWith('/article/')) {
        const slug = pathname.replace('/article/', '').split('/')[0];
        if (slug) {
          setSelectedArticleSlug(slug);
          return;
        }
      }

      if (hash.startsWith('#article/')) {
        const slug = hash.replace('#article/', '');
        setSelectedArticleSlug(slug);
      } else if (hash.startsWith('#category/')) {
        const cat = decodeURIComponent(hash.replace('#category/', '')) as SportCategory;
        setCurrentCategory(cat);
        setSelectedArticleSlug(null);
      } else if (!pathname.startsWith('/article/')) {
        setSelectedArticleSlug(null);
      }
    };

    handleLocationChange();
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Keyboard shortcut for search (Cmd+K or /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectArticle = (article: Article) => {
    setSelectedArticleSlug(article.slug);
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', `/article/${article.slug}`);
    } else {
      window.location.hash = `#article/${article.slug}`;
    }
  };

  const handleCloseArticle = () => {
    setSelectedArticleSlug(null);
    if (window.history && window.history.pushState) {
      const targetUrl = currentCategory !== 'All' ? `/#category/${encodeURIComponent(currentCategory)}` : '/';
      window.history.pushState(null, '', targetUrl);
    }
    window.location.hash = currentCategory !== 'All' ? `#category/${encodeURIComponent(currentCategory)}` : '';
    document.title = 'Sports Pulse | Every Game. Every Moment. - Global Sports News';
  };

  const handleSelectCategory = (cat: SportCategory | 'All') => {
    setCurrentCategory(cat);
    setDisplayCount(12);
    if (cat === 'All') {
      window.location.hash = '';
    } else {
      window.location.hash = `#category/${encodeURIComponent(cat)}`;
    }
  };

  // Derive categories and top stories
  const breakingArticles =
    articles.filter((a) => a.isBreaking).length > 0
      ? articles.filter((a) => a.isBreaking)
      : articles.slice(0, 5);
  const primaryHero = breakingArticles.length > 0 ? breakingArticles[0] : articles[0];
  const secondaryHero = articles.filter((a) => a.id !== primaryHero?.id).slice(0, 4);

  // Trending ranked items (highest views + likes)
  const trendingArticles = [...articles]
    .sort((a, b) => (b.views + b.likes * 5) - (a.views + a.likes * 5))
    .slice(0, 5);

  // Filtered list for active category
  let filteredFeedArticles =
    currentCategory === 'All'
      ? articles
      : articles.filter((a) => a.category.toLowerCase() === currentCategory.toLowerCase());

  // Apply freshness sorting logic for homepage
  if (currentCategory === 'All') {
    const now = Date.now();
    const isWithinMinutes = (dateStr: string, minutes: number) => {
      return now - new Date(dateStr).getTime() <= minutes * 60 * 1000;
    };

    const within15m = filteredFeedArticles.filter(a => isWithinMinutes(a.publishedAt, 15));
    const within1h = filteredFeedArticles.filter(a => isWithinMinutes(a.publishedAt, 60) && !isWithinMinutes(a.publishedAt, 15));
    const within3h = filteredFeedArticles.filter(a => isWithinMinutes(a.publishedAt, 180) && !isWithinMinutes(a.publishedAt, 60));
    const within6h = filteredFeedArticles.filter(a => isWithinMinutes(a.publishedAt, 360) && !isWithinMinutes(a.publishedAt, 180));
    const older = filteredFeedArticles.filter(a => !isWithinMinutes(a.publishedAt, 360));

    // Sort each bucket internally by publishedAt descending
    const sortByDate = (a: Article, b: Article) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    
    within15m.sort(sortByDate);
    within1h.sort(sortByDate);
    within3h.sort(sortByDate);
    within6h.sort(sortByDate);
    older.sort(sortByDate);

    // Combine prioritizing recent buckets
    filteredFeedArticles = [...within15m, ...within1h, ...within3h, ...within6h];
  }

  // Category specific sections
  const cricketArticles = articles.filter((a) => a.category === 'Cricket');
  const footballArticles = articles.filter((a) => a.category === 'Football');
  const motorsportArticles = articles.filter((a) => a.category === 'Motorsport');
  const tennisArticles = articles.filter((a) => a.category === 'Tennis');
  const baseballArticles = articles.filter((a) => a.category === 'Baseball');
  const athleticsArticles = articles.filter((a) => a.category === 'Athletics');

  return (
    <div className={`min-h-screen flex flex-col ${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Navigation Header */}
      <Navbar
        currentCategory={currentCategory}
        onSelectCategory={handleSelectCategory}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenScores={() => setIsScoresDrawerOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        isAutoIngesting={isAutoIngesting}
        lastSuccessfulSync={lastSuccessfulSync}
        onRunSyncNow={handleRunSyncNow}
      />

      {/* Breaking News Ticker (if breaking story exists) */}
      <BreakingTicker
        breakingArticles={breakingArticles}
        onSelectArticle={handleSelectArticle}
      />

      {/* Compact Live Match Bar on Top */}
      <LiveScoreboard
        matches={liveMatches}
        standings={standings}
        isOpen={isScoresDrawerOpen}
        onClose={() => setIsScoresDrawerOpen(false)}
      />

      {/* Main Content Area */}
      <main className="flex-1 mx-auto max-w-7xl px-4 py-6 sm:px-6 w-full">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-rose-500 border-t-transparent" />
            <p className="mt-4 font-display text-sm font-semibold tracking-wide">
              Connecting to Sports Pulse Live Wire...
            </p>
          </div>
        ) : (
          <>
            {/* HOMEPAGE VIEW (All Categories) */}
            {currentCategory === 'All' ? (
              <>
                {/* Hero Showcase Area */}
                <HeroSection
                  primaryArticle={primaryHero}
                  secondaryArticles={secondaryHero}
                  onSelectArticle={handleSelectArticle}
                />

                {/* Trending & Chronological Latest Feed Section */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-10">
                  {/* Left 8 Cols: Latest Sports News Feed */}
                  <div className="lg:col-span-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-6 w-1.5 rounded-full bg-rose-600" />
                        <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white">
                          Latest Sports Dispatches
                        </h2>
                      </div>
                      <span className="text-xs text-slate-400">
                        Showing {Math.min(displayCount, filteredFeedArticles.length)} of {filteredFeedArticles.length}
                      </span>
                    </div>

                    <div className="space-y-4">
                      {filteredFeedArticles.length === 0 ? (
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
                          <p className="text-base font-bold text-slate-200">
                            No new updates
                          </p>
                          <p className="text-xs mt-1">
                            There is genuinely no recent news in the last 6 hours. The automated engine will continue checking feeds.
                          </p>
                        </div>
                      ) : (
                        <>
                          {filteredFeedArticles.slice(0, displayCount).map((article) => (
                            <ArticleCard
                              key={article.id}
                              article={article}
                              onSelect={handleSelectArticle}
                              layout="horizontal"
                            />
                          ))}
                          {displayCount < filteredFeedArticles.length && (
                            <div className="text-center pt-4">
                              <button
                                onClick={() => setDisplayCount((prev) => prev + 8)}
                                className="rounded-xl border border-slate-800 bg-slate-900 px-6 py-3 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white hover:border-slate-700 transition"
                              >
                                Load More Dispatches ({filteredFeedArticles.length - displayCount} remaining)
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right 4 Cols: Trending Now + Match Highlights Widget */}
                  <div className="lg:col-span-4 space-y-6">
                    {/* Trending Now */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                        <h3 className="font-display text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                          <Flame className="h-4 w-4 text-rose-500" />
                          Trending Now
                        </h3>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">
                          Most Engaged
                        </span>
                      </div>

                      <div className="space-y-4">
                        {trendingArticles.map((art, idx) => (
                          <div
                            key={art.id}
                            onClick={() => handleSelectArticle(art)}
                            className="group flex cursor-pointer gap-3.5 items-start border-b border-slate-800/60 pb-3.5 last:border-0 last:pb-0"
                          >
                            <span className="font-display text-2xl font-black text-slate-700 group-hover:text-rose-500 transition-colors w-6 shrink-0 text-center">
                              0{idx + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] font-bold uppercase text-rose-400">
                                {art.category}
                              </span>
                              <h4 className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2 leading-snug">
                                {art.title}
                              </h4>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                                <span>{art.views.toLocaleString()} reads</span>
                                <span>•</span>
                                <span>{art.likes} likes</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quick Live Standings Snapshot Widget */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                          Premier League Table
                        </h3>
                        <button
                          onClick={() => setIsScoresDrawerOpen(true)}
                          className="text-[11px] font-bold text-rose-400 hover:underline"
                        >
                          Full Table →
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {(standings['Premier League'] || []).slice(0, 4).map((row) => (
                          <div
                            key={row.team}
                            className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-rose-500">#{row.position}</span>
                              <span className="font-semibold text-white">{row.team}</span>
                            </div>
                            <div className="flex items-center gap-3 text-slate-400">
                              <span>{row.played} played</span>
                              <span className="font-bold text-white">{row.points} pts</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dedicated Sports Sections Blocks */}
                <CategorySection
                  title="Cricket Pavilion"
                  category="Cricket"
                  articles={cricketArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />

                <CategorySection
                  title="Football & Soccer Arena"
                  category="Football"
                  articles={footballArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />

                <CategorySection
                  title="Motorsport & Formula 1 Grid"
                  category="Motorsport"
                  articles={motorsportArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />

                <CategorySection
                  title="Grand Slam Tennis"
                  category="Tennis"
                  articles={tennisArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />

                <CategorySection
                  title="Diamond Baseball"
                  category="Baseball"
                  articles={baseballArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />

                <CategorySection
                  title="World Athletics & Track"
                  category="Athletics"
                  articles={athleticsArticles}
                  onSelectArticle={handleSelectArticle}
                  onViewCategory={handleSelectCategory}
                />
              </>
            ) : (
              /* DEDICATED CATEGORY VIEW (e.g. Cricket, Football, Motorsport, etc.) */
              <div className="space-y-8">
                {/* Category Header Banner */}
                <div className="rounded-2xl border border-slate-800 bg-gradient-to-r from-rose-950/40 via-slate-900 to-slate-900 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-rose-400 uppercase tracking-widest mb-1">
                      <span>Sports Pulse Category Hub</span>
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl font-black text-white">
                      {currentCategory} News & Coverage
                    </h1>
                    <p className="mt-2 text-sm text-slate-300">
                      Verified reports, match reports, breaking trades, and automated live dispatches.
                    </p>
                  </div>

                  <button
                    onClick={() => handleSelectCategory('All')}
                    className="self-start sm:self-center rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 transition"
                  >
                    ← Back to All Sports
                  </button>
                </div>

                {/* Filtered Articles Grid */}
                {filteredFeedArticles.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
                    <p className="text-base font-bold text-slate-200">
                      No stories currently in {currentCategory}.
                    </p>
                    <p className="text-xs mt-1">
                      The automated 15-minute ingestion engine checks feeds continuously.
                    </p>
                    <button
                      onClick={() => handleSelectCategory('All')}
                      className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      Browse All Categories
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFeedArticles.map((art) => (
                      <ArticleCard
                        key={art.id}
                        article={art}
                        onSelect={handleSelectArticle}
                        layout="grid"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Article Detail Reader View */}
      {selectedArticleSlug && (
        <ArticleDetailModal
          slug={selectedArticleSlug}
          onClose={handleCloseArticle}
          onSelectArticle={handleSelectArticle}
        />
      )}

      {/* Global Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectArticle={handleSelectArticle}
      />

      {/* Admin Automation Studio */}
      <AdminDashboard
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        onRefreshData={loadData}
      />

      {/* Global Footer */}
      <Footer onSelectCategory={handleSelectCategory} />
    </div>
  );
}
