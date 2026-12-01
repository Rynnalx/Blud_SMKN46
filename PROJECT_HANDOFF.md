# PROJECT HANDOFF & DOKUMENTASI ARSITEKTUR
## Aplikasi Web BLUD SMK Negeri 46 Jakarta
**Platform Pemesanan Merchandise Custom Siswa Terintegrasi Teaching Factory**

---

### 1. Ringkasan Eksekutif & Keputusan Arsitektur

Aplikasi ini dibangun untuk mengelola pemesanan produk custom siswa SMK Negeri 46 Jakarta (Mug custom Rp25.000, Baju custom Rp75.000, Tumbler custom Rp45.000) melalui unit Badan Layanan Umum Daerah (BLUD) sekolah.

#### Keputusan Teknis Runtime:
1. **Live Preview & Full-Stack Environment**:
   - Di lingkungan cloud runtime AI Studio (Node.js 22 LTS, Vite, Express), aplikasi berjalan secara menyeluruh (full-stack) menggunakan **Express + TypeScript** di `server.ts` dengan Vite SPA middleware pada port 3000.
   - Database transaksional mengimplementasikan model relasional lengkap (`departments`, `classes`, `users`, `products`, `orders`, `order_items`, `file_attachments`, `catalog_audit_logs`, `order_status_history`, `payment_status_history`, `sessions`) dengan mekanisme **database transaction lock**, isolasi RBAC per jurusan, password hashing bcrypt, dan idempotency token.
2. **Paket Produksi Laravel 11 + PostgreSQL**:
   - Sebagai pemenuhan kebutuhan deployment lokal/on-premise server sekolah dengan PHP & PostgreSQL, arsitektur lengkap Laravel 11 telah disediakan di direktori `/laravel-backend/`:
     - Migration PostgreSQL: `/laravel-backend/database/migrations/2026_10_26_000001_create_blud_schema.php`
     - Seeder 5 Kaprog & Produk: `/laravel-backend/database/seeders/DatabaseSeeder.php`
     - Service & Transactions: `/laravel-backend/app/Services/OrderService.php`
     - Docker Compose & PostgreSQL 16: `/laravel-backend/docker-compose.yml`

---

### 2. Fitur-Fitur Utama yang Telah Diimplementasikan

#### A. Transparansi Finansial & Alokasi BLUD
- **Alokasi BLUD Rp5.000 / Unit (Include)**: Setiap harga jual produk telah mencakup alokasi kas BLUD sebesar Rp5.000 per unit. Sistem tidak menambahkan biaya ini kembali saat checkout sehingga pembeli membayar harga produk murni tanpa markup siluman.
- **Formula Transaksi**:
  $$\text{Nilai Produk} = (\text{Harga Dasar} + \sum \text{Opsi}) \times \text{Kuantitas}$$
  $$\text{Alokasi Kas BLUD} = \text{Rp}5.000 \times \text{Kuantitas}$$
  $$\text{Hak Siswa} = \text{Nilai Produk} - \text{Alokasi Kas BLUD}$$
- **Ongkos Kirim**: Ditangani langsung secara mandiri di luar transaksi BLUD dan bernilai Rp0 di sistem (tidak dihitung dalam omzet).
- **Target Siswa Rp150.000**: Setiap siswa memiliki target penjualan Rp150.000. Omzet valid hanya dihitung dari pesanan berstatus pembayaran `verified`. Refund penuh mengoreksi omzet valid dan alokasi BLUD.

#### B. Hak Akses & Keamanan Berjenjang (RBAC)
- **Tepat 5 Akun Kaprog**: RPL, DKV, AKL, MP, BR. Tidak ada role Super Admin.
- **Wajib Ganti Password Pertama Kali (`must_change_password`)**: Baik Kaprog maupun Siswa langsung diarahkan ke modal proteksi kata sandi permanen pada saat login pertama kali.
- **Isolasi Jurusan Ketat di Backend**: Kaprog hanya dapat mengelola siswa, melihat transaksi, memverifikasi pembayaran, memproses refund, dan mengekspor laporan dari jurusannya sendiri. Backend menolak akses lintas jurusan dengan status HTTP 403.
- **Akun Siswa Resmi**: Dibuat oleh Kaprog masing-masing dengan email domain `@belajar.id` dan password inisial berupa NIS (terenkripsi bcrypt). Siswa hanya dapat melihat profil, omzet valid pribadi, progres target Rp150.000, serta pesanan yang ditugaskan kepadanya.
- **Aturan Pembatalan & Refund**: Refund hanya berupa refund penuh (full refund), hanya untuk pembayaran terverifikasi, wajib mencatat alasan, aktor, waktu, dan tidak dapat dilakukan dua kali.
- **Aturan Transisi Pesanan**: Pesanan TIDAK dapat diubah ke status `processing` sebelum pembayaran sah diverifikasi oleh Kaprog.

#### C. Alur Pemesanan & Pembeli (Guest Flow)
- **Tanpa Akun untuk Pembeli**: Pembeli dapat langsung memilih produk, menyesuaikan opsi (ukuran, warna, sablon DTF/bordir, tipe mug, kardus/hampers, grafir 1 atau 2 sisi), dan mengunggah desain custom.
- **Aturan Satu Penjual (Single-Seller Rule)**: Keranjang hanya boleh berisi produk dari satu penjual dalam satu transaksi. Jika pembeli memilih penjual berbeda, sistem menampilkan pesan penjelasan dan meminta pembeli memisahkan checkout atau mengosongkan keranjang.
- **Penetapan Penjual**:
  - *Otomatis (Sistem)*: Memilih siswa aktif dengan omzet valid terendah (fair tie-breaker), tanpa menampilkan omzet/target siswa ke pembeli.
  - *Manual*: Pembeli memilih siswa aktif tertentu di jurusan terkait.
- **Pelacakan Pesanan Mandiri**: Menggunakan token acak yang sulit ditebak (misal `TRK-46RPL-A92B-01`), menampilkan progress stepper, instruksi pembayaran (QRIS/BCA), dan fitur unggah ulang bukti pembayaran jika ditolak Kaprog.

#### D. Private File Storage
- Desain custom dan bukti transfer disimpan di folder server privat (`storage/private/designs` dan `storage/private/payments`).
- Metadata file disimpan di database.
- Akses file dilindungi oleh endpoint streaming otorisasi (`/api/storage/files/:id`): pembeli mengakses via token pelacakan, Kaprog mengakses via sesi jurusan, dan siswa mengakses untuk pesanan yang ditugaskan. Tidak ada URL publik terbuka atau base64 di tabel transaksi.

#### E. Laporan & Ekspor Microsoft Excel (.xlsx)
- Ekspor laporan berformat Excel (.xlsx) rapi dengan 3 lembar kerja:
  1. *Ringkasan Transaksi*: No pesanan, tanggal, pembeli, siswa, nilai produk, alokasi BLUD, hak siswa, metode bayar, status bayar, status pesanan, refund.
  2. *Detail Item Pesanan*: Snapshot opsi custom, harga satuan, kuantitas, subtotal, dan alokasi BLUD.
  3. *Rekap Siswa & Target*: Nama siswa, NIS, email @belajar.id, kelas, capaian omzet valid, persentase target Rp150.000.
- Laporan difilter ketat khusus jurusan Kaprog yang sedang login.

---

### 3. Akun Demo Pengembangan (Development Credentials)

Semua akun terisi otomatis via seeder awal:

| Peran | Nama | Email | Kata Sandi Awal | Catatan |
|---|---|---|---|---|
| Kaprog RPL | Budi Santoso, S.Kom | `kaprog.rpl@smkn46.sch.id` | `kaprog46rpl!` | Wajib ganti password pada login ke-1 |
| Kaprog DKV | Dewi Lestari, S.Sn | `kaprog.dkv@smkn46.sch.id` | `kaprog46dkv!` | Wajib ganti password pada login ke-1 |
| Kaprog AKL | Rahmat Hidayat, S.E | `kaprog.akl@smkn46.sch.id` | `kaprog46akl!` | Wajib ganti password pada login ke-1 |
| Kaprog MP | Siti Nurhaliza, M.Pd | `kaprog.mp@smkn46.sch.id` | `kaprog46mp!` | Wajib ganti password pada login ke-1 |
| Kaprog BR | Agus Pratama, S.E | `kaprog.br@smkn46.sch.id` | `kaprog46br!` | Wajib ganti password pada login ke-1 |
| Siswa RPL | Ananda Putra | `ananda.rpl@belajar.id` | `22001` (NIS) | Target: Rp150.000 |
| Siswa RPL | Bima Satria | `bima.rpl@belajar.id` | `22002` (NIS) | Target: Rp150.000 |
| Siswa DKV | Citra Amelia | `citra.dkv@belajar.id` | `22003` (NIS) | Target: Rp150.000 |

*Catatan: Pada modal login aplikasi, disediakan tombol "Kredensial Demo Cepat" untuk memudahkan pengujian.*

---

### 4. Struktur Folder Proyek

```
/
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── server.ts                       # Entry point Express API + Vite dev middleware
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.tsx
│   ├── index.css                   # Tailwind v4 theme & typography
│   ├── App.tsx                     # Main layout, router & modal providers
│   ├── shared/                     # Pure business logic modules & tests
│   │   ├── types.ts                # TypeScript domain models & enums
│   │   ├── pricing.ts              # Unit price, subtotals, BLUD allocation
│   │   ├── orderRules.ts           # State machine, refund rules, omzet rules
│   │   ├── sellerMatcher.ts        # Lowest omzet auto-seller algorithm
│   │   └── domain.test.ts          # Unit test suite (node:test)
│   ├── server/                     # Backend helpers
│   │   ├── db.ts                   # Relational DB store, seeders, audit, locks
│   │   └── exportExcel.ts          # Multi-sheet Excel workbook generator
│   ├── services/
│   │   └── api.ts                  # Fetch client, auth header, file uploads
│   ├── context/
│   │   ├── AuthContext.tsx         # Auth state, login/logout, password change
│   │   └── CartContext.tsx         # Cart state, single-seller validation
│   ├── components/
│   │   ├── Navbar.tsx              # 3-zone Top Bar Contract
│   │   ├── Footer.tsx              # Institutional footer
│   │   ├── LoginModal.tsx          # Login modal with demo fast switcher
│   │   ├── ChangePasswordModal.tsx # Mandatory first-time password change
│   │   └── CartDrawer.tsx          # Cart drawer & checkout form
│   ├── pages/
│   │   ├── CatalogPage.tsx         # Hero banner, department filter, search, cards
│   │   ├── ProductDetailPage.tsx   # Configurator, upload preview, seller picker
│   │   ├── TrackingPage.tsx        # Order tracking, QRIS/BCA instructions, proof upload
│   │   ├── KaprogDashboard.tsx     # Metrics, order verification, refund, student CRUD
│   │   ├── SiswaDashboard.tsx      # Personal omzet, Rp150rb progress bar, orders
│   │   └── BludInfoPage.tsx        # BLUD Rp5.000 allocation & policy transparency
│   └── assets/images/              # Generated high-resolution product photography
│       ├── blud_hero_editorial_*.jpg
│       ├── product_mug_custom_*.jpg
│       ├── product_baju_custom_*.jpg
│       └── product_tumbler_custom_*.jpg
├── storage/private/                # Protected private files (designs, payments)
│   ├── designs/
│   └── payments/
├── data/database.json              # Local persistent JSON relational store
└── laravel-backend/                # Standalone Laravel 11 + PostgreSQL architecture
    ├── app/Models/
    ├── app/Services/OrderService.php
    ├── database/migrations/2026_10_26_000001_create_blud_schema.php
    ├── database/seeders/DatabaseSeeder.php
    └── docker-compose.yml
```

---

### 5. Cara Menjalankan & Pengujian

#### Menjalankan Aplikasi Live (Node.js / Express):
```bash
# 1. Jalankan development server
npm run dev

# 2. Akses aplikasi pada browser:
# http://localhost:3000
```

#### Menjalankan Unit Tests Logika Bisnis:
```bash
npx --yes tsx --test src/shared/domain.test.ts
```
*Hasil: 10/10 tests passed (perhitungan harga, alokasi BLUD Rp5.000 include, aturan status pesanan, validitas refund, target capaian siswa, dan algoritma pemilihan penjual omzet terendah).*

#### Menjalankan Laravel + PostgreSQL Produksi (Docker):
```bash
cd laravel-backend
docker compose up -d
docker compose exec app php artisan migrate --seed
```

---

### 6. Daftar Pemeriksaan Sebelum Deployment (Pre-Deployment Checklist)

1. Ganti seluruh password sementara kaprog dan siswa saat serah terima.
2. Atur rekening bank BCA dan NMID QRIS resmi bendahara BLUD sekolah di konfigurasi environment.
3. Pastikan direktori `storage/private` memiliki izin tulis (write permissions) dan tidak dapat diakses secara publik lewat web server (Nginx/Apache).
4. Lakukan backup berkala pada database PostgreSQL sekolah.
