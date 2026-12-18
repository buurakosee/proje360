'use client';

import { useState } from 'react';

export default function DemoForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | string>('idle');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState('sending');
    const res = await fetch('/api/demo-talebi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(fd), kvkk: fd.get('kvkk') === 'on' }) });
    const j = await res.json().catch(() => ({}));
    setState(res.ok ? 'done' : j.error || 'Gönderilemedi');
  }
  if (state === 'done')
    return (
      <div className="lp-form lp-done">
        <b className="serif">Teşekkürler!</b>
        <p>Talebinizi aldık. Projenizi sistemde nasıl gösterebileceğimizi konuşmak için en kısa sürede sizi arayacağız.</p>
      </div>
    );
  return (
    <form className="lp-form" onSubmit={submit}>
      <div className="lp-row">
        <input name="name" placeholder="Adınız soyadınız" required />
        <input name="company" placeholder="Firma adı" />
      </div>
      <div className="lp-row">
        <input name="phone" placeholder="Telefon" inputMode="tel" />
        <input name="email" type="email" placeholder="E-posta" />
      </div>
      <select name="projects" defaultValue="">
        <option value="" disabled>
          Satıştaki proje sayısı
        </option>
        <option>1 proje</option>
        <option>2–3 proje</option>
        <option>4 ve üzeri</option>
      </select>
      <textarea name="message" placeholder="Projenizden kısaca bahsedin (konum, daire / villa sayısı, elinizdeki görseller)" />
      <label className="lp-check">
        <input type="checkbox" name="kvkk" required /> Kişisel verilerimin, demo talebime dönüş yapılması amacıyla işlenmesini onaylıyorum.
      </label>
      <button className="lp-btn gold" disabled={state === 'sending'}>
        {state === 'sending' ? 'Gönderiliyor…' : 'Ücretsiz demo talep et'}
      </button>
      {state !== 'idle' && state !== 'sending' && <p className="lp-err">{state}</p>}
    </form>
  );
}
