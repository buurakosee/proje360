'use client';

import { useActionState } from 'react';
import { login } from '../actions';

export default function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} style={{ display: 'grid', gap: 12 }}>
      <label className="field">
        E-posta
        <input className="input" name="email" type="email" required autoComplete="email" />
      </label>
      <label className="field">
        Şifre
        <input className="input" name="password" type="password" required autoComplete="current-password" />
      </label>
      {error && <div className="notice">{error}</div>}
      <button className="btn primary" disabled={pending}>
        {pending ? 'Giriş yapılıyor…' : 'Giriş yap'}
      </button>
    </form>
  );
}
