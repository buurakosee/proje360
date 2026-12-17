import { requireFirmUser } from '@/lib/auth';
import { all, mediaUrl, PLANS } from '@/lib/db';
import { addUser, removeUser, saveFirm } from '../actions';

const ROLE: Record<string, string> = { owner: 'Firma sahibi', editor: 'Editör', satis: 'Satış temsilcisi' };
const ERR: Record<string, string> = { sifre: 'Şifre en az 8 karakter olmalı.', eposta: 'Bu e-posta zaten kayıtlı.', yetki: 'Kullanıcı eklemeye yetkiniz yok.' };

export default async function Settings({ searchParams }: { searchParams: Promise<{ kaydedildi?: string; hata?: string }> }) {
  const { firm } = await requireFirmUser();
  const { kaydedildi, hata } = await searchParams;
  const users = all<{ id: number; name: string; email: string; role: string }>('SELECT id, name, email, role FROM users WHERE firm_id = ? ORDER BY id', firm.id);
  const plan = PLANS[firm.plan] ?? PLANS.baslangic;
  return (
    <>
      <header>
        <h1 className="serif">Firma ayarları</h1>
      </header>
      {kaydedildi && <div className="notice ok" style={{ marginBottom: 16 }}>Kaydedildi.</div>}
      {hata && <div className="notice" style={{ marginBottom: 16 }}>{ERR[hata]}</div>}
      <div className="grid2" style={{ alignItems: 'start' }}>
        <form action={saveFirm} className="card" style={{ display: 'grid', gap: 14 }}>
          <h2 style={{ margin: 0 }}>Marka</h2>
          <label className="field">
            Firma adı
            <input className="input" name="name" defaultValue={firm.name} />
          </label>
          <div className="row" style={{ alignItems: 'flex-end' }}>
            {firm.logo && <img src={mediaUrl(firm.logo)} alt="Logo" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }} />}
            <label className="field" style={{ flex: 1 }}>
              Logo <small>Kare PNG önerilir; sayfada ve videolarda kullanılır.</small>
              <input className="input" type="file" name="logo" accept="image/png,image/jpeg,image/webp" />
            </label>
          </div>
          <label className="field">
            Marka rengi <small>Butonlar, video kapanış kartı ve vurgu rengi.</small>
            <input type="color" name="color" defaultValue={firm.color} style={{ width: 80, height: 40, border: 0, background: 'none' }} />
          </label>
          <div>
            <button className="btn primary">Kaydet</button>
          </div>
        </form>
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <h2>Paket</h2>
            <div className="spread">
              <div>
                <b style={{ fontSize: 20 }}>{plan.name}</b>
                <div className="muted small">
                  ${plan.monthlyUsd}/ay · {plan.projects >= 1000 ? 'sınırsız' : plan.projects} proje · {plan.units >= 1000 ? 'sınırsız' : plan.units} daire
                </div>
              </div>
              <a className="btn" href="mailto:destek@proje360.com?subject=Paket%20y%C3%BCkseltme">
                Paketi yükselt
              </a>
            </div>
          </div>
          <div className="card">
            <h2>Kullanıcılar</h2>
            <table className="t">
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <div className="muted small">{u.email}</div>
                    </td>
                    <td>{ROLE[u.role] ?? u.role}</td>
                    <td>
                      {u.role !== 'owner' && (
                        <form action={removeUser.bind(null, u.id)}>
                          <button className="btn sm danger">Kaldır</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <form action={addUser} style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              <div className="grid2" style={{ gap: 8 }}>
                <input className="input" name="name" placeholder="Ad soyad" />
                <input className="input" name="email" type="email" placeholder="E-posta" required />
                <input className="input" name="password" type="password" placeholder="Şifre (en az 8)" required />
                <select className="input" name="role">
                  <option value="satis">Satış temsilcisi</option>
                  <option value="editor">Editör</option>
                </select>
              </div>
              <button className="btn">Kullanıcı ekle</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
