import { useEffect, useRef, useState } from 'react';
import { formatRupiah, getStationLabel, sanitizeImageUrl } from '../lib/store';
import { SpringAnimator, computeVelocity, haptic, prefersReducedMotion, project } from '../lib/physics';

const CARD_PITCH = 284; // 268px card + 16px gap

/**
 * Interactive Signature Menu Rail with Apple Fluid Momentum & Snap:
 * - 1:1 Pointer Events drag with setPointerCapture
 * - Release velocity feeds Apple's project(v, 0.994) momentum projection
 * - Interruptible spring glides smoothly and snaps to the nearest card boundary
 */
export default function MenuRail({ products, onSelectProduct }) {
  const viewportRef = useRef(null);
  const springRef = useRef(null);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startScroll: 0,
    moved: 0,
    samples: [],
  });
  const hoverRef = useRef(false);
  const momentumActiveRef = useRef(false);

  const [paused, setPaused] = useState(() => prefersReducedMotion());
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    springRef.current = new SpringAnimator(0, (scrollPos) => {
      const el = viewportRef.current;
      if (!el) return;
      const half = el.scrollWidth / 2;
      if (half > 0) {
        const wrapped = ((scrollPos % half) + half) % half;
        el.scrollLeft = wrapped;
      }
    });
    return () => springRef.current?.stop();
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
        !momentumActiveRef.current &&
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

  function animateRailTo(targetScroll, velocity = 0, bounce = false) {
    const el = viewportRef.current;
    if (!el || !springRef.current) return;
    momentumActiveRef.current = true;
    springRef.current.snap(el.scrollLeft);
    springRef.current.animateTo(targetScroll, {
      dampingRatio: bounce ? 0.85 : 1.0,
      response: 0.42,
      velocity,
      onRest: () => {
        momentumActiveRef.current = false;
      },
    });
  }

  function stepByCard(direction) {
    const el = viewportRef.current;
    if (!el) return;
    haptic(5);
    const currentIndex = Math.round(el.scrollLeft / CARD_PITCH);
    const nextScroll = (currentIndex + direction) * CARD_PITCH;
    animateRailTo(nextScroll, 0, false);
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
            onClick={() => stepByCard(-1)}
            aria-label="Geser rel menu ke kiri"
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-3.5 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            &larr;
          </button>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => {
              haptic(5);
              setPaused((v) => !v);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            {paused ? 'Jalankan Rel' : 'Jeda Rel'}
          </button>
          <button
            type="button"
            onClick={() => stepByCard(1)}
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
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || !viewportRef.current) return;
          springRef.current?.stop();
          momentumActiveRef.current = false;
          dragRef.current = {
            active: true,
            pointerId: event.pointerId,
            startX: event.clientX,
            startScroll: viewportRef.current.scrollLeft,
            moved: 0,
            samples: [{ value: viewportRef.current.scrollLeft, time: performance.now() }],
          };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const d = dragRef.current;
          if (!d.active || !viewportRef.current || event.pointerId !== d.pointerId) return;
          const dx = event.clientX - d.startX;
          if (Math.abs(dx) > 6 && !viewportRef.current.hasPointerCapture?.(event.pointerId)) {
            viewportRef.current.setPointerCapture?.(event.pointerId);
          }
          d.moved = Math.max(d.moved, Math.abs(dx));
          const nextScroll = d.startScroll - dx;
          viewportRef.current.scrollLeft = nextScroll;
          d.samples.push({ value: nextScroll, time: performance.now() });
          if (d.samples.length > 6) d.samples.shift();
        }}
        onPointerUp={(event) => {
          const d = dragRef.current;
          if (!d.active || event.pointerId !== d.pointerId) return;
          d.active = false;
          setDragging(false);

          if (d.moved > 8 && viewportRef.current) {
            const velocity = computeVelocity(d.samples);
            const current = viewportRef.current.scrollLeft;
            const projected = current + project(velocity, 0.994);
            const snapped = Math.round(projected / CARD_PITCH) * CARD_PITCH;
            animateRailTo(snapped, velocity, Math.abs(velocity) > 350);
          }
        }}
        onPointerCancel={() => {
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
                haptic(6);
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
