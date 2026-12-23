# Catatan rilis SDK

Versi paket PHP (`unipo/siakad-sdk`) dan Node.js (`unipo-siakad-sdk`) selalu sama dan dirilis bersamaan.

Catatan: tag 1.18.0 sampai 1.23.0 sudah dibuat di GitHub, tetapi terbit ke npm gagal sejak 2026-11-18 (workflow Rilis: npm 403 "account has been temporarily suspended"); versi itu tidak diterbitkan ke npm (isinya sudah tercakup di 2.0.0, yang terbit 2026-11-22).

## 3.0.0 (belum dirilis)

- Spesifikasi diperbarui dari SIAKAD: 41 operasi baru, 6 operasi hilang (total 4678). Yang hilang pindah dari Tracer ke SPMI, lihat **Migrasi dari 2.x**.
- **Katalog endpoint** (Node `unipo-siakad-sdk/katalog`, PHP `Unipo\Siakad\Katalog\Katalog`): keterangan semua endpoint (metode, jalur, parameter, scope; di Node juga skema isian dan hasil) dan pemanggil umum lewat kode, mis. `panggilEndpoint(siakad, 'mahasiswa.getByNim', { jalur: { nim } })` atau `$siakad->panggil('mahasiswa.getByNim', ['nim' => $nim])`. Data dipecah per modul dan baru dimuat saat dipakai; ukuran paket utama tidak bertambah. Hasilnya bisa langsung dipakai komponen endpoint di `unipo-ui/katalog` (unipo-ui 1.66 ke atas).
- `auth.tukarMenyamar()` dan `auth.selesaiMenyamar()` (Node dan PHP) untuk dua operasi `/v1/auth/menyamar/*` yang sebelumnya belum punya metode.
- Perbaikan `proxySiakadNode` (Express, NestJS): header permintaan (cookie, authorization) kini sampai ke fungsi `siakad: (req) => ...`, sehingga token pengguna bisa diambil dari sesi. Sebelumnya fungsi itu tidak pernah melihat cookie. Header tersebut tetap tidak dikirim ke API SIAKAD.
- PHP: mendukung Guzzle 8 dan PSR-7 3 (bawaan Laravel 13) di samping Guzzle 7. Sebelumnya `composer require unipo/siakad-sdk` gagal di proyek Laravel 13 baru.
- Uji baru memanggil setiap metode SDK dan membandingkannya dengan OpenAPI: semua 4678 operasi tercakup di Node dan PHP.

### Migrasi dari 2.x

Aturan IKU 1 (serapan lulusan) kini milik SPMI. Enam metode tulis di modul `tracer` dihapus karena endpoint-nya sudah tidak ada di SIAKAD:

| 2.x (`tracer`) | 3.0 (`spmi`) |
|---|---|
| `postAturanIku1Versi` | `postAturanIku1Versi` |
| `putAturanIku1VersiById` | `putAturanIku1VersiById` |
| `postAturanIku1VersiByIdSalin` | `postAturanIku1VersiByIdSalin` |
| `postAturanIku1VersiByIdTerbitkan` | `postAturanIku1VersiByIdTerbitkan` |
| `postAturanIku1VersiByIdArsipkan` | `postAturanIku1VersiByIdArsipkan` |
| `postAturanIku1VersiByIdHapus` | `postAturanIku1VersiByIdHapus` |

Selain itu tidak ada yang berubah. Naikkan rentang versi: npm `^3.0.0`, Composer `^3.0`.

## 2.2.0 (2026-11-22)

- Node: `proxySiakad`/`proxySiakadNode` (proxy server untuk komponen unipo-ui/siakad di browser: izin jalur & metode, GET saja secara bawaan, /v1/auth ditolak, mode data tiruan) dan opsi `getAccessToken` (token per permintaan; null = tanpa Authorization). PHP: `Unipo\Siakad\Proxy\ProxySiakad` untuk Laravel/PHP. README: contoh Next.js memakai `kode_prodi`/`nama_prodi` (sebelumnya `p.kode`/`p.nama` yang tidak ada di tipe Prodi).

## 2.1.0 (2026-11-22)

- Spesifikasi diperbarui dari SIAKAD: 27 operasi baru, 0 operasi hilang (total 4643).

## 2.0.0 (2026-11-22)

Versi mayor karena ada metode yang dihapus mengikuti API SIAKAD. Lihat **Migrasi dari 1.x** di bawah.

- Spesifikasi diperbarui dari SIAKAD main 92a7efa5 (+ skema PmbTugasPanitia dari fix/katalog): 206 operasi baru, 1 operasi hilang (DELETE /v1/pimpinan/arahan/{id}, diganti POST /v1/pimpinan/arahan/{id}/batalkan; tidak dipakai aplikasi mana pun). Total 4616. Generator: $ref ke skema yang tidak ada dipetakan ke JsonObject (dengan peringatan) agar typecheck tidak gagal.
- Tipe yang berubah: `SpmiDokumen.status` dan `SpmiDokumenInput.status` menerima `dikembalikan`; `RbacSalinanDev.status` menerima `dilewati` (plus isian baru `jenis`, `pemicu`); `PmbDaftarUlang.nim` kini opsional (kosong = NIM dihitung server dari aturan NIM).

### Migrasi dari 1.x

1. **Metode dihapus: `deleteArahanById`** (Node `siakad.pimpinan.deleteArahanById(id)`, PHP `$siakad->pimpinan()->deleteArahanById($id)`). SIAKAD tidak lagi menghapus arahan pimpinan; arahan dibatalkan dengan alasan agar jejaknya tetap ada. Ganti dengan `siakad.pimpinan.postArahanByIdBatalkan(id, { alasan })` (PHP `$siakad->pimpinan()->postArahanByIdBatalkan($id, ['alasan' => ...])`). Per 2026-11-22 tidak ada aplikasi UNIPO (origin/main) yang memanggil metode ini.
2. **Nilai status baru** (lihat di atas): `switch` TypeScript yang memeriksa semua kemungkinan (`never`) pada `SpmiDokumen.status` atau `RbacSalinanDev.status` perlu cabang `dikembalikan`/`dilewati`; tampilan status sebaiknya punya label untuk nilai itu.
3. **`PmbDaftarUlang.nim` opsional**: kode yang membaca `nim` dari tipe ini harus menangani `undefined`.
4. Selain itu tidak ada yang berubah: konstruktor, autentikasi/token, `ApiResult`, galat, dan nama metode lain tetap sama.
5. Naikkan rentang versi: npm `"unipo-siakad-sdk": "^2.0.0"` (`npm install unipo-siakad-sdk@^2.0.0`), Composer `"unipo/siakad-sdk": "^2.0"`. Workflow *Perbarui library UNIPO* di aplikasi tidak memasang versi mayor baru secara otomatis (hanya dilaporkan), jadi rentang versi di `package.json`/`package-lock.json` aplikasi dinaikkan manual setelah 2.0.0 terbit di npm. `unipo-ui` menerima SDK `^1.0.0 || ^2.0.0` sebagai peer dependency.

## 1.23.0 (tag 2026-11-19; tidak diterbitkan ke npm)

- Spesifikasi diperbarui dari SIAKAD: 316 operasi baru, 0 operasi hilang (total 4411).

## 1.22.0 (tag 2026-11-18; tidak diterbitkan ke npm)

- Spesifikasi diperbarui dari SIAKAD: 214 operasi baru, 0 operasi hilang (total 4095).

## 1.21.0 (tag 2026-11-18; tidak diterbitkan ke npm)

- Spesifikasi diperbarui dari SIAKAD: 96 operasi baru, 0 operasi hilang (total 3881).

## 1.20.0 (tag 2026-11-18; tidak diterbitkan ke npm)

- Registri SK tunggal (/v1/sk, SIAKAD docs/SK.md): klien bertipe registriSK(siakad) di Node (cari, periksa nomor ganda, detail, catat/ajukan pencatatan, catatAtauPakai, ubah, verifikasi, cabut, gabung, penerbit, penandatangan, urlBerkas sementara, dariSurat) dan siakad.sk.* / $siakad->sk() (13 operasi; tipe SkRegistri, SkDetail, SkCatat, SkPeriksa, SkPenerbit, SkPenandatangan). Modul lain merujuk SK lewat sk_id.
- Penandatangan SK tanpa ketergantungan melingkar: `registriSK().bawaan()` (penerbit/perihal/penandatangan bawaan menurut jenis SK dan jabatan yang diangkat), `jabatanPenandatangan()`; tipe `PenandatanganSK` (`tautan`: pejabat, jabatan, teks), `JabatanPenandatanganSK`, `BawaanSK`; `SkCatat` menerima `penandatangan_jabatan_id`/`penandatangan_unit_id` atau teks jabatan + nama.
- Profil Yayasan dan kewenangan penerbitan SK: `registriSK().yayasan()`, `simpanYayasan()`, `kewenangan()`, `simpanKewenangan()` (tipe `ProfilYayasan`, `PengurusYayasan`, `KewenanganSK`); `aturan.list({ tanpa_sk: 1 })` untuk aturan bawaan aktif tanpa SK.
- Spesifikasi diperbarui dari SIAKAD gabungan dev (branch claude/project-thread-asy9g9-dev + -sk-tunggal): 112 operasi baru, 0 hilang (total 3785). Selain /v1/sk: periode dan tahapan kalender (/v1/kalender/periode*, /v1/kalender/status, /v1/kalender/batas*), organisasi & pejabat Pustikom (/v1/induk/organisasi*), dan tambahan akademik/fakultas dari branch yang belum di-merge; rilis setelah branch-branch itu masuk main.

## 1.19.0 (tag 2026-11-18; tidak diterbitkan ke npm)

- Log terpadu semua proses untuk Pustikom: `logSistem(siakad)` bertipe (`daftar` dengan paginasi kursor, `semua`, `detail`, `sumber`, `ringkasan`, `eksporCsv`) dan tipe `BarisLog`, `DetailLog`, `SumberLog`, `RingkasanLog`, `SaringanLog`. Endpoint mentah juga tersedia di `siakad.sistem.*` (GET /v1/sistem/log, /sumber, /ringkasan, /ekspor, /{sumber}/{id}); hak izin `pustikom.log`.
- Tugas terjadwal (penjadwal SIAKAD): `siakad.sistem.*` untuk /v1/sistem/jadwal (status penjadwal, daftar tugas, ubah, jalankan, hentikan, riwayat jalan); 9 operasi baru.
- Spesifikasi diperbarui dari SIAKAD: 14 operasi baru dibanding 1.18.0 (semuanya /v1/sistem/log dan /v1/sistem/jadwal), 0 operasi hilang (total 3673).

## 1.18.0 (tag 2026-11-17; tidak diterbitkan ke npm)

- Spesifikasi diperbarui dari SIAKAD: 54 operasi baru, 0 operasi hilang (total 3659). Di antaranya pengumuman lintas aplikasi (/v1/notif/pita: tayang, tutup, kelola, hak, tautan konten portal, perkiraan penerima), pemicu notifikasi per peran/unit (/v1/notif/pemicu), obrolan (foto grup, bersihkan, hapus obrolan, hapus untuk saya, pindah ke enkripsi server), daftar pegawai ringkas untuk gaji/honor (/v1/gaji/pegawai), pengaturan dan statistik honor (/v1/sdm/honor), tunjangan jabatan (/v1/sdm/master/jabatan/{id}/tunjangan); scope honor kini gaji:*.

## 1.17.0 (2026-11-17)

- Spesifikasi diperbarui dari SIAKAD: 57 operasi baru, 0 operasi hilang (total 3605).

## 1.16.0 (2026-11-17)

- Spesifikasi diperbarui dari SIAKAD: 1 operasi baru, 0 operasi hilang (total 3548).

## 1.15.0 (2026-11-17)

- Spesifikasi diperbarui dari SIAKAD: 21 operasi baru, 0 operasi hilang (total 3547).

## 1.14.0 (2026-11-16)

- Presensi kerja berbasis lokasi (/v1/sdm/presensi, 17 operasi baru): layar hari-ini untuk web/mobile, catat dengan bukti lokasi (akurasi, lokasi palsu, perangkat, swafoto, kunci idempoten), percobaan + tinjauan, peta kehadiran, area presensi (radius/poligon/jaringan), jadwal kerja dan shift, penugasan, perangkat, dan koreksi. Pembantu Node: `cocokkanArea`, `jarakMeter`, `catatPresensiKerja`, `KODE_GALAT_PRESENSI`, tipe `PresensiHariIni`.
- Spesifikasi disamakan dengan `main` SIAKAD: modul `panitia` dan tambahan lain dari main ikut masuk.

## 1.13.0 (2026-11-16)

- Modul baru `akun` (/v1/akun, 13 operasi): kelola akun pengguna SIAKAD dari Pustikom, SDM, dan BAAK. Daftar dan ringkasan akun, orang yang belum punya akun (dosen, tendik, mahasiswa, pendaftar), buat akun satu per satu atau massal (password bawaan lama, acak, atau manual), buat akun dari pegawai SDM (`postPegawaiById`), ubah level/email, aktifkan/nonaktifkan, reset password, dan log kelola akun.
- Spesifikasi disamakan dengan `main` SIAKAD: modul `pimpinan` (dasbor pimpinan), tambahan `kurikulumObe`, dan pilihan lingkungan di `rbac` (masuk sebagai pengguna) ikut masuk.

## 1.12.1 (2026-11-16)

- Galat pemeliharaan (503 pemeliharaan) tanpa coba ulang (#16)

## 1.12.0 (2026-11-16)

- Modul baru `biaya` (/v1/biaya, 27 operasi): aturan biaya (UKT, gedung, ujian, formulir PMB) dengan komponen pembagian (yayasan, rektor, fakultas, prodi, unit, pegawai; persen/nominal/sisa), alur ajukan/setujui/tolak/kembalikan/nonaktifkan/revisi, lampiran SK dari storage, riwayat versi, periksa klop, simulasi, rekap pembagian per penerima, rincian, ringkasan, dan pencairan.

## 1.11.0 (2026-11-16)

- Spesifikasi diperbarui dari SIAKAD: 5 operasi baru, 0 operasi hilang (total 3248).

## 1.10.0 (2026-11-16)

- Cek jadwal bentrok dan jadwal otomatis: akademik/fakultas getJadwalBentrok, postJadwalCek, postJadwalOtomatis, postJadwalOtomatisSimpan (+ tipe JadwalTemuan, JadwalUsulan, ...); ikut endpoint SIAKAD terbaru (kasir, obrolan, pddikti, rbac).

## 1.9.0 (2026-11-16)

- Berkas: ruang unit, periode, salin, berbagi, enkripsi (#13)

## 1.8.0 (2026-11-16)

- Spesifikasi diperbarui dari SIAKAD: 187 operasi baru, 0 operasi hilang (total 3176).

## 1.6.0 (2026-11-15)

- Modul baru `presensi` (/v1/presensi, 31 operasi): presensi QR kuliah (disahkan ke presensi SIAKAD dan kelas LMS), kegiatan, dan titik kerja dosen/tendik (ke presensi SDM). Sesi (buat, buka, tutup, sahkan, batal, kode cadangan), QR berganti (`getSesiByIdQr`, `getTitikByIdQr`, `getKartu`), pindai (`postPindai`, `postSesiByIdPindaiKartu`), peserta dan koreksi status, tanda curiga, jejak pindaian, izin/sakit dengan surat, titik kerja. Butuh SIAKAD yang sudah memuat modul Presensi.
- Operasi baru `fakultas.getByKodeAksesCalon` (calon penerima peran dasbor fakultas).
- Spesifikasi diperbarui dari SIAKAD terbaru: 61 modul, 2.982 operasi. Tidak ada operasi yang dihapus.

## 1.7.0 (2026-11-16)

- Modul baru `qr` (/v1/qr, 9 operasi): generator kode QR modern (warna, gradasi, bentuk modul dan mata, logo, bingkai teks), gaya tersimpan per bagian, PNG bisa disimpan ke berkas terpusat. Butuh SIAKAD yang sudah memuat modul Qr.
- Modul baru `dokumen` (/v1/dokumen, 21 operasi): templat dokumen per bagian (kertas, kop surat, tanda tangan, QR), penerbitan PDF KRS/KHS/transkrip/kwitansi/surat keluar/dokumen bebas, arsip terbit, dan verifikasi publik (kode dan pencocokan file PDF).
- Pembantu: `qrSvg()`, `qrPng()`, `cocokkanPdf()`, `kodeDariQr()`, `formatKode()` (Node.js); `Unipo\Siakad\Dokumen\KodeVerifikasi::dariQr()` dan `::format()` (PHP).
- Spesifikasi diperbarui dari SIAKAD terbaru: 60 modul, 2.950 operasi (termasuk modul `tema`). Tidak ada operasi yang dihapus.
- Spesifikasi diperbarui dari SIAKAD: 2 operasi baru, 0 operasi hilang (total 2989).

## 1.4.0 (2026-11-15)

- Modul baru `aturan` (/v1/aturan, 22 operasi): aturan akademik/keuangan dinamis (katalog titik dan indikator, CRUD, aktifkan dengan SK, pengecualian, pengatur, periksa/uji). Butuh SIAKAD yang sudah memuat modul Aturan.
- Galat baru `AturanDilanggarError` (Node.js) dan `AturanDilanggarException` (PHP) untuk 409 `aturan_dilanggar`: turunan galat 409 yang sudah ada, dengan `titik`, `pelanggaran` (pesan per aturan), dan `batas`.
- Spesifikasi diperbarui dari SIAKAD terbaru: 57 modul, 2.914 operasi (operasi baru juga di `berkas` folder/pindah/pulihkan, `infra`, dan lainnya). Tidak ada operasi yang dihapus.

## 1.3.1 (2026-11-15)

- Pembantu microservices: verifikasiGerbang, konsumsiAntrean, muatRahasia, terbitkanEvent (#7)

## 1.3.0

- Modul baru `peristiwa` (/v1/peristiwa, 7 operasi): katalog event domain lintas modul, peta alur bisnis, outbox dan kirim ulang (admin). Butuh SIAKAD yang sudah memuat modul Peristiwa.
- Penerima webhook: `verifikasiWebhook({ body, tandaTangan, rahasia })` dan `tandaTanganWebhook()` (Node.js), `Unipo\Siakad\Webhook\Webhook::verifikasi()` (PHP). Memeriksa `X-Siakad-Signature` (HMAC-SHA256, toleransi 5 menit) dan mengembalikan isi pesan; tipe `PesanWebhook`, `AmplopPeristiwa`, `MetaPeristiwa`.
- Spesifikasi diperbarui dari SIAKAD terbaru: 54 modul, 2.805 operasi (termasuk parameter `berkas_id` di endpoint unggah modul).

## 1.2.0 (2026-11-15)

- Modul baru `berkas` (/v1/berkas, 14 operasi): unggah dan unduh berkas terpusat untuk semua aplikasi, disimpan di penyimpanan yang aktif di menu Integrasi (S3, R2, MinIO, Google Drive) atau disk server. Butuh SIAKAD yang sudah memuat modul Berkas.
- Pembantu unggah otomatis: `unggahBerkas(siakad, file, { kategori, onProgress })` (Node.js) dan `$siakad->unggahBerkas($path, [...])` (PHP). File kecil dikirim sekali; file di atas batas unggah server dikirim bertahap per potongan (paralel di Node.js, diulang bila gagal, bisa dilanjutkan dengan `lanjutkan`). Hasilnya `id` yang dipakai sebagai `berkas_id` di endpoint unggah modul. Juga `urlBerkas()` dan `infoBerkas()` (Node.js).

## 1.1.0 (2026-11-15)

- Spesifikasi diperbarui dari SIAKAD terbaru: 52 modul, 2.787 operasi (sebelumnya 40 modul, 2.014). Modul baru antara lain
  `akademik`, `keuangan`, `kelulusan`, `edom`, `admisi`, `crm`, `rpl`, `pddikti`, `perpustakaan`, `iku`, `master`, `kelengkapan`, serta
  metode baru di `integrasi` (e-Sign BSrE, AI), `sdm` (PAK, honor), `lppm` (kolaborasi, publikasi), `karier` (mitra), dan `cbt`
  (kirim nilai ke SIAKAD). Tidak ada metode yang dihapus.
- Workflow `perbarui-spec.yml`: setiap hari mengambil OpenAPI SIAKAD dan membuka PR bila ada endpoint baru, sekaligus
  menaikkan versi dan menulis CHANGELOG.
- Rilis otomatis setiap merge PR ke `main`: versi naik sendiri (label `rilis:*` atau ditebak dari OpenAPI), lalu tag,
  npm, dan GitHub Release; Packagist dari tag.
  Tombol Actions > Rilis untuk menaikkan versi lalu merilis. Skrip `generator/versi.mjs` untuk menaikkan versi.
- `pmb.getInfoPerguruanTinggi({ q })` / `$siakad->pmb()->getInfoPerguruanTinggi(['q' => ...])`: cari perguruan tinggi asal
  dari referensi SIAKAD (`GET /v1/pmb/info/perguruan-tinggi`, publik). Butuh SIAKAD yang sudah memuat endpoint ini.

## 1.0.0 (2026-11-14)

- Rilis pertama: 40 modul, 2.008 endpoint dari spesifikasi OpenAPI SIAKAD.
- Token OAuth 2.0 otomatis (client_credentials), login pengguna (password), tukar token SSO, refresh otomatis,
  revoke, lupa/reset password.
- Galat bertipe, percobaan ulang 429/502/503/504, iterasi halaman, unggah multipart, unduh file.
- Opsi `methodOverride` untuk hosting yang menolak PUT/PATCH/DELETE, `environment` untuk database development.
- PHP: PSR-18 (Guzzle bawaan), cache token file/PSR-16, service provider + facade Laravel.
- Node.js: TypeScript, ESM + CommonJS, tanpa dependensi, TokenStore untuk Redis/KV.
