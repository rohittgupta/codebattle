'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { contestAPI } from '@/lib/api';
import { ContestCard } from '@/components/contest/ContestCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function DashboardPage() {
  const { user, isLoading } = useAuth(true);
  const [myContests, setMyContests] = useState<any>({ created: [], participating: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyContests = async () => {
      try {
        const res: any = await contestAPI.getMyContests();
        setMyContests(res.data || { created: [], participating: [] });
      } catch {}
      setLoading(false);
    };
    if (user) fetchMyContests();
  }, [user]);

  if (isLoading || loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">Loading...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {user?.displayName}! 👋</h1>
          <p className="text-slate-400 mt-1">Rating: ★ {user?.rating}</p>
        </div>
        <Link href="/contests/create">
          <Button>+ Create Contest</Button>
        </Link>
      </div>

      {/* Created Contests */}
      <section className="mb-12">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <div className="w-1 h-6 bg-red-500 rounded" /> My Created Contests
        </h2>
        {myContests.created.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myContests.created.map((c: any) => (
              <ContestCard key={c._id} contest={c} />
            ))}
          </div>
        ) : (
          <Card className="text-center py-8 text-slate-500">
            <p>No contests created yet.</p>
            <Link href="/contests/create"><Button size="sm" className="mt-4">Create One</Button></Link>
          </Card>
        )}
      </section>

      {/* Participating Contests */}
      <section>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <div className="w-1 h-6 bg-emerald-500 rounded" /> Contests I Joined
        </h2>
        {myContests.participating.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myContests.participating.map((c: any) => (
              <ContestCard key={c._id} contest={c} />
            ))}
          </div>
        ) : (
          <Card className="text-center py-8 text-slate-500">
            <p>Not participating in any contests yet.</p>
            <Link href="/contests"><Button size="sm" className="mt-4">Browse Contests</Button></Link>
          </Card>
        )}
      </section>
    </div>
  );
}