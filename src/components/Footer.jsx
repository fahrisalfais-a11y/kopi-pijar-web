export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-elevated py-14 sm:py-16">
      <div className="mx-auto w-[min(1140px,calc(100%-2rem))]">
        <div className="mb-10 grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold text-ink-primary"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[6px] bg-pijar p-1.5">
                <img src="assets/logo-mark.svg" alt="" width="24" height="24" className="h-full w-full object-contain" />
              </span>
              <span>Kopi Pijar</span>
            </a>
            <p className="mt-3.5 max-w-[40ch] text-[0.92rem] leading-relaxed text-ink-secondary">
              Kedai kopi malam dengan 13 meja yang hangat, santai, dan akrab.
              Racikan kopi susu, non-coffee, dan mie hangat tanpa ribet.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-[0.95rem] font-bold text-ink-primary">Navigasi</h3>
            <ul className="flex flex-col gap-2.5 text-[0.92rem] text-ink-secondary">
              <li><a href="#tentang" className="hover:text-pijar">Tentang Kami</a></li>
              <li><a href="#menu" className="hover:text-pijar">Katalog Menu</a></li>
              <li><a href="#catatan" className="hover:text-pijar">Catatan Terbaru</a></li>
              <li><a href="admin.html" className="hover:text-pijar">Admin Dashboard (Demo)</a></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-[0.95rem] font-bold text-ink-primary">Kontak Outlet</h3>
            <ul className="flex flex-col gap-2.5 text-[0.92rem] text-ink-secondary">
              <li>[Alamat Outlet Kopi Pijar · Data Demo]</li>
              <li>Ramai Setiap Malam · Mulai 20.00 WIB (13 Meja)</li>
              <li><a href="mailto:halo@kopipijar.id" className="hover:text-pijar">halo@kopipijar.id (Demo)</a></li>
              <li>WhatsApp Outlet: [Nomor Kontak Demo]</li>
            </ul>
          </div>
        </div>

        <p className="text-[0.84rem] text-ink-muted">
          &copy; {year} Kopi Pijar. Seluruh hak cipta dilindungi. Website demo B2C tanpa backend.
        </p>
      </div>
    </footer>
  );
}
