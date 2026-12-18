'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { ShowcaseData } from '@/lib/showcase';

const PanoViewer = dynamic(() => import('./PanoViewer'), { ssr: false, loading: () => <div className="pano" style={{ height: '100%' }} /> });

const STATUS: Record<string, { label: string; color: string }> = {
  satilik: { label: 'Satılık', color: '#2f9e6e' },
  opsiyonlu: { label: 'Opsiyonlu', color: '#d79b2b' },
  satildi: { label: 'Satıldı', color: '#b64a4a' },
};
const CATEGORY: Record<string, string> = { havadan: 'Havadan', cephe: 'Cephe', bahce: 'Bahçe ve havuz', aksam: 'Akşam', ic: 'İç mekân' };

function price(v: number, cur: string) {
  if (!v) return 'Fiyat için arayın';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(v);
}
const floorName = (f: number) => (f === 0 ? 'Zemin kat' : f < 0 ? 'Bodrum' : `${f}. kat`);

type Mode = 'proje' | 'liste' | 'tur' | 'film' | 'galeri' | 'konum' | 'yapim' | 'katalog';

/** Basit çizgi ikonlar (kendi çizimimiz) */
function Icon({ name }: { name: string }) {
  const d: Record<string, string> = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    tour: 'M12 3a9 9 0 1 0 9 9M12 3c-2.5 2.5-3.5 5.5-3.5 9s1 6.5 3.5 9M3 12h18',
    play: 'M8 5v14l11-7z',
    image: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01',
    pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    crane: 'M4 21V7l12-4v4M4 7h16M16 7v5M14 12h4v3h-4zM2 21h8',
    book: 'M3 5q4-1.5 9 1 5-2.5 9-1v14q-4-1.5-9 1-5-2.5-9-1zM12 6v14',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    close: 'M6 6l12 12M18 6L6 18',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  };
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d[name]} />
    </svg>
  );
}

export default function Showcase({ data, preview = false }: { data: ShowcaseData; preview?: boolean }) {
  const { project: p, firm, images, blocks, units, pois, panoramas, sitePlan, stages, films } = data;
  const villa = p.type === 'villa';
  const word = villa ? 'Villa' : 'Daire';
  const accent = firm.color || '#1f4d45';
  const [mode, setMode] = useState<Mode>('proje');
  const [intro, setIntro] = useState(!preview);
  const [scene, setScene] = useState(0);
  const [clean, setClean] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [contact, setContact] = useState(false);
  const [block, setBlock] = useState<number | 'all'>('all');
  const [rooms, setRooms] = useState('all');
  const [status, setStatus] = useState('all');
  const [tourStart, setTourStart] = useState(0);
  const [stage, setStage] = useState(0);
  const [film, setFilm] = useState(0);
  const [cat, setCat] = useState('all');
  const [light, setLight] = useState<number | null>(null);
  const [showHours, setShowHours] = useState(false);
  const [hour, setHour] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [lines, setLines] = useState(false);
  const [hoverUnit, setHoverUnit] = useState<number | null>(null);
  const [tip, setTip] = useState<{ id: number; x: number; y: number } | null>(null);
  const [dims, setDims] = useState<[number, number]>([1920, 1080]);

  // Sahne görselleri: saat etiketli olanlar saat kaydırıcısıyla, diğerleri alttaki şeritle gezilir
  const hourImages = useMemo(() => images.filter((i) => i.hour != null).sort((a, b) => a.hour! - b.hour!), [images]);
  const scenes = images;
  const current = hour != null && hourImages.length ? hourImages.reduce((a, b) => (Math.abs(b.hour! - hour) < Math.abs(a.hour! - hour) ? b : a)) : scenes[scene];

  const roomTypes = useMemo(() => [...new Set(units.map((u) => u.rooms))].sort(), [units]);
  const list = units.filter((u) => (block === 'all' || u.block_id === block) && (rooms === 'all' || u.rooms === rooms) && (status === 'all' || u.status === status));
  const counts = useMemo(() => {
    const c: Record<string, number> = { satilik: 0, opsiyonlu: 0, satildi: 0 };
    units.forEach((u) => (c[u.status] = (c[u.status] || 0) + 1));
    return c;
  }, [units]);
  const unit = units.find((u) => u.id === open);
  const blockName = (id: number | null) => blocks.find((b) => b.id === id)?.name ?? '';
  const wa = p.whatsapp ? `https://wa.me/${p.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Merhaba, ${p.name} hakkında bilgi almak istiyorum.`)}` : '';
  const galleryItems = cat === 'all' ? images : images.filter((i) => i.category === cat);
  const cats = Object.keys(CATEGORY).filter((k) => images.some((i) => i.category === k));

  useEffect(() => {
    if (open && !preview) fetch('/api/track', { method: 'POST', body: JSON.stringify({ unitId: open }) }).catch(() => {});
  }, [open, preview]);

  // Günü oynat: saat etiketli görseller arasında sırayla geçiş
  useEffect(() => {
    if (!playing || !hourImages.length) return;
    let i = 0;
    setHour(hourImages[0].hour);
    const t = setInterval(() => {
      i++;
      if (i >= hourImages.length) {
        setPlaying(false);
        return;
      }
      setHour(hourImages[i].hour);
    }, 2200);
    return () => clearInterval(t);
  }, [playing, hourImages]);

  // Klavye: oklarla sahne / sayfa değiştir, Esc ile kapat
  const step = useCallback(
    (d: number) => {
      if (mode === 'yapim') setStage((s) => (s + d + stages.length) % stages.length);
      else if (mode === 'proje' || mode === 'liste') {
        setHour(null);
        setScene((s) => (s + d + scenes.length) % scenes.length);
      }
    },
    [mode, stages.length, scenes.length],
  );
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'Escape') {
        if (light != null) setLight(null);
        else if (open) setOpen(null);
        else if (contact) setContact(false);
        else setMode('proje');
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [step, light, open, contact]);

  const go = (m: Mode) => {
    setIntro(false);
    setMode((cur) => (cur === m && m !== 'proje' ? 'proje' : m));
  };
  const openTour = (unitId?: number) => {
    const i = unitId ? panoramas.findIndex((x) => x.unit_id === unitId) : 0;
    setTourStart(i >= 0 ? i : 0);
    setOpen(null);
    setMode('tur');
  };
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

  const nav: [Mode, string, string, boolean][] = [
    ['proje', 'Proje', 'home', true],
    ['liste', villa ? 'Villalar' : 'Daireler', 'grid', units.length > 0],
    ['tur', '360° Tur', 'tour', panoramas.length > 0],
    ['film', 'Filmler', 'play', films.length > 0],
    ['galeri', 'Galeri', 'image', images.length > 1],
    ['konum', 'Konum', 'pin', p.lat != null],
    ['yapim', 'Yapım aşamaları', 'crane', stages.length > 0],
    ['katalog', 'Katalog', 'book', true],
  ];

  const onFacade = !!current && (current.id === data.heroId || current.hour != null);
  const facadeShapes = !villa && (mode === 'proje' || mode === 'liste') && onFacade && units.some((u) => u.shape);
  const stageImage = mode === 'liste' && sitePlan ? sitePlan : mode === 'yapim' && stages[stage] ? stages[stage].url : current?.url;
  const showStage = mode === 'proje' || mode === 'liste' || mode === 'yapim';

  return (
    <div className={`x-app ${clean ? 'clean' : ''} mode-${mode}`} style={{ ['--accent' as string]: accent }}>
      {/* SAHNE */}
      <div className="x-stage">
        {showStage && stageImage && !(mode === 'liste' && sitePlan) && (
          <div className="x-scene" key={stageImage}>
            <img className="x-bg" src={stageImage} alt={current?.title || p.name} onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} />
            {facadeShapes && (
              <UnitShapes
                units={units.filter((u) => u.shape && (mode !== 'liste' || list.includes(u)))}
                dims={dims}
                fit="slice"
                show={mode === 'liste' || lines}
                active={hoverUnit}
                onHover={(id, e) => { setHoverUnit(id); setTip(id && e ? { id, x: e.clientX, y: e.clientY } : null); }}
                onOpen={(id) => setOpen(id)}
              />
            )}
          </div>
        )}
        {mode === 'liste' && sitePlan && (
          <div className="x-planwrap">
            <div className="x-planbox">
              <img src={sitePlan} alt="Vaziyet planı" />
              <UnitShapes
                units={units.filter((u) => u.shape && list.includes(u))}
                dims={[100, 100]}
                fit="none"
                show
                active={hoverUnit}
                onHover={(id, e) => { setHoverUnit(id); setTip(id && e ? { id, x: e.clientX, y: e.clientY } : null); }}
                onOpen={(id) => setOpen(id)}
              />
              {units
                .filter((u) => u.pin_x != null && list.includes(u))
                .map((u) => (
                  <button key={u.id} className="vpin" style={{ left: `${u.pin_x}%`, top: `${u.pin_y}%`, background: STATUS[u.status]?.color }} onClick={() => setOpen(u.id)}>
                    <i />
                    {u.code} <small>· {STATUS[u.status]?.label}</small>
                  </button>
                ))}
            </div>
          </div>
        )}
        {mode === 'proje' &&
          scene === 0 &&
          hour == null &&
          !lines &&
          blocks
            .filter((b) => b.pin_x != null)
            .map((b) => (
              <button
                key={b.id}
                className="pin"
                style={{ left: `${b.pin_x}%`, top: `${b.pin_y}%` }}
                onClick={() => {
                  setBlock(b.id);
                  setMode('liste');
                }}
              >
                <span className="glass">
                  <i>{b.name.replace(/ ?blok/i, '').slice(0, 2)}</i>
                  {b.name}
                </span>
              </button>
            ))}
        {mode === 'tur' && (
          <div className="x-full">
            <PanoViewer scenes={panoramas} start={tourStart} height="100%" />
          </div>
        )}
        {mode === 'konum' && p.lat != null && p.lng != null && (
          <div className="x-full">
            <iframe
              className="x-map"
              title="Harita"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.025}%2C${p.lat - 0.014}%2C${p.lng + 0.025}%2C${p.lat + 0.014}&layer=mapnik&marker=${p.lat}%2C${p.lng}`}
            />
          </div>
        )}
        {mode === 'film' && films[film] && (
          <div className="x-full x-film">
            <video key={films[film].url} src={films[film].url} controls autoPlay playsInline className={films[film].format} />
          </div>
        )}
        <div className="x-shade" />
      </div>

      {/* ÜST ÇUBUK */}
      <header className="x-top">
        <button className="x-brand" onClick={() => go('proje')}>
          {firm.logo ? <img src={firm.logo} alt={firm.name} /> : <span className="x-seal">{p.name.slice(0, 1)}</span>}
          <span>
            <small>{firm.name}</small>
            <strong className="serif">{p.name}</strong>
          </span>
        </button>
        <nav className="x-nav glass">
          {nav
            .filter((n) => n[3])
            .map(([m, label, icon]) => (
              <button key={m} className={mode === m ? 'on' : ''} onClick={() => go(m)}>
                <Icon name={icon} />
                <span>{label}</span>
              </button>
            ))}
        </nav>
        <div className="x-tools">
          {hourImages.length > 1 && (mode === 'proje' || mode === 'liste') && (
            <button className={`glass x-round ${showHours ? 'on' : ''}`} onClick={() => setShowHours(!showHours)} title="Günün saati">
              <Icon name="sun" />
            </button>
          )}
          {!villa && units.some((u) => u.shape) && (mode === 'proje' || mode === 'liste') && (
            <button className={`glass x-pill ${lines ? 'on' : ''}`} onClick={() => { setLines(!lines); setScene(0); }} title="Daire sınırlarını göster">
              <Icon name="grid" /> <span>{lines ? 'Çizgileri gizle' : 'Daire çizgileri'}</span>
            </button>
          )}
          <button className="glass x-round" onClick={() => setClean(!clean)} title="Arayüzü gizle / göster">
            <Icon name="eye" />
          </button>
          <button className="glass x-round" onClick={fullscreen} title="Tam ekran">
            <Icon name="full" />
          </button>
        </div>
      </header>

      {/* PROJE MODU: başlık ve sahne şeridi */}
      {mode === 'proje' && (
        <>
          <div className="x-hero" style={showHours ? { opacity: 0, pointerEvents: 'none' } : undefined}>
            <div className="eyebrow">{[p.district, p.city].filter(Boolean).join(' · ')}</div>
            <h1 className="serif">{p.name}</h1>
            <p>{p.tagline}</p>
            <div className="row" style={{ marginTop: 16 }}>
              {units.length > 0 && (
                <button className="btn gold" onClick={() => go('liste')}>
                  {villa ? 'Villanızı seçin' : 'Dairenizi seçin'}
                </button>
              )}
              {panoramas.length > 0 && (
                <button className="btn glass x-light" onClick={() => openTour()}>
                  360° turu başlat
                </button>
              )}
            </div>
          </div>
          {scenes.length > 1 && hour == null && (
            <div className="x-strip glass">
              <span className="x-count">
                {String(scene + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}
                <b>{scenes[scene]?.title}</b>
              </span>
              <div>
                {scenes.slice(0, 12).map((im, i) => (
                  <button key={im.id} className={i === scene ? 'on' : ''} onClick={() => setScene(i)} title={im.title}>
                    <img src={im.url} alt={im.title} loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {(mode === 'proje' || mode === 'yapim') && (mode === 'yapim' ? stages.length > 1 : scenes.length > 1) && (
        <div className="x-arrows">
          <button className="glass x-round" onClick={() => step(-1)} aria-label="Önceki">
            <Icon name="left" />
          </button>
          <button className="glass x-round" onClick={() => step(1)} aria-label="Sonraki">
            <Icon name="right" />
          </button>
        </div>
      )}

      {/* SAAT KAYDIRICISI */}
      {showHours && hourImages.length > 1 && (mode === 'proje' || mode === 'liste') && (
        <div className="x-hours glass">
          <div className="spread">
            <b className="x-clock">{hour != null ? `${String(hour).padStart(2, '0')}.00` : 'Saat seçin'}</b>
            <span className="row" style={{ gap: 6 }}>
              <button className="btn sm glass x-light" onClick={() => setPlaying(!playing)}>
                {playing ? 'Durdur' : 'Günü oynat'}
              </button>
              <button className="btn sm glass x-light" onClick={() => { setShowHours(false); setHour(null); setPlaying(false); }}>
                Kapat
              </button>
            </span>
          </div>
          <input type="range" min={hourImages[0].hour!} max={hourImages.at(-1)!.hour!} step={1} value={hour ?? hourImages[0].hour!} onChange={(e) => { setPlaying(false); setHour(+e.target.value); }} />
          <div className="x-ticks">
            {hourImages.map((h) => (
              <button key={h.id} onClick={() => { setPlaying(false); setHour(h.hour); }} className={h.hour === current?.hour ? 'on' : ''}>
                {String(h.hour).padStart(2, '0')}
              </button>
            ))}
          </div>
          <small>{current?.title} · Temsili ışık ve hava</small>
        </div>
      )}

      {/* DAİRE / VİLLA LİSTESİ */}
      {mode === 'liste' && (
        <aside className="x-panel glass-light">
          <div className="spread">
            <h2 className="serif">{villa ? 'Villalar' : 'Daireler'}</h2>
            <button className="x-x" onClick={() => setMode('proje')} aria-label="Kapat">
              <Icon name="close" />
            </button>
          </div>
          <p className="small muted" style={{ margin: '0 0 12px' }}>
            {units.length} {word.toLocaleLowerCase('tr')} · <b style={{ color: STATUS.satilik.color }}>{counts.satilik} satılık</b>
            {counts.opsiyonlu ? ` · ${counts.opsiyonlu} opsiyonlu` : ''} · {counts.satildi} satıldı
          </p>
          {blocks.length > 0 && (
            <div className="x-seg">
              <button className={block === 'all' ? 'on' : ''} onClick={() => setBlock('all')}>
                Tümü
              </button>
              {blocks.map((b) => (
                <button key={b.id} className={block === b.id ? 'on' : ''} onClick={() => setBlock(b.id)}>
                  {b.name}
                </button>
              ))}
            </div>
          )}
          <div className="grid2" style={{ gap: 8, margin: '10px 0' }}>
            <select className="input" value={rooms} onChange={(e) => setRooms(e.target.value)}>
              <option value="all">{villa ? 'Villa tipi' : 'Daire tipi'}</option>
              {roomTypes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">Satış durumu</option>
              {Object.entries(STATUS).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="x-cards">
            {list.map((u) => (
              <button key={u.id} className={`x-card ${u.status === 'satildi' ? 'sold' : ''} ${hoverUnit === u.id ? 'hl' : ''}`} onClick={() => setOpen(u.id)} onMouseEnter={() => setHoverUnit(u.id)} onMouseLeave={() => setHoverUnit(null)}>
                {u.plan && <img src={u.plan} alt="" loading="lazy" />}
                <div className="spread">
                  <b>{villa ? u.code : `${u.code}`}</b>
                  <span className="badge" style={{ background: STATUS[u.status]?.color + '22', color: STATUS[u.status]?.color }}>
                    {STATUS[u.status]?.label}
                  </span>
                </div>
                <span className="small muted">
                  {u.rooms} · {u.gross_m2} m² {villa ? `· ${u.land_m2} m² arsa` : `· ${blockName(u.block_id)} ${floorName(u.floor)}`}
                </span>
                {u.status !== 'satildi' && <span className="uprice">{price(u.price, p.currency)}</span>}
              </button>
            ))}
            {!list.length && <p className="muted small">Bu filtreye uygun {word.toLocaleLowerCase('tr')} yok.</p>}
          </div>
        </aside>
      )}

      {/* KONUM PANELİ */}
      {mode === 'konum' && (
        <aside className="x-panel right glass-light">
          <div className="spread">
            <div>
              <div className="eyebrow dark">{[p.city, p.district].filter(Boolean).join(' / ')}</div>
              <h2 className="serif">{p.district || p.city}</h2>
            </div>
            <button className="x-x" onClick={() => setMode('proje')} aria-label="Kapat">
              <Icon name="close" />
            </button>
          </div>
          <div className="x-addr">
            <b>{p.name}</b>
            <span className="small muted">{[p.address, p.parcel].filter(Boolean).join(' · ')}</span>
          </div>
          <div className="spread small" style={{ margin: '14px 0 6px' }}>
            <b style={{ color: 'var(--accent)' }}>Yakın çevre</b>
            <span className="muted">Yaklaşık · kuş uçuşu</span>
          </div>
          <div className="x-pois">
            {pois.map((x, i) => (
              <div key={x.name}>
                <span className="x-num">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <b>{x.name}</b>
                  <small>{x.category}</small>
                </span>
                <span>{String(x.distance_km).replace('.', ',')} km</span>
              </div>
            ))}
          </div>
          {p.lat != null && (
            <a className="btn gold" style={{ marginTop: 14 }} href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">
              Google Haritalar&apos;da aç
            </a>
          )}
        </aside>
      )}

      {/* FİLMLER */}
      {mode === 'film' && films.length > 1 && (
        <div className="x-strip glass">
          <span className="x-count">
            Filmler<b>{films[film]?.title}</b>
          </span>
          <div>
            {films.map((f, i) => (
              <button key={f.id} className={`x-filmbtn ${i === film ? 'on' : ''}`} onClick={() => setFilm(i)}>
                <Icon name="play" /> {f.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* YAPIM AŞAMALARI */}
      {mode === 'yapim' && stages.length > 0 && (
        <div className="x-timeline glass">
          <div className="eyebrow">Yapım aşamaları</div>
          <h2 className="serif">{stages[stage]?.title}</h2>
          <div className="x-steps">
            {stages.map((s, i) => (
              <button key={s.id} className={i === stage ? 'on' : i < stage ? 'done' : ''} onClick={() => setStage(i)}>
                <i />
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GALERİ */}
      {mode === 'galeri' && (
        <div className="x-sheet">
          <div className="x-sheet-head">
            <div>
              <div className="eyebrow">{p.name}</div>
              <h2 className="serif">Galeri</h2>
            </div>
            <div className="row">
              <div className="x-seg dark">
                <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>
                  Tümü
                </button>
                {cats.map((k) => (
                  <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>
                    {CATEGORY[k]}
                  </button>
                ))}
              </div>
              <button className="x-x light" onClick={() => setMode('proje')} aria-label="Kapat">
                <Icon name="close" />
              </button>
            </div>
          </div>
          <div className="x-sheet-body">
            <p className="small muted">{galleryItems.length} görsel</p>
            <div className="x-gallery">
              {galleryItems.map((im, i) => (
                <button key={im.id} onClick={() => setLight(images.indexOf(im))}>
                  <img src={im.url} alt={im.title} loading="lazy" />
                  <span>
                    <small>{String(i + 1).padStart(2, '0')}</small> {im.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KATALOG */}
      {mode === 'katalog' && <Catalog data={data} onClose={() => setMode('proje')} onUnit={(id) => setOpen(id)} />}

      {/* ALT ÇUBUK */}
      <div className="x-bottom">
        <span className="x-credit">Görseller temsilidir</span>
        <div className="row" style={{ gap: 8 }}>
          {wa && (
            <a className="btn glass x-light" href={wa} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          )}
          <button className="btn gold" onClick={() => setContact(true)}>
            <Icon name="calendar" /> Randevu / bilgi al
          </button>
        </div>
      </div>

      {tip && (() => {
        const u = units.find((x) => x.id === tip.id);
        if (!u) return null;
        return (
          <div className="x-tip" style={{ left: Math.min(tip.x + 16, (typeof window !== 'undefined' ? window.innerWidth : 1400) - 240), top: tip.y + 16 }}>
            <div className="spread">
              <b>{villa ? u.code : `Daire ${u.code}`}</b>
              <span className="badge" style={{ background: STATUS[u.status]?.color, color: '#fff' }}>{STATUS[u.status]?.label}</span>
            </div>
            <span>
              {u.rooms} · {u.gross_m2} m²{villa ? ` · ${u.land_m2} m² arsa` : ` · ${floorName(u.floor)}`}
            </span>
            {u.status !== 'satildi' && <b className="x-tip-price">{price(u.price, p.currency)}</b>}
            <small>Ayrıntılar için tıklayın</small>
          </div>
        );
      })()}

      {/* GİRİŞ */}
      {intro && (
        <div className="x-intro" onClick={() => setIntro(false)}>
          {current && <img src={current.url} alt="" />}
          <div className="x-intro-in">
            <div className="eyebrow">{[p.city, p.district].filter(Boolean).join(' · ')}</div>
            <h1 className="serif x-letters" aria-label={p.name}>
              {p.name.split('').map((ch, i) => (
                <span key={i} style={{ animationDelay: `${0.5 + i * 0.045}s` }}>
                  {ch === ' ' ? '\u00a0' : ch}
                </span>
              ))}
            </h1>
            <p className="x-rise" style={{ animationDelay: '1.3s' }}>{p.tagline}</p>
            <button className="x-play" aria-label="Projeyi keşfet">
              <Icon name="play" />
            </button>
            <span className="x-rise" style={{ animationDelay: '1.8s' }}>Projeyi keşfet</span>
          </div>
        </div>
      )}

      {/* DAİRE / VİLLA PENCERESİ */}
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
                <button className="btn" style={{ justifySelf: 'start' }} onClick={() => openTour(unit.id)}>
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

      {/* İLETİŞİM */}
      {contact && (
        <div className="modal-back" onClick={() => setContact(false)}>
          <div className="x-contact" onClick={(e) => e.stopPropagation()}>
            <div className="spread">
              <h2 className="serif" style={{ margin: 0 }}>
                Randevu ve bilgi
              </h2>
              <button className="btn sm" onClick={() => setContact(false)}>
                Kapat
              </button>
            </div>
            <p className="muted small">Formu doldurun, satış ekibimiz en kısa sürede size dönsün.{p.delivery ? ` Teslim: ${p.delivery}.` : ''}</p>
            <div className="row" style={{ marginBottom: 10 }}>
              {p.phone && (
                <a className="btn" href={`tel:${p.phone.replace(/\s/g, '')}`}>
                  <Icon name="phone" /> {p.phone}
                </a>
              )}
              {wa && (
                <a className="btn" href={wa} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              )}
            </div>
            <LeadForm projectId={p.id} preview={preview} compact />
          </div>
        </div>
      )}

      {light != null && images[light] && (
        <div className="lightbox" onClick={() => setLight(null)}>
          <img src={images[light].url} alt={images[light].title} />
          <button className="glass x-round x-lb-prev" onClick={(e) => { e.stopPropagation(); setLight((light - 1 + images.length) % images.length); }} aria-label="Önceki">
            <Icon name="left" />
          </button>
          <button className="glass x-round x-lb-next" onClick={(e) => { e.stopPropagation(); setLight((light + 1) % images.length); }} aria-label="Sonraki">
            <Icon name="right" />
          </button>
          <span className="x-lb-cap">{images[light].title}</span>
        </div>
      )}

      {!intro && mode !== 'tur' && mode !== 'katalog' && mode !== 'galeri' && <ChatWidget projectId={p.id} name={p.name} preview={preview} />}
      <a className="x-made" href="https://proje360.com" target="_blank" rel="noreferrer">
        proje<b>360</b>
      </a>
    </div>
  );
}

/** Fotoğraf veya plan üzerinde daire/villa sınırları (yüzde koordinatlar) */
function UnitShapes({ units, dims, fit, show, active, onHover, onOpen }: {
  units: ShowcaseData['units'];
  dims: [number, number];
  fit: 'slice' | 'none';
  show: boolean;
  active: number | null;
  onHover: (id: number | null, e?: React.MouseEvent) => void;
  onOpen: (id: number) => void;
}) {
  const [w, h] = dims;
  return (
    <svg className={`x-shapes ${show ? 'show' : ''}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={fit === 'slice' ? 'xMidYMid slice' : 'none'}>
      {units.map((u) => (
        <polygon
          key={u.id}
          className={`${u.status} ${active === u.id ? 'on' : ''}`}
          points={u.shape!.map(([x, y]) => `${(x * w) / 100},${(y * h) / 100}`).join(' ')}
          style={{ ['--c' as string]: STATUS[u.status]?.color }}
          vectorEffect="non-scaling-stroke"
          onMouseMove={(e) => onHover(u.id, e)}
          onMouseLeave={() => onHover(null)}
          onClick={() => onOpen(u.id)}
        />
      ))}
    </svg>
  );
}

/** Proje verisinden otomatik oluşturulan dijital katalog (sayfa sayfa + PDF olarak yazdır) */
function Catalog({ data, onClose, onUnit }: { data: ShowcaseData; onClose: () => void; onUnit: (id: number) => void }) {
  const { project: p, firm, images, units, pois, sitePlan } = data;
  const villa = p.type === 'villa';
  const plans = [...new Map(units.filter((u) => u.plan).map((u) => [u.plan, u])).values()];
  const pages: React.ReactNode[] = [
    <div className="cat-cover" key="cover">
      {images[0] && <img src={images[0].url} alt="" />}
      <div className="cat-cover-in">
        <div className="eyebrow">{[p.district, p.city].filter(Boolean).join(' / ')}</div>
        <h1 className="serif">{p.name}</h1>
        <p>{p.tagline}</p>
        <div className="cat-foot">
          <span>{firm.name}</span>
          <span>Proje kataloğu</span>
        </div>
      </div>
    </div>,
    <div className="cat-page" key="about">
      <div className="eyebrow dark">Proje</div>
      <h2 className="serif">Yaşamın yeni adresi</h2>
      <p>{p.description}</p>
      <div className="cat-facts">
        <div>
          <b>{units.length}</b>
          <span>{villa ? 'villa' : 'daire'}</span>
        </div>
        <div>
          <b>{[...new Set(units.map((u) => u.rooms))].join(' · ')}</b>
          <span>seçenek</span>
        </div>
        <div>
          <b>{p.delivery || '—'}</b>
          <span>teslim</span>
        </div>
      </div>
      {images[1] && <img className="cat-img" src={images[1].url} alt="" />}
    </div>,
    ...(sitePlan
      ? [
          <div className="cat-page" key="site">
            <div className="eyebrow dark">Yerleşim</div>
            <h2 className="serif">Vaziyet planı</h2>
            <img className="cat-img" src={sitePlan} alt="Vaziyet planı" />
          </div>,
        ]
      : []),
    ...plans.map((u) => (
      <div className="cat-page" key={`plan-${u.id}`}>
        <div className="eyebrow dark">Kat planı</div>
        <h2 className="serif">
          {u.rooms} · {u.gross_m2} m²
        </h2>
        <img className="cat-img contain" src={u.plan} alt="Kat planı" />
      </div>
    )),
    <div className="cat-page" key="units">
      <div className="eyebrow dark">Fiyat listesi</div>
      <h2 className="serif">{villa ? 'Villalar' : 'Daireler'}</h2>
      <table className="t">
        <thead>
          <tr>
            <th>{villa ? 'Villa' : 'Daire'}</th>
            <th>Tip</th>
            <th>m²</th>
            {villa && <th>Arsa</th>}
            <th>Durum</th>
            <th>Fiyat</th>
          </tr>
        </thead>
        <tbody>
          {units.slice(0, 18).map((u) => (
            <tr key={u.id} onClick={() => onUnit(u.id)} style={{ cursor: 'pointer' }}>
              <td>
                <b>{u.code}</b>
              </td>
              <td>{u.rooms}</td>
              <td>{u.gross_m2}</td>
              {villa && <td>{u.land_m2}</td>}
              <td style={{ color: STATUS[u.status]?.color }}>{STATUS[u.status]?.label}</td>
              <td>{u.status === 'satildi' ? '—' : price(u.price, p.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {units.length > 18 && <p className="small muted">ve {units.length - 18} {villa ? 'villa' : 'daire'} daha · güncel liste için sitemize bakın</p>}
    </div>,
    <div className="cat-page" key="gallery">
      <div className="eyebrow dark">Galeri</div>
      <h2 className="serif">Görseller</h2>
      <div className="cat-grid">
        {images.slice(0, 6).map((im) => (
          <img key={im.id} src={im.url} alt={im.title} />
        ))}
      </div>
    </div>,
    <div className="cat-page" key="loc">
      <div className="eyebrow dark">Konum</div>
      <h2 className="serif">{[p.district, p.city].filter(Boolean).join(', ')}</h2>
      <p className="muted">{p.address}</p>
      <div className="x-pois">
        {pois.slice(0, 10).map((x, i) => (
          <div key={x.name}>
            <span className="x-num">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <b>{x.name}</b>
              <small>{x.category}</small>
            </span>
            <span>{String(x.distance_km).replace('.', ',')} km</span>
          </div>
        ))}
      </div>
      <div className="cat-contact">
        <b>{firm.name}</b>
        <span>{[p.phone, p.email].filter(Boolean).join(' · ')}</span>
        <small>Görseller ve bilgiler temsilidir; değişiklik hakkı saklıdır.</small>
      </div>
    </div>,
  ];
  const [i, setI] = useState(0);
  return (
    <div className="x-sheet catalog">
      <div className="x-sheet-head">
        <div>
          <div className="eyebrow">{firm.name}</div>
          <h2 className="serif">{p.name} · Katalog</h2>
        </div>
        <div className="row">
          <button className="btn sm glass x-light" onClick={() => window.print()}>
            PDF indir / yazdır
          </button>
          <button className="x-x light" onClick={onClose} aria-label="Kapat">
            <Icon name="close" />
          </button>
        </div>
      </div>
      <div className="cat-stage">
        <button className="glass x-round" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Önceki sayfa">
          <Icon name="left" />
        </button>
        <div className="cat-book">
          {pages.map((pg, k) => (
            <div key={k} className={`cat-sheet ${k === i ? 'on' : k < i ? 'past' : ''}`}>
              {pg}
            </div>
          ))}
        </div>
        <button className="glass x-round" onClick={() => setI(Math.min(pages.length - 1, i + 1))} disabled={i === pages.length - 1} aria-label="Sonraki sayfa">
          <Icon name="right" />
        </button>
      </div>
      <div className="cat-nav">
        <span>
          {String(i + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
        </span>
        <input type="range" min={0} max={pages.length - 1} value={i} onChange={(e) => setI(+e.target.value)} />
      </div>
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
