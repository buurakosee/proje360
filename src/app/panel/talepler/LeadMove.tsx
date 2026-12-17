'use client';

import { useTransition } from 'react';
import { setLeadStatus } from '../actions';

const LABEL: Record<string, string> = { yeni: 'Yeni', aranacak: 'Aranacak', randevu: 'Randevu', teklif: 'Teklif', opsiyon: 'Opsiyon', satis: 'Satış', kayip: 'Kayıp' };

export default function LeadMove({ id, status }: { id: number; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select className="input" style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }} defaultValue={status} disabled={pending} onChange={(e) => { const v = e.target.value; start(() => setLeadStatus(id, v)); }}>
      {Object.entries(LABEL).map(([k, v]) => (
        <option key={k} value={k}>
          → {v}
        </option>
      ))}
    </select>
  );
}
