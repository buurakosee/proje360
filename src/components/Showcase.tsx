'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { ShowcaseData } from '@/lib/showcase';

const PanoViewer = dynamic(() => import('./PanoViewer'), { ssr: false, loading: () => <div className="pano" style={{ height: 560 }} /> });

const STATUS: Record<string, { label: string; color: string }> = {
  satilik: { label: 'Satılık', color: '#2f9e6e' },
  opsiyonlu: { label: 'Opsiyonlu', color: '#d79b2b' },
  satildi: { label: 'Satıldı', color: '#b64a4a' },
};

function price(v: number, cur: string) {
  if (!v) return 'Fiyat için arayın';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(v);
}
const floorName = (f: number) => (f === 0 ? 'Zemin kat' : f < 0 ? 'Bodrum' : `${f}. kat`);

export default function Showcase({ data, preview = false }: { data: ShowcaseData; preview?: boolean }) {
  const { project: p, firm, images, blocks, units, pois, panoramas, sitePlan } = data;
  const villa = p.type === 'villa';
  const word = villa ? 'Villa' : 'Daire';
  const [tourStart, setTourStart] = useState(0);
  const tourRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [block, setBlock] = useState<number | 'all'>('all');
  const [rooms, setRooms] = useState<string>('all');
  const [hideSold, setHideSold] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [light, setLight] = useState<string | null>(null);
  const unitsRef = useRef<HTMLDivElement>(null);
  const accent = firm.color || '#1f4d45';

  const roomTypes = useMemo(() => [...new Set(units.map((u) => u.rooms))].sort(), [units]);
  const list = units.filter((u) => (block === 'all' || u.block_id === block) && (rooms === 'all' || u.rooms === rooms) && (!hideSold || u.status !== 'satildi'));
  const counts = useMemo(() => {
    const c: Record<string, number> = { satilik: 0, opsiyonlu: 0, satildi: 0 };
    units.forEach((u) => (c[u.status] = (c[u.status] || 0) + 1));
    return c;
  }, [units]);
  const unit = units.find((u) => u.id === open);
  const blockName = (id: number | null) => blocks.find((b) => b.id === id)?.name ?? '';

  useEffect(() => {
    if (open && !preview) fetch('/api/track', { method: 'POST', body: JSON.stringify({ unitId: open }) }).catch(() => {});
  }, [open, preview]);

  const wa = p.whatsapp ? `https://wa.me/${p.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Merhaba, ${p.name} hakkında bilgi almak istiyorum.`)}` : '';
  const pickBlock = (id: number) => {
    setBlock(id);
    unitsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="sc" style={{ ['--accent' as string]: accent }}>
      <section className="sc-stage" id="proje">
        {images[scene] ? <img className="hero" key={images[scene].id} src={images[scene].url} alt={images[scene].title || p.name} /> : <div style={{ position: 'absolute', inset: 0, background: accent }} />}
        <div className="sc-top">
          <a className="sc-brand" href="#proje">
            {firm.logo && <img src={firm.logo} alt={firm.name} />}
            <span>
              <small>{firm.name}</small>
              <strong className="serif">{p.name}</strong>
            </span>
          </a>
          <nav className="sc-nav glass">
            <a href="#daireler">{villa ? 'Villalar' : 'Daireler'}</a>
            {panoramas.length > 0 && <a href="#tur">360° Tur</a>}
            <a href="#galeri">Galeri</a>
            <a href="#konum">Konum</a>
            <a href="#iletisim">İletişim</a>
          </nav>
          <div className="sc-cta">
            {wa && (
              <a className="btn gold" href={wa} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            )}
            {p.phone && (
              <a className="btn glass" style={{ color: '#fff' }} href={`tel:${p.phone.replace(/\s/g, '')}`}>
                Ara
              </a>
            )}
          </div>
        </div>
        {scene === 0 &&
          blocks
            .filter((b) => b.pin_x != null && b.pin_y != null)
            .map((b) => (
              <button key={b.id} className="pin" style={{ left: `${b.pin_x}%`, top: `${b.pin_y}%` }} onClick={() => pickBlock(b.id)} title={`${b.name} dairelerini göster`}>
                <span className="glass">
                  <i>{b.name.replace(/ ?blok/i, '').slice(0, 2)}</i>
                  {b.name}
                </span>
              </button>
            ))}
        <div className="sc-title">
          <div className="eyebrow">{[p.district, p.city].filter(Boolean).join(' · ')}</div>
          <h1 className="serif">{p.name}</h1>
          <p>{p.tagline}</p>
          <div className="row" style={{ marginTop: 18 }}>
            <a className="btn gold" href="#daireler">
              {villa ? 'Villaları incele' : 'Daireleri incele'}
            </a>
            {panoramas.length > 0 && (
              <a className="btn glass" style={{ color: '#fff' }} href="#tur">
                360° turu başlat
              </a>
            )}
            <a className="btn glass" style={{ color: '#fff' }} href="#iletisim">
              Randevu al
            </a>
          </div>
        </div>
        {images.length > 1 && (
          <div className="sc-scenes glass">
            {images.slice(0, 6).map((im, i) => (
              <button key={im.id} className={i === scene ? 'on' : ''} onClick={() => setScene(i)} title={im.title}>
                <img src={im.url} alt={im.title} />
              </button>
            ))}
          </div>
        )}
        <div className="sc-badge">Görseller temsilidir</div>
      </section>

      <section className="sc-section" id="daireler" ref={unitsRef}>
        <div className="sc-wrap">
          <h2 className="serif">{villa ? 'Villalar' : 'Daireler'}</h2>
          <p className="sc-lead">
            {units.length} {word.toLocaleLowerCase('tr')} · <b style={{ color: STATUS.satilik.color }}>{counts.satilik} satılık</b>
            {counts.opsiyonlu ? <> · {counts.opsiyonlu} opsiyonlu</> : null} · {counts.satildi} satıldı. {villa ? 'Yerleşim planında bir villaya' : 'Bir daireye'} tıklayarak planını, metrekarelerini ve ödeme seçeneklerini görün.
          </p>
          {sitePlan && (
            <div className="siteplan">
              <img src={sitePlan} alt="Vaziyet planı" />
              {units
                .filter((u) => u.pin_x != null && u.pin_y != null)
                .map((u) => (
                  <button key={u.id} className="vpin" style={{ left: `${u.pin_x}%`, top: `${u.pin_y}%`, background: STATUS[u.status]?.color }} onClick={() => setOpen(u.id)}>
                    <i />
                    {u.code} <small>· {STATUS[u.status]?.label}</small>
                  </button>
                ))}
            </div>
          )}
          <div className="filters">
            {blocks.length > 0 && (
            <button className={`chip ${block === 'all' ? 'on' : ''}`} onClick={() => setBlock('all')}>
              Tüm bloklar
            </button>
            )}
            {blocks.map((b) => (
              <button key={b.id} className={`chip ${block === b.id ? 'on' : ''}`} onClick={() => setBlock(b.id)}>
                {b.name}
              </button>
            ))}
            <span style={{ width: 12 }} />
            <button className={`chip ${rooms === 'all' ? 'on' : ''}`} onClick={() => setRooms('all')}>
              Tüm tipler
            </button>
            {roomTypes.map((r) => (
              <button key={r} className={`chip ${rooms === r ? 'on' : ''}`} onClick={() => setRooms(r)}>
                {r}
              </button>
            ))}
            <span style={{ width: 12 }} />
            <button className={`chip ${hideSold ? 'on' : ''}`} onClick={() => setHideSold(!hideSold)}>
              Satılanları gizle
            </button>
          </div>
          <div className="units">
            {list.map((u) => (
              <button key={u.id} className={`unit ${u.status === 'satildi' ? 'sold' : ''}`} onClick={() => setOpen(u.id)}>
                <div className="spread">
                  <span className="code">{u.code}</span>
                  <span className="badge" style={{ background: STATUS[u.status]?.color + '22', color: STATUS[u.status]?.color }}>
                    <span className="dot" style={{ background: STATUS[u.status]?.color }} />
                    {STATUS[u.status]?.label}
                  </span>
                </div>
                <div className="muted small">
                  {villa ? `${u.storeys || 2} katlı${u.pool ? ' · özel havuz' : ''}` : `${blockName(u.block_id)} · ${floorName(u.floor)}`} · {u.facade}
                </div>
                <div>
                  <b>{u.rooms}</b> · {u.gross_m2} m² {villa ? 'kapalı' : 'brüt'}
                  {villa && u.land_m2 > 0 && <> · {u.land_m2} m² arsa</>}
                </div>
                {u.status !== 'satildi' && <div className="uprice">{price(u.price, p.currency)}</div>}
              </button>
            ))}
            {!list.length && <p className="muted">Bu filtreye uygun daire yok.</p>}
          </div>
        </div>
      </section>

      {panoramas.length > 0 && (
        <section className="sc-section" id="tur" ref={tourRef} style={{ background: '#0f2723', color: '#fff' }}>
          <div className="sc-wrap">
            <h2 className="serif">360° sanal tur</h2>
            <p className="sc-lead" style={{ color: '#c9d8d2' }}>
              {villa ? 'Örnek villayı' : 'Örnek daireyi'} oda oda gezin: sürükleyerek etrafa bakın, alttaki küçük resimlerden odalar arasında geçin.
            </p>
            <div style={{ marginTop: 24 }}>
              <PanoViewer scenes={panoramas} start={tourStart} height="min(72vh, 640px)" />
            </div>
          </div>
        </section>
      )}

      {images.length > 0 && (
        <section className="sc-section dark" id="galeri">
          <div className="sc-wrap">
            <h2 className="serif">Galeri</h2>
            <p className="sc-lead">{p.description}</p>
            <div className="gallery">
              {images.map((im) => (
                <button key={im.id} onClick={() => setLight(im.url)} title={im.title}>
                  <img src={im.url} alt={im.title} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sc-section dark" id="konum" style={{ background: '#0f2723' }}>
        <div className="sc-wrap grid2" style={{ gap: 40, alignItems: 'start' }}>
          <div>
            <h2 className="serif">Konum</h2>
            <p className="sc-lead">
              {p.address}
              {p.address && <br />}
              {[p.district, p.city].filter(Boolean).join(', ')} {p.parcel && <span className="small">· {p.parcel}</span>}
            </p>
            <div style={{ marginTop: 20 }}>
              {pois.map((x) => (
                <div className="poi" key={x.name}>
                  <span>
                    {x.name} <span className="small" style={{ opacity: 0.6 }}>· {x.category}</span>
                  </span>
                  <b>{String(x.distance_km).replace('.', ',')} km</b>
                </div>
              ))}
              {pois.length > 0 && <p className="small" style={{ opacity: 0.6 }}>Mesafeler yaklaşıktır.</p>}
            </div>
            {p.lat != null && p.lng != null && (
              <a className="btn gold" style={{ marginTop: 14 }} href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">
                Google Haritalar&apos;da aç
              </a>
            )}
          </div>
          {p.lat != null && p.lng != null && (
            <iframe
              className="map"
              title="Harita"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.02}%2C${p.lat - 0.012}%2C${p.lng + 0.02}%2C${p.lat + 0.012}&layer=mapnik&marker=${p.lat}%2C${p.lng}`}
            />
          )}
        </div>
      </section>

      <section className="sc-section" id="iletisim">
        <div className="sc-wrap grid2" style={{ gap: 40, alignItems: 'start' }}>
          <div>
            <h2 className="serif">Bilgi ve randevu</h2>
            <p className="sc-lead">Formu doldurun, satış ekibimiz en kısa sürede size dönsün. Dilerseniz WhatsApp veya telefonla da ulaşabilirsiniz.</p>
            <div className="row" style={{ marginTop: 16 }}>
              {wa && (
                <a className="btn primary" href={wa} target="_blank" rel="noreferrer">
                  WhatsApp&apos;tan yaz
                </a>
              )}
              {p.phone && (
                <a className="btn" href={`tel:${p.phone.replace(/\s/g, '')}`}>
                  {p.phone}
                </a>
              )}
            </div>
            {p.delivery && (
              <p className="muted" style={{ marginTop: 20 }}>
                Planlanan teslim: <b>{p.delivery}</b>
              </p>
            )}
          </div>
          <LeadForm projectId={p.id} preview={preview} />
        </div>
      </section>

      <footer className="made-with">
        © {new Date().getFullYear()} {firm.name} · Görseller ve bilgiler temsilidir, değişiklik hakkı saklıdır. ·{' '}
        <a href="https://proje360.com" target="_blank" rel="noreferrer">
          proje360
        </a>{' '}
        ile hazırlandı
      </footer>

      {unit && (
        <div className="modal-back" onClick={() => setOpen(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="plan">{unit.plan ? <img src={unit.plan} alt={`${unit.rooms} plan`} /> : <p className="muted">Kat planı yakında</p>}</div>
            <div className="info">
              <div className="spread">
                <div>
                  <div className="muted small">{villa ? `${unit.storeys || 2} katlı müstakil villa` : `${blockName(unit.block_id)} · ${floorName(unit.floor)}`}</div>
                  <h2 className="serif" style={{ fontSize: 34, margin: 0 }}>
                    {villa ? unit.code : `Daire ${unit.code}`}
                  </h2>
                </div>
                <button className="btn sm" onClick={() => setOpen(null)}>
                  Kapat
                </button>
              </div>
              <span className="badge" style={{ background: STATUS[unit.status]?.color + '22', color: STATUS[unit.status]?.color, justifySelf: 'start' }}>
                {STATUS[unit.status]?.label}
              </span>
              <div className="kv">
                <div>
                  <small>Oda</small>
                  <b>{unit.rooms}</b>
                </div>
                <div>
                  <small>Cephe</small>
                  <b>{unit.facade || '—'}</b>
                </div>
                <div>
                  <small>{villa ? 'Kapalı alan' : 'Brüt'}</small>
                  <b>{unit.gross_m2} m²</b>
                </div>
                <div>
                  <small>{villa ? 'Arsa' : 'Net'}</small>
                  <b>{villa ? unit.land_m2 : unit.net_m2} m²</b>
                </div>
                {villa && (
                  <>
                    <div>
                      <small>Havuz</small>
                      <b>{unit.pool ? 'Özel havuz' : '—'}</b>
                    </div>
                    <div>
                      <small>Kat</small>
                      <b>{unit.storeys || 2} kat</b>
                    </div>
                  </>
                )}
              </div>
              {panoramas.length > 0 && (
                <button
                  className="btn"
                  style={{ justifySelf: 'start' }}
                  onClick={() => {
                    const i = panoramas.findIndex((x) => x.unit_id === unit.id);
                    setTourStart(i >= 0 ? i : 0);
                    setOpen(null);
                    setTimeout(() => tourRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                  }}
                >
                  360° turu gez
                </button>
              )}
              {unit.status !== 'satildi' && (
                <>
                  <div style={{ fontSize: 26, fontWeight: 800, color: accent }}>{price(unit.price, p.currency)}</div>
                  {unit.price > 0 && <Installments total={unit.price} currency={p.currency} />}
                  <LeadForm projectId={p.id} unitId={unit.id} unitCode={villa ? unit.code : `${unit.code} dairesi`} preview={preview} compact />
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {light && (
        <div className="lightbox" onClick={() => setLight(null)}>
          <img src={light} alt="" />
        </div>
      )}
      <ChatWidget projectId={p.id} name={p.name} preview={preview} />
    </div>
  );
}

function Installments({ total, currency }: { total: number; currency: string }) {
  const [down, setDown] = useState(40);
  const [months, setMonths] = useState(24);
  const monthly = (total * (1 - down / 100)) / months;
  return (
    <div style={{ background: '#f6f3ec', borderRadius: 14, padding: 14, display: 'grid', gap: 8 }}>
      <b className="small">Ödeme planı hesaplayıcı</b>
      <label className="small spread">
        Peşinat: %{down} <span>{price((total * down) / 100, currency)}</span>
      </label>
      <input type="range" min={20} max={90} step={5} value={down} onChange={(e) => setDown(+e.target.value)} />
      <label className="small spread">
        Vade: {months} ay <span>Aylık ≈ {price(monthly, currency)}</span>
      </label>
      <input type="range" min={6} max={48} step={6} value={months} onChange={(e) => setMonths(+e.target.value)} />
      <span className="muted" style={{ fontSize: 11 }}>
        Faizsiz örnek hesaptır; kesin ödeme planı için satış ekibine danışın.
      </span>
    </div>
  );
}

function LeadForm({ projectId, unitId, unitCode, preview, compact }: { projectId: number; unitId?: number; unitCode?: string; preview?: boolean; compact?: boolean }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | string>('idle');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return setState('Önizleme modunda form gönderilmez.');
    const fd = new FormData(e.currentTarget);
    setState('sending');
    const res = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ projectId, unitId, name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), message: fd.get('message'), kvkk: fd.get('kvkk') === 'on', source: new URLSearchParams(location.search).get('kaynak') || 'form' }),
    });
    const j = await res.json().catch(() => ({}));
    setState(res.ok ? 'done' : j.error || 'Gönderilemedi');
  }
  if (state === 'done') return <div className="notice ok">Teşekkürler! Satış ekibimiz en kısa sürede size dönecek.</div>;
  return (
    <form onSubmit={submit} className={compact ? '' : 'card'} style={{ display: 'grid', gap: 10, color: 'var(--ink)' }}>
      {!compact && <h3 style={{ margin: 0 }}>Sizi arayalım</h3>}
      <div className="grid2" style={{ gap: 10 }}>
        <input className="input" name="name" placeholder="Adınız soyadınız" required />
        <input className="input" name="phone" placeholder="Telefon" inputMode="tel" />
      </div>
      {!compact && <input className="input" name="email" type="email" placeholder="E-posta (isteğe bağlı)" />}
      <textarea className="input" name="message" placeholder={unitCode ? `${unitCode} hakkında bilgi almak istiyorum.` : 'Mesajınız'} defaultValue={unitCode ? `${unitCode} hakkında bilgi almak istiyorum.` : ''} style={{ minHeight: compact ? 70 : 110 }} />
      <label className="small row" style={{ gap: 8, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <input type="checkbox" name="kvkk" required style={{ marginTop: 3 }} />
        <span className="muted">Kişisel verilerimin, talebime dönüş yapılması amacıyla işlenmesine ilişkin aydınlatma metnini okudum ve onaylıyorum.</span>
      </label>
      <button className="btn primary" disabled={state === 'sending'}>
        {state === 'sending' ? 'Gönderiliyor…' : unitCode ? `${unitCode} için bilgi iste` : 'Gönder'}
      </button>
      {state !== 'idle' && state !== 'sending' && <div className="notice">{state}</div>}
    </form>
  );
}

function ChatWidget({ projectId, name, preview }: { projectId: number; name: string; preview?: boolean }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    { role: 'assistant', content: `Merhaba! Ben ${name} dijital asistanıyım. Daireler, fiyatlar, konum veya teslim tarihi hakkında sorabilirsiniz.` },
  ]);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [msgs, open]);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('q') as HTMLInputElement;
    const q = input.value.trim();
    if (!q || busy) return;
    input.value = '';
    const next = [...msgs, { role: 'user' as const, content: q }];
    setMsgs(next);
    setBusy(true);
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ projectId, messages: next.slice(1) }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setMsgs([...next, { role: 'assistant', content: j.reply || (preview ? 'Önizleme modunda asistan yalnızca yayındaki projelerde çalışır.' : 'Şu anda yanıt veremiyorum, lütfen formu kullanın.') }]);
    setBusy(false);
  }
  return (
    <>
      {open && (
        <div className="chat-box">
          <header className="spread">
            <div>
              <b>Satış asistanı</b>
              <div className="small" style={{ opacity: 0.7 }}>
                Yapay zekâ destekli · bilgiler proje verisinden
              </div>
            </div>
            <button className="btn sm ghost" style={{ color: '#fff', borderColor: '#ffffff44' }} onClick={() => setOpen(false)}>
              ✕
            </button>
          </header>
          <div className="chat-msgs" ref={box}>
            {msgs.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                {m.content}
              </div>
            ))}
            {busy && <div className="msg assistant muted">Yazıyor…</div>}
          </div>
          <form onSubmit={send}>
            <input className="input" name="q" placeholder="Örn. 3+1 güney cephe daireler" autoComplete="off" />
            <button className="btn primary">Gönder</button>
          </form>
        </div>
      )}
      <button className="btn gold chat-fab" onClick={() => setOpen(!open)} style={{ boxShadow: '0 10px 30px rgba(0,0,0,.3)', padding: '12px 18px' }}>
        {open ? 'Kapat' : 'Asistana sor'}
      </button>
    </>
  );
}
