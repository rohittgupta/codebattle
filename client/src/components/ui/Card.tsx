import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className, hover = false, onClick }) => {
  return (
    <div
      className={cn(
        'bg-slate-800/80 rounded-2xl border border-slate-700 p-6',
        hover && 'cursor-pointer transition-all duration-300 hover:border-red-500/50 hover:-translate-y-1 hover:shadow-lg hover:shadow-red-500/10',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
};