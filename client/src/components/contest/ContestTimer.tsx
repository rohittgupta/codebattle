'use client';
import React from 'react';
import { useCountdown } from '@/hooks/useCountdown';

interface ContestTimerProps {
  endTime: string;
  onComplete?: () => void;
  size?: 'sm' | 'lg';
}

export const ContestTimer: React.FC<ContestTimerProps> = ({ endTime, onComplete, size = 'lg' }) => {
  const { formatted, isComplete } = useCountdown(endTime, onComplete);

  return (
    <div className="text-center">
      <div className="text-xs text-slate-400 uppercase tracking-widest mb-1">
        {isComplete ? 'Contest Ended' : 'Time Remaining'}
      </div>
      <div className={`font-mono font-extrabold text-red-500 ${size === 'lg' ? 'text-4xl' : 'text-xl'}`}>
        {formatted}
      </div>
    </div>
  );
};