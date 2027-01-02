# Vocantara

**Aplikasi web untuk menghafal kosakata Inggris lewat menulis.**

![Mockup Vocantara di laptop dan tablet](10-mockup-gelap.webp)

## Ringkasan

Vocantara membantu orang Indonesia menghafal kosakata Inggris dengan cara aktif. Kata baru tidak hanya dibaca, tapi ditulis ulang, diuji lewat kuis, lalu dipakai dalam kalimat. Aplikasinya bisa langsung dicoba tanpa login.

## Alur belajar

1. **Dapat kata baru**, dari generate otomatis atau catatan sendiri.
2. **Tulis ulang** sampai 3 kali benar.
3. **Uji ingatan** lewat flashcard dan tes isian.
4. **Rangkai kalimat** dari kata yang sudah dipelajari.

## Fitur utama

### Generate Vocabulary
Lima kata baru sekali klik, lengkap dengan arti dan contoh kalimat. Kata dan contohnya bisa diterjemahkan ke bahasa Indonesia.

![Kartu kosakata](03-kosakata.webp)

### Kata Saya
Pengguna menyimpan katanya sendiri. Artinya terisi otomatis, dan kata tersimpan tanpa perlu menekan tombol.

![Tambah kata](04-tambah-kata.webp)

### Latihan tulis: keyboard atau pen
Tiap kata bisa dilatih dengan mengetik atau menulis tangan di layar. Tulisan tangan dikenali otomatis, jadi cocok untuk tablet dengan stylus.

![Latihan tulis](05-latihan-tulis.webp)

### Kuis
Dimulai dari flashcard, lalu tes isian dua arah (Inggris ke Indonesia dan sebaliknya). Tombol petir memberi contekan, maksimal 7 kali per kuis. Kata yang lulus ditandai "Dikuasai".

![Kuis dengan contekan](06-kuis.webp)

### Merangkai kalimat dan penerjemah
Pengguna membuat kalimat dari kata yang dipelajari, lalu aplikasi memberi skor dan mengecek tata bahasanya. Tersedia juga penerjemah Inggris-Indonesia dua arah.

![Latihan kalimat](07-latihan-kalimat.webp)

### Fitur pendukung
- Progres kata dan level untuk pengguna yang login
- Mode terang dan gelap
- Halaman awal dalam bahasa Indonesia dan Inggris
- Panduan untuk pengguna baru
- Tampilan menyesuaikan layar laptop, tablet, dan HP
- Daftar, login, reset password, dan hapus akun

## Teknologi

| Bagian | Teknologi |
|---|---|
| Antarmuka | React 19, TypeScript, Tailwind CSS 4 |
| Build | Vite 6 |
| State | Zustand |
| Login dan database | Firebase Authentication, Cloud Firestore |
| Serverless | Vercel Functions |
| Data kata | Free Dictionary API, Datamuse, Random Word API |
| Tata bahasa dan terjemahan | LanguageTool, Grammar Genius, OpenL Translate |
| Tulisan tangan | Google Input Tools |

## Hal teknis yang menarik

- **Tetap jalan saat API bermasalah.** Kalau layanan kamus gagal, kata diambil dari bank kosakata cadangan di dalam aplikasi.
- **Hemat baca dan tulis database.** Beberapa perubahan disimpan dalam satu kali kirim, dan progres dibaca dari satu dokumen ringkasan.
- **Mode tamu.** Tanpa login, Kata Saya tersimpan di browser pengguna.

## Tampilan lain

| Terang | Gelap |
|---|---|
| ![Halaman awal terang](02-halaman-awal.webp) | ![Halaman awal gelap](09-halaman-awal-gelap.webp) |

<sub>Kata dan angka progres pada gambar adalah data contoh.</sub>
