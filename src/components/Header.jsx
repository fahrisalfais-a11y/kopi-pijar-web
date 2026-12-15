import { useEffect, useRef, useState } from 'react';

const NAV_ITEMS = [
  { label: 'Tentang', href: '#tentang' },
  { label: 'Menu', href: '#menu' },
  { label: 'Catatan', href: '#catatan' },
];

/**
 * Header inspired by 21st.dev (@shaban/header-2 + @olewandowski1/centered-nav-header):
 * - Flush flat bar at top; smoothly compacts into a centered floating flat bar on scroll.
 * - Strictly: Logo left, 3 centered nav links, 1 primary CTA right, plus slide-over mobile sheet.
 * - Zero gradients, zero 999px pills, solid flat nocturnal surfaces.
 */
export default function Header({ cartCount, onOpenCart }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleBtnRef = useRef(null);
  const closeSheetRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeSheetRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  function closeMobile() {
    setMobileOpen(false);
    toggleBtnRef.current?.focus();
  }

  return (
    <>
      <header
        className={[
          'sticky z-40 mx-auto w-full transition-[max-width,top,background-color,border-color,border-radius,box-shadow] duration-200 ease-[var(--ease-snappy)]',
          scrolled
            ? 'top-0 md:top-3 md:max-w-4xl md:rounded-[10px] bg-elevated md:border md:border-line md:shadow-[0_18px_42px_rgba(0,0,0,0.5)]'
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

          {/* 3 Centered Navigation Links (Desktop) */}
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-flex min-h-11 items-center rounded-[6px] px-4 text-[0.94rem] font-medium text-ink-secondary transition-colors duration-150 hover:bg-card-hover hover:text-ink-primary"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* 1 Primary CTA + Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Buka keranjang pesanan"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] bg-pijar px-3.5 sm:px-5 text-[0.86rem] sm:text-[0.94rem] font-semibold text-ink-dark whitespace-nowrap transition-[transform,background-color] duration-150 ease-[var(--ease-snappy)] hover:bg-pijar-hover active:scale-[0.97]"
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
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
              aria-haspopup="dialog"
              className="inline-flex md:hidden h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-card text-ink-primary transition-[transform,border-color] duration-150 active:scale-[0.97]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Sheet (21st.dev @olewandowski1 / @shaban Sheet Pattern) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi mobile"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen ? '' : undefined}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMobile();
        }}
        className={[
          'fixed inset-0 z-50 flex justify-end bg-black/80 transition-[opacity,visibility] duration-200 md:hidden',
          mobileOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none',
        ].join(' ')}
      >
        <div
          className={[
            'flex h-full w-[min(320px,86vw)] flex-col bg-elevated p-5 transition-transform duration-300 ease-[var(--ease-drawer)]',
            mobileOpen ? 'translate-x-0' : 'translate-x-full',
          ].join(' ')}
        >
          <div className="flex items-center justify-between mb-6">
            <span className="font-display text-lg font-extrabold text-ink-primary">Kopi Pijar</span>
            <button
              ref={closeSheetRef}
              type="button"
              onClick={closeMobile}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-card text-xl text-ink-primary active:scale-[0.97]"
            >
              &times;
            </button>
          </div>

          <nav aria-label="Tautan mobile" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={closeMobile}
                className="flex min-h-12 items-center rounded-[6px] px-3.5 text-base font-medium text-ink-secondary hover:bg-card hover:text-ink-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-auto pt-6 flex flex-col gap-2.5">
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
    </>
  );
}
