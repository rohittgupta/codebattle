'use client';
import React from 'react';
import { Modal } from '@/components/ui/Modal';

interface SubmissionModalProps {
  isOpen: boolean;
  status: 'judging' | 'accepted' | 'wrong_answer' | null;
  problemLetter?: string;
  points?: number;
  onClose: () => void;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({
  isOpen,
  status,
  problemLetter,
  points,
  onClose,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={status !== 'judging' ? onClose : undefined} closable={status !== 'judging'}>
      <div className="text-center">
        {status === 'judging' && (
          <>
            <div className="w-16 h-16 border-4 border-slate-600 border-t-red-500 rounded-full animate-spin mx-auto mb-6" />
            <h3 className="text-xl font-bold text-white mb-2">Judging Your Solution...</h3>
            <p className="text-slate-400 text-sm">Please wait while we evaluate your code.</p>
            <div className="mt-4 flex items-center justify-center gap-1">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
              <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
            </div>
          </>
        )}

        {status === 'accepted' && (
          <>
            <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 animate-bounce">
              ✓
            </div>
            <h3 className="text-2xl font-bold text-emerald-400 mb-2">Accepted!</h3>
            <p className="text-slate-400 text-sm mb-1">
              Problem {problemLetter} solved successfully
            </p>
            <p className="text-emerald-400 font-bold text-lg">+{points} points</p>
            <button
              onClick={onClose}
              className="mt-6 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-colors"
            >
              Continue
            </button>
          </>
        )}

        {status === 'wrong_answer' && (
          <>
            <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">
              ✗
            </div>
            <h3 className="text-2xl font-bold text-red-400 mb-2">Wrong Answer</h3>
            <p className="text-slate-400 text-sm">Your solution did not produce the expected output.</p>
            <button
              onClick={onClose}
              className="mt-6 px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl transition-colors"
            >
              Try Again
            </button>
          </>
        )}
      </div>
    </Modal>
  );
};