// Wave reveal for page changes.
// The new page appears through a wavy edge that rises from the bottom of the screen.
// The shape is generated here as a clip-path keyframe, so it stays smooth at any screen size.
// Used by the View Transitions API (see router.ts). Without support, pages change instantly.

const SAMPLES = 32; // points along the edge; every keyframe uses the same count so they interpolate cleanly
const AMPLITUDE = 6; // wave height in percent of the screen
const CYCLES = 2.5; // crests across the screen width

const edgePolygon = (progress: number) => {
  // progress 0: edge at the bottom (nothing shown); 1: edge at the top (page fully shown).
  const base = 100 * (1 - progress);
  const amp = AMPLITUDE * (1 - progress);
  const points: string[] = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const x = (i / SAMPLES) * 100;
    const phase = progress * Math.PI * 2;
    const y = base + amp * Math.sin((x / 100) * Math.PI * 2 * CYCLES + phase);
    points.push(`${x.toFixed(2)}% ${Math.min(100, Math.max(0, y)).toFixed(2)}%`);
  }
  points.push('100% 100%', '0% 100%');
  return `polygon(${points.join(', ')})`;
};

const steps = [0, 0.25, 0.5, 0.75, 1];
const keyframeStops = steps.map(p => `${Math.round(p * 100)}% { clip-path: ${edgePolygon(p)}; }`).join('\n    ');

const css = `
  ::view-transition-old(root) { animation: waves-old 1.5s cubic-bezier(.65, 0, .35, 1) both; }
  ::view-transition-new(root) { animation: waves-reveal 1.5s cubic-bezier(.65, 0, .35, 1) both; }
  @keyframes waves-old {
    to { transform: scale(.97); opacity: .35; }
  }
  @keyframes waves-reveal {
    ${keyframeStops}
  }
`;

if (typeof document !== 'undefined' && !document.getElementById('wave-transition-style')) {
  const style = document.createElement('style');
  style.id = 'wave-transition-style';
  style.textContent = css;
  document.head.appendChild(style);
}
