import { create } from 'zustand';
import { Contest } from '@/types/contest';
import { Problem } from '@/types/problem';
import { LeaderboardEntry } from '@/types/submission';

interface ContestState {
  currentContest: Contest | null;
  problems: Problem[];
  leaderboard: LeaderboardEntry[];
  isRegistered: boolean;
  timeRemaining: number;
  contestStatus: string;

  setContest: (contest: Contest | null) => void;
  setProblems: (problems: Problem[]) => void;
  setLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
  setIsRegistered: (value: boolean) => void;
  setTimeRemaining: (ms: number) => void;
  setContestStatus: (status: string) => void;
  reset: () => void;
}

export const useContestStore = create<ContestState>((set) => ({
  currentContest: null,
  problems: [],
  leaderboard: [],
  isRegistered: false,
  timeRemaining: 0,
  contestStatus: '',

  setContest: (contest) => set({ currentContest: contest }),
  setProblems: (problems) => set({ problems }),
  setLeaderboard: (leaderboard) => set({ leaderboard }),
  setIsRegistered: (value) => set({ isRegistered: value }),
  setTimeRemaining: (ms) => set({ timeRemaining: ms }),
  setContestStatus: (status) => set({ contestStatus: status }),
  reset: () =>
    set({
      currentContest: null,
      problems: [],
      leaderboard: [],
      isRegistered: false,
      timeRemaining: 0,
      contestStatus: '',
    }),
}));