import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Clock, Flame, Tag } from 'lucide-react';
import { SafeNewsImage } from './SafeNewsImage';
import { deduplicateArticles } from '../lib/dedup';
import type { Article, SportCategory } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectArticle: (article: Article) => void;
}

const POPULAR_SEARCH_TAGS = [
  'Champions League',
  'Border-Gavaskar Trophy',
  'Mbappé',
  'Bumrah',
  'Formula 1',
  'Wimbledon',
  'NBA',
  'Shohei Ohtani',
  'Mahomes',
  'Diamond League',
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectArticle,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCat, setSelectedCat] = useState<SportCategory | 'All'>('All');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() && selectedCat === 'All') {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.append('search', query.trim());
      if (selectedCat !== 'All') params.append('category', selectedCat);

      fetch(`/api/news?${params.toString()}`)
        .then((res) => res.json())
        .then((data) => {
          setResults(deduplicateArticles(data.articles || []));
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 200);

    return () => clearTimeout(timer);
  }, [query, selectedCat]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 sm:pt-20">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl overflow-hidden flex flex-col">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-slate-800 p-4 bg-slate-900">
          <Search className="h-5 w-5 text-rose-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search breaking stories, scores, players, teams, or sports..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Tag Pills */}
        <div className="border-b border-slate-800/80 p-3 bg-slate-950/80 overflow-x-auto no-scrollbar flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase text-slate-400 shrink-0 flex items-center gap-1">
            <Flame className="h-3 w-3 text-rose-500" /> Trending:
          </span>
          {POPULAR_SEARCH_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setQuery(tag)}
              className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800 shrink-0 transition"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-3">
          {loading && (
            <div className="py-12 text-center text-xs text-slate-400">
              Searching Sports Pulse archive...
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Found {results.length} Stories
              </p>
              {results.map((art) => (
                <div
                  key={art.id}
                  onClick={() => {
                    onSelectArticle(art);
                    onClose();
                  }}
                  className="group flex cursor-pointer gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 hover:border-slate-700 hover:bg-slate-900 transition"
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                    <SafeNewsImage
                      src={art.imageUrl}
                      alt={art.imageAlt}
                      category={art.category}
                      className="h-full w-full object-cover group-hover:scale-105 transition"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-0.5">
                      <span className="font-bold text-rose-400 uppercase">{art.category}</span>
                      <span>•</span>
                      <span>{art.readTimeMinutes} min read</span>
                    </div>
                    <h4 className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-2">
                      {art.title}
                    </h4>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && query && results.length === 0 && (
            <div className="py-12 text-center text-slate-400 text-sm">
              No matching stories found for &ldquo;{query}&rdquo;.
            </div>
          )}

          {!loading && !query && (
            <div className="py-12 text-center text-slate-400 text-xs">
              Type keywords or click trending topics to discover stories.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
