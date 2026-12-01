// Types for the React Bits RippleGrid component (RippleGrid.jsx). Props mirror its defaults.
import type { ComponentType } from 'react';

export interface RippleGridProps {
  color?: string;
  variant?: 'lines' | 'dots' | 'cross';
  cellSize?: number;
  lineWidth?: number;
  glow?: number;
  rippleStrength?: number;
  rippleSpeed?: number;
  rippleSize?: number;
  autoRipple?: 'center' | 'random' | 'none';
  rippleInterval?: number;
  tilt?: number;
  rotation?: number;
  mouseInteraction?: boolean;
  clickRipple?: boolean;
  intro?: boolean;
  fade?: number;
  opacity?: number;
  lightMode?: boolean;
  paused?: boolean;
  dpr?: number;
  className?: string;
}

declare const RippleGrid: ComponentType<RippleGridProps>;
export default RippleGrid;
export { RippleGrid };
