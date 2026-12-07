import React from 'react';

export function RoSightLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" className="fill-[var(--card)]" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="13"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />
      <path
        d="M12 21V13.5C12 12.6716 12.6716 12 13.5 12H21"
        stroke="var(--primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M43 12H50.5C51.3284 12 52 12.6716 52 13.5V21"
        stroke="var(--primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M52 43V50.5C52 51.3284 51.3284 52 50.5 52H43"
        stroke="var(--primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M21 52H13.5C12.6716 52 12 51.3284 12 50.5V43"
        stroke="var(--primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M32 18L44 25V39L32 46L20 39V25L32 18Z"
        stroke="var(--foreground)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M32 18V32M32 32L44 25M32 32L20 25M32 32V46"
        stroke="var(--muted-foreground)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="4.2" fill="var(--primary)" />
      <circle cx="32" cy="32" r="1.5" className="fill-[var(--card)]" />
    </svg>
  );
}
