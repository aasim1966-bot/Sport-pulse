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

  const renderMatchCard = (match: LiveMatch, isCompact = false) => (
    <div
      key={match.id}
      id={`score-chip-${match.id}`}
      className={`flex shrink-0 items-center gap-2 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-slate-700 px-3 py-1.5 transition text-xs shadow-sm ${
        isCompact ? 'min-w-[240px]' : ''
      }`}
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
        <span className="text-[9px] text-slate-400 font-medium mt-0.5 whitespace-nowrap">
          {match.statusDetail}
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Homepage Continuous Moving Score Bar */}
      <div className="w-full bg-slate-900/95 border-b border-slate-800 py-2 px-3 sm:px-4 overflow-hidden relative shadow-inner">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          {/* Live Badge (Static anchor) */}
          <div className="flex shrink-0 items-center gap-1.5 bg-slate-900 border-r border-slate-700/80 pr-3 z-10">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-400">
              Live Scores
            </span>
          </div>

          {/* Continuous Moving Ticker Track (Loops seamlessly) */}
          <div className="flex-1 overflow-hidden relative group">
            <div className="animate-ticker flex items-center gap-3">
              {/* First copy */}
              {matches.map((match) => renderMatchCard(match, true))}
              {/* Duplicate copy for infinite loop */}
              {matches.map((match) => renderMatchCard({ ...match, id: `${match.id}-dup` }, true))}
            </div>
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
                    Sports Pulse Match Centre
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
                    ? 'border-rose-500 text-rose-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Fixtures &amp; Scores
              </button>
              <button
                onClick={() => setActiveTab('standings')}
                className={`border-b-2 px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'standings'
                    ? 'border-rose-500 text-rose-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                League Standings
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeTab === 'matches' ? (
                <>
                  {/* Sports Filter Chips */}
                  <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {sportsFilter.map((sport) => (
                      <button
                        key={sport}
                        onClick={() => setSelectedSport(sport)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition ${
                          selectedSport === sport
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {sport}
                      </button>
                    ))}
                  </div>

                  {/* Matches List */}
                  <div className="space-y-3">
                    {filteredMatches.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-sm">
                        No live fixtures scheduled for this category today.
                      </div>
                    ) : (
                      filteredMatches.map((match) => (
                        <div
                          key={match.id}
                          className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 transition hover:border-slate-700"
                        >
                          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2.5 text-xs text-slate-400">
                            <span className="font-semibold text-rose-400">
                              {match.tournament}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 font-bold uppercase tracking-wider ${
                                match.status === 'LIVE'
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : match.status === 'FINISHED'
                                  ? 'bg-slate-800 text-slate-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {match.statusDetail || match.timeOrDate}
                            </span>
                          </div>

                          {match.leaderboard ? (
                            <div className="pt-3 space-y-2">
                              <p className="text-xs font-bold text-slate-300">
                                Race Classification (Top Finishers)
                              </p>
                              {match.leaderboard.map((item) => (
                                <div
                                  key={item.position}
                                  className="flex items-center justify-between text-xs py-1 px-2 rounded bg-slate-950/40 border border-slate-800/40"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-rose-400 w-4">
                                      #{item.position}
                                    </span>
                                    <span className="font-semibold text-slate-200">
                                      {item.name}
                                    </span>
                                    <span className="text-slate-500 text-[11px]">
                                      ({item.team})
                                    </span>
                                  </div>
                                  <span className="font-mono text-slate-400 font-medium">
                                    {item.gap}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 items-center py-4 text-center">
                              <div className="flex flex-col items-center">
                                <span className="text-sm font-bold text-slate-100">
                                  {match.homeTeam}
                                </span>
                              </div>

                              <div className="flex flex-col items-center">
                                <div className="text-2xl font-black tracking-tight text-white">
                                  {match.homeScore}
                                  <span className="mx-2 text-slate-600 font-light">-</span>
                                  {match.awayScore}
                                </div>
                                <span className="text-[11px] font-bold text-rose-400 mt-0.5">
                                  {match.timeOrDate}
                                </span>
                              </div>

                              <div className="flex flex-col items-center">
                                <span className="text-sm font-bold text-slate-100">
                                  {match.awayTeam}
                                </span>
                              </div>
                            </div>
                          )}

                          {match.keyStat && (
                            <div className="mt-2 rounded bg-slate-950/60 p-2 text-center text-xs text-slate-400 border border-slate-800/40 font-mono">
                              {match.keyStat}
                            </div>
                          )}

                          {match.venue && (
                            <div className="mt-2 flex items-center justify-center gap-1 text-[11px] text-slate-500">
                              <MapPin className="h-3 w-3" />
                              <span>{match.venue}</span>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                /* Standings Tab */
                <div className="space-y-4">
                  <div className="flex gap-2 border-b border-slate-800 pb-2">
                    {Object.keys(standings).map((league) => (
                      <button
                        key={league}
                        onClick={() => setSelectedLeague(league)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          selectedLeague === league
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {league}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 bg-slate-950/80 text-[11px] text-slate-400 font-bold uppercase">
                        <tr>
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">Team</th>
                          <th className="py-2.5 px-2 text-center">P</th>
                          <th className="py-2.5 px-2 text-center">W</th>
                          <th className="py-2.5 px-2 text-center">D</th>
                          <th className="py-2.5 px-2 text-center">L</th>
                          <th className="py-2.5 px-2 text-center">GD</th>
                          <th className="py-2.5 px-3 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-medium">
                        {(standings[selectedLeague] || []).map((row) => (
                          <tr
                            key={row.team}
                            className="hover:bg-slate-800/40 transition text-slate-300"
                          >
                            <td className="py-2.5 px-3 font-bold text-rose-400">
                              {row.position}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-white">
                              {row.team}
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-400">
                              {row.played}
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-400">{row.won}</td>
                            <td className="py-2.5 px-2 text-center text-slate-400">
                              {row.drawn}
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-400">{row.lost}</td>
                            <td className="py-2.5 px-2 text-center text-slate-400">
                              {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-rose-400 text-sm">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
