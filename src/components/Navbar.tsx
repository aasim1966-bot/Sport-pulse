import React, { useState } from 'react';
import {
  Search,
  Activity,
  Flame,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Radio,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import type { SportCategory } from '../types';

interface NavbarProps {
  currentCategory: SportCategory | 'All';
  onSelectCategory: (cat: SportCategory | 'All') => void;
  onOpenSearch: () => void;
  onOpenScores: () => void;
  onOpenAdmin: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isAutoIngesting: boolean;
  lastSuccessfulSync?: string | null;
  onRunSyncNow?: () => void;
}

function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return 'Just now';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Just now';
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - date.getTime()) / 1000));
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}

const CATEGORIES: { label: string; value: SportCategory | 'All'; icon?: string }[] = [
  { label: 'Home', value: 'All' },
  { label: 'Cricket', value: 'Cricket' },
  { label: 'Football / Soccer', value: 'Football' },
  { label: 'American Football', value: 'American Football' },
  { label: 'Tennis', value: 'Tennis' },
  { label: 'Baseball', value: 'Baseball' },
  { label: 'Athletics', value: 'Athletics' },
  { label: 'Basketball', value: 'Basketball' },
  { label: 'Motorsport', value: 'Motorsport' },
  { label: 'Other Sports', value: 'Other Sports' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentCategory,
  onSelectCategory,
  onOpenSearch,
  onOpenScores,
  onOpenAdmin,
  isDark,
  onToggleTheme,
  isAutoIngesting,
  lastSuccessfulSync,
  onRunSyncNow,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md transition-colors duration-200">
      {/* Top utility sub-bar */}
      <div className="border-b border-slate-800/50 px-4 py-1.5 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-rose-500">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
              LIVE PULSE
            </span>
            <span className="hidden sm:inline-block text-slate-600">|</span>
            <span className="hidden sm:inline-block font-medium text-slate-300">
              Every Game. Every Moment.
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Real Last Successful Sync Indicator with Quick Run Sync Button */}
            <div className="flex items-center gap-1.5 text-slate-400 bg-slate-900/90 px-2 py-0.5 rounded border border-slate-800">
              <RefreshCw
                className={`h-3 w-3 ${isAutoIngesting ? 'animate-spin text-amber-400' : 'text-emerald-400'}`}
              />
              <span className="text-[11px] font-medium">
                {isAutoIngesting ? (
                  <span className="text-amber-400 font-semibold">Syncing Feeds...</span>
                ) : (
                  <>
                    <span className="hidden sm:inline text-slate-400">Last Sync: </span>
                    <span className="text-slate-200 font-semibold">{formatRelativeTime(lastSuccessfulSync)}</span>
                  </>
                )}
              </span>
            </div>

            {onRunSyncNow && (
              <button
                id="navbar-run-sync-btn"
                onClick={onRunSyncNow}
                disabled={isAutoIngesting}
                className="hidden md:flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/50 px-2 py-0.5 rounded border border-rose-800/60 transition disabled:opacity-50"
                title="Run News Sync Now (Fetch & Process Latest RSS Feeds)"
              >
                <RefreshCw className={`h-2.5 w-2.5 ${isAutoIngesting ? 'animate-spin' : ''}`} />
                <span>Run Sync</span>
              </button>
            )}

            <button
              id="admin-dashboard-btn"
              onClick={onOpenAdmin}
              className="flex items-center gap-1 text-[11px] font-semibold text-slate-300 transition hover:text-white bg-slate-800/80 hover:bg-slate-700 px-2 py-0.5 rounded border border-slate-700/60"
              title="Admin Ingestion & Editorial Dashboard"
            >
              <Settings className="h-3 w-3 text-rose-400" />
              <span className="hidden xs:inline">Admin Studio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main navigation header */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand Logo */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => onSelectCategory('All')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-rose-800 text-white shadow-lg shadow-rose-950/50 group-hover:scale-105 transition transform">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-2xl font-black tracking-tight text-white">
                  SPORTS <span className="text-rose-500">PULSE</span>
                </span>
              </div>
              <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                Global Sports Network
              </p>
            </div>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Live Match Centre Trigger */}
          <button
            id="open-scores-ticker-btn"
            onClick={onOpenScores}
            className="flex items-center gap-1.5 rounded-lg bg-rose-600/10 px-3 py-2 text-xs font-bold text-rose-400 border border-rose-500/20 hover:bg-rose-600/20 hover:border-rose-500/40 transition"
          >
            <Radio className="h-3.5 w-3.5 animate-pulse text-rose-500" />
            <span className="hidden sm:inline">Match Centre</span>
            <span className="sm:hidden">Scores</span>
          </button>

          {/* Search Trigger */}
          <button
            id="navbar-search-btn"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 transition"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden md:inline">Search news, teams, athletes...</span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
              ⌘K
            </kbd>
          </button>

          {/* Theme Toggle */}
          <button
            id="theme-toggle-btn"
            onClick={onToggleTheme}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-900 hover:text-white transition"
            title="Toggle color theme"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Mobile menu button */}
          <button
            id="mobile-menu-toggle-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-900 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Category Pills Bar (Horizontal scrollable) */}
      <div className="border-t border-slate-800/60 bg-slate-950 px-4">
        <div className="mx-auto flex max-w-7xl items-center overflow-x-auto no-scrollbar py-2 gap-1.5 sm:gap-2">
          {CATEGORIES.map((cat) => {
            const isActive = currentCategory === cat.value;
            return (
              <button
                key={cat.value}
                id={`cat-nav-${cat.value.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                onClick={() => {
                  onSelectCategory(cat.value);
                  setMobileMenuOpen(false);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-950/40'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-slate-950 p-4 md:hidden">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Sports Categories
          </p>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => {
                  onSelectCategory(cat.value);
                  setMobileMenuOpen(false);
                }}
                className={`rounded-lg px-3 py-2 text-left text-xs font-medium ${
                  currentCategory === cat.value
                    ? 'bg-rose-600 text-white font-bold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col gap-2">
            <button
              onClick={() => {
                onOpenScores();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-rose-400"
            >
              <span>Live Match Center & Scores</span>
              <BarChart3 className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300"
            >
              <span>Admin Automation Studio</span>
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
