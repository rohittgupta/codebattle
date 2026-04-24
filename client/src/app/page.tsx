'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ContestCard } from '@/components/contest/ContestCard';
import { Button } from '@/components/ui/Button';
import { contestAPI } from '@/lib/api';
import { Contest } from '@/types/contest';

export default function HomePage() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContests = async () => {
      try {
        const res: any = await contestAPI.getAll({ limit: 6 });
        setContests(res.data?.contests || []);
      } catch {
        // Silent fail on home page
      } finally {
        setLoading(false);
      }
    };
    fetchContests();
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-red-950" />
        <div className="relative max-w-7xl mx-auto px-4 py-24 text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6">
            Host & Compete in<br />
            <span className="text-red-500">Coding Contests</span>
          </h1>
          <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
            Create contests, invite friends, compete live — all with real-time proctoring and leaderboards.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/contests/create">
              <Button size="lg">Create a Contest</Button>
            </Link>
            <Link href="/contests">
              <Button variant="ghost" size="lg">Browse Contests</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Users', value: '2,481', icon: '👥' },
            { label: 'Contests', value: '347', icon: '🏆' },
            { label: 'Submissions', value: '12,890', icon: '📝' },
            { label: 'Live Now', value: '89', icon: '🔴' },
          ].map((stat) => (
            <div key={stat.label} className="bg-slate-800/80 backdrop-blur rounded-2xl border border-slate-700 p-6 text-center">
              <div className="text-3xl font-extrabold text-red-500">{stat.value}</div>
              <div className="text-sm text-slate-400 mt-1">{stat.icon} {stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Contests List */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-1 h-8 bg-red-500 rounded" />
          <h2 className="text-2xl font-bold">Upcoming & Live Contests</h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-800 rounded-2xl border border-slate-700 p-6 animate-pulse">
                <div className="h-4 bg-slate-700 rounded w-1/3 mb-4" />
                <div className="h-6 bg-slate-700 rounded w-2/3 mb-4" />
                <div className="h-4 bg-slate-700 rounded w-full mb-6" />
                <div className="h-10 bg-slate-700 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contests.map((contest) => (
              <ContestCard key={contest._id} contest={contest} />
            ))}
            {contests.length === 0 && (
              <div className="col-span-full text-center py-16 text-slate-500">
                <p className="text-lg mb-4">No contests yet. Be the first to create one!</p>
                <Link href="/contests/create">
                  <Button>Create Contest</Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}