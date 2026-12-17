'use client';

import { useActionState } from 'react';
import { importUnits } from '../../../actions';

export default function ImportBox({ projectId }: { projectId: number }) {
  const [msg, action, pending] = useActionState(async (_: string | null, fd: FormData) => importUnits(projectId, fd), null);
  return (
    <form action={action} className="card" style={{ display: 'grid', gap: 10 }}>
      <h2 style={{ margin: 0 }}>Excel&apos;den toplu yükle</h2>
      <p className="muted small" style={{ margin: 0 }}>
        Excel&apos;de sütunları şu sırayla hazırlayın, satırları kopyalayıp aşağıya yapıştırın. Aynı kodlu daire varsa güncellenir.
        <br />
        <code>kod · blok · kat · oda · brüt m² · net m² · cephe · fiyat · durum</code>
      </p>
      <textarea className="input" name="csv" placeholder={'D1\tD\t0\t2+1\t95\t80\tGüney\t4500000\tsatılık\nD2\tD\t0\t3+1\t130\t110\tBatı\t6600000\topsiyonlu'} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      <button className="btn" disabled={pending}>
        {pending ? 'Yükleniyor…' : 'İçe aktar'}
      </button>
      {msg && <div className="notice ok">{msg}</div>}
    </form>
  );
}
