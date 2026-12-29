# FlipPlay

FlipPlay adalah aplikasi katalog hiburan digital untuk anime, manga, dan light novel. Project ini memakai frontend HTML/JavaScript dan backend REST API Laravel. Pengunjung dapat melihat katalog, user dapat login serta mengelola koleksi, sedangkan creator dapat mengelola data media.

## Teknologi

- PHP 8.2+ dan Laravel 12
- JWT untuk autentikasi API
- SQLite sebagai database lokal bawaan
- HTML, JavaScript, dan Tailwind CSS untuk frontend

## Menjalankan aplikasi

Pastikan PHP, Composer, Node.js/npm, dan Python sudah terpasang. Backend dan frontend dijalankan di terminal terpisah.

### 1. Siapkan backend

```bash
cd flipplay-api
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Siapkan database dan data demo:

```bash
touch database/database.sqlite
php artisan migrate:fresh --seed
php artisan db:seed --class=CreatorSeeder
php artisan storage:link
php artisan serve
```

Backend berjalan di `http://127.0.0.1:8000`, sedangkan API memakai awalan `/api`.

### 2. Jalankan frontend

Buka terminal baru dari folder utama project:

```bash
cd MUDAMUDA
python -m http.server 5500
```

Buka `http://127.0.0.1:5500`. Frontend mengakses API di `http://127.0.0.1:8000/api`, jadi backend harus aktif saat frontend digunakan. Jalankan melalui server lokal, jangan membuka `index.html` langsung dengan skema `file://`.

## Akun demo

| Role | Email | Password |
|---|---|---|
| User | `alice@example.com` | `password` |
| User | `budi@example.com` | `password` |
| Creator | `creator@example.com` | `password123` |

Akun user dibuat oleh seeder utama. Akun creator dibuat oleh `CreatorSeeder`, yang dijalankan terpisah pada langkah setup backend.

## Fitur utama

- Menampilkan katalog media dan detailnya.
- Mencari serta memfilter media berdasarkan genre.
- Mendaftar, login, melihat identitas role, dan logout.
- Menyimpan media ke koleksi akun sendiri.
- Creator dapat menambah, mengubah, dan menghapus media beserta thumbnail.

## Endpoint API

Base URL: `http://127.0.0.1:8000/api`. Endpoint yang memerlukan login memakai header `Authorization: Bearer <token>`.

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| POST | `/auth/register` | Publik | Mendaftarkan user (`name`, `email`, `password`, `password_confirmation`). |
| POST | `/auth/login` | Publik | Login dan menerima JWT. |
| GET | `/auth/me` | User/creator login | Melihat akun dari token aktif. |
| POST | `/auth/logout` | User/creator login | Logout dan membatalkan token aktif. |
| GET | `/media` | Publik | Daftar media; query opsional `title` dan `type`. |
| GET | `/media/{media}` | Publik | Detail media. |
| GET, POST | `/creator-studio/media` | Creator | Melihat daftar atau menambah media. |
| GET, PUT, PATCH, DELETE | `/creator-studio/media/{media}` | Creator | Melihat, mengubah, atau menghapus media. |
| GET | `/users`, `/users/{user}` | Creator | Melihat daftar user atau detail user beserta koleksinya. |
| POST | `/users/{user}/collection` | Pemilik akun login | Menambahkan media dengan body `{"media_id": 1}`. |
| DELETE | `/users/{user}/collection/{media}` | Pemilik akun login | Menghapus media dari koleksi. |

Jenis media yang diterima: `anime`, `manga`, dan `light_novel`. Thumbnail menerima JPEG, PNG, GIF, atau WebP dengan ukuran maksimal 10 MB.

## Konfigurasi

Template environment backend ada di `flipplay-api/.env.example`. Salin sebagai `.env`, lalu buat `APP_KEY` dan `JWT_SECRET` memakai perintah Artisan di atas. Jangan membagikan atau memasukkan nilai rahasia dari `.env` ke README.

Database default memakai SQLite di `flipplay-api/database/database.sqlite`. Thumbnail disimpan di disk `public`; `php artisan storage:link` membuat URL gambarnya dapat diakses browser.

## Jika ada masalah

- Jika katalog tidak muncul, pastikan backend masih berjalan pada port 8000.
- Jika login creator gagal, jalankan ulang `php artisan db:seed --class=CreatorSeeder`.
- Jika gambar cover tidak tampil, pastikan `php artisan storage:link` sudah dijalankan.
- `php artisan migrate:fresh --seed` menghapus dan membuat ulang data lokal.


2024