'use client';
import { useEffect, useRef, useCallback } from 'react';
import { emitTabSwitch, emitFullscreenExit, emitReturnToScreen, emitWarningTimeoutExpired } from '@/lib/socket';
import { useSocketStore } from '@/stores/socketStore';

interface UseTabDetectionProps {
  contestId: string;
  enabled: boolean;
  onWarning: () => void;
  onViolation: () => void;
}

export const useTabDetection = ({ contestId, enabled, onWarning, onViolation }: UseTabDetectionProps) => {
  const { warnings, isDisqualified } = useSocketStore();
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasWarnedRef = useRef(false);

  const handleViolation = useCallback((type: 'tab_switch' | 'fullscreen_exit') => {
    if (!enabled || isDisqualified) return;

    if (warnings === 0 && !hasWarnedRef.current) {
      // FIRST OFFENSE — show warning
      hasWarnedRef.current = true;

      if (type === 'tab_switch') {
        emitTabSwitch(contestId);
      } else {
        emitFullscreenExit(contestId);
      }

      onWarning();

      // Start 10 second timer
      warningTimerRef.current = setTimeout(() => {
        // Timer expired — user didn't return
        emitWarningTimeoutExpired(contestId);
        onViolation();
      }, 10000);
    } else if (warnings >= 1 || hasWarnedRef.current) {
      // SECOND OFFENSE — disqualify
      if (type === 'tab_switch') {
        emitTabSwitch(contestId);
      } else {
        emitFullscreenExit(contestId);
      }
      onViolation();
    }
  }, [contestId, enabled, warnings, isDisqualified, onWarning, onViolation]);

  const handleReturn = useCallback(() => {
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    emitReturnToScreen(contestId);
  }, [contestId]);

  useEffect(() => {
    if (!enabled) return;

    // Visibility change (tab switch)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation('tab_switch');
      }
    };

    // Fullscreen change
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation('fullscreen_exit');
      }
    };

    // Window blur
    const handleBlur = () => {
      handleViolation('tab_switch');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('blur', handleBlur);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, [enabled, handleViolation]);

  return { handleReturn };
};