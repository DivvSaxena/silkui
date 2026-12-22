// Example with a small drawn landscape, so it runs without any image files.
// Use a photo about 1600 pixels wide in your own project.
import { useState } from 'react';
import { CardToDialogMorph } from '../registry/silk/card-to-dialog-morph';

const landscape = (sky: string, sun: string, far: string, near: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="${sky}"/><circle cx="980" cy="380" r="120" fill="${sun}"/><path d="M0 720 380 380l240 220 260-300 340 330 380-240v610H0z" fill="${far}"/><path d="M0 860q420-190 820-60t780-90v290H0z" fill="${near}"/></svg>`)}`;

const places = [
  { id: 'ridge', title: 'Over the Ridge', category: 'Morning', src: landscape('#f3c9a5', '#fff1dc', '#a4604a', '#3c2a2b'), text: 'The path climbs before the sun does. Bring a warm layer and start early.' },
  { id: 'valley', title: 'Down the Valley', category: 'Evening', src: landscape('#5b6f9a', '#f7d9b0', '#33456b', '#141d33'), text: 'The light leaves the valley floor first. Walk slowly and let it go.' },
];

export default function CardToDialogMorphExample() {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 15rem))', gap: '1rem' }}>
      {places.map((p) => (
        <CardToDialogMorph
          key={p.id}
          title={p.title}
          category={p.category}
          image={{ src: p.src, alt: 'A drawn mountain landscape with a low sun', width: 1600, height: 1000, focus: [62, 60] }}
          open={openId === p.id}
          onOpenChange={(open) => setOpenId(open ? p.id : null)}
        >
          <h3>{p.category} light</h3>
          <p>{p.text}</p>
        </CardToDialogMorph>
      ))}
    </div>
  );
}
