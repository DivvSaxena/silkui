'use client';
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI · Logo rotator · https://silkui.dev/components/logo-rotator
// The MIT license covers this component's code only. Logos you pass in remain
// the property of their owners and keep their own terms.
import { motion, useReducedMotion, type Transition } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './silk-tokens.css';
import styles from './logo-rotator.module.css';

export interface RotatorLogo {
  /** Stable key, e.g. "claude". */
  id: string;
  /** Name used in the accessible label when the rotator is not decorative. */
  label: string;
  /** Any inline SVG or React node. Use `src` instead for an image URL. */
  icon?: ReactNode;
  /** Image URL (SVG, PNG or WebP) used when no `icon` is given. */
  src?: string;
  /** Tile background. Any CSS background, gradients included. */
  background?: string;
  /** Icon colour, for icons that use currentColor. */
  color?: string;
  /** Icon size as a share of the tile, 0 to 1. */
  scale?: number;
}

export interface LogoRotatorProps {
  logos: RotatorLogo[];
  /** Milliseconds each logo stays before the next one springs in. */
  interval?: number;
  /** Resting tilt of the tile in degrees. */
  tilt?: number;
  /** Tile size. `em` keeps it in step with surrounding text. */
  size?: string;
  /** Controlled pause. */
  paused?: boolean;
  /** Called with the index of the logo now showing. */
  onChange?: (index: number) => void;
  /** Decorative by default (hidden from screen readers). Set false to announce the set of logos once. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Phase = 'active' | 'leaving' | 'waiting';

const enter: Transition = {
  type: 'spring', stiffness: 360, damping: 20, mass: 0.9,
  opacity: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
};
const leave: Transition = {
  type: 'spring', stiffness: 300, damping: 30,
  opacity: { duration: 0.18, ease: [0.4, 0, 1, 1] },
};
const snap: Transition = { duration: 0 };

/** Pure helper so the rotation order is testable without a DOM. */
export function nextIndex(current: number, count: number): number {
  return count <= 0 ? 0 : (current + 1) % count;
}

export function LogoRotator({
  logos,
  interval = 2400,
  tilt = -8,
  size = '0.92em',
  paused = false,
  onChange,
  decorative = true,
  className,
  style,
}: LogoRotatorProps) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLSpanElement>(null);
  const [{ index, prev }, setPos] = useState<{ index: number; prev: number | null }>({ index: 0, prev: null });
  const [visible, setVisible] = useState(true);
  const count = logos.length;
  const running = !paused && !reduced && visible && count > 1;

  // Only animate while on screen and while the tab is visible.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let inView = true;
    const update = () => setVisible(inView && document.visibilityState === 'visible');
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => { inView = !!e?.isIntersecting; update(); });
    io?.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setPos((p) => ({ index: nextIndex(p.index, count), prev: p.index }));
    }, Math.max(600, interval));
    return () => window.clearInterval(id);
  }, [running, interval, count]);

  const changed = useRef(onChange);
  changed.current = onChange;
  useEffect(() => { changed.current?.(index); }, [index]);

  if (count === 0) return null;
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': logos.map((l) => l.label).join(', ') };

  const pose = (phase: Phase) =>
    phase === 'active'
      ? { opacity: 1, y: '0%', rotate: tilt, scale: 1 }
      : phase === 'leaving'
        ? { opacity: 0, y: '-14%', rotate: tilt + 15, scale: 0.82 }
        : { opacity: 0, y: '16%', rotate: tilt - 10, scale: 0.6 };

  return (
    <span
      ref={root}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{ ...style, ['--lr-size' as string]: size }}
      data-silk="logo-rotator"
      data-index={index}
      data-state={running ? 'running' : 'paused'}
      {...a11y}
    >
      {logos.map((logo, i) => {
        const phase: Phase = i === index ? 'active' : i === prev ? 'leaving' : 'waiting';
        return (
          <motion.span
            key={logo.id}
            className={styles.tile}
            data-logo={logo.id}
            data-phase={phase}
            initial={false}
            animate={pose(phase)}
            transition={reduced ? snap : phase === 'active' ? enter : phase === 'leaving' ? leave : snap}
            style={{
              background: logo.background ?? '#fff',
              color: logo.color ?? 'currentColor',
              ['--lr-icon' as string]: `${Math.round((logo.scale ?? 0.68) * 100)}%`,
            }}
          >
            {logo.icon ?? (logo.src ? <img src={logo.src} alt="" draggable={false} /> : null)}
          </motion.span>
        );
      })}
    </span>
  );
}

export default LogoRotator;
