export interface TadzkiraLogoProps {
  className?: string;
}

/**
 * Render the decorative, non-clickable animated Tadzkira emblem in emerald and gold.
 */
export function TadzkiraLogo({ className = "h-11 w-11" }: TadzkiraLogoProps) {
  return (
    <div
      aria-hidden="true"
      className={`tadzkira-logo-shell relative flex shrink-0 select-none items-center justify-center rounded-[12px] shadow-xs ring-1 ring-black/5 dark:ring-white/10 ${className}`}
    >
      <svg viewBox="0 0 16 16" fill="none" className="h-full w-full overflow-visible">
        <rect x="0" y="0" width="16" height="16" rx="4" fill="var(--hero-bg)" />

        {/* Soft ambient halo behind mosque dome */}
        <circle
          cx="7"
          cy="9"
          r="5"
          fill="var(--hero-bar)"
          className="tadzkira-logo-glow"
        />

        {/* Cream mosque dome */}
        <path
          d="M3 13 V9.2 C3 6.8 4.8 5.2 7 4.4 C9.2 5.2 11 6.8 11 9.2 V13 Z"
          fill="#F7F1E1"
        />

        {/* Deep emerald mihrab arch */}
        <path
          d="M5.7 13 V10.2 C5.7 9.4 6.3 8.8 7 8.6 C7.7 8.8 8.3 9.4 8.3 10.2 V13 Z"
          fill="var(--hero-bg)"
        />

        {/* Golden crescent */}
        <path
          d="M7.6 1.7 C6.4 1.7 5.6 2.4 5.7 3.3 C5.8 4 6.5 4.4 7.5 4.3 C8.1 4.2 8.5 3.9 8.7 3.5 C8.1 3.7 7.4 3.5 7 3.1 C6.7 2.7 6.8 2.1 7.6 1.7 Z"
          fill="var(--hero-bar)"
          className="tadzkira-logo-crescent"
        />

        {/* Staggered ambient sound waves */}
        <path
          d="M10.4 3.2 A3.4 3.4 0 0 1 12.9 5.9"
          stroke="var(--hero-bar)"
          strokeWidth="1.35"
          strokeLinecap="round"
          className="tadzkira-logo-wave-1"
        />
        <path
          d="M11.6 2.0 A4.8 4.8 0 0 1 14.3 5.7"
          stroke="var(--hero-bar)"
          strokeWidth="1.05"
          strokeLinecap="round"
          className="tadzkira-logo-wave-2"
        />
      </svg>
    </div>
  );
}
