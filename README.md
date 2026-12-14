# Visit Flow

Prototype aplikasi web untuk membantu tim lapangan **mencatat dan memantau rencana kunjungan** ke berbagai entitas (instansi B2G & perusahaan B2B). Terdiri dari **frontend Next.js** dan **backend NestJS** yang saling terhubung, dengan login ber-auth, filter di sisi server, dan pengujian otomatis.

> Semua nama entitas, orang, dan wilayah di data seed adalah **fiktif**. Tidak ada kode, data, desain, API, atau kredensial internal pihak mana pun yang digunakan.

---

## Daftar isi

1. [Fitur](#fitur)
2. [Cara menjalankan](#cara-menjalankan)
3. [Akun demo](#akun-demo)
4. [Kontrak API](#kontrak-api)
5. [Tech stack & alasan pemilihan](#tech-stack--alasan-pemilihan)
6. [Keputusan teknis](#keputusan-teknis)
7. [Keamanan: auth & anti-manipulasi URL](#keamanan-auth--anti-manipulasi-url)
8. [Pengujian](#pengujian)
9. [Data seed](#data-seed)
10. [Batasan yang diketahui](#batasan-yang-diketahui)
11. [Penggunaan AI](#penggunaan-ai)

---

## Fitur

| # | Fitur | Implementasi |
|---|-------|--------------|
| 1 | Daftar rencana kunjungan | Nama entitas (+ jenis), segmen, wilayah, tanggal kunjungan, **nama sales**, status `NOT_VISITED` / `VISITED`. Pencarian nama entitas (debounce 300 ms). |
| 2 | Filter | Segmen `B2G`/`B2B`, status, tanggal mulai & akhir (**inklusif**), dan **sales** (admin). Semua filter bisa digabung, diproses di **query SQL backend**. Empty state yang jelas + tombol reset. |
| 3 | Tambah rencana | Pilih segmen → entitas (combobox dengan pencarian) → tanggal → sales (admin). Validasi di frontend **dan** backend, pesan error per-field dalam Bahasa Indonesia. Mencegah rencana ganda. |
| 4 | Catat hasil kunjungan | Tombol "Tandai sudah/belum dikunjungi" → `PATCH` ke backend → daftar & ringkasan diambil ulang sehingga perubahan langsung terlihat. |
| 5 | API & data entitas | Entitas dari master data; bila tidak ada yang relevan, **fallback** ke entitas dari riwayat kunjungan. Tanpa duplikat; nama serupa dibedakan dengan **jenis entitas**. |
| ➕ | **Nama Sales (poin tambahan)** | Setiap kunjungan mencatat sales; tampil di daftar, bisa difilter, dipilih saat admin membuat rencana. |
| ➕ | Role ADMIN vs SALES | Sales hanya melihat & mengubah kunjungannya sendiri — ditegakkan di backend. |
| ➕ | Ringkasan jumlah | Total / sudah / belum dikunjungi / % realisasi, dihitung dari filter yang sama dengan daftar. |

Kondisi UI: skeleton saat memuat awal, progress bar saat memuat ulang, error state dengan tombol **Coba lagi**, empty state, toast sukses/gagal, tampilan responsif (tabel di desktop, kartu di mobile).

---

## Cara menjalankan

**Prasyarat:** Node.js **20.x atau 22.x** (diuji di Node 22) dan npm.

### 1. Backend (NestJS) — port 4000

```bash
cd backend
cp .env.example .env        # sesuaikan JWT_SECRET bila perlu
npm install
npm run dev                 # mode pengembangan (ts-node)
# atau: npm run build && npm start
```

Saat pertama kali jalan, file SQLite `backend/data/visit-flow.db` dibuat otomatis dan diisi data seed fiktif. Untuk mengembalikan data ke kondisi awal:

```bash
npm run seed
```

### 2. Frontend (Next.js) — port 3000

Di terminal lain:

```bash
cd frontend
cp .env.example .env.local  # API_URL=http://localhost:4000
npm install
npm run dev                 # atau: npm run build && npm start
```

Buka **http://localhost:3000** → otomatis diarahkan ke halaman login.

### 3. Menjalankan pengujian

```bash
cd backend
npm test
```

> `better-sqlite3` memakai binary native. Di Windows/macOS/Linux umumnya binary prebuilt terunduh otomatis saat `npm install`; bila gagal, pastikan versi Node sesuai prasyarat.

---

## Akun demo

| Username | Password | Role | Hak akses |
|----------|----------|------|-----------|
| `admin` | `Admin#2026` | ADMIN | Melihat semua kunjungan, filter per sales, membuat rencana untuk sales mana pun |
| `rina` | `Sales#2026` | SALES | Hanya kunjungan milik Rina Wulandari |
| `budi` | `Sales#2026` | SALES | Hanya kunjungan milik Budi Santoso |

Halaman login juga menampilkan daftar akun ini; klik salah satu untuk mengisi form otomatis.

---

## Kontrak API

Base URL: `http://localhost:4000/api` (dari browser diakses lewat proxy Next.js di `http://localhost:3000/api`). Semua endpoint **wajib login** kecuali `POST /auth/login`, `POST /auth/logout`, dan `GET /health`.

### Auth

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| POST | `/auth/login` | Body `{ "username", "password" }`. Menyetel cookie `vf_token` (httpOnly). |
| POST | `/auth/logout` | Menghapus cookie sesi. |
| GET | `/auth/me` | Data user yang sedang login. |

### Aktivitas (rencana kunjungan)

```
GET /api/activities?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati
```

Parameter opsional: `segment` (`B2G`/`B2B`), `status` (`VISITED`/`NOT_VISITED`), `from`, `to` (`YYYY-MM-DD`, inklusif), `search`, `salesId` (hanya ADMIN).

```json
{
  "data": [
    {
      "id": "1c15b81f-…",
      "entityId": "ent-001",
      "entityName": "Kantor Layanan Melati",
      "entityType": "Instansi",
      "segment": "B2G",
      "region": "Bandung",
      "visitDate": "2026-03-01",
      "status": "VISITED",
      "sales": { "id": "usr-rina", "name": "Rina Wulandari" },
      "visitedAt": "2026-03-01T10:00:00.000Z",
      "createdAt": "…",
      "updatedAt": "…"
    }
  ],
  "summary": { "total": 2, "visited": 2, "notVisited": 0 }
}
```

```
POST /api/activities
Content-Type: application/json

{ "entityId": "ent-001", "segment": "B2G", "visitDate": "2026-03-15", "salesId": "usr-rina" }
```

`salesId` wajib untuk ADMIN; untuk SALES otomatis diisi dirinya sendiri. `entityId` boleh berupa id master (`ent-…`) atau id riwayat (`hist-…`).

```
PATCH /api/activities/:id
Content-Type: application/json

{ "status": "VISITED" }
```

### Entitas

```
GET /api/entities?segment=B2G&search=melati
```

```json
{
  "source": "master",
  "data": [
    { "id": "ent-001", "name": "Kantor Layanan Melati", "type": "Instansi", "segment": "B2G",
      "region": "Bandung", "source": "master", "label": "Kantor Layanan Melati (Instansi)" }
  ]
}
```

`source` bernilai `master`, `history` (fallback dari riwayat kunjungan), atau `none`.

### Lainnya

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| GET | `/users/sales` | Daftar sales (khusus ADMIN). |
| GET | `/health` | Health check. |

### Format error

```json
{
  "statusCode": 400,
  "message": "Data yang dikirim belum valid. Periksa kembali isian Anda.",
  "errors": { "segment": "Segmen wajib dipilih (B2G atau B2B).", "visitDate": "Tanggal kunjungan wajib diisi …" }
}
```

| Status | Kapan |
|--------|-------|
| 400 | Validasi gagal, parameter tidak dikenal, tanggal mulai > tanggal akhir, segmen tidak cocok dengan entitas |
| 401 | Belum login / sesi habis |
| 403 | Role tidak berhak (mis. sales mengakses `/users/sales` atau `salesId` milik orang lain) |
| 404 | Data tidak ditemukan — termasuk saat sales mencoba mengubah kunjungan milik sales lain |
| 409 | Rencana ganda (entitas + tanggal + sales sama) |
| 429 | Terlalu banyak percobaan login gagal |

---

## Tech stack & alasan pemilihan

| Lapisan | Pilihan | Alasan |
|---------|---------|--------|
| Frontend | **Next.js 15 (App Router) + React 19 + TypeScript** | Routing, middleware proteksi halaman, dan **rewrites** bawaan untuk mem-proxy `/api` ke backend → cookie sesi same-origin tanpa konfigurasi CORS. Ekosistem React matang & umum dipakai tim. |
| Styling | **Tailwind CSS v4** | Cepat membangun UI konsisten tanpa file CSS besar; token warna didefinisikan sekali di `@theme`. |
| Data fetching | **`fetch` + hook kecil (`useDebounce`) + `AbortController`** | Kebutuhan prototype sederhana; menghindari dependensi tambahan (SWR/React Query). Request lama dibatalkan saat filter berubah sehingga tidak ada *race condition* hasil lama menimpa hasil baru. |
| Backend | **NestJS 11 + TypeScript** | Struktur modular (module/controller/service), dependency injection memudahkan pengujian, **Guard** global untuk auth & role, **ValidationPipe** + `class-validator` untuk validasi deklaratif. Satu bahasa (TS) di frontend & backend. |
| Database | **SQLite via `better-sqlite3`** | Persisten tanpa perlu instalasi server DB; cocok untuk prototype & penilai yang ingin menjalankan cepat. Query SQL eksplisit sehingga filter benar-benar diterapkan di level data. Mode `:memory:` dipakai untuk pengujian. |
| Auth | **JWT (`@nestjs/jwt`) di cookie httpOnly + `bcryptjs`** | Token tidak bisa dibaca JavaScript (mitigasi XSS) dan tidak pernah lewat URL. Password di-hash bcrypt. `bcryptjs` murni JS → tidak perlu build native. |
| Testing | **Jest + ts-jest + Supertest + `@nestjs/testing`** | Standar ekosistem NestJS; unit test untuk aturan bisnis dan e2e untuk kontrak HTTP + keamanan. |

---

## Keputusan teknis

- **Filter di backend, bukan di tampilan.** Semua filter diterjemahkan menjadi klausa `WHERE` berparameter. Frontend tidak pernah menyaring ulang data.
- **Ringkasan selalu konsisten dengan daftar.** `summary` dihitung dengan klausa `WHERE` yang *sama persis* dalam request yang sama; frontend menampilkan keduanya dari satu respons. Setelah `PATCH`/`POST`, frontend mengambil ulang data (bukan *optimistic update*) agar daftar, filter aktif, dan ringkasan tetap sinkron — mis. saat filter "Belum dikunjungi" aktif, baris yang baru ditandai otomatis hilang dari daftar.
- **Tanggal inklusif.** `visit_date` disimpan sebagai teks `YYYY-MM-DD` dan dibandingkan dengan `>= from AND <= to`, sehingga kedua ujung rentang ikut. Tidak ada konversi zona waktu yang bisa menggeser tanggal. Tanggal tidak valid (mis. `2026-02-30`) ditolak.
- **Fallback entitas dari riwayat.** `GET /entities` mencari di master terlebih dulu; bila hasilnya kosong, API menurunkan entitas unik dari tabel `activities` yang tidak ada di master. Id riwayat dibuat stabil (`hist-` + hash nama+jenis) sehingga bisa dipakai lagi di `POST /activities`.
- **Anti-duplikat entitas.** Kunci unik = nama ternormalisasi (trim, spasi ganda dirapikan, huruf kecil) + jenis entitas. "Puskesmas Anggrek Raya" dan "  puskesmas  anggrek raya " di riwayat digabung menjadi satu pilihan. Bila ada nama sama dengan jenis berbeda (mis. *Kantor Layanan Melati* — Instansi vs Perusahaan), label ditampilkan dengan jenis di dalam kurung.
- **Snapshot entitas di aktivitas.** Aktivitas menyimpan salinan nama/jenis/wilayah/segmen entitas, sehingga riwayat tetap utuh walau master berubah, dan entitas non-master tetap bisa dicatat (`entity_id = NULL`).
- **Segmen harus cocok dengan entitas.** Backend menolak kombinasi yang tidak konsisten; di UI, entitas difilter sesuai segmen yang dipilih dan direset bila segmen diganti.
- **Rencana ganda dicegah** (entitas + tanggal + sales yang sama → 409).
- **Pesan error mudah dipahami.** Backend mengembalikan `errors` per-field dalam Bahasa Indonesia; frontend menampilkannya tepat di bawah field terkait.

---

## Keamanan: auth & anti-manipulasi URL

Soal meminta aplikasi memakai login ber-auth dan *endpoint tidak bisa dimanipulasi di URL*. Implementasinya:

1. **Semua endpoint API dilindungi Guard global.** Tanpa sesi valid → `401`. Hanya login/logout/health yang publik.
2. **Token tidak pernah ada di URL.** Disimpan di cookie `httpOnly; SameSite=Lax` dan hanya dibaca dari cookie atau header `Authorization`. Token di query string (`?token=…`) diabaikan (ada tesnya).
3. **Identitas & role dibaca ulang dari database** pada setiap request, bukan dipercaya dari isi token atau parameter.
4. **Scope data ditegakkan server.** Sales selalu dibatasi `sales_id = dirinya`. Mengganti `?salesId=` ke milik orang lain → `403`; mengubah `/:id` kunjungan orang lain → `404` (keberadaan data tidak dibocorkan); mengirim `salesId` lain saat `POST` → `403`.
5. **Parameter tak dikenal ditolak** (`forbidNonWhitelisted`), mis. `?role=ADMIN` → `400`, bukan diam-diam diabaikan. Nilai enum & tanggal divalidasi; input pencarian di-escape untuk `LIKE` dan semua query memakai parameter terikat (bebas SQL injection).
6. **Id aktivitas berupa UUID** (tidak berurutan/tidak bisa ditebak); id non-UUID langsung `404`.
7. **Halaman frontend dijaga middleware Next.js** (tanpa cookie → redirect `/login`), sementara verifikasi sebenarnya tetap di backend. Bila sesi habis, frontend otomatis kembali ke login.
8. **Pembatasan percobaan login**: 5 kali gagal per username → dikunci 5 menit (`429`).

---

## Pengujian

```bash
cd backend && npm test
```

**39 tes** dalam 3 berkas, semuanya memakai SQLite in-memory yang di-seed ulang:

| Berkas | Cakupan |
|--------|---------|
| `test/activities.service.spec.ts` | Rentang tanggal inklusif (termasuk `from = to`), kombinasi semua filter, pencarian case-insensitive & escape wildcard, tolak `from > to`, empty result, **ringkasan = daftar** untuk berbagai filter, scope sales, tolak segmen tidak cocok, cegah rencana ganda, buat dari entitas riwayat, perubahan status tersimpan & terlihat. |
| `test/entities.service.spec.ts` | Master diprioritaskan, fallback riwayat, penggabungan variasi penulisan, label pembeda nama serupa, tidak ada duplikat, resolve id riwayat, source `none`. |
| `test/api.e2e.spec.ts` | 401 tanpa login, password salah, cookie httpOnly, token via URL ditolak, endpoint admin ditolak untuk sales, kontrak filter dari soal, validasi parameter & field, sales tidak bisa melihat/mengubah data sales lain, alur POST → PATCH → GET. |

Frontend diverifikasi manual di browser (desktop & mobile): login, filter gabungan, empty state, validasi form, fallback entitas riwayat, ubah status, dan role sales.

---

## Data seed

Lokasi: `backend/src/database/seed-data.ts`

- **3 pengguna** (1 admin, 2 sales).
- **12 entitas master** — termasuk kasus nama sama dengan jenis berbeda (*Kantor Layanan Melati*, *Toko Sinar Jaya*).
- **24 aktivitas** Maret 2026 – Januari 2027, campuran status, segmen, dan sales — termasuk entitas yang **hanya ada di riwayat** (Puskesmas Anggrek Raya, Koperasi Mekar Wangi, SMK Bina Karya Mandiri) dan satu variasi penulisan nama yang berantakan untuk menguji penggabungan duplikat.

---

## Batasan yang diketahui

- **SQLite file lokal.** Cocok untuk prototype satu server; tidak dirancang untuk penulisan konkuren tinggi atau multi-instance. Untuk produksi sebaiknya PostgreSQL + migrasi (Prisma/TypeORM).
- **Pembatas percobaan login disimpan di memori proses** — reset saat server restart dan tidak dibagi antar-instance.
- **Tidak ada refresh token / revokasi sesi.** JWT berlaku 8 jam; logout hanya menghapus cookie di browser. Token yang sudah bocor tetap valid sampai kedaluwarsa.
- **Tidak ada proteksi CSRF berbasis token.** Mitigasi saat ini: cookie `SameSite=Lax` + body JSON. Untuk produksi tambahkan CSRF token/double-submit cookie dan `COOKIE_SECURE=true` di HTTPS.
- **Tanpa paginasi.** Daftar mengembalikan semua hasil filter; cukup untuk data prototype, perlu paginasi server untuk data besar.
- **Fallback riwayat hanya aktif bila master kosong** untuk kueri tersebut (sesuai soal). Entitas riwayat tidak dicampur ke hasil master.
- **Tidak ada CRUD master entitas & pengguna** dari UI; data dikelola lewat seed.
- **Nama di riwayat lama tampil apa adanya** (hanya spasi dirapikan); normalisasi penuh/penggabungan data historis tidak dilakukan.
- **Belum ada tes otomatis frontend** (komponen/E2E browser); pengujian frontend dilakukan manual.
- Tidak di-deploy publik (sesuai soal).

---

## Penggunaan AI

> ⚠️ **Wajib disesuaikan oleh kandidat sebelum dikirim** dengan porsi pengerjaan yang sebenarnya.

Prototype ini dibangun dengan bantuan asisten AI (Claude, Anthropic). Rincian yang dihasilkan AI pada versi awal:

| Bagian | Fungsi / berkas | Dibuat AI |
|--------|-----------------|-----------|
| Backend | Struktur modul NestJS, `AuthGuard`, `AuthService`, `ActivitiesService` (filter, ringkasan, create, update status), `EntitiesService` (fallback riwayat & dedup), DTO & validasi, skema SQLite, seed | Ya |
| Frontend | Halaman login, dashboard, `FilterBar`, `ActivityTable`, `AddVisitDialog`, `EntityPicker`, klien API, middleware | Ya |
| Pengujian | 39 tes unit & e2e | Ya |
| Dokumentasi | README ini | Ya |

**Estimasi porsi AI: ± …% (isi sesuai kondisi akhir).** Keputusan pada level kebutuhan (stack Next.js + NestJS, fitur bonus nama sales) ditentukan oleh kandidat; review, pengujian manual, dan penyesuaian akhir: *(isi oleh kandidat)*.
