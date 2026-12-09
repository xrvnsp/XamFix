import React from 'react';

interface XamFixLogoProps {
  className?: string;
}

export const XamFixLogo: React.FC<XamFixLogoProps> = ({
  className = 'w-7 h-7',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`${className} shrink-0 rounded-lg`}
    >
      <rect width="64" height="64" rx="14" style={{ fill: 'var(--xf-primary)' }} />
      {/* Crop viewfinder corner brackets */}
      <path
        d="M11 20 V13 C11 11.9 11.9 11 13 11 H20 M44 11 H51 C52.1 11 53 11.9 53 13 V20 M53 44 V51 C53 52.1 52.1 53 51 53 H44 M20 53 H13 C11.9 53 10.9 52.1 11 51 V44"
        fill="none"
        style={{ stroke: 'var(--xf-on-primary)', opacity: 0.68 }}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Rx monogram centered inside crop frame */}
      <path
        d="M20 20 V44 M20 20 H29.5 C34.5 20 37.2 22.8 37.2 26.8 C37.2 30.8 34.5 33.6 29.5 33.6 H20 M27.5 33.6 L44.5 46"
        fill="none"
        style={{ stroke: 'var(--xf-on-primary)' }}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44.5 32.8 L29 46"
        fill="none"
        style={{ stroke: 'var(--xf-on-primary)' }}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
    </svg>
  );
};
