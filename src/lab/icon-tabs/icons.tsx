import type { ReactNode } from 'react';

// Drawn for 16px with a 1px stroke: every straight line and every curve's
// outermost point is centred on a half unit, so the stroke fills whole pixels
// and stays sharp on 1x and 2x screens.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const InboxIcon = () => (
  <Icon>
    <rect x="2.5" y="2.5" width="11" height="11" rx="3" />
    <path d="M2.5 9.5H5c.4 0 .7.3.8.7a2.3 2.3 0 0 0 4.4 0c.1-.4.4-.7.8-.7h2.5" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon>
    <rect x="2.5" y="3.5" width="11" height="10" rx="3" />
    <path d="M2.5 6.5h11M5.5 2v2M10.5 2v2M5.5 10.5h3" />
  </Icon>
);

export const NotesIcon = () => (
  <Icon>
    <path d="M8.5 2.5h-2a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h3a3 3 0 0 0 3-3v-4l-4-4Z" />
    <path d="M8.5 2.5V5A1.5 1.5 0 0 0 10 6.5h2.5M6 10.5h4" />
  </Icon>
);

export const PhotosIcon = () => (
  <Icon>
    <rect x="2.5" y="2.5" width="11" height="11" rx="3" />
    <circle cx="5.5" cy="5.5" r="1" />
    <path d="M2.5 10.5c1-1.3 2.2-2 3.5-2 2.6 0 4 2.8 5.5 4.7M9.6 9.6c.6-.7 1.3-1.1 2.1-1.1.7 0 1.3.3 1.8.8" />
  </Icon>
);

export const MusicIcon = () => (
  <Icon>
    <path d="M6.5 11.5V5.3c0-.7.5-1.3 1.2-1.5l3.9-1c1-.2 1.9.5 1.9 1.5v6.2" />
    <circle cx="4.5" cy="11.5" r="2" />
    <circle cx="11.5" cy="10.5" r="2" />
  </Icon>
);

export const SettingsIcon = () => (
  <Icon>
    <path d="M2.5 4.5h6M12.5 4.5h1M2.5 11.5h1M7.5 11.5h6" />
    <circle cx="10.5" cy="4.5" r="2" />
    <circle cx="5.5" cy="11.5" r="2" />
  </Icon>
);
