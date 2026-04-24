export interface Submission {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
  };
  contest: string;
  problem: {
    _id: string;
    letter: string;
    title: string;
    points: number;
    difficulty: string;
  };
  code: string;
  language: 'cpp' | 'python' | 'java' | 'javascript';
  status: 'pending' | 'accepted' | 'wrong_answer';
  points: number;
  submittedAt: string;
  processedAt: string | null;
  isAutoSubmitted: boolean;
}

export interface SubmitCodeData {
  contestId: string;
  problemId: string;
  code: string;
  language: 'cpp' | 'python' | 'java' | 'javascript';
}

export interface LeaderboardEntry {
  rank: number;
  user: {
    id: string;
    username: string;
    displayName: string;
    rating: number;
  };
  totalScore: number;
  problemsSolved: number;
  penaltyTime: number;
  isFlagged: boolean;
  status: string;
  problems: {
    [letter: string]: {
      status: 'solved' | 'unsolved';
      points: number;
      solvedAt?: string;
    };
  };
}

export interface LeaderboardData {
  contest: {
    id: string;
    title: string;
    status: string;
    problems: { letter: string; title: string; points: number }[];
  };
  leaderboard: LeaderboardEntry[];
  totalParticipants: number;
}