import React from 'react';
import Waves from './react-bits/Waves';
import RippleGrid from './react-bits/RippleGrid';

// Homepage backdrop: flowing lines that sway and bend toward the cursor.
// Fixed behind the page (z-index -1), so it moves with the whole homepage.
export function HomeBackdrop() {
  return <div style={{ position: 'fixed', inset: 0, zIndex: -1 }} aria-hidden="true">
    <Waves
      lineColor="#16b8b0"
      accentColor="#103e45"
      spacing={16}
      lineWidth={1}
      amplitude={26}
      twist={0.8}
      speed={0.7}
      mouseRadius={200}
      mouseStrength={0.9}
      opacity={0.15}
      lightMode
    />
  </div>;
}

// Destination hero backdrop: a rippling grid behind the hero text.
// The hero is dark teal, so lightMode stays off here (white lines on dark).
export function HeroBackdrop() {
  return <div className="hero-backdrop" aria-hidden="true">
    <RippleGrid color="#ffffff" cellSize={48} rippleStrength={1} autoRipple="center" lineWidth={1.4} glow={1} opacity={1} />
  </div>;
}
