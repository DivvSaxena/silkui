// Example with neutral placeholder marks. Use your own logos, or logos you have
// permission to show: third party brand marks are not covered by the MIT license.
import { useState } from 'react';
import { LogoRotator, type RotatorLogo } from '../registry/silk/logo-rotator';

const Circle = () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor" /></svg>;
const Square = () => <svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" /></svg>;
const Spark = () => <svg viewBox="0 0 24 24"><path d="M12 2c.9 5.6 4.4 9.1 10 10-5.6.9-9.1 4.4-10 10-.9-5.6-4.4-9.1-10-10 5.6-.9 9.1-4.4 10-10Z" fill="currentColor" /></svg>;

const logos: RotatorLogo[] = [
  { id: 'circle', label: 'Circle Co', background: '#111214', color: '#fff', icon: <Circle /> },
  { id: 'square', label: 'Square Labs', background: '#2f6fec', color: '#fff', icon: <Square /> },
  { id: 'spark', label: 'Spark', background: '#ffffff', color: '#d97757', icon: <Spark /> },
];

export default function LogoRotatorExample() {
  const [paused, setPaused] = useState(false);
  return (
    <div>
      <h2 style={{ fontSize: 44, letterSpacing: '-0.05em' }}>
        Works with your <span style={{ whiteSpace: 'nowrap' }}><LogoRotator logos={logos} paused={paused} /> tools.</span>
      </h2>
      <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
        {paused ? 'Play logo animation' : 'Pause logo animation'}
      </button>
    </div>
  );
}
