'use client';

import { useState, useTransition } from 'react';
import { saveUnitShape } from '../../../actions';

type U = { id: number; code: string; shape: [number, number][] | null };

/** Fotoğraf/plan üzerinde köşelere tıklayarak daire/villa sınırı çizme */
export default function ShapeEditor({ projectId, image, units }: { projectId: number; image: string; units: U[] }) {
  const [shapes, setShapes] = useState<Record<number, [number, number][] | null>>(Object.fromEntries(units.map((u) => [u.id, u.shape])));
  const [sel, setSel] = useState<number | null>(units.find((u) => !u.shape)?.id ?? units[0]?.id ?? null);
  const [draft, setDraft] = useState<[number, number][]>([]);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState('');

  const add = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sel) return;
    const r = e.currentTarget.getBoundingClientRect();
    setDraft((d) => [...d, [Math.round(((e.clientX - r.left) / r.width) * 10000) / 100, Math.round(((e.clientY - r.top) / r.height) * 10000) / 100]]);
  };
  const save = () => {
    if (!sel || draft.length < 3) return;
    const pts = draft;
    setShapes((s) => ({ ...s, [sel]: pts }));
    setDraft([]);
    start(async () => {
      await saveUnitShape(projectId, sel, pts);
      setMsg(`${units.find((u) => u.id === sel)?.code} kaydedildi`);
      const next = units.find((u) => u.id !== sel && !shapes[u.id]);
      if (next) setSel(next.id);
    });
  };
  const remove = () => {
    if (!sel) return;
    setShapes((s) => ({ ...s, [sel]: null }));
    setDraft([]);
    start(() => saveUnitShape(projectId, sel, null));
  };
  const done = Object.values(shapes).filter(Boolean).length;
  const pts = (a: [number, number][]) => a.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="row">
        <select className="input" style={{ maxWidth: 220 }} value={sel ?? ''} onChange={(e) => { setSel(Number(e.target.value)); setDraft([]); }}>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.code} {shapes[u.id] ? '✓' : ''}
            </option>
          ))}
        </select>
        <button className="btn sm primary" onClick={save} disabled={draft.length < 3 || pending}>
          Sınırı kaydet ({draft.length} nokta)
        </button>
        <button className="btn sm" onClick={() => setDraft((d) => d.slice(0, -1))} disabled={!draft.length}>
          Son noktayı geri al
        </button>
        <button className="btn sm danger" onClick={remove} disabled={!sel || !shapes[sel]}>
          Bu sınırı sil
        </button>
        <span className="muted small">
          {done}/{units.length} çizildi {msg && `· ${msg}`}
        </span>
      </div>
      <div className="pin-editor" onClick={add}>
        <img src={image} alt="" draggable={false} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {units.map((u) =>
            shapes[u.id] ? (
              <polygon key={u.id} points={pts(shapes[u.id]!)} fill={u.id === sel ? '#d6b27a' : '#2f9e6e'} fillOpacity={u.id === sel ? 0.45 : 0.22} stroke="#fff" strokeWidth={u.id === sel ? 2 : 1} vectorEffect="non-scaling-stroke" />
            ) : null,
          )}
          {draft.length > 0 && <polygon points={pts(draft)} fill="#d6b27a" fillOpacity={0.35} stroke="#d6b27a" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
          {draft.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={0.5} fill="#fff" stroke="#1b2421" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
      <p className="muted small" style={{ margin: 0 }}>Listeden bir {''}daire seçin, görselde sınırının köşelerine sırayla tıklayın, sonra &quot;Sınırı kaydet&quot; deyin. Sıradaki çizilmemiş daire otomatik seçilir.</p>
    </div>
  );
}
