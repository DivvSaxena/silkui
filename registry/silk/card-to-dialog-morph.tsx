'use client';
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI · Card to dialog morph · https://silkui.dev/components/card-to-dialog-morph
//
// How it works: the card and the dialog are both ordinary CSS layouts. When the
// dialog opens, both are measured once and a single spring value (0 = card,
// 1 = dialog) moves every shared piece between its two boxes. The window is a
// clip-path, the photo and each word only ever scale uniformly, so nothing is
// stretched, and one value means any moment can be reversed.
import { animate, cancelFrame, frame, useMotionValue, useReducedMotion } from 'motion/react';
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { silkFade, silkSoftSpring } from './silk-motion';
import './silk-tokens.css';
import styles from './card-to-dialog-morph.module.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface MorphImage {
  src: string;
  /** Read out in the dialog. The card itself is named by its category and title. */
  alt: string;
  /** Intrinsic size in pixels. Reserves space and keeps the photo undistorted. */
  width: number;
  height: number;
  /** Point to keep in view when cropped, in percent from the left and top. */
  focus?: [x: number, y: number];
}

export interface CardToDialogMorphProps {
  title: string;
  category?: string;
  image: MorphImage;
  /** The expanded content, below the image. */
  children: ReactNode;
  /** Optional layer over the card image. It fades out as the card opens. Keep it non-interactive. */
  cardContent?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Drag the image, or swipe down from the top of the article, to close. */
  dragToDismiss?: boolean;
  /** Open inside the nearest positioned parent instead of over the whole page. */
  contained?: boolean;
  closeLabel?: string;
  className?: string;
  dialogClassName?: string;
}

/* ---------------------------------- helpers --------------------------------- */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Pull = { offset: number; velocity: number; size: number };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixBox = (a: Box, b: Box, t: number): Box => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
/** Moves an element laid out at `to` so it appears at `at`. Uniform scale only. */
const place = (at: Box, to: Box) => `translate3d(${at.x - to.x}px, ${at.y - to.y}px, 0) scale(${at.w / (to.w || 1)})`;

const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

/**
 * Where a title word is at `t`, given the first word of the title. Words that stay on their line
 * travel straight. A word that changes line slides clear of its neighbour first, then rises into
 * place (or the reverse), so words never cross.
 */
export function wordBox(word: [Box, Box], first: [Box, Box], t: number): Box {
  const lead = mixBox(...first, t), straight = mixBox(...word, t);
  const line = (i: 0 | 1) => (word[i].y - first[i].y) / (first[i].h || 1);
  const drop = line(0) - line(1);
  if (Math.abs(drop) < 0.5) return straight;
  const across = drop > 0 ? smooth(t / 0.5) : 1 - smooth((1 - t) / 0.5);
  const up = drop > 0 ? smooth((t - 0.3) / 0.65) : 1 - smooth((0.7 - t) / 0.65);
  return {
    ...straight,
    x: lead.x + mix(word[0].x - first[0].x, word[1].x - first[1].x, across),
    y: lead.y + mix(word[0].y - first[0].y, word[1].y - first[1].y, up),
  };
}

/** Close on a long enough pull or a quick downward flick. A pull that is moving back up always stays open. */
export function shouldDismiss({ offset, velocity, size }: Pull): boolean {
  if (velocity < -250) return false;
  return offset > Math.min(size * 0.25, 180) || (offset > 16 && velocity > 650);
}

let locks = 0;
let unlockPage = () => {};
/** Page scroll lock shared by every instance. Keeps the scrollbar gutter, so nothing shifts. */
function lockScroll() {
  if (locks++ === 0) {
    const { style, clientWidth } = document.documentElement;
    const body = document.body.style;
    const before = [style.overflow, style.scrollbarGutter, body.paddingRight] as const;
    const bar = window.innerWidth - clientWidth;
    if (bar > 0) {
      if (CSS.supports('scrollbar-gutter', 'stable')) style.scrollbarGutter = 'stable';
      else body.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + bar}px`;
    }
    style.overflow = 'hidden';
    unlockPage = () => {
      [style.overflow, style.scrollbarGutter, body.paddingRight] = before;
    };
  }
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--locks === 0) unlockPage();
  };
}

/** For `contained`: everything beside the dialog, up to its positioned parent, becomes inert. */
function inertAround(dialog: HTMLElement) {
  const changed: HTMLElement[] = [];
  const stop = dialog.offsetParent;
  for (let node: HTMLElement | null = dialog; node && node !== stop; node = node.parentElement) {
    for (const el of node.parentElement?.children ?? []) {
      if (el === node || !(el instanceof HTMLElement) || el.inert) continue;
      el.inert = true;
      changed.push(el);
    }
  }
  return () => changed.forEach((el) => (el.inert = false));
}

/** How much of the card is hidden by scrolling or clipping parents: top, right, bottom, left. */
function hiddenEdges(card: HTMLElement, stop: Element | null) {
  const r = card.getBoundingClientRect();
  const edges = [0, 0, 0, 0];
  for (let el = card.parentElement; el && el !== stop && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).overflow === 'visible') continue;
    const c = el.getBoundingClientRect();
    [c.top - r.top, r.right - c.right, r.bottom - c.bottom, c.left - r.left].forEach((v, i) => (edges[i] = Math.max(edges[i]!, v)));
  }
  return edges;
}

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/* ------------------------------- shared pieces ------------------------------ */

/** The same markup in the card and the dialog. Words are separate so the title can rewrap in flight. */
function Heading({ title, category, id }: { title: string; category?: string; id?: string }) {
  const Title = id ? 'h2' : 'span';
  return (
    <span className={styles.heading}>
      {category && (
        <span className={styles.category}>
          <span data-part>{category}</span>
        </span>
      )}{' '}
      <Title id={id} className={styles.title}>
        {title.trim().split(/\s+/).map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span data-part>{word}</span>
          </Fragment>
        ))}
      </Title>
    </span>
  );
}

function Photo({ image, alt, lazy, ref }: { image: MorphImage; alt: string; lazy?: boolean; ref?: Ref<HTMLImageElement> }) {
  const [x, y] = image.focus ?? [50, 50];
  return (
    <span className={styles.photo} style={{ '--ratio': image.width / image.height, '--x': x / 100, '--y': y / 100 } as CSSProperties}>
      <img ref={ref} loading={lazy ? 'lazy' : undefined} src={image.src} alt={alt} width={image.width} height={image.height} decoding="sync" draggable={false} />
    </span>
  );
}

/* --------------------------------- component -------------------------------- */

interface Geometry {
  card: Box;
  dialog: Box;
  /** Card and dialog boxes of each shared piece, relative to its own container. */
  photo: [Box, Box];
  button: [Box, Box];
  parts: [Box, Box][];
  radius: [number, number];
  heroHeight: number;
  edges: number[];
}

export function CardToDialogMorph({
  title,
  category,
  image,
  children,
  cardContent,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  dragToDismiss = true,
  contained = false,
  closeLabel = 'Close',
  className,
  dialogClassName,
}: CardToDialogMorphProps) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  // The dialog stays mounted while it flies back to the card.
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  const reduced = useReducedMotion();
  const titleId = useId();
  const titleWords = title.trim().split(/\s+/).length;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLSpanElement>(null);
  const cardPhotoRef = useRef<HTMLImageElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const carrierRef = useRef<HTMLDivElement>(null);
  const cardShadowRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const extraRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const handleRef = useRef<HTMLSpanElement>(null);

  const progress = useMotionValue(defaultOpen || openProp ? 1 : 0);
  const fade = useMotionValue(1);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  // Everything the animation needs between renders. None of it is React state.
  const live = useRef({
    open,
    started: false,
    geometry: null as Geometry | null,
    scrollFrom: 0,
    dimLimit: 1,
    returnFocus: null as HTMLElement | null,
    unlock: () => {},
    uninert: () => {},
    gesture: null as null | { x: number; y: number; baseX: number; baseY: number; lead: number; dragging: boolean; log: [t: number, x: number, y: number][] },
  }).current;

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  /* ------------------------------ measure + paint ----------------------------- */

  const moving = () =>
    [surfaceRef.current!, photoRef.current!, scrimRef.current!, bodyRef.current!, storyRef.current!, closeRef.current!] as const;
  const dialogParts = () => [...heroRef.current!.querySelectorAll<HTMLElement>('[data-part]')];

  const measure = useCallback(() => {
    const dialog = dialogRef.current, card = cardRef.current;
    if (!dialog || !card) return;
    // Read the dialog's own layout with every transform removed. This happens before paint.
    for (const el of [carrierRef.current!, ...moving(), ...dialogParts()]) el.style.transform = 'none';
    const root = dialog.getBoundingClientRect();
    const zoom = root.width / dialog.offsetWidth || 1; // a scaled parent, in contained mode
    const box = (el: Element, from: { left: number; top: number }, scroll = 0): Box => {
      const r = el.getBoundingClientRect();
      return { x: (r.left - from.left) / zoom, y: (r.top - from.top) / zoom + scroll, w: r.width / zoom, h: r.height / zoom };
    };
    const surface = surfaceRef.current!;
    const cardRect = card.getBoundingClientRect(), surfaceRect = surface.getBoundingClientRect();
    const scroll = scrollerRef.current!.scrollTop;
    const parts = dialogParts();
    const cardScale = cardRect.width / card.offsetWidth / zoom || 1;
    live.geometry = {
      card: box(card, root),
      dialog: box(surface, root),
      photo: [box(cardPhotoRef.current!, cardRect), box(photoRef.current!, surfaceRect, scroll)],
      button: [box(badgeRef.current!, cardRect), box(closeRef.current!, surfaceRect)],
      parts: [...card.querySelectorAll('[data-part]')].slice(0, parts.length).map((el, i) => [box(el, cardRect), box(parts[i]!, surfaceRect, scroll)]),
      radius: [parseFloat(getComputedStyle(card).borderTopLeftRadius) * cardScale, parseFloat(getComputedStyle(carrierRef.current!).borderTopLeftRadius)],
      heroHeight: heroRef.current!.offsetHeight,
      edges: hiddenEdges(card, dialog.offsetParent).map((v) => v / zoom),
    };
    const shadow = cardShadowRef.current!.style;
    shadow.width = `${live.geometry.card.w}px`;
    shadow.height = `${live.geometry.card.h}px`;
    shadow.borderRadius = `${live.geometry.radius[0]}px`;
    extraRef.current!.style.width = shadow.width;
    extraRef.current!.style.height = shadow.height;
  }, [live]);

  const paint = useCallback(() => {
    const g = live.geometry, dialog = dialogRef.current;
    if (!g || !dialog) return;
    const t = progress.get();
    const x = dragX.get(), y = dragY.get();
    const pull = clamp(y / (g.dialog.h * 0.5));
    const [surface, photo, scrim, body, story, close] = moving();
    const radius = mix(g.radius[0], g.radius[1], t) + 14 * pull;

    dialog.style.opacity = String(fade.get());
    dialog.dataset.state = t === 1 ? 'open' : 'moving';
    carrierRef.current!.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0) scale(${1 - 0.12 * pull})` : '';
    backdropRef.current!.style.opacity = String(Math.min(live.dimLimit, clamp(t) * (1 - 0.8 * pull)));
    cardShadowRef.current!.style.opacity = String(clamp(1 - t));
    shadowRef.current!.style.opacity = String(clamp(t));
    handleRef.current!.style.opacity = String(clamp((t - 0.7) / 0.3));
    extraRef.current!.style.opacity = String(clamp(1 - t * 4));
    close.style.setProperty('--turn', String(clamp((t - 0.25) / 0.5)));
    shadowRef.current!.style.borderRadius = `${radius}px`;

    if (t === 1) {
      // At rest the dialog is plain CSS again, so it stays sharp and responsive.
      for (const el of [surface, photo, scrim, body, story, close, shadowRef.current!, ...dialogParts()]) el.style.transform = '';
      surface.style.clipPath = '';
      story.style.opacity = '';
      surface.style.borderRadius = pull ? `${radius}px` : '';
      return;
    }

    if (!live.open) {
      // Follow the card if the page scrolls underneath, and rewind the article on the way.
      const root = dialog.getBoundingClientRect(), card = cardRef.current!.getBoundingClientRect();
      const zoom = root.width / dialog.offsetWidth || 1;
      g.card.x = (card.left - root.left) / zoom;
      g.card.y = (card.top - root.top) / zoom;
      scrollerRef.current!.scrollTop = live.scrollFrom * clamp((t - 0.3) / 0.7);
    }

    const win = mixBox(g.card, g.dialog, t);
    const heroHeight = mix(g.card.h, g.heroHeight, t);
    const [top, right, bottom, left] = g.edges.map((e) => Math.max(0, e * (1 - t))) as [number, number, number, number];
    const scale = win.w / g.dialog.w;
    const at = `translate3d(${win.x - g.dialog.x}px, ${win.y - g.dialog.y}px, 0)`;

    surface.style.transform = at;
    surface.style.borderRadius = '0';
    surface.style.clipPath = `inset(${top}px ${g.dialog.w - win.w + right}px ${g.dialog.h - win.h + bottom}px ${left}px round ${Math.max(0, radius)}px)`;
    cardShadowRef.current!.style.transform = `${at} scale(${win.w / g.card.w}, ${win.h / g.card.h})`;
    shadowRef.current!.style.transform = `${at} scale(${scale}, ${win.h / g.dialog.h})`;

    photo.style.transform = place(mixBox(...g.photo, t), g.photo[1]);
    scrim.style.transform = `scale(${scale}, ${heroHeight / g.heroHeight})`;
    const first = g.parts.length - titleWords;
    dialogParts().forEach((el, i) => {
      const pair = g.parts[i];
      if (pair) el.style.transform = place(i < first ? mixBox(...pair, t) : wordBox(pair, g.parts[first]!, t), pair[1]);
    });
    close.style.transform = place(mixBox(...g.button, t), g.button[1]);
    body.style.transform = `translate3d(0, ${heroHeight - g.heroHeight}px, 0) scale(${scale})`;
    story.style.transform = `translate3d(0, ${(1 - t) * 24}px, 0)`;
    story.style.opacity = String(clamp((t - 0.35) / 0.5));
  }, [live, progress, fade, dragX, dragY, titleWords]);

  // One paint per frame, however many values changed.
  useEffect(() => {
    const schedule = () => frame.render(paint);
    const off = [progress, fade, dragX, dragY].map((v) => v.on('change', schedule));
    return () => {
      off.forEach((stop) => stop());
      cancelFrame(paint);
    };
  }, [paint, progress, fade, dragX, dragY]);

  /* -------------------------------- open + close ------------------------------- */

  const spring = { ...silkSoftSpring, restDelta: 0.0005, restSpeed: 0.01 };
  const finish = () => {
    if (!live.open) setPresent(false);
  };

  const beginOpen = (dialog: HTMLDialogElement) => {
    const first = !live.started;
    const active = document.activeElement as HTMLElement | null;
    if (!dialog.contains(active)) live.returnFocus = active && active !== document.body ? active : triggerRef.current;
    dialog.inert = false;
    if (contained) {
      dialog.setAttribute('open', '');
      live.uninert();
      live.uninert = inertAround(dialog);
    } else if (!dialog.matches(':modal')) {
      dialog.removeAttribute('popover'); // still flying back: rejoin as a modal
      dialog.showModal();
      live.unlock();
      live.unlock = lockScroll();
    }
    live.dimLimit = 1;
    scrollerRef.current?.focus({ preventScroll: true });
    if (reduced) {
      if (progress.get() !== 1) fade.jump(0);
      progress.jump(1);
      animate(fade, 1, silkFade);
    } else {
      fade.jump(1);
      if (first && defaultOpen) progress.jump(1);
      animate(progress, 1, spring);
    }
    measure();
    paint();
  };

  const beginClose = (dialog: HTMLDialogElement) => {
    live.gesture = null;
    live.scrollFrom = scrollerRef.current!.scrollTop;
    live.dimLimit = Number(backdropRef.current!.style.opacity || 1);
    // Hand the page back right away. The dialog finishes its flight as a non-modal, inert layer.
    live.uninert();
    if (!contained && 'popover' in dialog) {
      if (dialog.open) dialog.close();
      dialog.setAttribute('popover', 'manual');
      dialog.showPopover();
    }
    live.unlock();
    dialog.inert = true;
    const target = live.returnFocus?.isConnected ? live.returnFocus : triggerRef.current;
    target?.focus({ preventScroll: true });

    for (const v of [dragX, dragY]) if (v.get() && !v.isAnimating()) animate(v, 0, { ...silkSoftSpring, velocity: 0 });
    measure();
    const card = cardRef.current?.getBoundingClientRect();
    if (reduced || !card?.width) animate(fade, 0, { ...silkFade, onComplete: finish });
    else animate(progress, 0, { ...spring, onComplete: finish });
    paint();
  };

  useIsoLayoutEffect(() => {
    live.open = open;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) beginOpen(dialog);
    else if (live.started) beginClose(dialog);
    live.started = true;
  }, [open]);

  useEffect(
    () => () => {
      live.unlock();
      live.uninert();
      for (const v of [progress, fade, dragX, dragY]) v.stop();
    },
    [live, progress, fade, dragX, dragY],
  );

  // Stay aligned when the window, the container or the card changes size.
  useEffect(() => {
    const dialog = dialogRef.current, trigger = triggerRef.current;
    if (!present || !dialog || !trigger) return;
    const observer = new ResizeObserver(() => {
      measure();
      paint();
    });
    observer.observe(dialog);
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [present, measure, paint]);

  /* -------------------------------- drag to close ------------------------------ */

  const canDrag = dragToDismiss && !reduced;

  const grab = (x: number, y: number, time: number) => {
    live.gesture = { x, y, baseX: 0, baseY: 0, lead: 0, dragging: false, log: [[time, x, y]] };
  };
  const pickUp = (x: number, y: number) => {
    const g = live.gesture!;
    // `lead` is what the finger covered before pick up. A fast flick can be nearly all lead.
    Object.assign(g, { dragging: true, lead: y - g.y, x, y, baseX: dragX.get(), baseY: dragY.get() });
    dragX.stop();
    dragY.stop();
    if (!g.baseX && !g.baseY) {
      // Shrink around the finger, so the point you grabbed stays under it.
      const r = carrierRef.current!.getBoundingClientRect();
      carrierRef.current!.style.transformOrigin = `${((x - r.left) / r.width) * 100}% ${((y - r.top) / r.height) * 100}%`;
    }
  };
  // Recent positions, for the release speed. Includes moves before pick up, so press, pause, flick works.
  const track = (x: number, y: number, time: number) => {
    const g = live.gesture!;
    g.log = [...g.log.filter(([t]) => time - t < 90), [time, x, y]];
  };
  const drag = (x: number, y: number, time: number) => {
    const g = live.gesture!;
    track(x, y, time);
    const down = g.baseY + y - g.y;
    dragX.set(g.baseX + x - g.x);
    dragY.set(down > 0 ? down : down * 0.15);
  };
  const release = (time: number, cancelled = false) => {
    const g = live.gesture;
    live.gesture = null;
    if (!g?.dragging) return;
    const from = g.log.find(([t]) => time - t < 90), last = g.log.at(-1)!;
    const span = from ? (last[0] - from[0]) / 1000 : 0;
    const speed = (i: 1 | 2) => (span > 0 && !cancelled ? Math.max(-2400, Math.min(2400, (last[i] - from![i]) / span)) : 0);
    const velocity = speed(2);
    const dismiss = !cancelled && shouldDismiss({ offset: dragY.get() + g.lead, velocity, size: live.geometry?.dialog.h ?? 0 });
    // The pull always springs home. When dismissing, the morph back to the card plays on top of it.
    animate(dragX, 0, { ...silkSoftSpring, velocity: speed(1) });
    animate(dragY, 0, { ...silkSoftSpring, velocity });
    if (dismiss) setOpen(false);
  };

  // Mouse and pen: the photo is the drag surface, so article text stays selectable.
  const mouse = canDrag && {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch' || e.button !== 0 || !e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      grab(e.clientX, e.clientY, e.timeStamp);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const g = live.gesture;
      if (!g || e.pointerType === 'touch') return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.dragging && dy > 4 && dy > Math.abs(dx)) pickUp(e.clientX, e.clientY);
      (g.dragging ? drag : track)(e.clientX, e.clientY, e.timeStamp);
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => e.pointerType !== 'touch' && release(e.timeStamp),
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => e.pointerType !== 'touch' && release(e.timeStamp, true),
  };

  // Touch: decided on the first move. At the top and heading down it is ours, otherwise the browser scrolls.
  const touch = useRef({ grab, pickUp, drag, release });
  touch.current = { grab, pickUp, drag, release };
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!present || !canDrag || !scroller) return;
    const atTop = (target: EventTarget | null) => {
      if (!(target instanceof Element) || target.closest('input, textarea, select, [data-no-drag]')) return false;
      for (let el: Element | null = target; el && scroller.contains(el); el = el.parentElement) if (el.scrollTop >= 1) return false; // can rest a hair above 0
      return true;
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) return touch.current.release(e.timeStamp, true);
      const p = e.touches[0]!;
      touch.current.grab(p.clientX, p.clientY, e.timeStamp);
    };
    const move = (e: TouchEvent) => {
      const g = live.gesture, p = e.touches[0]!;
      if (!g) return;
      if (!g.dragging) {
        const dx = p.clientX - g.x, dy = p.clientY - g.y;
        if (!dx && !dy) return;
        if (!e.cancelable || dy <= Math.abs(dx) || !atTop(e.target)) {
          live.gesture = null;
          return;
        }
        touch.current.pickUp(p.clientX, p.clientY);
      }
      e.preventDefault();
      touch.current.drag(p.clientX, p.clientY, e.timeStamp);
    };
    const end = (e: TouchEvent) => touch.current.release(e.timeStamp);
    const cancel = (e: TouchEvent) => touch.current.release(e.timeStamp, true);
    scroller.addEventListener('touchstart', start, { passive: true });
    scroller.addEventListener('touchmove', move, { passive: false });
    scroller.addEventListener('touchend', end);
    scroller.addEventListener('touchcancel', cancel);
    return () => {
      scroller.removeEventListener('touchstart', start);
      scroller.removeEventListener('touchmove', move);
      scroller.removeEventListener('touchend', end);
      scroller.removeEventListener('touchcancel', cancel);
    };
  }, [present, canDrag, live]);

  /* ---------------------------------- keyboard --------------------------------- */

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === 'Tab') {
      const stops = [...e.currentTarget.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => el.getClientRects().length > 0);
      const [edge, wrap] = e.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
      if (document.activeElement === edge) {
        e.preventDefault();
        wrap?.focus();
      } else {
        // Safari skips buttons and links by default, so it can step out before reaching the edge.
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) wrap?.focus();
        });
      }
    }
  };

  return (
    <div className={`${styles.root} ${className ?? ''}`} data-silk="card-to-dialog-morph">
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-away={(present && !reduced) || undefined}
        onClick={() => setOpen(true)}
      >
        <span ref={cardRef} className={styles.card}>
          <Photo ref={cardPhotoRef} image={image} alt="" lazy />
          <span className={styles.scrim} />
          {cardContent && <span className={styles.extra}>{cardContent}</span>}
          <Heading title={title} category={category} />
          <span ref={badgeRef} className={styles.button} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15" />
            </svg>
          </span>
        </span>
      </button>

      {present && (
        <dialog
          ref={dialogRef}
          className={`${styles.overlay} ${contained ? styles.contained : ''}`}
          aria-modal="true"
          aria-labelledby={titleId}
          onKeyDown={onKeyDown}
          onCancel={(e) => {
            if (e.target !== e.currentTarget) return;
            e.preventDefault();
            setOpen(false);
          }}
          onClose={(e) => {
            // The browser may close a modal by itself, for example with a second back gesture.
            if (e.target === e.currentTarget && live.open && !e.currentTarget.open) setOpen(false);
          }}
        >
          <div ref={backdropRef} className={styles.backdrop} onClick={() => setOpen(false)} aria-hidden="true" data-backdrop />
          <div ref={carrierRef} className={`${styles.carrier} ${dialogClassName ?? ''}`}>
            <div ref={cardShadowRef} className={styles.cardShadow} />
            <div ref={shadowRef} className={styles.shadow} />
            <div ref={surfaceRef} className={styles.surface}>
              <button ref={closeRef} type="button" className={`${styles.button} ${styles.close}`} aria-label={closeLabel} onClick={() => setOpen(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path className={styles.arrow} d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15" />
                  <path className={styles.cross} d="m7.5 7.5 9 9m0-9-9 9" />
                </svg>
              </button>
              <div ref={scrollerRef} className={styles.scroller} tabIndex={0} role="group" aria-labelledby={titleId}>
                <div ref={heroRef} className={styles.hero} data-draggable={canDrag || undefined} {...mouse}>
                  <Photo ref={photoRef} image={image} alt={image.alt} />
                  <div ref={scrimRef} className={styles.scrim} />
                  <Heading title={title} category={category} id={titleId} />
                </div>
                <div ref={bodyRef} className={styles.body}>
                  <div ref={storyRef} className={styles.story}>
                    {children}
                  </div>
                </div>
              </div>
              <div ref={extraRef} className={styles.extra} aria-hidden="true" inert>
                {cardContent}
              </div>
              {canDrag && <span ref={handleRef} className={styles.handle} aria-hidden="true" />}
              {!canDrag && <span ref={handleRef} hidden />}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

export default CardToDialogMorph;
