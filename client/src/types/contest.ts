export interface ContestSettings {
  fullscreenRequired: boolean;
  tabSwitchWarnings: number;
  warningTimeout: number;
  autoSubmitOnViolation: boolean;
}

export interface Contest {
  _id: string;
  title: string;
  slug: string;
  description: string;
  creator: {
    _id: string;
    username: string;
    displayName: string;
  };
  visibility: 'public' | 'private';
  inviteCode?: string;
  shareLink: string;
  startTime: string;
  endTime: string;
  duration: number;
  problems: string[];
  registeredUsers: string[];
  status: 'draft' | 'upcoming' | 'live' | 'ended';
  settings: ContestSettings;
  participantCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContestData {
  title: string;
  description: string;
  startTime: string;
  duration: number;
  visibility: 'public' | 'private';
  settings?: Partial<ContestSettings>;
}

export interface ContestListResponse {
  contests: Contest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface Registration {
  _id: string;
  user: string;
  contest: string;
  registeredAt: string;
  warnings: number;
  isFlagged: boolean;
  flagReason: string | null;
  isAutoSubmitted: boolean;
  status: 'registered' | 'participating' | 'finished' | 'disqualified';
  totalScore: number;
  problemsSolved: number;
  penaltyTime: number;
  solvedProblems: {
    problem: string;
    solvedAt: string;
    points: number;
  }[];
}