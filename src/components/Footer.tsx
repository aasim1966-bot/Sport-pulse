import React from 'react';
import { Activity, Rss, FileText, Globe, ShieldCheck, Mail, ArrowUp } from 'lucide-react';
import type { SportCategory } from '../types';

interface FooterProps {
  onSelectCategory: (cat: SportCategory | 'All') => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectCategory }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full border-t border-slate-800 bg-slate-950 text-slate-400 text-xs">
      {/* Top Banner inside footer */}
      <div className="border-b border-slate-800/80 py-8 px-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-rose-800 text-white shadow-lg">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <span className="font-display text-xl font-black text-white">
                SPORTS <span className="text-rose-500">PULSE</span>
              </span>
              <p className="text-xs text-slate-400">Every Game. Every Moment.</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="/api/rss"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-700 transition"
              title="Syndicate Sports Pulse news via standard RSS 2.0"
            >
              <Rss className="h-3.5 w-3.5 text-amber-500" />
              <span>RSS 2.0 Feed</span>
            </a>

            <a
              href="/api/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-700 transition"
              title="Search engine XML sitemap index"
            >
              <FileText className="h-3.5 w-3.5 text-blue-400" />
              <span>XML Sitemap</span>
            </a>

            <button
              onClick={scrollToTop}
              className="flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 p-2 text-slate-300 hover:text-white transition"
              title="Back to top"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid grid-cols-2 sm:grid-cols-4 gap-8">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
            Major Sports
          </p>
          <ul className="space-y-2">
            <li>
              <button
                onClick={() => onSelectCategory('Cricket')}
                className="hover:text-white transition text-left"
              >
                Cricket (Tests, T20, IPL)
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('Football')}
                className="hover:text-white transition text-left"
              >
                Football / Soccer (UCL, EPL)
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('Basketball')}
                className="hover:text-white transition text-left"
              >
                Basketball (NBA, EuroLeague)
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('American Football')}
                className="hover:text-white transition text-left"
              >
                American Football (NFL)
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
            Global Athletics & Racing
          </p>
          <ul className="space-y-2">
            <li>
              <button
                onClick={() => onSelectCategory('Motorsport')}
                className="hover:text-white transition text-left"
              >
                Formula 1 & Motorsport
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('Tennis')}
                className="hover:text-white transition text-left"
              >
                Tennis (ATP, WTA, Slams)
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('Athletics')}
                className="hover:text-white transition text-left"
              >
                Athletics & Diamond League
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('Baseball')}
                className="hover:text-white transition text-left"
              >
                Baseball (MLB)
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
            Editorial Standards
          </p>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Sports Pulse operates an automated 15-minute multi-feed ingestion system powered by state-of-the-art AI synthesis. All scores, player names, stats, and quotes are strictly fact-preserved with direct original source attribution.
          </p>
        </div>

        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
            System Status
          </p>
          <div className="space-y-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              All 12 Feed Ingestion Nodes Online
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-rose-500" />
              Verified Legally Usable Photography
            </div>
            <div className="text-slate-500 pt-1">
              v2.5.0 Engine • Server Cron 15m
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="border-t border-slate-900 bg-slate-950/80 px-4 py-4 text-center text-[11px] text-slate-400">
        © {new Date().getFullYear()} Sports Pulse Network. &ldquo;Every Game. Every Moment.&rdquo; All sports news dispatches are property of their respective originating leagues and news agencies with attribution.
      </div>
    </footer>
  );
};
