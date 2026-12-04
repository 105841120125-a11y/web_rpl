# NUSA WEAR — Proyek Uji Skalabilitas (Versi Revisi)

Proyek demo toko online dengan dua mode backend:
- **Mode gagal** (`server_gagal.py`): sengaja menggunakan proses sinkron dan timeout SQLite singkat untuk memperlihatkan dampak lonjakan request.
- **Mode sukses** (`server_sukses.py`): menggunakan antrean `asyncio.Queue`, worker, SQLite WAL, dan pengurangan stok atomik.

## 1. Isi folder
- `index.html`, `style.css`, `app.js`: antarmuka web.
- `server_gagal.py`: backend simulasi kondisi awal.
- `server_sukses.py`: backend simulasi setelah perbaikan.
- `nusawear_gagal.db`, `nusawear_sukses.db`: database SQLite untuk masing-masing mode.
- `requirements.txt`: dependensi Python.

## 2. Persiapan
Pastikan Python 3.10 atau lebih baru sudah terpasang. Buka terminal pada folder proyek, lalu jalankan:

```bash
python -m pip install -r requirements.txt
```

## 3. Jalankan website
Buka terminal pertama pada folder proyek dan jalankan:

```bash
python -m http.server 5500
```

Buka browser ke alamat:

`http://127.0.0.1:5500`

Jangan membuka `index.html` dari folder lain karena file HTML, CSS, dan JavaScript harus berada dalam folder proyek yang sama.

## 4. Uji mode gagal
1. Hentikan server backend lain jika masih berjalan.
2. Buka terminal kedua pada folder proyek.
3. Jalankan:

```bash
python -m uvicorn server_gagal:app --host 127.0.0.1 --port 8000
```

4. Pastikan backend aktif dengan membuka `http://127.0.0.1:8000/api/health`.
5. Kembali ke website, masukkan jumlah pengguna (misalnya 100), lalu klik **Jalankan Traffic Spike**.
6. Mode ini memang dirancang untuk menunjukkan kegagalan/timeout ketika request datang bersamaan.

## 5. Uji mode sukses
1. Hentikan mode gagal dengan `Ctrl + C`.
2. Jalankan backend sukses:

```bash
python -m uvicorn server_sukses:app --host 127.0.0.1 --port 8000
```

3. Buka atau muat ulang `http://127.0.0.1:5500`.
4. Klik **Reset Stok & Database** sebelum setiap percobaan agar stok kembali menjadi 1000.
5. Jalankan Traffic Spike dengan jumlah pengguna yang sama. Semua request seharusnya diproses antrean sampai stok habis atau semua request selesai.

## 6. Jika tombol masih tidak bekerja
- Pastikan terminal backend menampilkan bahwa Uvicorn berjalan di port `8000`.
- Buka `http://127.0.0.1:8000/api/health`. Harus tampil JSON dengan status `ok`.
- Buka Developer Tools browser (`F12` → `Console`) dan periksa pesan error.
- Pastikan `index.html`, `app.js`, dan `style.css` berada dalam folder yang sama.
- Pastikan port `8000` tidak digunakan program lain.

## Catatan
`API_URL` di bagian atas `app.js` menggunakan `http://127.0.0.1:8000`. Ini sesuai untuk pengujian ketika browser dan backend berjalan di komputer yang sama. Jika backend berada di komputer lain, ubah alamat tersebut ke alamat IP backend yang dapat dijangkau browser.
