# Daftar Tugas — To-Do List Web App

Aplikasi to-do list yang berjalan sepenuhnya di browser. Tanpa framework, tanpa build step,
tanpa server — cukup buka `index.html`. Data tersimpan di `localStorage`.

## Fitur

**Manajemen tugas**
- Tambah, edit inline (klik teksnya), dan hapus tugas
- Tenggat waktu dengan label relatif otomatis: *Hari ini*, *Besok*, *3 hari lagi*, *Telat 2 hari*
- Kategori bebas dengan saran otomatis dari kategori yang pernah dipakai
- Tiga tingkat prioritas (Rendah / Normal / Tinggi), bisa diganti dengan mengklik badge-nya
- Urutkan manual lewat drag & drop

**Navigasi**
- Filter: Semua · Aktif · Selesai · Hari ini · Telat
- Urutan: manual, tenggat terdekat, prioritas, terbaru, A→Z
- Pencarian mencakup teks tugas dan kategori
- Klik badge kategori untuk memfilter kategori tersebut

**Lainnya**
- Dashboard progres: cincin persentase + statistik Aktif / Hari ini / Telat
- Undo lewat toast untuk penghapusan, hapus-massal, dan impor
- Panel **Data** untuk cadangkan & pulihkan: ekspor JSON sekali klik, impor lewat
  seret-dan-lepas berkas, dengan penjelasan dampak tiap aksi dan pesan galat yang spesifik
- Mode gelap & terang, mengikuti preferensi sistem pada pembukaan pertama
- Filter, urutan, dan tema tersimpan antar sesi
- Responsif untuk layar ponsel

## Pintasan keyboard

| Tombol | Fungsi |
| --- | --- |
| `/` | Fokus ke kolom pencarian |
| `N` | Fokus ke kolom tugas baru |
| `Enter` | Simpan tugas / simpan hasil edit |
| `Esc` | Batalkan edit atau bersihkan pencarian |

## Cara menjalankan

Buka `index.html` lewat browser — selesai. Tidak ada dependensi yang perlu dipasang.

## Struktur berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Struktur halaman |
| `style.css` | Tampilan, tema terang/gelap, layout responsif |
| `app.js` | Logika aplikasi & penyimpanan `localStorage` |

## Penyimpanan data

Data disimpan di `localStorage` browser pada dua kunci:

- `todo-app.items` — daftar tugas
- `todo-app.prefs` — tema, filter, dan urutan terakhir

Karena tersimpan per-browser, data tidak ikut berpindah antar perangkat.
Gunakan tombol ekspor (⬇) dan impor (⬆) untuk memindahkannya secara manual.
