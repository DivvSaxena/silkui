'use client';
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI · Command palette · https://silkui.dev/components/command-palette
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
import { motionFor, silkSpring } from './silk-motion';
import './silk-tokens.css';
import styles from './command-palette.module.css';

export interface CommandAction {
  id: string;
  label: string;
  group?: string;
  hint?: string;
  keywords?: string[];
  shortcut?: string[];
  icon?: ReactNode;
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  actions: CommandAction[];
  /** "mod+k" by default. "mod" accepts Cmd or Ctrl. false disables the global shortcut. */
  hotkey?: string | false;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (action: CommandAction) => void;
  placeholder?: string;
  emptyText?: string;
  /** Position the overlay inside the nearest positioned parent instead of the viewport. */
  contained?: boolean;
  className?: string;
}

interface Hotkey {
  key: string;
  mod: boolean;
  shift: boolean;
  alt: boolean;
}

function parseHotkey(h: string): Hotkey {
  const parts = h.toLowerCase().split('+').map((p) => p.trim());
  return {
    key: parts[parts.length - 1] ?? 'k',
    mod: parts.includes('mod') || parts.includes('cmd') || parts.includes('ctrl'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt') || parts.includes('option'),
  };
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
}

function matches(action: CommandAction, terms: string[]): number {
  if (terms.length === 0) return 1;
  const label = action.label.toLowerCase();
  const hay = [label, action.group ?? '', action.hint ?? '', ...(action.keywords ?? [])].join(' ').toLowerCase();
  let score = 0;
  for (const t of terms) {
    if (!hay.includes(t)) return 0;
    score += label.startsWith(t) ? 3 : label.includes(t) ? 2 : 1;
  }
  return score;
}

export function CommandPalette({
  actions,
  hotkey = 'mod+k',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  placeholder = 'Search actions…',
  emptyText = 'No matching actions',
  contained = false,
  className,
}: CommandPaletteProps) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // Global shortcut. Ignored while typing in other fields so it never steals input.
  useEffect(() => {
    if (hotkey === false) return;
    const hk = parseHotkey(hotkey);
    const onKey = (e: globalThis.KeyboardEvent) => {
      // Cmd on Apple platforms, Ctrl elsewhere. Either is accepted so remote desktops and odd keyboards still work.
      const modPressed = e.metaKey || e.ctrlKey;
      if (e.key.toLowerCase() !== hk.key || modPressed !== hk.mod || e.shiftKey !== hk.shift || e.altKey !== hk.alt) return;
      if (!open && isTypingTarget(e.target)) return;
      e.preventDefault();
      setOpen(!open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hotkey, open, setOpen]);

  // Reset during render the moment the palette opens, so keys pressed right
  // after opening are never undone by a later effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery('');
      setActive(0);
    }
  }

  // Focus before paint on open, restore focus on close.
  useIsoLayoutEffect(() => {
    if (open) {
      // Remember what had focus, whether we were opened by the hotkey or a controlled prop.
      const active = document.activeElement as HTMLElement | null;
      if (active && !active.closest('[role="dialog"]')) returnFocus.current = active;
      inputRef.current?.focus();
      return undefined;
    }
    const el = returnFocus.current;
    if (el && typeof el.focus === 'function' && document.contains(el)) el.focus();
    returnFocus.current = null;
    return undefined;
  }, [open]);

  const terms = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const results = useMemo(() => {
    const scored = actions
      .map((a, index) => ({ a, index, score: matches(a, terms) }))
      .filter((r) => r.score > 0);
    if (terms.length) scored.sort((x, y) => y.score - x.score || x.index - y.index);
    // Keep groups together in the order they first appear.
    const order: string[] = [];
    for (const r of scored) {
      const g = r.a.group ?? '';
      if (!order.includes(g)) order.push(g);
    }
    return order.flatMap((g) => scored.filter((r) => (r.a.group ?? '') === g).map((r) => r.a));
  }, [actions, terms]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (action: CommandAction | undefined) => {
    if (!action) return;
    setOpen(false);
    action.onSelect?.();
    onSelect?.(action);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = results.length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (n) setActive((i) => (i + 1) % n);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (n) setActive((i) => (i - 1 + n) % n);
        break;
      case 'Home':
        if (n) { e.preventDefault(); setActive(0); }
        break;
      case 'End':
        if (n) { e.preventDefault(); setActive(n - 1); }
        break;
      case 'Enter':
        e.preventDefault();
        run(results[active]);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        if (query) {
          setQuery('');
          setActive(0);
        } else setOpen(false);
        break;
      case 'Tab':
        // Focus stays in the input: the list is navigated with the arrow keys.
        e.preventDefault();
        break;
    }
  };

  const listboxId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;
  let lastGroup: string | undefined;

  return (
    <AnimatePresence>
      {open && (
        <div className={`${styles.overlay} ${contained ? styles.contained : ''} ${className ?? ''}`} onKeyDown={onKeyDown}>
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onMouseDown={() => setOpen(false)}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className={styles.panel}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -4 }}
            transition={motionFor(reduced, silkSpring)}
          >
            <div className={styles.search}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className={styles.searchIcon}>
                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                className={styles.input}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder={placeholder}
                role="combobox"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={results.length ? optionId(active) : undefined}
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className={styles.esc}>Esc</kbd>
            </div>
            <div ref={listRef} id={listboxId} role="listbox" aria-label="Actions" className={styles.list}>
              {results.length === 0 && <div className={styles.empty}>{emptyText}</div>}
              {results.map((a, i) => {
                const header = a.group && a.group !== lastGroup ? a.group : null;
                lastGroup = a.group;
                return (
                  <div key={a.id} role="presentation">
                    {header && (
                      <div className={styles.group} role="presentation">
                        {header}
                      </div>
                    )}
                    <div
                      id={optionId(i)}
                      data-index={i}
                      role="option"
                      aria-selected={i === active}
                      className={styles.option}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => run(a)}
                    >
                      {i === active && (
                        <motion.span
                          layoutId={`${id}-highlight`}
                          className={styles.highlight}
                          transition={reduced ? { duration: 0 } : silkSpring}
                        />
                      )}
                      {a.icon && <span className={styles.icon}>{a.icon}</span>}
                      <span className={styles.label}>{a.label}</span>
                      {a.hint && <span className={styles.hint}>{a.hint}</span>}
                      {a.shortcut && (
                        <span className={styles.shortcut} aria-label={`Shortcut ${a.shortcut.join(' then ')}`}>
                          {a.shortcut.map((k) => (
                            <kbd key={k}>{k}</kbd>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className={styles.footer} aria-hidden="true">
              <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
              <span><kbd>↵</kbd> run</span>
            </div>
            <div className={styles.srOnly} aria-live="polite">
              {results.length === 1 ? '1 action' : `${results.length} actions`}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CommandPalette;
