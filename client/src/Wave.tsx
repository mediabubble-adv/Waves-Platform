import React from 'react';

// Shared wave edge for the homepage panels and destination heroes.
// Two layers drift at different speeds; each is masked with the same wave tile from styles.css.
export function WaveEdge({ tone }: { tone: 'sea' | 'aqua' | 'shell' }) {
  return <div className={`hm-wave tone-${tone}`} aria-hidden="true">
    <div className="hm-wave-layer hm-wave-back" />
    <div className="hm-wave-layer hm-wave-front" />
  </div>;
}
