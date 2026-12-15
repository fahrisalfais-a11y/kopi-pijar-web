import { useRef, useState } from 'react';
import { HERO_SIGNATURE_PRICES, formatRupiah } from '../lib/store';
import { haptic } from '../lib/physics';
import { getTableArea } from '../lib/tables';
import HeroSteamCanvas from './three/HeroSteamCanvas';
import HeroCup3D from './three/HeroCup3D';

export default function Hero({ selectedTable = 9, onQuickAddFeatured }) {
  const [temp, setTemp] = useState('ice');
  const [previewMode, setPreviewMode] = useState('photo');
  const [isSwitching, setIsSwitching] = useState(false);
  const [loupe, setLoupe] = useState({ active: false, x: 0, y: 0, bgW: 0, bgH: 0, bgX: 0, bgY: 0 });
  const wrapRef = useRef(null);
  const imgSrc = 'assets/menu/kopi-susu-gula-aren.jpg';
  const activeArea = getTableArea(selectedTable);

  function handleSelectTemp(nextTemp) {
    if (nextTemp === temp) return;
    haptic(6);
    setIsSwitching(true);
    window.setTimeout(() => {
      setTemp(nextTemp);
      setIsSwitching(false);
    }, 90);
  }

  function updateLoupe(event) {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const zoom = 1.9;
    const lensSize = 136;
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    setLoupe({
      active: true,
      x,
      y,
      bgW: rect.width * zoom,
      bgH: rect.height * zoom,
      bgX: -(x * zoom - lensSize / 2),
      bgY: -(y * zoom - lensSize / 2),
    });
  }

  const priceAmount = temp === 'hot' ? HERO_SIGNATURE_PRICES.hot : HERO_SIGNATURE_PRICES.ice;

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-12 sm:py-16 lg:py-22"
    >
      <HeroSteamCanvas paused={previewMode === '3d'} />
      <div className="relative z-10 mx-auto grid w-[min(1140px,calc(100%-2rem))] grid-cols-1 items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16">
        <div className="flex flex-col gap-5">
          <h1
            id="hero-heading"
            className="text-[clamp(2.35rem,5vw,3.9rem)] font-extrabold leading-[1.12] text-balance"
          >
            Kopi hangat dan mie pedas, <span className="text-pijar">pesan langsung</span> dari meja
          </h1>

          <p className="max-w-[52ch] text-[clamp(1.02rem,1.35vw,1.14rem)] leading-relaxed text-ink-secondary">
            Nikmati kopi susu gula aren, non-coffee segar, dan mie dapur Kopi Pijar tanpa meninggalkan obrolanmu.
            Pilih menu dari ponsel dan pesanan langsung masuk ke antrean barista kami.
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-3">
            <a
              href="#menu"
              className="inline-flex min-h-12 items-center justify-center rounded-[6px] bg-pijar px-6 text-[0.95rem] font-semibold text-ink-dark transition-[transform,background-color] duration-150 ease-[var(--ease-snappy)] hover:bg-pijar-hover active:scale-[0.97]"
            >
              Lihat Menu &amp; Pesan
            </a>
            <a
              href="#tentang"
              className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-card px-6 text-[0.95rem] font-semibold text-ink-primary transition-[transform,background-color,border-color] duration-150 hover:border-line-hover hover:bg-card-hover active:scale-[0.97]"
            >
              Tentang Outlet
            </a>
          </div>

          <div className="mt-3 flex flex-wrap gap-8" aria-label="Ringkasan outlet">
            <div className="flex flex-col gap-0.5">
              <strong className="font-display text-lg font-bold text-ink-primary tabular-nums">Rp10rb - 18rb</strong>
              <span className="text-[0.84rem] text-ink-muted">Harga tetap di meja dan kasir</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <strong className="font-display text-lg font-bold text-ink-primary tabular-nums">13 Meja</strong>
              <span className="text-[0.84rem] text-ink-muted">Dalam, luar, dan seberang jalan</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <strong className="font-display text-lg font-bold text-ink-primary tabular-nums">Mulai 20.00</strong>
              <span className="text-[0.84rem] text-ink-muted">Jam ramai tiap malam</span>
            </div>
          </div>
        </div>

        {/* Interactive Signature Product Mockup (Right) */}
        <div aria-label="Pratinjau produk unggulan Kopi Pijar">
          <div className="group rounded-[12px] bg-card p-5 transition-colors duration-200 hover:bg-card-hover">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-[0.84rem] text-ink-secondary">
              <span className="font-semibold text-pijar tabular-nums">
                Meja {selectedTable} · Area {activeArea.areaLabel}
              </span>
              <div
                role="tablist"
                aria-label="Mode pratinjau produk"
                className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-void p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'photo'}
                  onClick={() => {
                    haptic(5);
                    setPreviewMode('photo');
                  }}
                  className={[
                    'min-h-11 rounded-[5px] px-3 text-xs transition-colors active:scale-[0.97]',
                    previewMode === 'photo'
                      ? 'bg-pijar font-bold text-ink-dark'
                      : 'font-semibold text-ink-secondary hover:text-ink-primary',
                  ].join(' ')}
                >
                  Foto
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === '3d'}
                  onClick={() => {
                    haptic(5);
                    setLoupe((prev) => ({ ...prev, active: false }));
                    setPreviewMode('3d');
                  }}
                  className={[
                    'min-h-11 rounded-[5px] px-3 text-xs transition-colors active:scale-[0.97]',
                    previewMode === '3d'
                      ? 'bg-pijar font-bold text-ink-dark'
                      : 'font-semibold text-ink-secondary hover:text-ink-primary',
                  ].join(' ')}
                >
                  3D
                </button>
              </div>
            </div>

            {previewMode === 'photo' ? (
              <div
                ref={wrapRef}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') updateLoupe(event);
                }}
                onPointerMove={(event) => {
                  if (loupe.active) updateLoupe(event);
                }}
                onPointerLeave={() => setLoupe((prev) => ({ ...prev, active: false }))}
                className="relative mb-4 aspect-[4/3] overflow-hidden rounded-[10px] bg-void cursor-zoom-in"
              >
                <img
                  src={imgSrc}
                  alt="Segelas Kopi Susu Gula Aren Kopi Pijar"
                  width="640"
                  height="480"
                  fetchPriority="high"
                  className="hover-zoom-img h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className={[
                    'pointer-events-none absolute z-10 h-[136px] w-[136px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-pijar bg-no-repeat shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition-[opacity,transform] duration-150',
                    loupe.active ? 'opacity-100 scale-100' : 'opacity-0 scale-90',
                  ].join(' ')}
                  style={{
                    left: `${loupe.x}px`,
                    top: `${loupe.y}px`,
                    backgroundImage: `url("${imgSrc}")`,
                    backgroundSize: `${loupe.bgW}px ${loupe.bgH}px`,
                    backgroundPosition: `${loupe.bgX}px ${loupe.bgY}px`,
                  }}
                />
              </div>
            ) : (
              <div className="relative mb-4 aspect-[4/3] overflow-hidden rounded-[10px] bg-void">
                <HeroCup3D
                  temp={temp}
                  onFallbackPhoto={() => setPreviewMode('photo')}
                />
              </div>
            )}

            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-ink-primary">Kopi Susu Gula Aren</h3>
                <p className="mt-0.5 text-[0.84rem] text-ink-muted">Espresso, susu segar, dan gula aren asli.</p>
              </div>
              <span
                className={[
                  'font-display text-[1.35rem] font-extrabold text-pijar tabular-nums whitespace-nowrap transition-[filter,opacity] duration-150',
                  isSwitching ? 'blur-[2px] opacity-60' : 'blur-0 opacity-100',
                ].join(' ')}
              >
                {formatRupiah(priceAmount)}
              </span>
            </div>

            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Pilih suhu pratinjau">
              <button
                type="button"
                aria-pressed={temp === 'ice'}
                onClick={() => handleSelectTemp('ice')}
                className={[
                  'min-h-11 rounded-[6px] border px-3.5 text-[0.84rem] font-semibold transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]',
                  temp === 'ice'
                    ? 'border-pijar bg-pijar text-ink-dark'
                    : 'border-line bg-void text-ink-secondary hover:border-line-hover hover:text-ink-primary',
                ].join(' ')}
              >
                Es Rp15.000
              </button>
              <button
                type="button"
                aria-pressed={temp === 'hot'}
                onClick={() => handleSelectTemp('hot')}
                className={[
                  'min-h-11 rounded-[6px] border px-3.5 text-[0.84rem] font-semibold transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]',
                  temp === 'hot'
                    ? 'border-pijar bg-pijar text-ink-dark'
                    : 'border-line bg-void text-ink-secondary hover:border-line-hover hover:text-ink-primary',
                ].join(' ')}
              >
                Panas Rp13.000
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[6px] bg-void px-4 py-3 text-[0.84rem] text-ink-secondary">
              <span>Harga menu sama di meja maupun di kasir.</span>
              <button
                type="button"
                onClick={onQuickAddFeatured}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[6px] bg-pijar px-4 text-[0.86rem] font-semibold text-ink-dark transition-[transform,background-color] duration-150 hover:bg-pijar-hover active:scale-[0.97]"
              >
                + Keranjang
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
