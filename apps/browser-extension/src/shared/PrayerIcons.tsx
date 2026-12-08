import type { PrayerName } from "./types";

export interface PrayerIconProps {
  className?: string;
}

export interface PrayerPhaseIconProps extends PrayerIconProps {
  prayer: PrayerName;
}

/**
 * Render an original prayer-mat and clock header icon inspired by clean lineal iconography.
 */
export function PrayerMatClockIcon({ className = "h-4 w-4" }: PrayerIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="5"
        y="4"
        width="14"
        height="16"
        rx="2"
        fill="currentColor"
        fillOpacity={0.1}
      />
      <path d="M8 2.2v1.8M12 2.2v1.8M16 2.2v1.8M8 20v1.8M12 20v1.8M16 20v1.8" />
      <path d="M8.2 17V11.6a3.8 3.8 0 0 1 7.6 0V17" />
      <circle cx="12" cy="14" r="2.2" fill="none" />
      <path d="M12 13v1.1l.8.5" />
    </svg>
  );
}

/**
 * Render an animated, non-clickable time-of-day vector icon for each of the 5 daily prayers.
 */
export function PrayerPhaseIcon({
  prayer,
  className = "h-5 w-5",
}: PrayerPhaseIconProps) {
  if (prayer === "subuh") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <g className="prayer-icon-subuh-rays">
          <path
            d="M7.5 14a4.5 4.5 0 0 1 9 0"
            fill="currentColor"
            fillOpacity={0.16}
          />
          <path d="M12 5.2v1.8" />
          <path d="M7.1 7.6l1.2 1.2" />
          <path d="M16.9 7.6l-1.2 1.2" />
          <path d="M4.5 11.4l1.6.5" />
          <path d="M19.5 11.4l-1.6.5" />
        </g>
        <path d="M3.5 14h17" />
        <path d="M5.5 17.5h4.5" />
        <path d="M14 17.5h4.5" />
      </svg>
    );
  }

  if (prayer === "dzuhur") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <circle
          cx="12"
          cy="12"
          r="4.2"
          fill="currentColor"
          fillOpacity={0.16}
        />
        <g className="prayer-icon-dzuhur-rays">
          <path d="M12 2.8v2.2" />
          <path d="M12 19v2.2" />
          <path d="M2.8 12h2.2" />
          <path d="M19 12h2.2" />
          <path d="M5.5 5.5l1.55 1.55" />
          <path d="M16.95 16.95l1.55 1.55" />
          <path d="M5.5 18.5l1.55-1.55" />
          <path d="M16.95 7.05l1.55-1.55" />
        </g>
      </svg>
    );
  }

  if (prayer === "ashar") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <g className="prayer-icon-ashar-sun">
          <path
            d="M11.9 9.2a3.1 3.1 0 1 1 5.6 2.1"
            fill="currentColor"
            fillOpacity={0.14}
          />
          <path d="M14.8 3.5v1.6" />
          <path d="M19 5.3l-1.1 1.1" />
          <path d="M20.8 9.5h-1.6" />
          <path d="M10.8 5.4l1.1 1.1" />
        </g>
        <path
          d="M6.5 18.5H15.2a2.8 2.8 0 0 0 .3-5.58 3.8 3.8 0 0 0-7.3-.32A3.1 3.1 0 0 0 6.5 18.5Z"
          fill="currentColor"
          fillOpacity={0.16}
          className="prayer-icon-ashar-cloud"
        />
      </svg>
    );
  }

  if (prayer === "maghrib") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <g className="prayer-icon-maghrib-sun">
          <path
            d="M7.8 13a4.2 4.2 0 0 1 8.4 0"
            fill="currentColor"
            fillOpacity={0.16}
          />
          <path d="M12 4.8v1.7" />
          <path d="M7.3 7.1l1.1 1.1" />
          <path d="M16.7 7.1l-1.1 1.1" />
          <path d="M4.8 10.6l1.5.4" />
          <path d="M19.2 10.6l-1.5.4" />
        </g>
        <path d="M3.5 13h17" />
        <g className="prayer-icon-maghrib-wave">
          <path d="M5.5 15.8h13" />
          <path d="M8 18.3h8" />
          <path d="M10.2 20.6h3.6" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M18.6 14.8A7.4 7.4 0 0 1 9.2 5.4a7.4 7.4 0 1 0 9.4 9.4Z"
        fill="currentColor"
        fillOpacity={0.16}
        className="prayer-icon-isya-moon"
      />
      <path d="M16.8 5.2v3.2M15.2 6.8h3.2" className="prayer-icon-isya-star" />
    </svg>
  );
}
