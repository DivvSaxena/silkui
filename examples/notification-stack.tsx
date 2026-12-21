import { useRef } from 'react';
import { NotificationStack, useNotificationStack, type Notice } from '../registry/silk/notification-stack';

export const initialNotices: Notice[] = [
  { id: 'deploy', title: 'Deploy finished', body: 'main · 42s · 3 routes changed', tone: 'success', time: 'now' },
  { id: 'export', title: 'Export ready', body: 'invoices-december.csv', tone: 'neutral', time: '2m' },
  { id: 'signup', title: 'New signup', body: 'ana@example.com joined Team', tone: 'neutral', time: '8m' },
  { id: 'quota', title: 'Storage at 82%', body: 'Upgrade before you hit the limit', tone: 'warning', time: '1h' },
];

const extra: Omit<Notice, 'id'>[] = [
  { title: 'Payment received', body: '$290.00 · Team yearly', tone: 'success', time: 'now' },
  { title: 'Build failed', body: 'preview · type error in app.tsx', tone: 'danger', time: 'now' },
  { title: 'Comment on Roadmap', body: '“Ship the globe first”', tone: 'neutral', time: 'now' },
];

export default function NotificationStackDemo({ defaultExpanded = false }: { defaultExpanded?: boolean }) {
  const stack = useNotificationStack(initialNotices);
  const i = useRef(0);
  return (
    <div style={{ width: 'min(380px, 100%)', padding: '0 16px', display: 'grid', gap: 14 }}>
      <NotificationStack {...stack.props} defaultExpanded={defaultExpanded} />
      <button
        type="button"
        className="silk-demo-trigger"
        style={{ justifySelf: 'start' }}
        onClick={() => {
          stack.push(extra[i.current % extra.length]!);
          i.current += 1;
        }}
      >
        Add notification
      </button>
    </div>
  );
}
