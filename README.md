# Kopi Pijar | Website E-Commerce B2C & Admin Dashboard (React + Tailwind CSS v4)

Website e-commerce B2C yang ringan, responsif, dan cepat untuk **Kopi Pijar**, dibangun dengan **React 19, Tailwind CSS v4, dan Vite** tanpa Three.js, tanpa warna gradient, dan mengikuti prinsip *unslop* (permukaan solid datar, tipografi bersih, tanpa pill/badge dekoratif berlebihan).

## Ringkasan Teknis & Desain

- **Stack**: React 19 + Tailwind CSS v4 (`@tailwindcss/vite`) + Vite multi-page (`index.html` & `admin.html`).
- **Header (`21st.dev` inspired)**: Diadaptasi dari *Header 2* (`@shaban`) dan *Centered Nav Header* (`@olewandowski1`) dengan transisi menyusut halus menjadi floating bar datar saat scroll, logo kiri, 3 tautan tengah (`Tentang`, `Menu`, `Catatan`), 1 CTA utama kanan (`Pesan Sekarang`), serta mobile slide-over sheet.
- **Zero Gradient & Solid Flat Palette**: `#0A0A0A`, `#141414`, `#171717`, `#F2B705`, `#F5F2EB`, `#B8B0A5`.
- **Pairing 2 Font Google Fonts**: `Bricolage Grotesque` (Display/Heading) + `Plus Jakarta Sans` (Body/UI).
- **Admin Dashboard Demo (`admin.html`)**: CRUD Produk & Microblog tersimpan lokal di `localStorage` dan langsung sinkron dengan katalog publik.

> **Catatan Penting Autentikasi Demo**
> Login admin (`admin@kopipijar.id` / `pijar2026`) hanya untuk keperluan demonstrasi di browser (`localStorage`), bukan autentikasi aman untuk produksi.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk menguji hasil produksi:

```bash
npm run build
npm run preview
```

---

## Deployment

### 1. GitHub Pages (Otomatis via GitHub Actions)
- Repositori sudah dilengkapi `.github/workflows/deploy.yml`, `public/.nojekyll`, dan `base: './'` di `vite.config.js`.
- Di **Settings → Pages → Build and deployment → Source**, pilih **GitHub Actions**. Setiap push ke branch `main` otomatis membangun `dist/` dan menayangkannya.

### 2. Vercel
- Hubungkan repositori ke Vercel. `vercel.json` otomatis menjalankan `npm run build` dan menyajikan `dist/`.

### 3. Netlify
- Hubungkan repositori ke Netlify. `netlify.toml` otomatis menjalankan `npm run build` dan mempublikasikan `dist/`.
