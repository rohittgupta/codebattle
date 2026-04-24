'use client';
import React from 'react';
import Link from 'next/link';
import { Problem } from '@/types/problem';
import { Badge } from '@/components/ui/Badge';
import { getDifficultyColor } from '@/lib/utils';

interface ProblemListProps {
  problems: Problem[];
  contestId: string;
  solvedProblems?: string[];
}

export const ProblemList: React.FC<ProblemListProps> = ({ problems, contestId, solvedProblems = [] }) => {
  return (
    <div className="bg-slate-800/80 rounded-2xl border border-slate-700 overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-700">
            <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">#</th>
            <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">Problem</th>
            <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">Difficulty</th>
            <th className="text-center px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">Points</th>
            <th className="text-center px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">Solved</th>
            <th className="text-center px-6 py-4 text-xs text-slate-400 uppercase tracking-wider">Status</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((problem) => {
            const isSolved = solvedProblems.includes(problem._id);
            return (
              <tr
                key={problem._id}
                className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors cursor-pointer"
              >
                <td className="px-6 py-4">
                  <span className="text-xl font-extrabold text-red-500">{problem.letter}</span>
                </td>
                <td className="px-6 py-4">
                  <Link
                    href={`/contests/${contestId}/problems/${problem._id}`}
                    className="text-white font-semibold hover:text-red-400 transition-colors"
                  >
                    {problem.title}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-md text-xs font-semibold border ${getDifficultyColor(problem.difficulty)}`}>
                    {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 text-center text-sm font-semibold text-white">
                  {problem.points}
                </td>
                <td className="px-6 py-4 text-center text-sm text-slate-400">
                  {problem.solvedBy}
                </td>
                <td className="px-6 py-4 text-center">
                  {isSolved ? (
                    <span className="text-emerald-400 font-bold text-sm">✓ Solved</span>
                  ) : (
                    <span className="text-slate-500 text-sm">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};