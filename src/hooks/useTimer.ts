import { useState, useEffect, useCallback, useRef } from 'react';

export const useCountdown = (
  initialSeconds: number,
  onComplete?: () => void,
  autoStart = false
) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      onCompleteRef.current?.();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) {
          clearInterval(timer);
          setIsRunning(false);
          setTimeout(() => onCompleteRef.current?.(), 0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, secondsLeft]);

  const start = useCallback((from?: number) => {
    if (from !== undefined) setSecondsLeft(from);
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => setIsRunning(false), []);

  const reset = useCallback((to = initialSeconds) => {
    setSecondsLeft(to);
    setIsRunning(false);
  }, [initialSeconds]);

  const progress = initialSeconds > 0 ? (1 - secondsLeft / initialSeconds) * 100 : 0;
  const isWarning = secondsLeft <= 30 && secondsLeft > 10;
  const isDanger = secondsLeft <= 10;

  return {
    secondsLeft,
    isRunning,
    progress,
    isWarning,
    isDanger,
    start,
    stop,
    reset,
  };
};

export const useElapsedTime = (startTime: number | null, autoUpdate = true) => {
  const [elapsed, setElapsed] = useState(() =>
    startTime ? Math.floor((Date.now() - startTime) / 1000) : 0
  );

  useEffect(() => {
    if (!autoUpdate || !startTime) {
      setElapsed(startTime ? Math.floor((Date.now() - startTime) / 1000) : 0);
      return;
    }
    setElapsed(Math.floor((Date.now() - startTime) / 1000));
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime, autoUpdate]);

  return elapsed;
};

export const useCurrentTime = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};
