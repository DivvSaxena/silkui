import { useState } from 'react';
import { CommandPalette, type CommandAction } from '../registry/silk/command-palette';

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Demo with sample actions. Actions only update local state. */
export default function CommandPaletteDemo({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [last, setLast] = useState<string>('Nothing yet');
  const act = (label: string) => () => setLast(label);
  const actions: CommandAction[] = [
    { id: 'home', label: 'Home', group: 'Navigate', shortcut: ['G', 'H'], icon: icon('M2.5 7.5 8 3l5.5 4.5V13a.5.5 0 0 1-.5.5H10V10H6v3.5H3a.5.5 0 0 1-.5-.5z'), onSelect: act('Went to Home') },
    { id: 'projects', label: 'Projects', group: 'Navigate', hint: '12 active', shortcut: ['G', 'P'], icon: icon('M2.5 4.5h4l1.5 1.5h5.5v6.5h-11z'), onSelect: act('Opened Projects') },
    { id: 'settings', label: 'Settings', group: 'Navigate', shortcut: ['G', 'S'], keywords: ['preferences'], icon: icon('M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 1.5v2m0 9v2M1.5 8h2m9 0h2M3.4 3.4l1.4 1.4m6.4 6.4 1.4 1.4m0-9.2-1.4 1.4M4.8 11.2l-1.4 1.4'), onSelect: act('Opened Settings') },
    { id: 'invite', label: 'Invite teammate', group: 'Actions', hint: 'Send a link', keywords: ['share', 'member'], icon: icon('M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-4 6c0-2.2 1.8-4 4-4s4 1.8 4 4M12.5 5v4m-2-2h4'), onSelect: act('Invite link copied (demo)') },
    { id: 'new', label: 'New project', group: 'Actions', shortcut: ['N'], keywords: ['create'], icon: icon('M8 3v10M3 8h10'), onSelect: act('Created a project (demo)') },
    { id: 'theme', label: 'Toggle theme', group: 'Preferences', keywords: ['dark', 'light', 'appearance'], icon: icon('M13 9.5A5.5 5.5 0 1 1 6.5 3a4.5 4.5 0 0 0 6.5 6.5Z'), onSelect: act('Toggled theme (demo)') },
    { id: 'shortcuts', label: 'Keyboard shortcuts', group: 'Help', shortcut: ['?'], icon: icon('M2.5 4.5h11v7h-11zM5 7h.01M8 7h.01M11 7h.01M5.5 9.5h5'), onSelect: act('Showed shortcuts') },
  ];
  return (
    <div className="silk-demo-cp" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', borderRadius: 'inherit' }}>
      <div style={{ display: 'grid', gap: 10, justifyItems: 'center', fontSize: 13, color: 'var(--silk-muted)' }}>
        <button type="button" className="silk-demo-trigger" onClick={() => setOpen(true)}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          Open command menu
        </button>
        <span aria-live="polite">Last action: {last}</span>
      </div>
      <CommandPalette actions={actions} hotkey={false} open={open} onOpenChange={setOpen} contained />
    </div>
  );
}
