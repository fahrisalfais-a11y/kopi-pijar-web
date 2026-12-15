import { useEffect, useRef, useState } from 'react';
import { formatRupiah, getStationLabel, sanitizeImageUrl } from '../lib/store';

export default function MenuRail({ products, onSelectProduct }) {
  const viewportRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: 0 });
  const hoverRef = useRef(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setPrefersReduced(true);
      setPaused(true);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const el = viewportRef.current;
      if (
        el &&
        !paused &&
        !hoverRef.current &&
        !dragRef.current.active &&
        document.visibilityState === 'visible'
      ) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          el.scrollLeft += 0.55;
          if (el.scrollLeft >= half) el.scrollLeft -= half;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [paused]);

  const available = products.filter((p) => p.available);
  const items = available.length > 0 ? available : products;
  if (items.length === 0) return null;

  const looped = [...items, ...items];

  function scrollByStep(delta) {
    viewportRef.current?.scrollBy({
      left: delta,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }

  return (
    <section aria-labelledby="rail-heading" className="bg-elevated py-11 sm:py-13">
      <div className="mx-auto mb-5 flex w-[min(1140px,calc(100%-2rem))] flex-wrap items-center justify-between gap-4">
        <h2 id="rail-heading" className="text-[clamp(1.25rem,2.2vw,1.6rem)] font-bold">
          Menu malam paling sering dipesan
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByStep(-280)}
            aria-label="Geser rel menu ke kiri"
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-3.5 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            &larr;
          </button>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((v) => !v)}
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            {paused ? 'Jalankan Rel' : 'Jeda Rel'}
          </button>
          <button
            type="button"
            onClick={() => scrollByStep(280)}
            aria-label="Geser rel menu ke kanan"
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-3.5 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            &rarr;
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        tabIndex={0}
        aria-label="Rel horizontal menu Kopi Pijar"
        onPointerEnter={() => {
          hoverRef.current = true;
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
          dragRef.current.active = false;
          setDragging(false);
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || !viewportRef.current) return;
          dragRef.current = {
            active: true,
            startX: event.clientX,
            startScroll: viewportRef.current.scrollLeft,
            moved: 0,
          };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (!dragRef.current.active || !viewportRef.current) return;
          const dx = event.clientX - dragRef.current.startX;
          dragRef.current.moved = Math.max(dragRef.current.moved, Math.abs(dx));
          viewportRef.current.scrollLeft = dragRef.current.startScroll - dx;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
          setDragging(false);
        }}
        className={[
          'no-scrollbar overflow-x-auto overflow-y-hidden py-1',
          dragging ? 'cursor-grabbing select-none' : 'cursor-grab',
        ].join(' ')}
      >
        <div className="flex w-max gap-4 px-4">
          {looped.map((product, index) => (
            <button
              key={`${product.id}-${index}`}
              type="button"
              onClick={(event) => {
                if (dragRef.current.moved > 8) {
                  event.preventDefault();
                  dragRef.current.moved = 0;
                  return;
                }
                onSelectProduct(product);
              }}
              className="hover-lift flex w-[268px] shrink-0 items-center gap-3.5 rounded-[10px] bg-void p-3 text-left active:scale-[0.98]"
            >
              <img
                src={sanitizeImageUrl(product.image)}
                alt={product.name}
                width="68"
                height="68"
                loading="lazy"
                decoding="async"
                className="h-[68px] w-[68px] shrink-0 rounded-[6px] bg-card object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.76rem] font-medium text-ink-muted">
                  {getStationLabel(product.category)} · {product.category}
                </span>
                <span className="block truncate font-display text-[0.98rem] font-bold text-ink-primary">
                  {product.name}
                </span>
                <span className="mt-0.5 block font-display text-[0.92rem] font-bold text-pijar tabular-nums">
                  {formatRupiah(product.price)}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
