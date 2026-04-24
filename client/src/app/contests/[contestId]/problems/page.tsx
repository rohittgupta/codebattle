'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useContest } from '@/hooks/useContest';
import { useContestStore } from '@/stores/contestStore';
import { FullscreenManager } from '@/components/proctoring/FullscreenManager';
import { ProblemList } from '@/components/contest/ProblemList';
import { ContestTimer } from '@/components/contest/ContestTimer';
import { Card } from '@/components/ui/Card';
import { submissionAPI } from '@/lib/api';

export default function ProblemsPage() {
  const params = useParams();
  const contestId = params.contestId as string;
  const { user } = useAuth(true);
  const { fetchContest, fetchProblems } = useContest();
  const { currentContest, problems } = useContestStore();
  const [solvedProblems, setSolvedProblems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Connect socket to contest room
  useSocket(contestId);

  useEffect(() => {
    const load = async () => {
      try {
        await fetchContest(contestId);
        await fetchProblems(contestId);

        // Get my submissions to check which are solved
        const subRes: any = await submissionAPI.getMy(contestId);
        const solved = (subRes.data?.submissions || [])
          .filter((s: any) => s.status === 'accepted')
          .map((s: any) => s.problem._id || s.problem);
        setSolvedProblems(solved);
      } catch {}
      setLoading(false);
    };
    load();
  }, [contestId]);

  if (loading) {
    return <div className="text-center py-20 text-slate-500">Loading contest...</div>;
  }

  if (!currentContest) {
    return <div className="text-center py-20 text-slate-500">Contest not found</div>;
  }

  const isLive = currentContest.status === 'live';

  return (
    <FullscreenManager contestId={contestId} enabled={isLive && !!currentContest.settings?.fullscreenRequired}>
      <div className="max-w-5xl mx-auto px-4 py-6 animate-fade-in">
        {/* Contest Header */}
        <Card className="mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">{currentContest.title}</h1>
              <p className="text-sm text-slate-400 mt-1">
                {problems.length} Problems • {currentContest.visibility} • {currentContest.participantCount} participants
              </p>
            </div>
            {currentContest.endTime && (
              <ContestTimer endTime={currentContest.endTime} />
            )}
          </div>
        </Card>

        {/* Problems */}
        <ProblemList
          problems={problems}
          contestId={contestId}
          solvedProblems={solvedProblems}
        />
      </div>
    </FullscreenManager>
  );
}