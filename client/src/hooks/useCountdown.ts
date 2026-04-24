'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { formatTimeRemaining } from '@/lib/utils';

export const useCountdown = (targetTime: string | null, onComplete?: () => void) => {
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const calculateRemaining = useCallback(() => {
    if (!targetTime) return 0;
    const end = new Date(targetTime).getTime();
    const now = Date.now();
    return Math.max(0, end - now);
  }, [targetTime]);

  useEffect(() => {
    if (!targetTime) return;

    const update = () => {
      const remaining = calculateRemaining();
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        setIsComplete(true);
        if (intervalRef.current) clearInterval(intervalRef.current);
        onComplete?.();
      }
    };

    update();
    intervalRef.current = setInterval(update, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [targetTime, calculateRemaining, onComplete]);

  return {
    timeRemaining,
    formatted: formatTimeRemaining(timeRemaining),
    isComplete,
  };
};

// Simple countdown from a number of seconds
export const useSecondsCountdown = (seconds: number, active: boolean, onComplete?: () => void) => {
  const [remaining, setRemaining] = useState(seconds);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!active) {
      setRemaining(seconds);
      return;
    }

    setRemaining(seconds);
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [active, seconds]);

  return remaining;
};


// export const useSecondsCountdown = (seconds: number, active: boolean, onComplete?: () => void) => {
//   // Use the prop 'seconds' as the initial state
//   const [remaining, setRemaining] = useState(seconds);
  
//   // Track the 'seconds' prop to detect when it changes from the outside
//   const [prevSeconds, setPrevSeconds] = useState(seconds);

//   // If the initial 'seconds' prop changes, sync it to the 'remaining' state
//   // This pattern is recommended by React docs for "syncing state from props"
//   if (seconds !== prevSeconds) {
//     setRemaining(seconds);
//     setPrevSeconds(seconds);
//   }

//   useEffect(() => {
//     // If not active, we don't start the interval
//     if (!active) return;

//     const intervalId = setInterval(() => {
//       setRemaining((prev) => {
//         if (prev <= 1) {
//           clearInterval(intervalId);
//           onComplete?.();
//           return 0;
//         }
//         return prev - 1;
//       });
//     }, 1000);

//     return () => clearInterval(intervalId);
//   }, [active, onComplete]); // Removed 'seconds' to prevent interval restarts on every tick

//   return remaining;
// };

