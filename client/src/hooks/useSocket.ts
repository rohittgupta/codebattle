'use client';
import { useEffect, useCallback } from 'react';
import { getSocket, connectSocket, joinContest, leaveContest, sendHeartbeat } from '@/lib/socket';
import { useSocketStore } from '@/stores/socketStore';
import { useContestStore } from '@/stores/contestStore';
import { useAuthStore } from '@/stores/authStore';

export const useSocket = (contestId?: string) => {
  const { setConnected, setOnlineCount, setWarnings, setFlagged, setDisqualified } = useSocketStore();
  const { setLeaderboard, setTimeRemaining, setContestStatus } = useContestStore();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();

    // connectSocket returns null when no auth token exists yet
    if (!socket) return;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    // Contest events
    socket.on('joined_contest', (data) => {
      setOnlineCount(data.onlineCount);
      setTimeRemaining(data.timeRemaining);
      setContestStatus(data.status);
    });

    socket.on('participant_joined', (data) => {
      setOnlineCount(data.onlineCount);
    });

    socket.on('participant_left', (data) => {
      setOnlineCount(data.onlineCount);
    });

    socket.on('contest_started', (data) => {
      setContestStatus('live');
    });

    socket.on('contest_ended', (data) => {
      setContestStatus('ended');
    });

    socket.on('timer_sync', (data) => {
      setTimeRemaining(data.remainingMs);
      setContestStatus(data.status);
    });

    // Leaderboard
    socket.on('leaderboard_data', (data) => {
      setLeaderboard(data.leaderboard);
    });

    // Proctoring
    socket.on('warning_issued', (data) => {
      setWarnings(data.warningCount);
    });

    socket.on('user_flagged', () => {
      setFlagged(true);
      setDisqualified(true);
    });

    socket.on('user_auto_submitted', () => {
      setDisqualified(true);
    });

    socket.on('admin_live_count', (data) => {
      setOnlineCount(data.online);
    });

    // Join contest room if contestId provided
    if (contestId) {
      joinContest(contestId);
    }

    // Heartbeat every 30 seconds
    const heartbeatInterval = contestId
      ? setInterval(() => sendHeartbeat(contestId), 30000)
      : undefined;

    return () => {
      if (contestId) {
        leaveContest(contestId);
      }
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      socket.off('connect');
      socket.off('disconnect');
      socket.off('joined_contest');
      socket.off('participant_joined');
      socket.off('participant_left');
      socket.off('contest_started');
      socket.off('contest_ended');
      socket.off('timer_sync');
      socket.off('leaderboard_data');
      socket.off('warning_issued');
      socket.off('user_flagged');
      socket.off('user_auto_submitted');
      socket.off('admin_live_count');
    };
  }, [isAuthenticated, contestId]);

  return { socket: getSocket() };
};