'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useSocket } from '@/hooks/useSocket';
import { useContestStore } from '@/stores/contestStore';
import { useAuthStore } from '@/stores/authStore';
import { LiveLeaderboard } from '@/components/leaderboard/LiveLeaderboard';
import { ContestTimer } from '@/components/contest/ContestTimer';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { leaderboardAPI, contestAPI } from '@/lib/api';
import { Contest } from '@/types/contest';
import { LeaderboardEntry } from '@/types/submission';

export default function LeaderboardPage() {
  const params = useParams();
  const contestId = params.contestId as string;
  const { user } = useAuthStore();
  const { leaderboard: socketLeaderboard } = useContestStore();

  const [contest, setContest] = useState<Contest | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [problemLetters, setProblemLetters] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Connect socket for live updates
  useSocket(contestId);

  // Fetch initial data
  useEffect(() => {
    const load = async () => {
      try {
        const [contestRes, lbRes]: any[] = await Promise.all([
          contestAPI.getById(contestId),
          leaderboardAPI.get(contestId),
        ]);

        setContest(contestRes.data.contest);

        const lbData = lbRes.data;
        setLeaderboard(lbData.leaderboard || []);
        setProblemLetters(
          (lbData.contest?.problems || []).map((p: any) => p.letter)
        );
      } catch {}
      setLoading(false);
    };
    load();
  }, [contestId]);

  // Update leaderboard from socket
  useEffect(() => {
    if (socketLeaderboard.length > 0) {
      setLeaderboard(socketLeaderboard);
    }
  }, [socketLeaderboard]);

  if (loading) {
    return <div className="text-center py-20 text-slate-500">Loading leaderboard...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in">
      {/* Header */}
      <Card className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">{contest?.title || 'Contest'}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {leaderboard.length} participants
            </p>
          </div>
          <div className="flex items-center gap-4">
            {contest?.status === 'live' && (
              <Badge variant="danger" pulse>LIVE</Badge>
            )}
            {contest?.endTime && contest.status === 'live' && (
              <ContestTimer endTime={contest.endTime} size="sm" />
            )}
          </div>
        </div>
      </Card>

      {/* Leaderboard */}
      <LiveLeaderboard
        leaderboard={leaderboard}
        problemLetters={problemLetters}
        currentUserId={user?.id}
      />
    </div>
  );
}