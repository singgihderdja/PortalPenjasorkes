# Panduan Migrasi: Frontend GitHub Pages, Backend Apps Script

## 1. Backend (proyek Apps Script yang lama, data tetap dipakai)
1. Unduh backup dari menu Pengaturan.
2. Timpa isi file `Kode` dengan `Kode.gs` versi API. File `Materi`, `Siswa`, `Nilai` tidak berubah. File HTML boleh dibiarkan.
3. Simpan. Klik **Deploy > New deployment > Web app** (Execute as: **Me**, Access: **Anyone**). Jangan memperbarui deployment lama, supaya aplikasi lama tetap bisa dipakai sebagai cadangan.
4. Salin URL `/exec`. Buka di browser: harus tampil `API PJOK Digital aktif`.

## 2. Isi URL backend
Ekstrak ZIP. Buka `js/config.js` dengan Notepad, ganti `TEMPEL_URL_EXEC_DI_SINI` dengan URL tadi, lalu simpan.

## 3. Siapkan Git dan GitHub
1. Pasang Git: https://git-scm.com/download/win (pengaturan bawaan).
2. Buat akun di https://github.com.
3. Buka PowerShell:
```
git config --global user.name "Nama Anda"
git config --global user.email "email-akun-github@contoh.com"
```
4. Di GitHub: **+ > New repository**, nama `pjok-digital`, **Public**, jangan centang README.

## 4. Kirim file
Masuk ke folder hasil ekstrak yang **langsung berisi `index.html`** (klik kanan di folder itu > Open in Terminal). Cek dengan `dir`, `index.html` harus terlihat. Lalu jalankan satu per satu:
```
git init
git add .
git commit -m "Upload pertama"
git branch -M main
git remote add origin https://github.com/USERNAME/pjok-digital.git
git push -u origin main
```
Ganti `USERNAME`. Jika diminta login, ikuti jendela browser. Jika diminta password, pakai **Personal Access Token** (GitHub > Settings > Developer settings > Personal access tokens > Tokens (classic), centang `repo`). Saat menempel token, layar memang tidak menampilkan apa pun.

## 5. Aktifkan Pages
Repository > **Settings > Pages** > Source: **Deploy from a branch** > `main`, folder `/ (root)` > **Save**. Tunggu 1-2 menit, buka `https://USERNAME.github.io/pjok-digital/`.

## 6. Setelah ada perubahan
```
git add .
git commit -m "Perbarui"
git push
```
Jika `Kode` diubah: **Manage deployments > pensil > New version** pada deployment API.

## 7. Masalah umum
| Gejala | Solusi |
|---|---|
| Halaman 404 | `index.html` harus di root repository; cek Settings > Pages |
| Tanpa warna/gaya | Folder `css` dan `js` tidak ikut; ulangi lewat terminal |
| "Server tidak terjangkau" | Cek `js/config.js`, akses **Anyone**, dan URL berakhiran `/exec` |
| Tampilan lama | Ctrl+Shift+R |

## Keamanan
Repository bersifat publik. Jangan memasukkan sandi, data siswa, berkas backup, atau file `.gs` ke folder ini.
