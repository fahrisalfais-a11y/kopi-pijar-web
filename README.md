# Kopi Pijar — Website E-Commerce B2C & Admin Dashboard (Demo)

Website e-commerce B2C yang ringan, responsif, dan siap deploy untuk **Kopi Pijar**, dibangun sepenuhnya dengan **HTML5, CSS3, dan Vanilla JavaScript (ES6+)** tanpa framework, tanpa `npm`, dan tanpa proses build.

## Ringkasan Desain & Teknis

- **Estetika**: *Nocturnal Pijar Dark* (`#0E0D0C` charcoal, `#F2B705` kuning Pijar, `#D18B47` caramel) dengan tekstur grain halus dan komponen kontras tinggi (WCAG 2.2 AA+).
- **Pairing 2 Font Google Fonts**:
  - **Display / Heading**: `Bricolage Grotesque` (600, 700, 800)
  - **Body / UI / Angka**: `Plus Jakarta Sans` (400, 500, 600, 700)
- **Grafis Scroll-Responsive Three.js**: Dimuat lewat satu tag `<script>` CDN (`three@0.174.0/build/three.webgpu.min.js`) menggunakan `WebGPURenderer` (otomatis memakai **WebGPU** jika didukung browser, lalu jatuh ke **WebGL2 fallback** atau mode statis bila tidak tersedia). Menghormati `prefers-reduced-motion`.
- **Admin Dashboard Tanpa Database**: Mendukung Create, Read, Update, dan Delete untuk **Produk** dan **Microblog** yang tersimpan di `localStorage` browser dan otomatis sinkron dengan halaman publik (`index.html`).

> **Catatan Penting Autentikasi Demo**
> Halaman login di `admin.html` (`admin@kopipijar.id` / `pijar2026`) **hanya untuk keperluan demonstrasi** dan berjalan sepenuhnya di sisi browser (`localStorage`). Jangan gunakan mekanisme ini sebagai autentikasi aman di lingkungan produksi nyata.

---

## Struktur Proyek

```text
kopi-pijar-web/
├── .nojekyll               # Nonaktifkan pemrosesan Jekyll di GitHub Pages
├── vercel.json             # Konfigurasi hosting statis & header untuk Vercel
├── netlify.toml            # Konfigurasi publish statis & header untuk Netlify
├── README.md               # Panduan menjalankan lokal & deployment
├── index.html              # Halaman publik (Hero, Tentang, Fitur, Menu, Testimoni Demo, Microblog, Footer)
├── admin.html              # Halaman login demo + Dashboard CRUD Produk & Microblog
├── assets/
│   ├── logo-mark.svg       # Logo resmi Kopi Pijar
│   └── menu/               # Foto menu lokal teroptimasi (21–67 KB)
├── css/
│   └── style.css           # Sistem desain responsif + dukungan prefers-reduced-motion
└── js/
    ├── store.js            # Lapisan penyimpanan localStorage, seed menu Kopi Pijar, keranjang, sesi demo
    ├── components.js       # Komponen UI reusable (kartu produk, microblog, state loading/kosong/error, toast)
    ├── motion.js           # Animasi scroll Three.js WebGPU + WebGL2 fallback
    ├── app.js              # Kontroler halaman publik, filter, pencarian, modal, keranjang demo
    └── admin.js            # Kontroler login demo dan CRUD Produk + Microblog
```

---

## Menjalankan Secara Lokal

Karena tidak menggunakan bundler atau package manager, proyek ini bisa langsung dibuka dengan dua cara:

### Cara 1 — Buka langsung di browser
Klik ganda file `index.html` (atau `admin.html`) dari File Explorer. Semua skrip lokal memakai `<script defer>` dan path aset relatif sehingga langsung berjalan bahkan lewat protokol `file://`.

### Cara 2 — Jalankan dengan static server lokal (disarankan untuk pengujian WebGPU)
Pilih salah satu perintah di dalam folder `kopi-pijar-web/`:

```bash
# Menggunakan Python 3
python -m http.server 8080

# Atau menggunakan PHP
php -S localhost:8080
```

Lalu buka `http://localhost:8080/index.html` dan `http://localhost:8080/admin.html`.

---

## Panduan Deployment (Siap Pakai Tanpa Ubah Kode)

Seluruh path aset (`css/style.css`, `assets/...`, `js/...`) menggunakan **relative path**, sehingga bekerja baik di domain root maupun subpath repositori.

### 1. Deploy ke Vercel
1. Push isi folder `kopi-pijar-web/` ke repositori GitHub, GitLab, atau Bitbucket.
2. Masuk ke [vercel.com](https://vercel.com), klik **Add New → Project**, lalu pilih repositori tersebut.
3. Pada pengaturan build:
   - **Framework Preset**: `Other`
   - **Build Command**: kosongkan (biarkan none)
   - **Output Directory**: `.` (atau arahkan **Root Directory** ke `kopi-pijar-web` jika berada di monorepo)
4. Klik **Deploy**. File `vercel.json` otomatis menerapkan header keamanan dan caching aset.

### 2. Deploy ke Netlify
1. Masuk ke [app.netlify.com](https://app.netlify.com).
2. **Opsi Drag & Drop**: tarik folder `kopi-pijar-web/` langsung ke area **Sites → Drop folder**.
3. **Opsi Git**: pilih **Add new site → Import an existing project**, hubungkan repositori, biarkan **Build command** kosong dan **Publish directory** `.` (sudah diatur di `netlify.toml`).
4. Klik **Deploy site**.

### 3. Deploy ke GitHub Pages
1. Pastikan isi folder `kopi-pijar-web/` (termasuk file `.nojekyll`) berada di root branch yang akan dipublikasikan (misalnya `main`).
2. Buka repositori di GitHub, lalu masuk ke **Settings → Pages**.
3. Pada bagian **Build and deployment → Source**, pilih **Deploy from a branch**.
4. Pilih branch (mis. `main`) dan folder **`/ (root)`**, lalu klik **Save**.
5. Tunggu 1–2 menit hingga tautan aktif di `https://<username>.github.io/<nama-repo>/`. File `.nojekyll` memastikan semua file disajikan apa adanya tanpa pemrosesan Jekyll, dan path relatif menjaga semua gambar/CSS/JS tetap termuat di project site.
