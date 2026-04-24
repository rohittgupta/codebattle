import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, pulse = false, className }) => {
  const variants = {
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    warning: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    danger: 'bg-red-500/15 text-red-400 border-red-500/30',
    info: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    default: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  };

  return (
    <span className={cn(
      'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border inline-flex items-center gap-1.5',
      variants[variant],
      className
    )}>
      {pulse && <span className={cn('w-2 h-2 rounded-full animate-pulse', variant === 'danger' ? 'bg-red-500' : 'bg-current')} />}
      {children}
    </span>
  );
};