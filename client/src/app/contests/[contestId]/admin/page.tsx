'use client';
import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useSocketStore } from '@/stores/socketStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { LiveMonitor } from '@/components/admin/LiveMonitor';
import { UserActivityList } from '@/components/admin/UserActivityList';
import { ActivityLog } from '@/components/admin/ActivityLog';
import { ContestTimer } from '@/components/contest/ContestTimer';
import { adminAPI, contestAPI } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import toast from 'react-hot-toast';

interface ActivityItem {
  type: string;
  userId?: string;
  username?: string;
  message: string;
  timestamp: string;
  metadata?: any;
}

export default function AdminPage() {
  const params = useParams();
  const contestId = params.contestId as string;
  const { user } = useAuth(true);
  const { onlineCount } = useSocketStore();

  const [contest, setContest] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [flagReason, setFlagReason] = useState('');
  const [loading, setLoading] = useState(true);

  // Connect socket
  useSocket(contestId);

  // Fetch initial data
  useEffect(() => {
    const load = async () => {
      try {
        const [contestRes, usersRes, activityRes, statsRes]: any[] = await Promise.all([
          contestAPI.getById(contestId),
          adminAPI.getUsers(contestId),
          adminAPI.getActivity(contestId),
          adminAPI.getStats(contestId),
        ]);

        setContest(contestRes.data.contest);
        setUsers(usersRes.data.users || []);
        setActivities(
          (activityRes.data.logs || []).map((l: any) => ({
            type: l.type,
            userId: l.user?._id,
            username: l.user?.username,
            message: l.message,
            timestamp: l.timestamp,
            metadata: l.metadata,
          }))
        );
        setStats(statsRes.data);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load admin data');
      }
      setLoading(false);
    };
    load();
  }, [contestId]);

  // Listen for live admin events
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleActivity = (data: ActivityItem) => {
      setActivities((prev) => [data, ...prev].slice(0, 200));
    };

    const handleUserStatus = (data: any) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.user._id === data.userId
            ? { ...u, warnings: data.warnings, isFlagged: data.isFlagged, status: data.status }
            : u
        )
      );
    };

    const handleLiveCount = (data: any) => {
      setOnlineUsers(data.onlineUsers || []);
    };

    socket.on('admin_activity', handleActivity);
    socket.on('admin_user_status', handleUserStatus);
    socket.on('admin_live_count', handleLiveCount);

    return () => {
      socket.off('admin_activity', handleActivity);
      socket.off('admin_user_status', handleUserStatus);
      socket.off('admin_live_count', handleLiveCount);
    };
  }, []);

  // Handle flag user
  const handleFlagUser = async () => {
    if (!selectedUserId) {
      toast.error('Select a user first');
      return;
    }
    if (!flagReason.trim()) {
      toast.error('Enter a reason for flagging');
      return;
    }

    try {
      await adminAPI.flagUser(contestId, selectedUserId, flagReason);
      toast.success('User flagged successfully');
      setFlagReason('');

      // Refresh users
      const usersRes: any = await adminAPI.getUsers(contestId);
      setUsers(usersRes.data.users || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to flag user');
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500">Loading admin panel...</div>;
  }

  const participantStats = {
    total: users.length,
    online: onlineUsers.length || onlineCount,
    participating: users.filter((u) => u.status === 'participating').length,
    flagged: users.filter((u) => u.isFlagged).length,
    disqualified: users.filter((u) => u.status === 'disqualified').length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
      {/* Header */}
      <Card className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">🔧 Admin Panel</h1>
            <p className="text-slate-400 text-sm mt-1">{contest?.title}</p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant={contest?.status === 'live' ? 'danger' : 'default'} pulse={contest?.status === 'live'}>
              {contest?.status?.toUpperCase()}
            </Badge>
            {contest?.endTime && contest.status === 'live' && (
              <ContestTimer endTime={contest.endTime} size="sm" />
            )}
          </div>
        </div>
      </Card>

      {/* Live Stats */}
      <LiveMonitor stats={participantStats} />

      {/* Main Content — 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: User List + Flag Controls */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <UserActivityList
              users={users}
              onlineUsers={onlineUsers}
              onSelectUser={setSelectedUserId}
              selectedUserId={selectedUserId}
            />
          </Card>

          {/* Flag Controls */}
          {selectedUserId && (
            <Card>
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                🚩 Flag Selected User
              </h3>
              <div className="space-y-3">
                <Input
                  placeholder="Reason for flagging..."
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                />
                <Button variant="danger" className="w-full" onClick={handleFlagUser}>
                  🚩 Flag & Disqualify
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right: Activity Log */}
        <div className="lg:col-span-2">
          <Card>
            <ActivityLog activities={activities} />
          </Card>
        </div>
      </div>
    </div>
  );
}