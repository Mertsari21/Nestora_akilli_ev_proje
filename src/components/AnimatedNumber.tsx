import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  durationMs?: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  durationMs = 480,
  className = '',
}) => {
  const safeValue = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeValue);
  const previousRef = useRef<number>(safeValue);

  useEffect(() => {
    const startVal = previousRef.current;
    const endVal = safeValue;
    if (startVal === endVal) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(endVal);
      previousRef.current = endVal;
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Yumuşak easeOutCubic eğrisi
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        previousRef.current = endVal;
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      previousRef.current = endVal;
    };
  }, [safeValue, durationMs]);

  const safeDisplay = Number.isFinite(displayValue) ? displayValue : 0;
  const formatted = safeDisplay.toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return <span className={`font-mono-num tabular-nums ${className}`}>{formatted}</span>;
};
