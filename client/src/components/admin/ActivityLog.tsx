'use client';
import React from 'react';
import { Badge } from '@/components/ui/Badge';

interface ActivityItem {
  type: string;
  userId?: string;
  username?: string;
  message: string;
  timestamp: string;
  metadata?: any;
}

interface ActivityLogProps {
  activities: ActivityItem[];
}

export const ActivityLog: React.FC<ActivityLogProps> = ({ activities }) => {
  const getTypeStyle = (type: string) => {
    switch (type) {
      case 'submit': return 'success';
      case 'warning': return 'warning';
      case 'flag': return 'danger';
      case 'auto_submit': return 'danger';
      case 'join': return 'info';
      case 'leave': return 'default';
      case 'disconnect': return 'default';
      case 'reconnect': return 'info';
      case 'tab_switch': return 'warning';
      case 'fullscreen_exit': return 'warning';
      default: return 'default';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'submit': return 'SUBMIT';
      case 'warning': return 'WARNING';
      case 'flag': return 'FLAG';
      case 'auto_submit': return 'AUTO-SUB';
      case 'join': return 'JOIN';
      case 'leave': return 'LEAVE';
      case 'disconnect': return 'OFFLINE';
      case 'reconnect': return 'RETURN';
      case 'tab_switch': return 'TAB';
      case 'fullscreen_exit': return 'FS-EXIT';
      default: return type.toUpperCase();
    }
  };

  const formatTime = (ts: string) => {
    return new Date(ts).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
        📋 Activity Log
      </h3>

      <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
        {activities.map((activity, idx) => (
          <div
            key={idx}
            className="flex items-center gap-4 bg-slate-800 rounded-xl px-4 py-3 text-sm"
          >
            <span className="text-xs text-slate-500 font-mono whitespace-nowrap">
              {formatTime(activity.timestamp)}
            </span>
            <Badge
              variant={getTypeStyle(activity.type) as any}
              className="text-[10px] px-2 py-0.5"
            >
              {getTypeLabel(activity.type)}
            </Badge>
            <span className="text-slate-300 flex-1 truncate">{activity.message}</span>
          </div>
        ))}

        {activities.length === 0 && (
          <div className="text-center text-slate-500 py-8">
            No activity yet. Waiting for participants...
          </div>
        )}
      </div>
    </div>
  );
};