import React from 'react';

interface XamFixLogoProps {
  className?: string;
}

export const XamFixLogo: React.FC<XamFixLogoProps> = ({
  className = 'w-8 h-8 sm:w-9 sm:h-9',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`${className} shrink-0 shadow-xs rounded-xl`}
    >
      <defs>
        <linearGradient id="xfNavLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="55%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#0e7490" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#xfNavLogoGrad)" />
      {/* Crop viewfinder corner brackets */}
      <path
        d="M10 19 V12 C10 10.9 10.9 10 12 10 H19 M45 10 H52 C53.1 10 54 10.9 54 12 V19 M54 45 V52 C54 53.1 53.1 54 52 54 H45 M19 54 H12 C10.9 54 10 53.1 10 52 V45"
        fill="none"
        stroke="#a7f3d0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Rx monogram centered inside crop frame */}
      <path
        d="M19 19 V44 M19 19 H29 C34.2 19 37 22 37 26.2 C37 30.4 34.2 33.4 29 33.4 H19 M27 33.4 L45 46.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M45 32.5 L28.5 46.5"
        fill="none"
        stroke="#99f6e4"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
