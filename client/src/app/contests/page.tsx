'use client';
import React, { useEffect, useState } from 'react';
import { contestAPI } from '@/lib/api';
import { Contest } from '@/types/contest';
import { ContestCard } from '@/components/contest/ContestCard';
import { Button } from '@/components/ui/Button';

export default function ContestsPage() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const params: any = { limit: 20 };
        if (filter) params.status = filter;
        const res: any = await contestAPI.getAll(params);
        setContests(res.data?.contests || []);
      } catch {}
      setLoading(false);
    };
    fetch();
  }, [filter]);

  const filters = [
    { value: '', label: 'All' },
    { value: 'live', label: '🔴 Live' },
    { value: 'upcoming', label: '🟢 Upcoming' },
    { value: 'ended', label: '⚪ Ended' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
      <h1 className="text-3xl font-bold mb-6">Browse Contests</h1>

      <div className="flex gap-2 mb-8">
        {filters.map((f) => (
          <Button
            key={f.value}
            variant={filter === f.value ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading contests...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contests.map((c) => (
            <ContestCard key={c._id} contest={c} />
          ))}
          {contests.length === 0 && (
            <div className="col-span-full text-center py-16 text-slate-500">
              No contests found for this filter.
            </div>
          )}
        </div>
      )}
    </div>
  );
}