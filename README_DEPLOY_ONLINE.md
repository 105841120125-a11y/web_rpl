# NUSA WEAR — Backend Online

Paket ini mempertahankan `index.html` dan `style.css` dari proyekmu, memperbarui `app.js`, dan menyiapkan `server_sukses.py` untuk hosting backend.

## 1. Upload backend ke GitHub

1. Buat repository GitHub baru, misalnya `nusawear-backend`.
2. Upload file `server_sukses.py`, `requirements.txt`, dan `render.yaml` ke root repository.
3. Jangan upload database SQLite lama; server akan membuat database baru dengan stok awal 1000.

## 2. Deploy backend di Render

1. Masuk ke Render dan pilih **New → Blueprint** (atau buat Web Service dari repository tersebut).
2. Hubungkan repository `nusawear-backend`.
3. Jika membuat Web Service secara manual, pilih runtime **Python 3**.
4. Build command: `pip install -r requirements.txt`.
5. Start command: `uvicorn server_sukses:app --host 0.0.0.0 --port $PORT`.
6. Deploy dan tunggu sampai statusnya Live.
7. Catat URL backend, misalnya `https://nusawear-api.onrender.com`.

Render memakai host `0.0.0.0` dan port dari environment `PORT` untuk web service. Endpoint health check proyek ini adalah `/api/health`.

## 3. Hubungkan GitHub Pages ke backend

1. Buka `app.js` di repository GitHub Pages.
2. Temukan baris:

   `const BACKEND_ONLINE_URL = "https://GANTI-DENGAN-URL-BACKEND.onrender.com";`

3. Ganti dengan URL backend yang kamu dapat dari Render, tanpa garis miring di akhir. Contoh:

   `const BACKEND_ONLINE_URL = "https://nusawear-api.onrender.com";`

4. Simpan/commit perubahan. GitHub Pages akan memperbarui website setelah proses deployment selesai.

## 4. Tes koneksi

Ganti `URL_BACKEND` dengan URL Render milikmu, lalu buka:

- `URL_BACKEND/api/health` — harus menampilkan JSON `{"status":"ok", ...}`.
- `URL_BACKEND/api/stock` — harus menampilkan stok simulasi.
- `URL_BACKEND/docs` — dokumentasi API FastAPI.

Kemudian buka website GitHub Pages, lakukan checkout, dan uji panel Traffic Spike. Sebelum setiap percobaan, klik **Reset Stok & Database**.

## Catatan penting untuk demonstrasi

- Paket ini masih memakai satu stok simulasi bersama (1000 unit), bukan stok terpisah untuk 12 produk di katalog. Satu checkout mengurangi satu unit stok simulasi. Ini menjaga kompatibilitas dengan panel traffic-spike yang sekarang.
- Pembayaran tetap simulasi; backend tidak memproses uang sungguhan.
- Konfigurasi Render Free dapat sleep setelah tidak aktif dan dapat restart. Sistem berkas lokal pada layanan gratis tidak cocok untuk menyimpan database permanen; database SQLite demo dapat kembali ke kondisi awal setelah restart/redeploy. Untuk data permanen, gunakan database terkelola seperti PostgreSQL atau penyimpanan persisten yang sesuai.
- `FRONTEND_ORIGINS` diatur `*` agar mudah untuk demo awal. Setelah website online, batasi nilainya ke origin GitHub Pages milikmu, misalnya `https://username.github.io`.
- Antrean memiliki batas 2000 pekerjaan agar tidak terus tumbuh tanpa batas. Jika penuh, API mengembalikan HTTP 503.
- Ini adalah prototipe tugas kuliah, bukan sistem e-commerce produksi. Belum ada autentikasi, gateway pembayaran, validasi harga server-side, ataupun stok per SKU.
