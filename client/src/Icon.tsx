import React from 'react';

// Flat, two-tone icons in the Waves palette. Colours come from CSS (.ico-a, .ico-b),
// so each tile can set its own tone without new icon files.
export type IconName = 'wave' | 'sun' | 'island' | 'ticket' | 'calendar' | 'pin' | 'clock' | 'qr' | 'shield' | 'mail' | 'phone' | 'chat' | 'news' | 'menu' | 'close' | 'arrow';

const shapes: Record<IconName, React.ReactNode> = {
  wave: <>
    <path className="ico-a" d="M4 17 C11 10 19 10 24 17 S37 24 44 17 V31 C37 38 29 38 24 31 S11 24 4 31 Z" />
    <path className="ico-b" d="M4 31 C11 24 19 24 24 31 S37 38 44 31 V38 H4 Z" />
  </>,
  sun: <>
    <circle className="ico-a" cx="24" cy="24" r="9" />
    <path className="ico-b" d="M24 4 L27 12 H21 Z M24 44 L21 36 H27 Z M4 24 L12 21 V27 Z M44 24 L36 27 V21 Z M9.9 9.9 L16.3 13.7 L13.7 16.3 Z M38.1 38.1 L31.7 34.3 L34.3 31.7 Z M38.1 9.9 L34.3 16.3 L31.7 13.7 Z M9.9 38.1 L13.7 31.7 L16.3 34.3 Z" />
  </>,
  island: <>
    <path className="ico-b" d="M4 36 C12 32 20 32 24 36 S36 40 44 36 V44 H4 Z" />
    <path className="ico-a" d="M8 34 C14 26 34 26 40 34 Z" />
    <path className="ico-a" d="M24 27 C24 19 28 14 34 12 C32 18 30 22 28 27 Z" />
    <path className="ico-b" d="M22 27 C20 20 16 16 10 15 C14 21 17 24 22 27 Z" />
  </>,
  ticket: <>
    <path className="ico-a" d="M5 15 Q5 12 8 12 H40 Q43 12 43 15 V20 Q40 20 40 24 Q40 28 43 28 V33 Q43 36 40 36 H8 Q5 36 5 33 V28 Q8 28 8 24 Q8 20 5 20 Z" />
    <path className="ico-b" d="M17 18 H31 V20 H17 Z M17 26 H28 V28 H17 Z" />
  </>,
  calendar: <>
    <rect className="ico-a" x="7" y="10" width="34" height="32" rx="7" />
    <rect className="ico-b" x="7" y="10" width="34" height="10" rx="5" />
    <rect className="ico-b" x="14" y="27" width="6" height="6" rx="1.5" />
    <rect className="ico-b" x="26" y="27" width="6" height="6" rx="1.5" />
  </>,
  pin: <>
    <path className="ico-a" d="M24 4 C15 4 10 11 10 19 C10 30 24 44 24 44 C24 44 38 30 38 19 C38 11 33 4 24 4 Z" />
    <circle className="ico-b" cx="24" cy="19" r="5.5" />
  </>,
  clock: <>
    <circle className="ico-a" cx="24" cy="24" r="19" />
    <path className="ico-b" d="M22 12 H26 V23 L33 27 L31 30 L22 25 Z" />
  </>,
  qr: <>
    <rect className="ico-a" x="6" y="6" width="14" height="14" rx="3" />
    <rect className="ico-a" x="28" y="6" width="14" height="14" rx="3" />
    <rect className="ico-a" x="6" y="28" width="14" height="14" rx="3" />
    <rect className="ico-b" x="27" y="27" width="5" height="5" />
    <rect className="ico-b" x="35" y="27" width="7" height="5" />
    <rect className="ico-b" x="27" y="35" width="5" height="7" />
    <rect className="ico-b" x="35" y="35" width="7" height="7" />
  </>,
  shield: <>
    <path className="ico-a" d="M24 4 L41 10 V22 C41 33 34 41 24 44 C14 41 7 33 7 22 V10 Z" />
    <path className="ico-b" d="M16 24 L22 30 L33 19 L36 22 L22 36 L13 27 Z" />
  </>,
  mail: <>
    <rect className="ico-a" x="5" y="10" width="38" height="28" rx="6" />
    <path className="ico-b" d="M8 14 L24 26 L40 14 L40 17 L24 29 L8 17 Z" />
  </>,
  phone: <>
    <rect className="ico-a" x="14" y="4" width="20" height="40" rx="6" />
    <rect className="ico-b" x="18" y="10" width="12" height="22" rx="2" />
    <circle className="ico-b" cx="24" cy="38" r="2.4" />
  </>,
  chat: <>
    <path className="ico-a" d="M8 12 Q8 8 12 8 H36 Q40 8 40 12 V28 Q40 32 36 32 H22 L14 40 V32 H12 Q8 32 8 28 Z" />
    <circle className="ico-b" cx="17" cy="20" r="2.6" />
    <circle className="ico-b" cx="24" cy="20" r="2.6" />
    <circle className="ico-b" cx="31" cy="20" r="2.6" />
  </>,
  news: <>
    <rect className="ico-a" x="6" y="9" width="36" height="30" rx="5" />
    <rect className="ico-b" x="12" y="15" width="14" height="10" rx="2" />
    <rect className="ico-b" x="30" y="15" width="6" height="3" />
    <rect className="ico-b" x="30" y="21" width="6" height="3" />
    <rect className="ico-b" x="12" y="29" width="24" height="3" />
  </>,
  menu: <path className="ico-a" d="M8 16 H40 V20 H8 Z M8 26 H40 V30 H8 Z" />,
  close: <path className="ico-a" d="M12 8 L24 20 L36 8 L40 12 L28 24 L40 36 L36 40 L24 28 L12 40 L8 36 L20 24 L8 12 Z" />,
  arrow: <path className="ico-a" d="M8 22 H32 L24 14 L27 11 L39 24 L27 37 L24 34 L32 26 H8 Z" />,
};

export function Icon({ name }: { name: IconName }) {
  return <svg className={`ico ico-${name}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false">{shapes[name]}</svg>;
}
