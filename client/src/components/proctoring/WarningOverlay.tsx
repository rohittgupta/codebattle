'use client';
import React from 'react';
import { useSecondsCountdown } from '@/hooks/useCountdown';

interface WarningOverlayProps {
  isVisible: boolean;
  onReturn: () => void;
  onTimeout: () => void;
}

export const WarningOverlay: React.FC<WarningOverlayProps> = ({ isVisible, onReturn, onTimeout }) => {
  const secondsLeft = useSecondsCountdown(10, isVisible, onTimeout);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-red-600/95 flex flex-col items-center justify-center text-white">
      {/* Warning Icon */}
      <div className="text-8xl mb-6 animate-bounce">⚠️</div>

      {/* Title */}
      <h1 className="text-4xl font-extrabold mb-4">WARNING!</h1>

      {/* Message */}
      <p className="text-xl mb-2 opacity-90">
        Tab switch or fullscreen exit detected!
      </p>
      <p className="text-lg mb-8 opacity-80">
        Return to fullscreen immediately or you will be disqualified.
      </p>

      {/* Countdown */}
      <div className="text-8xl font-extrabold font-mono mb-4">
        {secondsLeft}
      </div>
      <p className="text-sm opacity-70 mb-10">
        seconds remaining before auto-submission
      </p>

      {/* Return Button */}
      <button
        onClick={onReturn}
        className="px-10 py-4 bg-white text-red-600 font-bold text-lg rounded-2xl hover:bg-gray-100 transition-colors shadow-2xl"
      >
        ↩ Return to Fullscreen
      </button>

      {/* Sub warning */}
      <p className="text-xs opacity-60 mt-6">
        This is your FIRST and ONLY warning. Next violation = automatic disqualification.
      </p>
    </div>
  );
};