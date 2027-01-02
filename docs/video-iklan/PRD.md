# PRD: Video iklan Vocantara (landscape, 52 detik)

> **Prompt:** Buat video iklan Vocantara sesuai PRD ini, di repo Vocantara. Ikuti skill `vocantara-video-iklan` (`.claude/skills/vocantara-video-iklan/SKILL.md`) untuk cara membuat dan merekamnya. Pakai komponen React asli dari `src/`, jangan digambar ulang. Kerjakan dan rekam per adegan, periksa gambarnya, lalu rekam versi lengkap. Jangan ubah `src/` dan jangan commit tanpa diminta.

## 1. Tujuan

Orang yang belajar bahasa Inggris paham dalam 52 detik bahwa kata yang tidak mereka mengerti bisa dicatat di Vocantara, lalu dilatih sampai ingat. Setelah itu mereka mencoba aplikasinya.

- **Penonton:** pelajar dan pekerja Indonesia yang membaca buku atau artikel bahasa Inggris.
- **Pesan utama:** jangan cuma dibaca, tulis ulang sampai ingat.
- **Ajakan:** coba di vocantara-dev.vercel.app, tanpa login.

## 2. Hasil akhir

| | |
|---|---|
| Ukuran | 1920x1080 (16:9, landscape), 30 fps, MP4 H.264 |
| Durasi | 52 detik |
| Bahasa | Indonesia, santai |
| File | `video/out/vocantara-iklan-suara.mp4` (dengan efek suara) dan `vocantara-iklan.mp4` (tanpa suara). Dibuat dengan `node video/render.mjs` |

Video harus tetap jelas tanpa suara, jadi setiap adegan punya teks di layar.

## 3. Cerita

Satu kata dipakai dari awal sampai akhir: **resilient** = **tangguh**. Penonton melihat kata itu ditemukan di buku, dicatat, ditulis ulang, lalu diuji.

| # | Detik | Adegan | Teks di layar | Suara (VO, belum direkam) |
|---|---|---|---|---|
| 1 | 0-5 | Membaca buku | Ketemu kata yang nggak kamu ngerti? | "Lagi baca buku bahasa Inggris, terus ketemu kata yang nggak kamu ngerti?" |
| 2 | 5-10 | Buka Vocantara | Catat di Vocantara, lalu Buka menu Kata Saya | "Buka Vocantara, lalu masuk ke Kata Saya." |
| 3 | 10-17 | Mencatat kata | Catat. Artinya terisi otomatis. | "Catat katanya. Artinya terisi otomatis, dan langsung masuk ke latihan." |
| 4 | 17-25 | Latihan tulis di laptop | Tulis ulang sampai 3 kali benar | "Lalu tulis ulang sampai tiga kali benar. Salah? Coba lagi, sampai nempel di kepala." |
| 5 | 25-31 | Menulis pakai pen di iPad | Pakai iPad? Tulis pakai pen | "Pakai iPad? Tulis langsung pakai pen, serasa nulis di buku." |
| 6 | 31-35 | Quiz | Uji ingatanmu lewat quiz | "Terus uji lewat quiz. Masih ingat artinya?" |
| 7 | 35-41 | Klik petir untuk bantuan | Lupa? Klik petir, lihat contekan | "Lupa? Klik petirnya, contekan langsung muncul." |
| 8 | 41-45 | Kata baru | Butuh kata baru? Sekali klik, dapat 5 | "Mau kata baru? Sekali klik, dapat lima." |
| 9 | 45-52 | Penutup | Hafal kosakata Inggris lewat menulis | "Vocantara. Hafal kosakata Inggris lewat menulis. Coba sekarang, tanpa login!" |

## 4. Detail adegan

Kode tiap adegan ada di `video/scenes/`. Adegan 2-3 dan 6-7 masing-masing satu berkas karena layarnya menyambung.

1. **Membaca buku** (`Buku.tsx`): buku 3D bersampul indigo masuk dari bawah, membuka, lalu kamera mendekat ke *"She stayed resilient through every storm."* Kursor berhenti di "resilient", kata disorot kuning, muncul "?".
2. **Buka Vocantara** (`Catat.tsx`): ikon aplikasi diklik dan membesar jadi jendela Mac. Di halaman utama, klik "Kata Saya".
3. **Mencatat kata** (`Catat.tsx`): ketik "resilient", "tangguh" terisi sendiri, tersimpan otomatis, halaman bergulir ke kartu latihannya.
4. **Latihan tulis** (`LatihanTulis.tsx`): salah ketik "resiliant", tahan 1 detik, lalu benar 3 kali sampai bar hijau.
5. **Pen di iPad** (`Ipad.tsx`): pen menulis "resilient" dengan huruf lepas, tulisan dibaca, "Benar".
6. **Quiz** (`Quiz.tsx`): kartu dibalik, klik "Sudah ingat".
7. **Klik petir** (`Quiz.tsx`): klik ikon petir, contekan muncul, ketik jawabannya, "Benar".
8. **Kata baru** (`KataBaru.tsx`): lima `VocabularyCard` muncul bergantian dengan jeda 120 ms.
9. **Penutup** (`Penutup.tsx`): halaman awal yang asli, lalu judul, alamat, dan tablet. Diam 2 detik di akhir.

## 5. Gaya visual

- **Perangkat:** tampilan laptop di jendela Mac, tampilan iPad di bingkai tablet, keduanya dengan bayangan.
- **Tata letak:** adegan 2-7 dibagi dua. Teks besar di kiri (gray-50), komponen di kanan (gray-100), dengan garis tipis abu-abu di antaranya, sama seperti landing page.
- **Warna:** indigo gelap (`#312e81`) utama, diatur di `video/setup.ts` tanpa mengubah aplikasi, kuning untuk sorotan, lime untuk "benar", merah untuk "salah". Mode terang.
- **Teks:** font Onest, `font-medium tracking-tight`, 52-64 px di panggung 1280x720. Paling banyak 2 baris.
- **Komponen:** diperbesar 1.3-1.5 kali supaya terbaca di layar HP.
- **Kursor:** `MousePointer2` dari lucide dan riak `.guide-click`, seperti di `GuideDemo.tsx`.
- **Transisi:** geser atau pudar halus 300-400 ms. Tanpa kilau, putaran, atau zoom berlebihan.
- **Rasa:** bersih dan tidak ramai, tapi tidak flat. Satu fokus per adegan.

## 6. Batasan

- Hanya tampilkan fitur yang benar-benar ada. Jangan menulis "gratis", jumlah pengguna, testimoni, atau janji seperti "pasti hafal".
- Jangan menampilkan email, akun, atau data pengguna.
- Musik dan suara harus milik sendiri atau berlisensi untuk pemakaian komersial. Efek suara yang dipakai semuanya CC0, sumbernya di `video/sound/LISENSI.md`.

## 7. Selesai kalau

- [ ] Durasi 52 detik, 1920x1080, 30 fps.
- [ ] Semua layar aplikasi berasal dari komponen `src/`.
- [ ] Kata "resilient" menyambung dari adegan 1 sampai 7.
- [ ] Salah ketik, 3/3, dan contekan terlihat jelas.
- [ ] Setiap teks tampil minimal 2 detik dan tidak terpotong.
- [ ] Cerita bisa dipahami tanpa suara.
- [ ] File di `src/` tidak berubah.
