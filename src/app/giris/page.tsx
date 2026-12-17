import Link from 'next/link';
import LoginForm from './LoginForm';

export const metadata = { title: 'Giriş · proje360' };

export default function Page() {
  return (
    <div className="auth">
      <div className="card" style={{ display: 'grid', gap: 18 }}>
        <Link href="/" className="logo360">
          proje<b>360</b>
        </Link>
        <div>
          <h1 style={{ fontSize: 24, margin: 0 }}>Firma paneline giriş</h1>
          <p className="muted small" style={{ margin: '4px 0 0' }}>Projenizi, dairelerinizi, taleplerinizi ve videolarınızı buradan yönetin.</p>
        </div>
        <LoginForm />
        {process.env.DEMO_SEED !== '0' && (
          <div className="notice small">
            Demo hesap: <b>demo@proje360.local</b> / <b>demo360</b>
          </div>
        )}
      </div>
    </div>
  );
}
