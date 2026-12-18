'use client';

import { useEffect, useRef, useState } from 'react';

export type PanoScene = { id: number; url: string; thumb?: string; title: string };

/**
 * 360° (equirectangular) fotoğraf görüntüleyici.
 * Fareyle/parmakla sürükle: çevir · tekerlek / iki parmak: yakınlaştır · otomatik yavaş dönüş.
 * three.js yalnızca bu bileşen ekrana gelince yüklenir.
 */
export default function PanoViewer({ scenes, start = 0, height = 560 }: { scenes: PanoScene[]; start?: number; height?: number | string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const api = useRef<{ load: (url: string) => void; dispose: () => void } | null>(null);
  const [index, setIndex] = useState(start);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => setIndex(start), [start]);

  useEffect(() => {
    let cancelled = false;
    const el = wrap.current!;
    (async () => {
      const THREE = await import('three');
      if (cancelled) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.prepend(renderer.domElement);
      Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'grab' });
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1100);
      const geo = new THREE.SphereGeometry(500, 64, 40);
      geo.scale(-1, 1, 1);
      const mat = new THREE.MeshBasicMaterial({ color: 0x222222 });
      scene.add(new THREE.Mesh(geo, mat));
      const loader = new THREE.TextureLoader();

      let lon = 180, lat = 0, fov = 75, auto = true, down = false, px = 0, py = 0, pinch = 0;
      let idle: ReturnType<typeof setTimeout> | undefined;
      const stopAuto = () => {
        auto = false;
        clearTimeout(idle);
        idle = setTimeout(() => (auto = true), 6000);
      };
      const size = () => {
        const w = el.clientWidth, h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(size);
      ro.observe(el);
      size();

      const c = renderer.domElement;
      const onDown = (e: PointerEvent) => { down = true; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; stopAuto(); };
      const onMove = (e: PointerEvent) => {
        if (!down) return;
        const k = fov / 75 * 0.12;
        lon -= (e.clientX - px) * k;
        lat += (e.clientY - py) * k;
        px = e.clientX; py = e.clientY;
      };
      const onUp = () => { down = false; c.style.cursor = 'grab'; };
      const onWheel = (e: WheelEvent) => { e.preventDefault(); fov = Math.min(95, Math.max(35, fov + e.deltaY * 0.04)); stopAuto(); };
      const onTouch = (e: TouchEvent) => {
        if (e.touches.length !== 2) return (pinch = 0);
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinch) fov = Math.min(95, Math.max(35, fov + (pinch - d) * 0.15));
        pinch = d;
      };
      c.addEventListener('pointerdown', onDown);
      c.addEventListener('pointermove', onMove);
      c.addEventListener('pointerup', onUp);
      c.addEventListener('pointercancel', onUp);
      c.addEventListener('wheel', onWheel, { passive: false });
      c.addEventListener('touchmove', onTouch, { passive: true });

      let raf = 0;
      const target = new THREE.Vector3();
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (auto && !down) lon += 0.03;
        lat = Math.max(-80, Math.min(80, lat));
        const phi = THREE.MathUtils.degToRad(90 - lat), theta = THREE.MathUtils.degToRad(lon);
        target.set(500 * Math.sin(phi) * Math.cos(theta), 500 * Math.cos(phi), 500 * Math.sin(phi) * Math.sin(theta));
        camera.fov = fov;
        camera.updateProjectionMatrix();
        camera.lookAt(target);
        renderer.render(scene, camera);
      };
      tick();

      api.current = {
        load(url: string) {
          setLoading(true);
          loader.load(url, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            const old = mat.map;
            mat.map = tex;
            mat.color.set(0xffffff);
            mat.needsUpdate = true;
            old?.dispose();
            lon = 180; lat = 0; fov = 75;
            setLoading(false);
          });
        },
        dispose() {
          cancelAnimationFrame(raf);
          ro.disconnect();
          clearTimeout(idle);
          mat.map?.dispose();
          geo.dispose();
          mat.dispose();
          renderer.dispose();
          c.remove();
        },
      };
      setReady(true);
    })();
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (ready && scenes[index]) api.current?.load(scenes[index].url);
  }, [ready, index, scenes]);

  const full = () => {
    const el = wrap.current!;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  if (!scenes.length) return null;
  return (
    <div className="pano" ref={wrap} style={{ height }}>
      <div className="pano-top">
        <span className="glass pano-title">
          <b>360°</b> {scenes[index]?.title}
        </span>
        <span className="row" style={{ gap: 6 }}>
          <button className="glass pano-btn" onClick={() => setIndex((index - 1 + scenes.length) % scenes.length)} aria-label="Önceki oda">
            ‹
          </button>
          <button className="glass pano-btn" onClick={() => setIndex((index + 1) % scenes.length)} aria-label="Sonraki oda">
            ›
          </button>
          <button className="glass pano-btn" onClick={full} aria-label="Tam ekran">
            ⤢
          </button>
        </span>
      </div>
      {loading && <div className="pano-loading">Yükleniyor…</div>}
      <div className="pano-strip">
        {scenes.map((s, i) => (
          <button key={s.id} className={i === index ? 'on' : ''} onClick={() => setIndex(i)}>
            <span style={{ backgroundImage: `url(${s.thumb || s.url})` }} />
            {s.title}
          </button>
        ))}
      </div>
      <div className="pano-hint">Sürükleyerek etrafa bakın</div>
    </div>
  );
}
