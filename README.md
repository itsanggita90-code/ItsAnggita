# ANGGI EXCLUSIVE PRIVAT DAN LIVE

Website starter dengan halaman publik, pendaftaran anggota, login, persetujuan admin, dan galeri media yang dilayani melalui endpoint terproteksi.

## Jalankan di komputer
1. Install Node.js 18 atau lebih baru.
2. Buka terminal di folder proyek.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`, lalu ubah `SESSION_SECRET` dan `ADMIN_PASSWORD` menjadi nilai rahasia yang kuat. Jangan publikasikan file `.env`.
5. Jalankan `npm start`, lalu buka `http://localhost:3000`.

Admin default hanya untuk pengembangan: username `admin`, password `ChangeThisAdminPassword123!`. WAJIB ganti sebelum deployment.

## Cara kerja
- Pengunjung bisa melihat halaman depan dan teaser foto.
- Pendaftar wajib memakai Gmail, username, dan password minimal 10 karakter.
- Akun baru berstatus `pending`; hanya admin yang bisa mengubahnya menjadi `approved`.
- Admin login melalui form yang sama. Akun admin diarahkan ke `/admin.html`.
- Anggota yang disetujui diarahkan ke `/member.html`.
- Media asli disimpan di `private-media` dan tidak diekspos sebagai folder statis. File diakses melalui endpoint yang memeriksa sesi anggota.

## Penting sebelum online
Ini adalah starter yang bisa dijalankan sendiri, bukan layanan hosting siap pakai. Untuk produksi, gunakan HTTPS, `SESSION_SECRET` acak yang panjang, password admin kuat, session store persisten (bukan MemoryStore bawaan Express), backup database, pembatasan ukuran upload bila kelak menambah fitur upload, dan kebijakan privasi. Jangan mengandalkan proteksi front-end saja. Endpoint media memeriksa sesi login, tetapi file yang pernah diunduh atau direkam layar tetap dapat disalin oleh anggota.

Teaser di halaman depan memang publik. Jika ingin semua foto/video hanya terlihat setelah disetujui, hapus bagian `preview-grid` pada `index.html` atau ganti gambar teaser dengan artwork non-pribadi.

## Struktur
- `server.js`: backend Express, database SQLite, autentikasi dan persetujuan.
- `public/`: HTML, CSS, JavaScript dan teaser halaman depan.
- `private-media/`: foto/video anggota, tidak disajikan sebagai folder publik.
- `data/`: database dibuat otomatis saat server berjalan.
