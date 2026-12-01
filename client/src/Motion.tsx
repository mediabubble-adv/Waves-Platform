import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

// Shared motion for page content, built on the Motion library.
// Elements rise and sharpen into view once as they enter the viewport; lists enter one after another.
// Reduced-motion users get the same content with no movement.
export const ease = [0.22, 1, 0.36, 1] as const;

type DataAttrs = { [key: `data-${string}`]: string | boolean | undefined };
export type BoxProps = React.HTMLAttributes<HTMLElement> & DataAttrs & {
  as?: 'div' | 'section' | 'article' | 'aside' | 'li' | 'ul' | 'ol' | 'p' | 'span' | 'h1' | 'h2' | 'h3';
  children?: React.ReactNode;
};

const rise = {
  hidden: { opacity: 0, y: 36, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease } },
};

// A single block that rises into view once.
export function Reveal({ as = 'div', delay = 0, children, ...rest }: BoxProps & { delay?: number }) {
  const reduce = useReducedMotion();
  const Plain = as as React.ElementType;
  if (reduce) return <Plain {...rest}>{children}</Plain>;
  const Animated = motion[as as 'div'] as React.ElementType;
  return <Animated
    {...rest}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, margin: '-60px' }}
    variants={{ hidden: rise.hidden, show: { ...rise.show, transition: { ...rise.show.transition, delay } } }}
  >{children}</Animated>;
}

// A list whose items enter one after another.
export function Stagger({ as = 'div', step = 0.1, children, ...rest }: BoxProps & { step?: number }) {
  const reduce = useReducedMotion();
  const Plain = as as React.ElementType;
  if (reduce) return <Plain {...rest}>{children}</Plain>;
  const Animated = motion[as as 'div'] as React.ElementType;
  return <Animated
    {...rest}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, margin: '-60px' }}
    variants={{ hidden: {}, show: { transition: { staggerChildren: step } } }}
  >{children}</Animated>;
}

// An item inside a Stagger. Its entrance is driven by the parent list.
export function StaggerItem({ as = 'div', children, ...rest }: BoxProps) {
  const Animated = motion[as as 'div'] as React.ElementType;
  return <Animated {...rest} variants={rise}>{children}</Animated>;
}
