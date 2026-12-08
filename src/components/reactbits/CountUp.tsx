import React, { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  to: number;
  decimals?: number;
  duration?: number;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  to,
  decimals = 0,
  duration = 380,
  className = '',
}) => {
  const [displayVal, setDisplayVal] = useState<number>(to);
  const prevTargetRef = useRef<number>(to);

  useEffect(() => {
    const startVal = prevTargetRef.current;
    prevTargetRef.current = to;
    if (startVal === to) return;

    let startTime: number | null = null;
    let rafId = 0;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplayVal(startVal + (to - startVal) * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayVal(to);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [to, duration]);

  return <span className={className}>{displayVal.toFixed(decimals)}</span>;
};
