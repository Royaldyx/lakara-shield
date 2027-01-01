# Lakara Shield

Pemblokir iklan, pelacak, dan situs berisiko buat Chrome, Edge, Brave (Manifest V3, Chrome 121 ke atas).

![Tutorial Lakara Shield](docs/demo.gif)

Direkam dari ekstensinya langsung, pakai situs contoh buatan sendiri. Hasil di situs lain tergantung daftar filter. Versi MP4: [docs/demo.mp4](docs/demo.mp4)

## Download

1. Ambil `lakara-shield-1.0.0.zip` dari [Releases](https://github.com/Royaldyx/lakara-shield/releases/latest)
2. Ekstrak ke folder yang nggak bakal dihapus
3. Ikuti langkah **Pasang** di bawah, pilih folder hasil ekstrak

## Pasang

1. Buka `chrome://extensions`, nyalain **Developer mode**
2. Klik **Load unpacked**, pilih folder `extension`
3. Matiin ad blocker lain. Dua blocker sekaligus bikin angka hitungan salah dan rebutan kuota filter Chrome

## Cara pakai

| Mau apa | Caranya |
|---|---|
| Izinkan iklan di satu situs | Klik ikon Shield, klik pintunya. Shortcut: `Alt+Shift+S` |
| Hilangkan satu bagian halaman | Popup > **Hilangkan elemen**, atau klik kanan > **Blokir elemen di halaman ini** |
| Banner cookie, popup, widget chat | Pengaturan > Filter > Gangguan (bawaannya mati) |
| Matikan sementara | Popup > **Jeda semua** |
| Pindah komputer | Pengaturan > **Unduh cadangan** |

## Update filter

Situs iklan ganti trik terus, dan di Manifest V3 filter ikut di dalam ekstensi. Jalanin `update-filter.bat` seminggu sekali (butuh Node.js 22 ke atas), lalu klik reload di `chrome://extensions`.

## Isi folder

- `extension/` hasil jadi, ini yang dipasang. Jangan diedit langsung
- `src/`, `static/`, `tools/` kode sumber. Rakit ulang: `npm install`, lalu `npm run build`

## Lisensi

GPL-3.0. Mesin filter memakai `@adguard/tswebextension` dan `@adguard/dnr-rulesets` (GPL-3.0). Kalau ekstensi ini disebar atau dijual, kode sumbernya wajib ikut dibuka dengan lisensi yang sama. Tidak berafiliasi dengan AdGuard atau uBlock Origin.
