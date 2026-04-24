'use client';
import React, { useState, useCallback, useEffect } from 'react';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useTabDetection } from '@/hooks/useTabDetection';
import { WarningOverlay } from './WarningOverlay';
import { useSocketStore } from '@/stores/socketStore';
import { emitReturnToScreen } from '@/lib/socket';
import { useRouter } from 'next/navigation';

interface FullscreenManagerProps {
  contestId: string;
  enabled: boolean;
  children: React.ReactNode;
}

export const FullscreenManager: React.FC<FullscreenManagerProps> = ({ contestId, enabled, children }) => {
  const [showWarning, setShowWarning] = useState(false);
  const [showEntryPrompt, setShowEntryPrompt] = useState(true);
  const { isFullscreen, enterFullscreen } = useFullscreen();
  const { isDisqualified } = useSocketStore();
  const router = useRouter();

  // Handle warning display
  const onWarning = useCallback(() => {
    setShowWarning(true);
  }, []);

  // Handle violation (disqualification)
  const onViolation = useCallback(() => {
    setShowWarning(false);
    // Redirect to a disqualified page or show message
    router.push(`/contests/${contestId}?disqualified=true`);
  }, [contestId, router]);

  // Tab detection hook
  const { handleReturn } = useTabDetection({
    contestId,
    enabled: enabled && !showEntryPrompt && !showWarning,
    onWarning,
    onViolation,
  });

  // Handle return from warning
  const handleWarningReturn = useCallback(async () => {
    setShowWarning(false);
    await enterFullscreen();
    handleReturn();
    emitReturnToScreen(contestId);
  }, [enterFullscreen, handleReturn, contestId]);

  // Handle warning timeout
  const handleWarningTimeout = useCallback(() => {
    setShowWarning(false);
    onViolation();
  }, [onViolation]);

  // Enter fullscreen on start
  const handleEnterContest = useCallback(async () => {
    const success = await enterFullscreen();
    if (success) {
      setShowEntryPrompt(false);
    }
  }, [enterFullscreen]);

  // If disqualified, redirect
  useEffect(() => {
    if (isDisqualified) {
      router.push(`/contests/${contestId}?disqualified=true`);
    }
  }, [isDisqualified, contestId, router]);

  if (!enabled) return <>{children}</>;

  // Show entry prompt first
  if (showEntryPrompt) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center">
        <div className="text-6xl mb-6">🖥️</div>
        <h2 className="text-3xl font-bold text-white mb-4">Proctored Environment</h2>
        <p className="text-slate-400 text-center max-w-md mb-4">
          This contest requires fullscreen mode. Tab switching and fullscreen exit will be monitored.
        </p>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 max-w-md mb-8">
          <p className="text-red-400 text-sm font-semibold mb-2">⚠️ Rules:</p>
          <ul className="text-red-300 text-sm space-y-1">
            <li>• 1st violation: Warning + 10 seconds to return</li>
            <li>• 2nd violation: Auto-submit + Disqualification</li>
          </ul>
        </div>
        <button
          onClick={handleEnterContest}
          className="px-10 py-4 bg-red-500 hover:bg-red-400 text-white font-bold text-lg rounded-2xl transition-colors shadow-lg shadow-red-500/30"
        >
          🔒 Enter Fullscreen & Start
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Proctoring bar */}
      <div className="bg-red-600 text-white text-center py-2 text-xs font-semibold flex items-center justify-center gap-2">
        <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
        🔒 PROCTORED MODE — Fullscreen active. Do not switch tabs or exit fullscreen.
      </div>

      {/* Warning overlay */}
      <WarningOverlay
        isVisible={showWarning}
        onReturn={handleWarningReturn}
        onTimeout={handleWarningTimeout}
      />

      {/* Contest content */}
      {children}
    </>
  );
};