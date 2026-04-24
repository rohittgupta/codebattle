'use client';
import React from 'react';
import Link from 'next/link';
import { Contest } from '@/types/contest';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';

interface ContestCardProps {
  contest: Contest;
}

export const ContestCard: React.FC<ContestCardProps> = ({ contest }) => {
  const statusMap = {
    live: { label: '● LIVE', variant: 'danger' as const, pulse: true },
    upcoming: { label: 'Upcoming', variant: 'success' as const, pulse: false },
    ended: { label: 'Ended', variant: 'default' as const, pulse: false },
    draft: { label: 'Draft', variant: 'warning' as const, pulse: false },
  };

  const status = statusMap[contest.status] || statusMap.draft;

  return (
    <Card hover>
      <div className="flex justify-between items-start mb-3">
        <Badge variant={contest.visibility === 'public' ? 'success' : 'warning'}>
          {contest.visibility === 'public' ? '🌐 Public' : '🔒 Private'}
        </Badge>
        <Badge variant={status.variant} pulse={status.pulse}>
          {status.label}
        </Badge>
      </div>

      <h3 className="text-lg font-bold text-white mb-2">{contest.title}</h3>

      <div className="flex gap-4 text-xs text-slate-400 mb-4">
        <span>🕐 {formatDate(contest.startTime)}</span>
        <span>📝 {contest.problems?.length || 0} problems</span>
        <span>⏱ {contest.duration}min</span>
      </div>

      <div className="flex justify-between items-center pt-4 border-t border-slate-700">
        <span className="text-xs text-slate-400">👥 {contest.participantCount} participants</span>
        <Link href={`/contests/${contest._id}`}>
          <Button size="sm">
            {contest.status === 'ended' ? 'Results →' : 'View →'}
          </Button>
        </Link>
      </div>
    </Card>
  );
};