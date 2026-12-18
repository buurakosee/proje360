'use client';

import { useState, useTransition } from 'react';
import { saveBlockPin, saveUnitPin } from '../../../actions';

type B = { id: number; name: string; x: number | null; y: number | null };

export default function PinEditor({ projectId, image, blocks, mode = 'block' }: { projectId: number; image: string; blocks: B[]; mode?: 'block' | 'unit' }) {
  const [pins, setPins] = useState(blocks);
  const [sel, setSel] = useState<number | null>(blocks[0]?.id ?? null);
  const [pending, start] = useTransition();
  function click(e: React.MouseEvent<HTMLDivElement>) {
    if (!sel) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setPins((ps) => ps.map((p) => (p.id === sel ? { ...p, x, y } : p)));
    start(() => (mode === 'unit' ? saveUnitPin(projectId, sel, x, y) : saveBlockPin(projectId, sel, x, y)));
  }
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="row">
        {pins.map((p) => (
          <button key={p.id} className={`btn sm ${sel === p.id ? 'primary' : ''}`} onClick={() => setSel(p.id)}>
            {p.name} {p.x == null ? '· işaretlenmedi' : ''}
          </button>
        ))}
        {pending && <span className="muted small">Kaydediliyor…</span>}
      </div>
      <div className="pin-editor" onClick={click}>
        <img src={image} alt="Ana görsel" draggable={false} />
        {pins.filter((p) => p.x != null).map((p) => (
          <span key={p.id} className="p" style={{ left: `${p.x}%`, top: `${p.y}%`, outline: sel === p.id ? '3px solid #fff' : 'none' }}>
            {p.name}
          </span>
        ))}
      </div>
    </div>
  );
}
