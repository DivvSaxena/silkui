import { BillingSwitch, type BillingPlan } from '../registry/silk/billing-switch';

const plans: BillingPlan[] = [
  { id: 'solo', name: 'Solo', description: 'For one builder', monthly: 12, yearly: 120 },
  { id: 'team', name: 'Team', description: 'Up to 10 seats', monthly: 29, yearly: 290, highlight: true },
];

export default function BillingSwitchDemo({ defaultPeriod = 'monthly' }: { defaultPeriod?: 'monthly' | 'yearly' }) {
  return (
    <div style={{ width: 'min(440px, 100%)', padding: '0 16px' }}>
      <BillingSwitch plans={plans} defaultPeriod={defaultPeriod} />
    </div>
  );
}
