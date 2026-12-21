'use client';
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI · Notification stack · https://silkui.dev/components/notification-stack
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { silkSpring } from './silk-motion';
import './silk-tokens.css';
import styles from './notification-stack.module.css';

export type NoticeTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface Notice {
  id: string;
  title: string;
  body?: string;
  tone?: NoticeTone;
  time?: string;
}

export interface NotificationStackProps {
  notices: Notice[];
  onDismiss: (id: string) => void;
  onUndo?: () => void;
  canUndo?: boolean;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  visibleCount?: number;
  label?: string;
  className?: string;
}

const CARD_H = 64;
const GAP = 8;
const PEEK = 10;

/** State helper: push, dismiss and undo, with props ready to spread onto <NotificationStack />. */
export function useNotificationStack(initial: Notice[] = []) {
  const [notices, setNotices] = useState<Notice[]>(initial);
  const [last, setLast] = useState<{ notice: Notice; index: number } | null>(null);
  const counter = useRef(0);

  const push = useCallback((n: Omit<Notice, 'id'> & { id?: string }) => {
    counter.current += 1;
    const notice: Notice = { ...n, id: n.id ?? `n-${Date.now().toString(36)}-${counter.current}` };
    setNotices((list) => [notice, ...list]);
    return notice.id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setNotices((list) => {
      const index = list.findIndex((n) => n.id === id);
      if (index === -1) return list;
      setLast({ notice: list[index]!, index });
      return list.filter((n) => n.id !== id);
    });
  }, []);

  const undo = useCallback(() => {
    setLast((l) => {
      if (l) {
        setNotices((list) => {
          if (list.some((n) => n.id === l.notice.id)) return list;
          const next = [...list];
          next.splice(Math.min(l.index, next.length), 0, l.notice);
          return next;
        });
      }
      return null;
    });
  }, []);

  const reset = useCallback((list: Notice[]) => {
    setNotices(list);
    setLast(null);
  }, []);

  return {
    notices,
    push,
    dismiss,
    undo,
    reset,
    canUndo: last !== null,
    props: { notices, onDismiss: dismiss, onUndo: undo, canUndo: last !== null },
  };
}

const toneLabel: Record<NoticeTone, string> = { neutral: 'Info', success: 'Success', warning: 'Warning', danger: 'Error' };

export function NotificationStack({
  notices,
  onDismiss,
  onUndo,
  canUndo = false,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  visibleCount = 3,
  label = 'Notifications',
  className,
}: NotificationStackProps) {
  const [expandedState, setExpandedState] = useState(defaultExpanded);
  const expanded = expandedProp ?? expandedState;
  const reduced = useReducedMotion();
  const id = useId();
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const prevIds = useRef(notices.map((n) => n.id));

  const setExpanded = (next: boolean) => {
    if (expandedProp === undefined) setExpandedState(next);
    onExpandedChange?.(next);
  };

  // Announce additions and removals politely.
  useEffect(() => {
    const prev = prevIds.current;
    const added = notices.filter((n) => !prev.includes(n.id));
    const removed = prev.length - (notices.length - added.length);
    if (added[0]) setAnnouncement(`New notification: ${added[0].title}`);
    else if (removed > 0) setAnnouncement(`Notification dismissed. ${notices.length} left.`);
    prevIds.current = notices.map((n) => n.id);
  }, [notices]);

  const focusCard = (index: number) => {
    const n = notices[Math.max(0, Math.min(index, notices.length - 1))];
    if (n) cardRefs.current.get(n.id)?.focus();
    else toggleRef.current?.focus();
  };

  const dismissAt = (index: number, viaKeyboard = false) => {
    const n = notices[index];
    if (!n) return;
    onDismiss(n.id);
    if (viaKeyboard) {
      const nextId = notices[index + 1]?.id ?? notices[index - 1]?.id;
      requestAnimationFrame(() => {
        const el = nextId ? cardRefs.current.get(nextId) : null;
        (el ?? toggleRef.current)?.focus();
      });
    }
  };

  const onRegionKey = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && canUndo && onUndo) {
      e.preventDefault();
      onUndo();
      return;
    }
    if (e.key === 'Escape' && expanded) {
      e.preventDefault();
      setExpanded(false);
      toggleRef.current?.focus();
    }
  };

  const onCardKey = (e: KeyboardEvent, index: number) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      dismissAt(index, true);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!expanded) setExpanded(true);
      focusCard(index + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCard(index - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && !expanded && e.target === e.currentTarget) {
      e.preventDefault();
      setExpanded(true);
    }
  };

  const shown = expanded ? notices.length : Math.min(notices.length, visibleCount);
  const height = notices.length === 0 ? 0 : expanded ? notices.length * (CARD_H + GAP) - GAP : CARD_H + (shown - 1) * PEEK;

  return (
    <section className={`${styles.root} ${className ?? ''}`} aria-label={label} onKeyDown={onRegionKey}>
      <div className={styles.bar}>
        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          onClick={() => setExpanded(!expanded)}
          disabled={notices.length === 0}
        >
          <span>
            {notices.length} {notices.length === 1 ? 'notification' : 'notifications'}
          </span>
          <svg aria-hidden="true" viewBox="0 0 16 16" className={styles.chev} data-open={expanded || undefined}>
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <AnimatePresence initial={false}>
          {canUndo && onUndo && (
            <motion.button
              type="button"
              className={styles.undo}
              onClick={onUndo}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
            >
              Undo
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <motion.ul
        id={`${id}-list`}
        className={styles.list}
        animate={{ height }}
        initial={false}
        transition={reduced ? { duration: 0 } : silkSpring}
        onClick={() => !expanded && notices.length > 1 && setExpanded(true)}
      >
        <AnimatePresence initial={false}>
          {notices.map((n, i) => {
            const hidden = !expanded && i >= visibleCount;
            const y = expanded ? i * (CARD_H + GAP) : Math.min(i, visibleCount - 1) * PEEK;
            const scale = expanded || reduced ? 1 : 1 - Math.min(i, visibleCount - 1) * 0.05;
            const front = expanded || i === 0;
            const tone = n.tone ?? 'neutral';
            return (
              <motion.li
                key={n.id}
                ref={(el: HTMLLIElement | null) => {
                  if (el) cardRefs.current.set(n.id, el);
                  else cardRefs.current.delete(n.id);
                }}
                className={styles.card}
                data-tone={tone}
                tabIndex={front && !hidden ? 0 : -1}
                aria-hidden={hidden || undefined}
                aria-label={`${toneLabel[tone]}: ${n.title}${n.body ? `. ${n.body}` : ''}`}
                style={{ zIndex: notices.length - i, transformOrigin: '50% 0%' }}
                initial={reduced ? { opacity: 0, y } : { opacity: 0, y: y - 16, scale: scale * 0.98 }}
                animate={{ opacity: hidden ? 0 : 1, y, scale }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: 60, transition: { duration: 0.18 } }}
                transition={reduced ? { duration: 0.12 } : silkSpring}
                drag={front && !reduced ? 'x' : false}
                dragSnapToOrigin
                dragElastic={0.5}
                onDragEnd={(_: unknown, info: PanInfo) => {
                  if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 600) dismissAt(i);
                }}
                onKeyDown={(e: KeyboardEvent) => onCardKey(e, i)}
              >
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.text}>
                  <span className={styles.title}>{n.title}</span>
                  {n.body && <span className={styles.body}>{n.body}</span>}
                </span>
                {n.time && (
                  <span className={styles.time} aria-hidden="true">
                    {n.time}
                  </span>
                )}
                <button
                  type="button"
                  className={styles.close}
                  aria-label={`Dismiss ${n.title}`}
                  tabIndex={front && !hidden ? 0 : -1}
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissAt(i, e.detail === 0);
                  }}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
      {notices.length === 0 && <p className={styles.empty}>You’re all caught up.</p>}
      <div className={styles.srOnly} aria-live="polite">
        {announcement}
      </div>
    </section>
  );
}

export default NotificationStack;
