'use client';
import React from 'react';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  className?: string;
  closable?: boolean;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, className, closable = true }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={closable ? onClose : undefined}
    >
      <div
        className={cn(
          'bg-slate-800 rounded-2xl border border-slate-700 p-8 max-w-md w-[90%] animate-in fade-in zoom-in-95 duration-200',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};