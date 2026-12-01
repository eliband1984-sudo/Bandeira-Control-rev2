import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#1D4ED8" />
        <path
          d="M8 9.5C8 8.67157 8.67157 8 9.5 8H21.5C22.3284 8 23 8.67157 23 9.5V15.5C23 16.3284 22.3284 17 21.5 17H11V24H8V9.5Z"
          fill="#FFFFFF"
        />
        <rect x="13" y="19" width="11" height="5" rx="1.5" fill="#DC2626" />
      </svg>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          Bandeira Control
        </span>
      )}
    </div>
  );
};
