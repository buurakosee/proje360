'use client';

import { useEffect, useState } from 'react';

export type Feature = { key: string; title: string; text: string; img: string; points: string[] };

/** Alıcı deneyimi özelliklerini sekmeli, kendiliğinden dönen vitrin olarak gösterir */
export default function FeatureTabs({ items }: { items: Feature[] }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 5200);
    return () => clearInterval(t);
  }, [auto, items.length]);
  const f = items[i];
  return (
    <div className="lp-tabs">
      <div className="lp-tablist">
        {items.map((it, k) => (
          <button key={it.key} className={k === i ? 'on' : ''} onClick={() => { setI(k); setAuto(false); }}>
            <span className="lp-tabnum">{String(k + 1).padStart(2, '0')}</span>
            <span>
              <b>{it.title}</b>
              {k === i && <small>{it.text}</small>}
            </span>
            {k === i && auto && <i className="lp-tabbar" key={i} />}
          </button>
        ))}
      </div>
      <div className="lp-tabview">
        <div className="lp-browser">
          <div className="lp-dots">
            <i />
            <i />
            <i />
            <span>firmaniz.proje360.com</span>
          </div>
          <img key={f.img} src={f.img} alt={f.title} />
        </div>
        <ul className="lp-points">
          {f.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
