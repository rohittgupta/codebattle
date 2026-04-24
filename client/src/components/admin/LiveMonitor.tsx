'use client';
import React from 'react';
import { Card } from '@/components/ui/Card';

interface LiveMonitorProps {
  stats: {
    total: number;
    online: number;
    participating: number;
    flagged: number;
    disqualified: number;
  };
}

export const LiveMonitor: React.FC<LiveMonitorProps> = ({ stats }) => {
  const statItems = [
    { label: 'Total', value: stats.total, color: 'text-white' },
    { label: 'Online', value: stats.online, color: 'text-emerald-400' },
    { label: 'Active', value: stats.participating, color: 'text-blue-400' },
    { label: 'Flagged', value: stats.flagged, color: 'text-red-400' },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {statItems.map((stat) => (
        <Card key={stat.label} className="text-center py-4">
          <div className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</div>
          <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
        </Card>
      ))}
    </div>
  );
};