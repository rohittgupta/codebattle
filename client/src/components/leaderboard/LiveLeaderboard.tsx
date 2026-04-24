'use client';
import React from 'react';
import { LeaderboardEntry } from '@/types/submission';
import { Badge } from '@/components/ui/Badge';

interface LiveLeaderboardProps {
  leaderboard: LeaderboardEntry[];
  problemLetters: string[];
  currentUserId?: string;
}

export const LiveLeaderboard: React.FC<LiveLeaderboardProps> = ({
  leaderboard,
  problemLetters,
  currentUserId,
}) => {
  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'text-yellow-400 font-extrabold text-lg';
    if (rank === 2) return 'text-slate-300 font-extrabold text-lg';
    if (rank === 3) return 'text-amber-600 font-extrabold text-lg';
    return 'text-slate-400 font-semibold';
  };

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}`;
  };

  const avatarColors = [
    'from-red-500 to-pink-500',
    'from-blue-500 to-cyan-500',
    'from-green-500 to-emerald-500',
    'from-purple-500 to-violet-500',
    'from-yellow-500 to-orange-500',
    'from-teal-500 to-cyan-500',
  ];

  return (
    <div className="bg-slate-800/80 rounded-2xl border border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
        <h3 className="text-lg font-bold text-white">🏆 Live Leaderboard</h3>
        <Badge variant="danger" pulse>
          LIVE
        </Badge>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-center w-16">Rank</th>
              <th className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-left">User</th>
              <th className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-center w-20">Score</th>
              {problemLetters.map((letter) => (
                <th key={letter} className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-center w-16">
                  {letter}
                </th>
              ))}
              <th className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-center w-20">Penalty</th>
              <th className="px-4 py-3 text-xs text-slate-400 uppercase tracking-wider text-center w-16">Flag</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry, idx) => {
              const isCurrentUser = entry.user.id === currentUserId;
              const colorIdx = idx % avatarColors.length;

              return (
                <tr
                  key={entry.user.id}
                  className={`border-b border-slate-700/50 transition-colors ${
                    isCurrentUser ? 'bg-red-500/10' : 'hover:bg-slate-700/30'
                  } ${entry.isFlagged ? 'opacity-60' : ''}`}
                >
                  {/* Rank */}
                  <td className="px-4 py-3 text-center">
                    <span className={getRankStyle(entry.rank)}>
                      {getRankEmoji(entry.rank)}
                    </span>
                  </td>

                  {/* User */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${avatarColors[colorIdx]} flex items-center justify-center text-xs font-bold text-white`}>
                        {entry.user.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {entry.user.displayName}
                          {isCurrentUser && <span className="text-red-400 text-xs ml-2">(You)</span>}
                        </div>
                        <div className="text-xs text-slate-500">@{entry.user.username}</div>
                      </div>
                    </div>
                  </td>

                  {/* Score */}
                  <td className="px-4 py-3 text-center">
                    <span className="text-emerald-400 font-extrabold text-base">
                      {entry.totalScore}
                    </span>
                  </td>

                  {/* Problem Cells */}
                  {problemLetters.map((letter) => {
                    const prob = entry.problems[letter];
                    return (
                      <td key={letter} className="px-4 py-3 text-center">
                        {prob?.status === 'solved' ? (
                          <span className="text-emerald-400 font-bold text-sm">
                            +{prob.points}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    );
                  })}

                  {/* Penalty */}
                  <td className="px-4 py-3 text-center text-sm text-slate-400">
                    {entry.penaltyTime}m
                  </td>

                  {/* Flag */}
                  <td className="px-4 py-3 text-center">
                    {entry.isFlagged ? (
                      <span className="text-red-500 font-bold" title="Flagged">🚩</span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              );
            })}

            {leaderboard.length === 0 && (
              <tr>
                <td colSpan={problemLetters.length + 5} className="px-6 py-12 text-center text-slate-500">
                  No participants yet. Be the first to solve a problem!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};