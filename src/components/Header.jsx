import { useEffect, useRef, useState } from 'react';
import {
  SpringAnimator,
  computeVelocity,
  haptic,
  prefersReducedMotion,
  project,
  rubberband,
} from '../lib/physics';

const NAV_ITEMS = [
  { id: 'tentang', label: 'Tentang', href: '#tentang' },
  { id: 'menu', label: 'Menu', href: '#menu' },
  { id: 'catatan', label: 'Catatan', href: '#catatan' },
];

/**
 * Header combining 21st.dev (@shaban/header-2 + @olewandowski1/centered-nav-header)
 * with Apple Fluid Interfaces:
 * - Translucent frosted floating chrome on scroll (.apple-frosted, zero gradients)
 * - Active section wayfinding indicator (IntersectionObserver + smooth spring slide)
 * - 1:1 draggable, interruptible mobile Sheet with rubber-banding & momentum projection
 */
export default function Header({ cartCount, onOpenCart, onSheetChange }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  const toggleBtnRef = useRef(null);
  const closeSheetRef = useRef(null);
  const navListRef = useRef(null);
  const navItemRefs = useRef({});
  const indicatorRef = useRef(null);
  const indicatorXSpring = useRef(null);
  const indicatorWSpring = useRef(null);

  const sheetRef = useRef(null);
  const backdropRef = useRef(null);
  const sheetSpringRef = useRef(null);
  const dragRef = useRef({
    active: false,
    locked: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startOffset: 0,
    samples: [],
  });

  // Track scroll state for floating frosted header transition
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active section wayfinding via IntersectionObserver
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (sections.length === 0 || !('IntersectionObserver' in window)) return undefined;

    const visibleMap = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibleMap.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let bestId = '';
        let bestRatio = 0;
        for (const item of NAV_ITEMS) {
          const ratio = visibleMap.get(item.id) || 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = item.id;
          }
        }
        setActiveSection(bestId);
      },
      { rootMargin: '-20% 0px -45% 0px', threshold: [0, 0.15, 0.35, 0.6] }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Spring-animated wayfinding indicator position
  useEffect(() => {
    if (!indicatorXSpring.current) {
      indicatorXSpring.current = new SpringAnimator(0, (x) => {
        if (indicatorRef.current) {
          indicatorRef.current.style.transform = `translateX(${x.toFixed(2)}px)`;
        }
      });
    }
    if (!indicatorWSpring.current) {
      indicatorWSpring.current = new SpringAnimator(0, (w) => {
        if (indicatorRef.current) {
          indicatorRef.current.style.width = `${Math.max(0, w).toFixed(2)}px`;
        }
      });
    }

    const activeEl = activeSection ? navItemRefs.current[activeSection] : null;
    const listEl = navListRef.current;
    if (!activeEl || !listEl) return;

    const listRect = listEl.getBoundingClientRect();
    const itemRect = activeEl.getBoundingClientRect();
    const targetX = itemRect.left - listRect.left;
    const targetW = itemRect.width;

    if (indicatorWSpring.current.value === 0) {
      indicatorXSpring.current.snap(targetX);
      indicatorWSpring.current.snap(targetW);
    } else {
      indicatorXSpring.current.animateTo(targetX, { dampingRatio: 1.0, response: 0.32 });
      indicatorWSpring.current.animateTo(targetW, { dampingRatio: 1.0, response: 0.32 });
    }
  }, [activeSection, scrolled]);

  // Step 1: Mount sheet when opening, or animate closed when closing
  useEffect(() => {
    onSheetChange?.(mobileOpen);
    if (mobileOpen) {
      setSheetVisible(true);
      return undefined;
    }
    if (sheetVisible && sheetSpringRef.current) {
      const closed = Math.min(320, window.innerWidth * 0.86) + 24;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        setSheetVisible(false);
        toggleBtnRef.current?.focus();
      };
      sheetSpringRef.current.animateTo(closed, {
        dampingRatio: 1.0,
        response: 0.24,
        onRest: finish,
      });
      const fallback = window.setTimeout(finish, 420);
      return () => window.clearTimeout(fallback);
    }
    return undefined;
  }, [mobileOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Step 2: Once sheet DOM is mounted, attach spring + keyboard Escape + scroll lock
  useEffect(() => {
    if (!sheetVisible) return undefined;
    const closed = Math.min(320, window.innerWidth * 0.86) + 24;

    const applyPosition = (x) => {
      if (sheetRef.current) {
        sheetRef.current.style.transform = `translateX(${x.toFixed(2)}px)`;
      }
      if (backdropRef.current) {
        const progress = Math.max(0, Math.min(1, 1 - x / Math.max(closed, 1)));
        backdropRef.current.style.opacity = progress.toFixed(3);
      }
    };

    sheetSpringRef.current = new SpringAnimator(closed, applyPosition);
    applyPosition(closed);

    if (prefersReducedMotion()) {
      sheetSpringRef.current.snap(0);
    } else {
      sheetSpringRef.current.animateTo(0, { dampingRatio: 0.96, response: 0.3 });
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeSheetRef.current?.focus(), 40);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        haptic(6);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      sheetSpringRef.current?.stop();
    };
  }, [sheetVisible]);

  function onSheetPointerDown(event) {
    if (event.button !== 0 || event.target.closest('button, a')) return;
    sheetSpringRef.current?.stop();
    dragRef.current = {
      active: true,
      locked: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: sheetSpringRef.current?.value || 0,
      samples: [{ value: event.clientX, time: performance.now() }],
    };
  }

  function onSheetPointerMove(event) {
    const d = dragRef.current;
    if (!d.active || event.pointerId !== d.pointerId) return;

    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.locked) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        d.active = false;
        return;
      }
      d.locked = true;
      sheetRef.current?.setPointerCapture?.(event.pointerId);
    }

    const width = sheetRef.current?.offsetWidth || 320;
    const raw = d.startOffset + dx;
    const nextX = raw < 0 ? rubberband(raw, width, 0.35) : raw;

    sheetSpringRef.current?.snap(nextX);
    d.samples.push({ value: event.clientX, time: performance.now() });
    if (d.samples.length > 6) d.samples.shift();
  }

  function onSheetPointerUp(event) {
    const d = dragRef.current;
    if (!d.active || event.pointerId !== d.pointerId) return;
    d.active = false;
    if (!d.locked) return;

    const width = sheetRef.current?.offsetWidth || 320;
    const velocity = computeVelocity(d.samples);
    const currentX = sheetSpringRef.current?.value || 0;
    const projected = currentX + project(velocity, 0.992);

    if (projected > width * 0.42) {
      haptic(8);
      setMobileOpen(false);
      sheetSpringRef.current?.animateTo(width + 24, {
        dampingRatio: 0.95,
        response: 0.28,
        velocity: Math.max(0, velocity),
        onRest: () => {
          setSheetVisible(false);
          toggleBtnRef.current?.focus();
        },
      });
    } else {
      sheetSpringRef.current?.animateTo(0, {
        dampingRatio: Math.abs(velocity) > 300 ? 0.82 : 1.0,
        response: 0.32,
        velocity,
      });
    }
  }

  return (
    <>
      <header
        className={[
          'sticky z-40 mx-auto w-full transition-[max-width,top,background-color,border-color,border-radius,box-shadow] duration-250 ease-[var(--ease-snappy)]',
          scrolled
            ? 'apple-frosted top-0 md:top-3 md:max-w-4xl md:rounded-[10px] md:border md:border-line md:shadow-[0_18px_42px_rgba(0,0,0,0.48)]'
            : 'top-0 max-w-6xl bg-void border border-transparent',
        ].join(' ')}
      >
        <div
          className={[
            'mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 transition-[height] duration-200 ease-[var(--ease-snappy)]',
            scrolled ? 'h-16 md:h-15' : 'h-[74px]',
          ].join(' ')}
        >
          {/* Logo Left */}
          <a
            href="#top"
            aria-label="Beranda Kopi Pijar"
            className="inline-flex shrink-0 items-center gap-2.5 font-display text-[1.08rem] sm:text-[1.18rem] font-extrabold text-ink-primary whitespace-nowrap"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] bg-pijar p-1.5">
              <img src="assets/logo-mark.svg" alt="" width="24" height="24" className="h-full w-full object-contain" />
            </span>
            <span>Kopi Pijar</span>
          </a>

          {/* 3 Centered Navigation Links with Spring Wayfinding Indicator */}
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <ul ref={navListRef} className="relative flex items-center gap-1">
              <span
                ref={indicatorRef}
                aria-hidden="true"
                className={[
                  'pointer-events-none absolute top-1 bottom-1 left-0 rounded-[6px] bg-card-hover transition-opacity duration-150',
                  activeSection ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
              />
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.href} className="relative z-10">
                    <a
                      ref={(el) => {
                        navItemRefs.current[item.id] = el;
                      }}
                      href={item.href}
                      aria-current={isActive ? 'location' : undefined}
                      className={[
                        'inline-flex min-h-11 items-center rounded-[6px] px-4 text-[0.94rem] font-medium transition-colors duration-150',
                        isActive ? 'text-pijar font-semibold' : 'text-ink-secondary hover:text-ink-primary',
                      ].join(' ')}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* 1 Primary CTA + Mobile Sheet Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                haptic(6);
                onOpenCart();
              }}
              aria-label="Buka keranjang pesanan"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-pijar px-3.5 sm:px-5 text-[0.86rem] sm:text-[0.94rem] font-semibold text-ink-dark whitespace-nowrap transition-[transform,background-color] duration-100 ease-[var(--ease-snappy)] hover:bg-pijar-hover active:scale-[0.97]"
            >
              <span>Pesan Sekarang</span>
              {cartCount > 0 && (
                <span className="inline-grid min-w-[22px] h-[22px] place-items-center rounded-[4px] bg-ink-dark px-1.5 text-[0.76rem] font-extrabold text-pijar tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => {
                haptic(6);
                setMobileOpen(true);
              }}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
              aria-haspopup="dialog"
              className="inline-flex md:hidden h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-card text-ink-primary transition-[transform,border-color] duration-100 active:scale-[0.97]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Draggable Slide-Over Sheet */}
      {sheetVisible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
          className="fixed inset-0 z-50 flex justify-end md:hidden"
        >
          <div
            ref={backdropRef}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/75"
          />
          <div
            ref={sheetRef}
            onPointerDown={onSheetPointerDown}
            onPointerMove={onSheetPointerMove}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={onSheetPointerUp}
            className="apple-frosted relative z-10 flex h-full w-[min(320px,86vw)] touch-pan-y flex-col border-l border-line p-5"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-lg font-extrabold text-ink-primary">Kopi Pijar</span>
              <button
                ref={closeSheetRef}
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-card text-xl text-ink-primary active:scale-[0.97]"
              >
                &times;
              </button>
            </div>
            <p className="mb-5 text-xs text-ink-muted">Geser ke kanan untuk menutup</p>

            <nav aria-label="Tautan mobile" className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={[
                    'flex min-h-12 items-center rounded-[6px] px-3.5 text-base font-medium',
                    activeSection === item.id
                      ? 'bg-card text-pijar font-semibold'
                      : 'text-ink-secondary hover:bg-card hover:text-ink-primary',
                  ].join(' ')}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-2.5 pt-6">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCart();
                }}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark active:scale-[0.97]"
              >
                <span>Pesan Sekarang</span>
                {cartCount > 0 && <span className="tabular-nums">({cartCount})</span>}
              </button>
              <a
                href="admin.html"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-secondary"
              >
                Admin Dashboard (Demo)
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
