import React, { useState } from 'react';
import {
  Radio,
  Trophy,
  ChevronRight,
  ChevronLeft,
  X,
  TrendingUp,
  Clock,
  MapPin,
  Flame,
} from 'lucide-react';
import type { LiveMatch, LeagueStanding, SportCategory } from '../types';

interface LiveScoreboardProps {
  matches: LiveMatch[];
  standings: Record<string, LeagueStanding[]>;
  isOpen: boolean;
  onClose: () => void;
}

export const LiveScoreboard: React.FC<LiveScoreboardProps> = ({
  matches,
  standings,
  isOpen,
  onClose,
}) => {
  const [selectedSport, setSelectedSport] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'matches' | 'standings'>('matches');
  const [selectedLeague, setSelectedLeague] = useState<string>('Premier League');

  const sportsFilter = ['All', 'Football', 'Cricket', 'Basketball', 'American Football', 'Motorsport', 'Tennis', 'Baseball'];

  const filteredMatches = matches.filter((m) => {
    if (selectedSport === 'All') return true;
    return m.sport.toLowerCase() === selectedSport.toLowerCase();
  });

  return (
    <>
      {/* Homepage Compact Score Bar */}
      <div className="w-full bg-slate-900/90 border-b border-slate-800 py-2.5 px-4 overflow-x-auto no-scrollbar">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5 border-r border-slate-700/80 pr-3">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-400">
              Live Scores
            </span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            {matches.map((match) => (
              <div
                key={match.id}
                id={`score-chip-${match.id}`}
                className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-slate-700 px-3 py-1.5 transition text-xs shadow-sm"
              >
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                    <span>{match.sport}</span>
                    <span>•</span>
                    <span className="text-slate-400 truncate max-w-[120px]">{match.tournament}</span>
                  </div>

                  {match.leaderboard ? (
                    <div className="flex items-center gap-2 font-bold text-slate-200 mt-0.5">
                      <span className="text-rose-400">{match.homeTeam}</span>
                      <span className="text-[10px] bg-rose-950 text-rose-300 px-1 rounded">
                        {match.homeScore}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 font-bold text-slate-200 mt-0.5">
                      <span>{match.homeTeam}</span>
                      <span className="text-rose-400">{match.homeScore}</span>
                      <span className="text-slate-600">-</span>
                      <span className="text-rose-400">{match.awayScore}</span>
                      <span>{match.awayTeam}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end border-l border-slate-800 pl-2">
                  <span
                    className={`rounded px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider ${
                      match.status === 'LIVE'
                        ? 'bg-rose-600 text-white animate-pulse'
                        : match.status === 'FINISHED'
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {match.timeOrDate}
                  </span>
                  <span className="text-[9px] text-slate-400 font-medium mt-0.5">
                    {match.statusDetail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Slide-out Full Match Centre Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="flex h-full w-full max-w-2xl flex-col bg-slate-950 border-l border-slate-800 shadow-2xl overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4 bg-slate-900/90">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-rose-600 p-2 text-white">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    SportPulse Match Centre
                  </h2>
                  <p className="text-xs text-slate-400">
                    Official scores, fixtures, statistics and standings
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sub-tabs: Matches vs Standings */}
            <div className="flex border-b border-slate-800 bg-slate-950 px-4 pt-2">
              <button
                onClick={() => setActiveTab('matches')}
                className={`border-b-2 px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'matches'
                    ? 'border-rose-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Live Scores & Fixtures
              </button>
              <button
                onClick={() => setActiveTab('standings')}
                className={`border-b-2 px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'standings'
                    ? 'border-rose-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                League Standings
              </button>
            </div>

            {/* Drawer Body Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeTab === 'matches' ? (
                <>
                  {/* Sport Filter Chips */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                    {sportsFilter.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSport(s)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition ${
                          selectedSport === s
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {/* Match Cards List */}
                  <div className="space-y-3">
                    {filteredMatches.map((match) => (
                      <div
                        key={match.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-slate-700 transition shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-rose-400 uppercase">
                              {match.sport}
                            </span>
                            <span className="text-xs font-semibold text-slate-300">
                              {match.tournament}
                            </span>
                          </div>

                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                              match.status === 'LIVE'
                                ? 'bg-rose-600 text-white animate-pulse'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {match.statusDetail}
                          </span>
                        </div>

                        {match.leaderboard ? (
                          <div className="space-y-1.5">
                            <p className="text-xs font-bold text-slate-400 mb-2">Race Leaderboard:</p>
                            {match.leaderboard.map((lb) => (
                              <div
                                key={lb.position}
                                className="flex items-center justify-between rounded bg-slate-950/70 px-3 py-1.5 text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-rose-400">P{lb.position}</span>
                                  <span className="font-semibold text-white">{lb.name}</span>
                                  <span className="text-[10px] text-slate-400">({lb.team})</span>
                                </div>
                                <span className="font-mono text-xs text-slate-300">{lb.gap}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-7 items-center gap-2 my-2">
                            <div className="col-span-3 text-right">
                              <p className="text-sm font-bold text-white">{match.homeTeam}</p>
                            </div>
                            <div className="col-span-1 text-center bg-slate-950 py-1.5 rounded-lg border border-slate-800 font-mono text-base font-black text-rose-400">
                              {match.homeScore} : {match.awayScore}
                            </div>
                            <div className="col-span-3 text-left">
                              <p className="text-sm font-bold text-white">{match.awayTeam}</p>
                            </div>
                          </div>
                        )}

                        {match.keyStat && (
                          <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
                            <span className="truncate text-slate-300 font-medium">
                              {match.keyStat}
                            </span>
                            <span className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0 ml-2">
                              <MapPin className="h-3 w-3" />
                              {match.venue}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  {/* League Switcher */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {Object.keys(standings).map((league) => (
                      <button
                        key={league}
                        onClick={() => setSelectedLeague(league)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                          selectedLeague === league
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {league}
                      </button>
                    ))}
                  </div>

                  {/* Standings Table */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <tr>
                          <th className="p-3">Pos</th>
                          <th className="p-3">Team / Athlete</th>
                          <th className="p-3 text-center">P</th>
                          <th className="p-3 text-center">W</th>
                          <th className="p-3 text-center">L</th>
                          <th className="p-3 text-right">Pts / %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-slate-200">
                        {(standings[selectedLeague] || []).map((row) => (
                          <tr key={row.team} className="hover:bg-slate-800/50 transition">
                            <td className="p-3 font-bold text-rose-400">#{row.position}</td>
                            <td className="p-3 font-semibold text-white">{row.team}</td>
                            <td className="p-3 text-center text-slate-400">{row.played}</td>
                            <td className="p-3 text-center text-emerald-400">{row.won}</td>
                            <td className="p-3 text-center text-rose-400">{row.lost}</td>
                            <td className="p-3 text-right font-bold text-white">
                              {row.points !== undefined ? `${row.points} pts` : row.winPct}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer Notice */}
            <div className="border-t border-slate-800 bg-slate-900/80 p-3 text-center text-[11px] text-slate-400">
              <span className="font-semibold text-slate-300">Data Source:</span> Official International Sports Feeds & Leagues. Updates every 60 seconds.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
