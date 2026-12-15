# ANGGI EXCLUSIVE — versi statis + Supabase

Paket ini memakai HTML/CSS/JavaScript untuk antarmuka, Supabase Auth + Postgres + Storage untuk akun dan media privat. GitHub menyimpan kode sumber. Jangan unggah media privat atau file rahasia ke repository.

## 1. Hubungkan Supabase
1. Buat project di https://supabase.com/
2. Buka SQL Editor, jalankan seluruh isi `supabase-schema.sql`.
3. Buka Storage, buat bucket `private-media` dan pastikan **Public bucket OFF**.
4. Buka Project Settings > API. Salin Project URL dan publishable key (atau anon key lama).
5. Salin `supabase-config.js.example` menjadi `supabase-config.js`, lalu isi URL dan key tersebut.
6. `supabase-config.js` berisi publishable key yang memang digunakan browser. JANGAN PERNAH memasukkan `service_role` atau secret key ke file ini.

## 2. Atur URL autentikasi
Di Supabase > Authentication > URL Configuration:
- Site URL: URL website yang akan diterbitkan.
- Redirect URLs: tambahkan URL website itu, termasuk path bila perlu.
Di Authentication > Providers, pastikan Email aktif. Supabase dapat meminta anggota memverifikasi email melalui Gmail.

## 3. Buat akun admin pertama
1. Buka website setelah terbit, daftar menggunakan Gmail milik admin.
2. Verifikasi email jika diminta.
3. Di Supabase > SQL Editor, jalankan (ganti email):
   update public.profiles p set role='admin', status='approved'
   from auth.users u where p.id=u.id and u.email='EMAIL_ADMIN_KAMU';
4. Login ulang di website. Dashboard admin akan menampilkan pendaftar pending.

## 4. Menambahkan media privat
1. Login sebagai admin di website (atau Supabase Dashboard).
2. Upload foto/video ke bucket `private-media` yang privat.
3. Di Table Editor > `media_items`, tambah satu baris:
   - title: judul konten
   - object_path: path persis file dalam bucket (contoh `galeri/foto-01.jpg`)
   - media_type: `image` atau `video`
4. Anggota yang statusnya `approved` dapat melihat media melalui signed URL singkat. Anggota pending/rejected tidak mendapat akses.

## 5. Publikasikan kode
GitHub Pages adalah hosting statis dan situsnya dapat diakses publik; keamanan konten harus berasal dari Supabase Auth + RLS + bucket privat, bukan dari menyembunyikan HTML. Untuk website keanggotaan yang menangani password, lebih baik deploy frontend dari repository GitHub ke Cloudflare Pages (atau hosting statis lain) dan gunakan Supabase untuk auth/data/media. GitHub Pages tidak menjalankan backend.
- Upload isi folder ini ke repository GitHub, bukan folder zip-nya.
- Jangan upload `private-media`, file `.env`, password, atau `service_role` key.
- Jika memilih GitHub Pages, atur Pages pada Settings > Pages > Deploy from a branch > `main` > `/ (root)`; namun perhatikan batasan penggunaan GitHub Pages untuk transaksi sensitif.

## Catatan keamanan dan batasan
- RLS di SQL ini memblokir daftar media dan file Storage untuk anggota yang belum approved.
- Jangan pernah memakai Supabase service_role key di browser.
- Preview di halaman awal adalah file publik. Ganti dengan gambar teaser yang memang kamu izinkan untuk dilihat semua orang.
- Pengguna yang sudah disetujui tetap dapat merekam layar atau menyimpan file yang bisa mereka lihat.
- Jangan gunakan ini untuk menyimpan atau membagikan materi tanpa izin pemilik/semua orang yang tampil di dalamnya.
