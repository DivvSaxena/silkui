'use client';
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 DivvLaunches · Silk UI (https://silkui.dev)
// Silk UI · Billing switch · https://silkui.dev/components/billing-switch
import { motion, useReducedMotion } from 'motion/react';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { silkSoftSpring, silkSpring } from './silk-motion';
import './silk-tokens.css';
import styles from './billing-switch.module.css';

export type BillingPeriod = 'monthly' | 'yearly';

export interface BillingPlan {
  id: string;
  name: string;
  /** Price charged every month on the monthly plan. */
  monthly: number;
  /** Full amount charged once a year on the yearly plan. */
  yearly: number;
  description?: string;
  highlight?: boolean;
}

export interface BillingSwitchProps {
  plans: BillingPlan[];
  period?: BillingPeriod;
  defaultPeriod?: BillingPeriod;
  onPeriodChange?: (period: BillingPeriod) => void;
  currency?: string;
  locale?: string;
  className?: string;
}

/** Percentage saved by paying yearly, rounded down so it is never overstated. */
export function yearlySavingsPercent(plan: Pick<BillingPlan, 'monthly' | 'yearly'>): number {
  const full = plan.monthly * 12;
  if (full <= 0 || plan.yearly >= full) return 0;
  return Math.floor((1 - plan.yearly / full) * 100);
}

function formatMoney(value: number, currency: string, locale: string): string {
  const whole = Math.abs(value - Math.round(value)) < 0.005;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(whole ? Math.round(value) : value);
}

function RollingNumber({ text, reduced }: { text: string; reduced: boolean | null }) {
  const chars = text.split('');
  return (
    <span className={styles.number} aria-hidden="true">
      {chars.map((ch, i) => {
        const key = chars.length - i; // key from the right so columns keep their place value
        if (!/\d/.test(ch)) {
          return (
            <span key={`s${key}${ch}`} className={styles.symbol}>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        return (
          <span key={`d${key}`} className={styles.digit}>
            <motion.span
              className={styles.column}
              initial={false}
              animate={{ y: `${-d * 10}%` }}
              transition={reduced ? { duration: 0 } : silkSoftSpring}
            >
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n}>{n}</span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

export function BillingSwitch({
  plans,
  period: periodProp,
  defaultPeriod = 'monthly',
  onPeriodChange,
  currency = 'USD',
  locale = 'en-US',
  className,
}: BillingSwitchProps) {
  const [periodState, setPeriodState] = useState<BillingPeriod>(defaultPeriod);
  const period = periodProp ?? periodState;
  const reduced = useReducedMotion();
  const id = useId();
  const refs = useRef<Record<BillingPeriod, HTMLButtonElement | null>>({ monthly: null, yearly: null });

  const bestSaving = useMemo(() => Math.max(0, ...plans.map(yearlySavingsPercent)), [plans]);

  const choose = (p: BillingPeriod, focus = false) => {
    if (periodProp === undefined) setPeriodState(p);
    if (p !== period) onPeriodChange?.(p);
    if (focus) refs.current[p]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      choose(period === 'monthly' ? 'yearly' : 'monthly', true);
    }
  };

  const options: { value: BillingPeriod; label: string }[] = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
  ];

  return (
    <div className={`${styles.root} ${className ?? ''}`}>
      <div role="radiogroup" aria-label="Billing period" className={styles.switch} onKeyDown={onKeyDown}>
        {options.map((o) => {
          const checked = period === o.value;
          return (
            <button
              key={o.value}
              ref={(el) => {
                refs.current[o.value] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={styles.option}
              data-checked={checked || undefined}
              onClick={() => choose(o.value)}
            >
              {checked && <motion.span layoutId={`${id}-pill`} className={styles.pill} transition={reduced ? { duration: 0 } : silkSpring} />}
              <span className={styles.optionLabel}>{o.label}</span>
              {o.value === 'yearly' && bestSaving > 0 && <span className={styles.badge}>Save {bestSaving}%</span>}
            </button>
          );
        })}
      </div>

      <ul className={styles.plans}>
        {plans.map((plan) => {
          const perMonth = period === 'monthly' ? plan.monthly : plan.yearly / 12;
          const shown = formatMoney(perMonth, currency, locale);
          const saved = plan.monthly * 12 - plan.yearly;
          const spoken =
            period === 'monthly'
              ? `${shown} per month, billed monthly`
              : `${shown} per month, billed ${formatMoney(plan.yearly, currency, locale)} yearly`;
          return (
            <li key={plan.id} className={styles.plan} data-highlight={plan.highlight || undefined}>
              <div className={styles.planHead}>
                <span className={styles.planName}>{plan.name}</span>
                {plan.highlight && <span className={styles.popular}>Popular</span>}
              </div>
              {plan.description && <p className={styles.planDesc}>{plan.description}</p>}
              <p className={styles.price}>
                <span className={styles.srOnly}>{spoken}</span>
                <RollingNumber text={shown} reduced={reduced} />
                <span className={styles.per} aria-hidden="true">
                  /mo
                </span>
              </p>
              <p className={styles.note} aria-hidden="true">
                {period === 'monthly'
                  ? `${formatMoney(plan.monthly * 12, currency, locale)} a year, billed monthly`
                  : `Billed ${formatMoney(plan.yearly, currency, locale)} yearly${saved > 0 ? ` · save ${formatMoney(saved, currency, locale)}` : ''}`}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default BillingSwitch;
