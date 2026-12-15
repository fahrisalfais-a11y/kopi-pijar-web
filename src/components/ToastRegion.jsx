import { useEffect, useRef } from 'react';
import { SpringAnimator, computeVelocity, haptic, project } from '../lib/physics';

/**
 * Apple-style Swipe-to-Dismiss Toast with Sonner pause-on-hover/hidden-tab
 * and optional instant Undo action button.
 */
function ToastItem({ toast, onDismiss }) {
  const elRef = useRef(null);
  const springRef = useRef(null);
  const timerRef = useRef(null);
  const remainingRef = useRef(toast.action ? 5200 : 3200);
  const startedRef = useRef(Date.now());
  const dragRef = useRef({ active: false, pointerId: null, startX: 0, samples: [] });

  useEffect(() => {
    springRef.current = new SpringAnimator(0, (x) => {
      if (!elRef.current) return;
      elRef.current.style.transform = `translateX(${x.toFixed(1)}px)`;
      const fade = Math.max(0, 1 - Math.abs(x) / 240);
      elRef.current.style.opacity = fade.toFixed(3);
    });

    const start = () => {
      if (timerRef.current !== null || document.visibilityState === 'hidden') return;
      startedRef.current = Date.now();
      timerRef.current = window.setTimeout(() => onDismiss(toast.id), remainingRef.current);
    };
    const pause = () => {
      if (timerRef.current === null) return;
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
      remainingRef.current = Math.max(400, remainingRef.current - (Date.now() - startedRef.current));
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') pause();
      else start();
    };

    document.addEventListener('visibilitychange', onVis);
    start();
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      springRef.current?.stop();
    };
  }, [toast.id, onDismiss]);

  function pauseTimer() {
    if (timerRef.current === null) return;
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
    remainingRef.current = Math.max(400, remainingRef.current - (Date.now() - startedRef.current));
  }

  function resumeTimer() {
    if (timerRef.current !== null || document.visibilityState === 'hidden') return;
    startedRef.current = Date.now();
    timerRef.current = window.setTimeout(() => onDismiss(toast.id), remainingRef.current);
  }

  return (
    <div
      ref={elRef}
      onPointerEnter={pauseTimer}
      onPointerLeave={resumeTimer}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.target.closest('button')) return;
        pauseTimer();
        springRef.current?.stop();
        elRef.current?.setPointerCapture?.(event.pointerId);
        dragRef.current = {
          active: true,
          pointerId: event.pointerId,
          startX: event.clientX,
          samples: [{ value: event.clientX, time: performance.now() }],
        };
      }}
      onPointerMove={(event) => {
        const d = dragRef.current;
        if (!d.active || event.pointerId !== d.pointerId) return;
        const dx = Math.max(-24, event.clientX - d.startX);
        springRef.current?.snap(dx);
        d.samples.push({ value: event.clientX, time: performance.now() });
        if (d.samples.length > 5) d.samples.shift();
      }}
      onPointerUp={(event) => {
        const d = dragRef.current;
        if (!d.active || event.pointerId !== d.pointerId) return;
        d.active = false;
        const vel = computeVelocity(d.samples);
        const cur = springRef.current?.value || 0;
        const projected = cur + project(vel, 0.99);
        if (projected > 95) {
          haptic(6);
          springRef.current?.animateTo(320, {
            dampingRatio: 1.0,
            response: 0.22,
            velocity: Math.max(0, vel),
            onRest: () => onDismiss(toast.id),
          });
        } else {
          springRef.current?.animateTo(0, { dampingRatio: 0.85, response: 0.3, velocity: vel });
          resumeTimer();
        }
      }}
      className={[
        'pointer-events-auto flex min-w-[260px] max-w-[380px] touch-pan-y items-center justify-between gap-3 rounded-[6px] border bg-card-hover px-4 py-3 text-sm font-medium text-ink-primary shadow-[0_14px_32px_rgba(0,0,0,0.5)] cursor-grab active:cursor-grabbing',
        toast.isError ? 'border-danger' : 'border-pijar',
      ].join(' ')}
    >
      <span className="leading-snug">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            haptic(8);
            toast.action.onClick();
            onDismiss(toast.id);
          }}
          className="inline-flex min-h-9 shrink-0 items-center rounded-[5px] bg-pijar px-3 text-xs font-bold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}

export default function ToastRegion({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-60 flex -translate-x-1/2 flex-col items-center gap-2.5"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
