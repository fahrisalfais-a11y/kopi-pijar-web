import { useEffect, useRef } from 'react';

function ToastItem({ toast, onDismiss }) {
  const timerRef = useRef(null);
  const remainingRef = useRef(3200);
  const startedRef = useRef(Date.now());

  useEffect(() => {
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
    };
  }, [toast.id, onDismiss]);

  return (
    <div
      onPointerEnter={() => {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
          remainingRef.current = Math.max(400, remainingRef.current - (Date.now() - startedRef.current));
        }
      }}
      onPointerLeave={() => {
        if (timerRef.current === null) {
          startedRef.current = Date.now();
          timerRef.current = window.setTimeout(() => onDismiss(toast.id), remainingRef.current);
        }
      }}
      className={[
        'pointer-events-auto min-w-[240px] max-w-[360px] rounded-[6px] border bg-card-hover px-4 py-3 text-sm font-medium text-ink-primary shadow-[0_14px_32px_rgba(0,0,0,0.5)]',
        toast.isError ? 'border-danger' : 'border-pijar',
      ].join(' ')}
    >
      {toast.message}
    </div>
  );
}

export default function ToastRegion({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-5 bottom-5 z-60 flex flex-col gap-2.5"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
