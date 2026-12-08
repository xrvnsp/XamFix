import React, { useEffect, useState } from 'react';

interface BlurTextProps {
  text: string;
  delay?: number;
  animateBy?: 'words' | 'letters';
  className?: string;
}

export const BlurText: React.FC<BlurTextProps> = ({
  text,
  delay = 45,
  animateBy = 'words',
  className = '',
}) => {
  const elements = animateBy === 'words' ? text.split(' ') : text.split('');
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setInView(true), 40);
    return () => window.clearTimeout(timer);
  }, [text]);

  return (
    <span className={`inline-flex flex-wrap items-baseline ${className}`}>
      {elements.map((el, index) => (
        <span
          key={`${el}-${index}`}
          className="inline-block transition-all duration-500 ease-out will-change-transform"
          style={{
            filter: inView ? 'blur(0px)' : 'blur(6px)',
            opacity: inView ? 1 : 0,
            transform: inView ? 'translate3d(0,0,0)' : 'translate3d(0,8px,0)',
            transitionDelay: `${Math.min(index, 12) * delay}ms`,
            marginRight: animateBy === 'words' && index < elements.length - 1 ? '0.28em' : undefined,
          }}
        >
          {el === ' ' ? '\u00A0' : el}
        </span>
      ))}
    </span>
  );
};
