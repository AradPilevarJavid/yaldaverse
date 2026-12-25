import type { ReactNode } from "react";

export type IconName =
  | "menu"
  | "close"
  | "check"
  | "timer"
  | "skip"
  | "arrow"
  | "dice"
  | "scroll"
  | "watermelon"
  | "candle"
  | "globe"
  | "mirror"
  | "moon"
  | "book"
  | "home"
  | "map"
  | "pomegranate"
  | "wrench"
  | "owl"
  | "sparkles";

const paths: Record<IconName, ReactNode> = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 13l4 4L19 7" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="7" />
      <path d="M12 9v4l2.5 2M9 2h6" />
    </>
  ),
  skip: <path d="M5 19v-7a4 4 0 0 1 4-4h10M15 4l4 4-4 4" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <g fill="currentColor" stroke="none">
        <circle cx="8.5" cy="8.5" r="1.3" />
        <circle cx="15.5" cy="8.5" r="1.3" />
        <circle cx="12" cy="12" r="1.3" />
        <circle cx="8.5" cy="15.5" r="1.3" />
        <circle cx="15.5" cy="15.5" r="1.3" />
      </g>
    </>
  ),
  scroll: (
    <>
      <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2Z" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </>
  ),
  watermelon: (
    <>
      <path d="M3 16a13 13 0 0 1 18 0Z" />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="12.5" r="0.9" />
        <circle cx="12" cy="10.5" r="0.9" />
        <circle cx="15" cy="12.5" r="0.9" />
        <circle cx="10.5" cy="14" r="0.9" />
        <circle cx="13.5" cy="14" r="0.9" />
      </g>
    </>
  ),
  candle: (
    <>
      <path d="M9 11h6v9a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z" />
      <path d="M12 11V9" />
      <path d="M12 3c2 2.2 2 4.2 0 5.5-2-1.3-2-3.3 0-5.5Z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
    </>
  ),
  mirror: (
    <>
      <ellipse cx="12" cy="9" rx="5.5" ry="6.5" />
      <path d="M12 15.5V21M9 21h6" />
      <path d="M9.5 7c.6-1.3 1.6-2 2.8-2.2" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />,
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v14.5H6.5A2.5 2.5 0 0 0 4 20V5.5Z" />
      <path d="M4 20a2.5 2.5 0 0 1 2.5-2.5H20" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v10h12V10" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  map: (
    <>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  pomegranate: (
    <>
      <path d="M12 7c-5.2 0-8 3.7-8 7.5C4 18.8 7.2 21 12 21s8-2.2 8-6.5C20 10.7 17.2 7 12 7Z" />
      <path d="M9 7l-1-3 2 1.4L12 3l2 2.4L16 4l-1 3" />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="12" r="1.1" />
        <circle cx="15" cy="12" r="1.1" />
        <circle cx="12" cy="15" r="1.1" />
        <circle cx="9.5" cy="17" r="1.1" />
        <circle cx="14.5" cy="17" r="1.1" />
      </g>
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  ),
  owl: (
    <>
      <path d="M5 4l3 3h8l3-3v6c0 5-3.2 9-7 9s-7-4-7-9V4Z" />
      <circle cx="9.5" cy="11" r="1.8" />
      <circle cx="14.5" cy="11" r="1.8" />
      <path d="M12 12.5v2.5l-1.2 1M12 15l1.2 1" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </>
  ),
};

type Props = {
  name: IconName;
  size?: number;
  className?: string;
};

export function Icon({ name, size = 24, className }: Props) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
