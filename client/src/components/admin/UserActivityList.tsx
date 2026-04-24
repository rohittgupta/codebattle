'use client';
import React from 'react';
import { Badge } from '@/components/ui/Badge';

interface UserItem {
  user: {
    _id: string;
    username: string;
    displayName: string;
    rating: number;
  };
  status: string;
  warnings: number;
  isFlagged: boolean;
  totalScore: number;
  problemsSolved: number;
}

interface UserActivityListProps {
  users: UserItem[];
  onlineUsers: string[];
  onSelectUser: (userId: string) => void;
  selectedUserId?: string;
}

export const UserActivityList: React.FC<UserActivityListProps> = ({
  users,
  onlineUsers,
  onSelectUser,
  selectedUserId,
}) => {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
        👥 Participants ({users.length})
      </h3>

      <div className="space-y-1 max-h-[600px] overflow-y-auto pr-2">
        {users.map((u) => {
          const isOnline = onlineUsers.includes(u.user._id);
          const isSelected = u.user._id === selectedUserId;

          return (
            <div
              key={u.user._id}
              onClick={() => onSelectUser(u.user._id)}
              className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-slate-700 border border-red-500/50'
                  : u.isFlagged
                  ? 'bg-red-500/10 border border-red-500/30'
                  : 'hover:bg-slate-800 border border-transparent'
              }`}
            >
              {/* Online indicator */}
              <div
                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                  u.isFlagged
                    ? 'bg-red-500 animate-pulse'
                    : isOnline
                    ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50'
                    : 'bg-slate-600'
                }`}
              />

              {/* User info */}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {u.user.displayName}
                  {u.isFlagged && <span className="text-red-400 ml-1">🚩</span>}
                </div>
                <div className="text-xs text-slate-500">
                  Score: {u.totalScore} • Solved: {u.problemsSolved}
                  {u.warnings > 0 && (
                    <span className="text-yellow-400 ml-1">⚠ {u.warnings}</span>
                  )}
                </div>
              </div>

              {/* Status badge */}
              <Badge
                variant={
                  u.status === 'disqualified'
                    ? 'danger'
                    : u.status === 'participating'
                    ? 'success'
                    : 'default'
                }
                className="text-[10px] px-2 py-0.5"
              >
                {u.status === 'disqualified' ? 'DQ' : u.status === 'participating' ? 'LIVE' : 'REG'}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
};