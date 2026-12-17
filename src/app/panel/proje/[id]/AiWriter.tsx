'use client';

import { useState, useTransition } from 'react';
import { aiWrite } from '../../actions';

const KINDS = [
  ['tanitim', 'Tanıtım metni'],
  ['slogan', 'Slogan önerileri'],
  ['instagram', 'Instagram gönderisi'],
  ['ilan', 'İlan sitesi metni'],
  ['ceviri-en', 'İngilizce çeviri'],
] as const;

export default function AiWriter({ projectId, enabled, planAllows }: { projectId: number; enabled: boolean; planAllows: boolean }) {
  const [text, setText] = useState('');
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  return (
    <div className="card" style={{ display: 'grid', gap: 12, position: 'sticky', top: 20 }}>
      <h2 style={{ margin: 0 }}>Yapay zekâ ile yaz</h2>
      <p className="muted small" style={{ margin: 0 }}>
        Proje bilgilerinden metin üretir. Önce bilgileri kaydedin, sonra metni kopyalayıp istediğiniz yere yapıştırın.
      </p>
      {!enabled && <div className="notice small">Yapay zekâ anahtarı tanımlı değil; hazır şablon metinler gösterilir.</div>}
      {enabled && !planAllows && <div className="notice small">Gelişmiş yapay zekâ metinleri Pro pakette. Şimdilik şablonlar kullanılır.</div>}
      <div className="row">
        {KINDS.map(([k, label]) => (
          <button key={k} className="btn sm" disabled={pending} onClick={() => start(async () => { setCopied(false); setText(await aiWrite(projectId, k)); })}>
            {label}
          </button>
        ))}
      </div>
      <textarea className="input" value={pending ? 'Yazılıyor…' : text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 240 }} placeholder="Üretilen metin burada görünecek." />
      <button className="btn" disabled={!text || pending} onClick={() => { navigator.clipboard.writeText(text); setCopied(true); }}>
        {copied ? 'Kopyalandı' : 'Metni kopyala'}
      </button>
    </div>
  );
}
