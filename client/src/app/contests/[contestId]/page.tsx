'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { contestAPI, problemAPI } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { Contest } from '@/types/contest';
import { Problem, CreateProblemData } from '@/types/problem';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { formatDate, copyToClipboard, getShareUrl } from '@/lib/utils';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ContestDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const contestId = params.contestId as string;
  const { user, isAuthenticated } = useAuthStore();

  const [contest, setContest] = useState<Contest | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [showAddProblem, setShowAddProblem] = useState(false);
  const [problemForm, setProblemForm] = useState<CreateProblemData>({
    title: '',
    description: '',
    constraints: '',
    sampleInputs: [{ input: '', output: '', explanation: '' }],
    points: 250,
    difficulty: 'easy',
  });

  const disqualified = searchParams.get('disqualified') === 'true';

  useEffect(() => {
    const fetch = async () => {
      try {
        const res: any = await contestAPI.getById(contestId);
        const c = res.data.contest;
        setContest(c);
        setIsCreator(user?.id === c.creator?._id);
        setIsRegistered(c.registeredUsers?.includes(user?.id));

        if (user && (c.registeredUsers?.includes(user.id) || user.id === c.creator?._id)) {
          try {
            const probRes: any = await problemAPI.getAll(contestId);
            setProblems(probRes.data?.problems || []);
          } catch {}
        }
      } catch (err: any) {
        toast.error(err.message || 'Contest not found');
      }
      setLoading(false);
    };
    fetch();
  }, [contestId, user]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    try {
      setRegistering(true);
      await contestAPI.register(contestId);
      setIsRegistered(true);
      toast.success('Registered successfully!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRegistering(false);
    }
  };

  const handleJoinPrivate = async () => {
    if (!inviteCode.trim()) {
      toast.error('Enter invite code');
      return;
    }
    try {
      setRegistering(true);
      await contestAPI.joinPrivate(inviteCode.trim());
      setIsRegistered(true);
      toast.success('Joined successfully!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRegistering(false);
    }
  };

  const handleAddProblem = async () => {
    try {
      await problemAPI.create(contestId, problemForm);
      toast.success('Problem added!');
      setShowAddProblem(false);
      setProblemForm({
        title: '',
        description: '',
        constraints: '',
        sampleInputs: [{ input: '', output: '', explanation: '' }],
        points: 250,
        difficulty: 'easy',
      });
      const probRes: any = await problemAPI.getAll(contestId);
      setProblems(probRes.data?.problems || []);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCopyLink = async () => {
    const url = getShareUrl(contest?.slug || contestId);
    const success = await copyToClipboard(url);
    if (success) toast.success('Link copied!');
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500">Loading...</div>;
  }

  if (!contest) {
    return <div className="text-center py-20 text-slate-500">Contest not found</div>;
  }

  if (disqualified) {
    return (
      <div className="max-w-md mx-auto mt-20 text-center animate-fade-in">
        <Card className="p-8">
          <div className="text-6xl mb-6">🚩</div>
          <h2 className="text-2xl font-bold text-red-400 mb-4">Disqualified</h2>
          <p className="text-slate-400 mb-6">
            You have been disqualified due to proctoring violations. All your solutions have been auto-submitted.
          </p>
          <Link href={`/contests/${contestId}/leaderboard`}>
            <Button variant="secondary">View Leaderboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const statusMap: any = {
    live: { label: '● LIVE', variant: 'danger' },
    upcoming: { label: 'Upcoming', variant: 'success' },
    ended: { label: 'Ended', variant: 'default' },
    draft: { label: 'Draft', variant: 'warning' },
  };
  const st = statusMap[contest.status] || statusMap.upcoming;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
      {/* Contest Header */}
      <Card className="mb-6">
        <div className="flex justify-between items-start mb-4">
          <Badge variant={contest.visibility === 'public' ? 'success' : 'warning'}>
            {contest.visibility === 'public' ? '🌐 Public' : '🔒 Private'}
          </Badge>
          <Badge variant={st.variant} pulse={contest.status === 'live'}>
            {st.label}
          </Badge>
        </div>

        <h1 className="text-3xl font-bold mb-2">{contest.title}</h1>
        <p className="text-slate-400 mb-6">{contest.description}</p>

        {/* Contest Info Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900 rounded-xl p-4 mb-6">
          <div>
            <div className="text-xs text-slate-500">Start</div>
            <div className="text-sm font-semibold">{formatDate(contest.startTime)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Duration</div>
            <div className="text-sm font-semibold">{contest.duration} min</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Problems</div>
            <div className="text-sm font-semibold">{problems.length}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Participants</div>
            <div className="text-sm font-semibold">{contest.participantCount}</div>
          </div>
        </div>

        {/* Proctoring Notice */}
        {contest.settings?.fullscreenRequired && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
            <p className="text-red-400 text-sm font-semibold mb-2">⚠️ Proctored Environment</p>
            <ul className="text-red-300 text-xs space-y-1">
              <li>• Contest runs in fullscreen mode</li>
              <li>• Tab switching triggers a warning (10s to return)</li>
              <li>• Second violation = auto-submit & disqualification</li>
            </ul>
          </div>
        )}

        {/* Share Link */}
        <div className="flex items-center gap-3 bg-slate-900 rounded-xl p-4 mb-6">
          <span className="text-emerald-400 font-mono text-sm flex-1 truncate">
            {getShareUrl(contest.slug || contestId)}
          </span>
          <Button variant="secondary" size="sm" onClick={handleCopyLink}>
            📋 Copy
          </Button>
        </div>

        {/* Invite Code for Private (Creator only) */}
        {isCreator && contest.visibility === 'private' && contest.inviteCode && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
            <p className="text-yellow-400 text-sm font-semibold mb-1">🔑 Invite Code</p>
            <p className="text-yellow-300 font-mono text-lg font-bold">{contest.inviteCode}</p>
            <p className="text-yellow-400/60 text-xs mt-1">Share this code with participants</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          {/* Registration */}
          {!isCreator && !isRegistered && contest.status !== 'ended' && (
            <>
              {contest.visibility === 'public' ? (
                <Button onClick={handleRegister} isLoading={registering}>
                  ✅ Register for Contest
                </Button>
              ) : (
                <div className="flex gap-2 items-end">
                  <Input
                    placeholder="Enter invite code"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="w-48"
                  />
                  <Button onClick={handleJoinPrivate} isLoading={registering}>
                    Join
                  </Button>
                </div>
              )}
            </>
          )}

          {isRegistered && (
            <Badge variant="success">✓ Registered</Badge>
          )}

          {/* Enter Contest */}
          {(isRegistered || isCreator) && contest.status === 'live' && (
            <Link href={`/contests/${contestId}/problems`}>
              <Button variant="success">🚀 Enter Contest</Button>
            </Link>
          )}

          {/* Leaderboard */}
          <Link href={`/contests/${contestId}/leaderboard`}>
            <Button variant="ghost">🏆 Leaderboard</Button>
          </Link>

          {/* Admin Panel (Creator only) */}
          {isCreator && (
            <Link href={`/contests/${contestId}/admin`}>
              <Button variant="ghost">🔧 Admin Panel</Button>
            </Link>
          )}
        </div>
      </Card>

      {/* Problems Section (Creator can add/view) */}
      {(isCreator || (isRegistered && contest.status !== 'upcoming')) && (
        <Card>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">📝 Problems</h2>
            {isCreator && contest.status === 'upcoming' && (
              <Button size="sm" onClick={() => setShowAddProblem(!showAddProblem)}>
                {showAddProblem ? 'Cancel' : '+ Add Problem'}
              </Button>
            )}
          </div>

          {/* Add Problem Form */}
          {showAddProblem && (
            <div className="bg-slate-900 rounded-xl p-6 mb-6 space-y-4">
              <Input
                label="Problem Title"
                value={problemForm.title}
                onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })}
                placeholder="e.g., Two Sum"
              />
              <Textarea
                label="Description"
                value={problemForm.description}
                onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })}
                placeholder="Problem statement..."
              />
              <Textarea
                label="Constraints"
                value={problemForm.constraints}
                onChange={(e) => setProblemForm({ ...problemForm, constraints: e.target.value })}
                placeholder="1 ≤ n ≤ 1000..."
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Points"
                  type="number"
                  value={String(problemForm.points)}
                  onChange={(e) => setProblemForm({ ...problemForm, points: Number(e.target.value) })}
                />
                <Select
                  label="Difficulty"
                  value={problemForm.difficulty}
                  onChange={(e) => setProblemForm({ ...problemForm, difficulty: e.target.value as any })}
                  options={[
                    { value: 'easy', label: 'Easy' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'hard', label: 'Hard' },
                  ]}
                />
              </div>

              {/* Sample I/O */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Sample Input
                </label>
                <Textarea
                  value={problemForm.sampleInputs[0]?.input || ''}
                  onChange={(e) =>
                    setProblemForm({
                      ...problemForm,
                      sampleInputs: [{ ...problemForm.sampleInputs[0], input: e.target.value }],
                    })
                  }
                  placeholder="Sample input..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Sample Output
                </label>
                <Textarea
                  value={problemForm.sampleInputs[0]?.output || ''}
                  onChange={(e) =>
                    setProblemForm({
                      ...problemForm,
                      sampleInputs: [{ ...problemForm.sampleInputs[0], output: e.target.value }],
                    })
                  }
                  placeholder="Expected output..."
                />
              </div>

              <Button onClick={handleAddProblem} className="w-full">
                ✅ Add Problem
              </Button>
            </div>
          )}

          {/* Problem List */}
          {problems.length > 0 ? (
            <div className="space-y-3">
              {problems.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-4 bg-slate-900 rounded-xl p-4 hover:bg-slate-800/80 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-extrabold text-red-500 text-lg">
                    {p.letter}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-white">{p.title}</div>
                    <div className="text-xs text-slate-500">
                      {p.points} pts • {p.difficulty}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{p.solvedBy} solved</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-6">
              {isCreator ? 'No problems added yet. Add some above!' : 'Problems will appear when the contest starts.'}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}