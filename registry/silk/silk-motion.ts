// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI shared motion presets.
import type { Transition } from 'motion/react';

export const silkSpring: Transition = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 };
export const silkSoftSpring: Transition = { type: 'spring', stiffness: 300, damping: 32 };
export const silkEase = [0.22, 1, 0.36, 1] as const;
export const silkFade: Transition = { duration: 0.16, ease: silkEase };
export const instant: Transition = { duration: 0 };

/** Returns the spring, or an instant/fade transition when motion is reduced. */
export function motionFor(reduced: boolean | null, transition: Transition = silkSpring): Transition {
  return reduced ? silkFade : transition;
}

/** True on Apple platforms, where "mod" means the Command key. */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? '';
  return /mac|iphone|ipad|ipod/i.test(p);
}
