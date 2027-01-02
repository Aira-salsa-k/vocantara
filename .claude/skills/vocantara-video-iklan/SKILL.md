---
name: vocantara-video-iklan
description: Membuat atau mengubah video iklan/promo Vocantara dari komponen React asli aplikasi (AddWordForm, CustomWordCard, WordQuiz, VocabularyCard), lalu merekamnya jadi MP4 landscape 1920x1080. Pakai saat diminta video iklan, promo, demo, teaser, atau render ulang video Vocantara.
---

# Video iklan Vocantara

Isi video (naskah, adegan, waktu) ada di `docs/video-iklan/PRD.md`. Baca itu dulu. Skill ini menjelaskan cara membuatnya.

## Cara kerja

1. Buat halaman panggung di `video/` yang menampilkan komponen asli dan dijalankan oleh skrip (kursor buatan, ketikan buatan).
2. `scripts/record.mjs` membuka halaman itu dengan jam palsu, memajukannya 1/30 detik per frame, dan menyusunnya jadi MP4.

**Jangan pakai Remotion untuk komponen ini.** Remotion merender tiap frame secara terpisah, sedangkan komponen Vocantara memakai `setTimeout`, state, dan transisi CSS, sehingga hasilnya berkedip.

## Aturan

- Impor komponen dari `src/`. Jangan menyalin atau menggambar ulang.
- Jangan mengubah file di `src/`. Semua kode video ada di `video/`. Kalau perubahan di `src/` benar-benar perlu, tanya dulu.
- Tidak ada jaringan: jangan login, jangan memanggil Firebase, terjemahan, atau generate. Pakai data contoh.
- Gerakan hanya lewat `setTimeout`, `requestAnimationFrame`, transisi/animasi CSS, atau Web Animations API. Jangan pakai `<video>`, GIF, Lottie, atau canvas: jam palsu tidak mengendalikannya.
- Ikuti gaya di PRD. Font Onest dan warna datang dari `src/index.css`.

## Struktur

```
video/
  index.html      memuat main.tsx
  main.tsx        impor ../src/index.css, render <Stage />
  Stage.tsx       urutan adegan, menyetel window.__videoDone = true di akhir
  actor.ts        sleep, moveTo, click, type
  scenes/         satu file per adegan
  out/            hasil render (jangan di-commit)
```

`vite build` hanya memakai `index.html` di root, jadi `video/` tidak ikut ke aplikasi.

Rancang panggung pada **1280x720 px**. Perekam memakai skala 1.5, jadi hasilnya 1920x1080 dan tetap tajam.

## Menggerakkan komponen asli

Contoh yang sudah jalan: `src/components/mywords/GuideDemo.tsx` dan `src/components/landing/HeroPractice.tsx`. Tiru cara mengetik dan mengkliknya, terutama menyetel `value` lewat prototype supaya `onChange` React terpicu.

| Komponen | Props untuk video | Target `data-guide` |
|---|---|---|
| `mywords/AddWordForm` | `demoTranslation="tangguh"`, `isDuplicate={() => false}`, `onAdd` async | `word`, `meaning`, `save` |
| `mywords/CustomWordCard` | `demo`, `item`, `onWriteCorrect` menaikkan `item.writeCount`, `onDelete` kosong | `write` |
| `mywords/WordQuiz` | `words` (referensi tetap), `onFinish`, `onClose` kosong | `flip`, `remember`, `answer`, `check` |
| `home/VocabularyCard` | `item`, `filterInfo={null}`, `translating={{}}`, `translations={{}}`, `practiceInput=""`, handler kosong | tidak ada |
| `home/HomeProgressBar` | `progressWords`, `progressLevel`, `progressPercent`, `levelThresholds` | tidak ada |
| `landing/WordFan` | `className` | tidak ada |

Waktu bawaan yang harus dihitung dalam durasi adegan:

- `AddWordForm`: terjemahan mulai 700 ms setelah ketikan terakhir dan muncul 600 ms kemudian. Simpan otomatis 2000 ms setelah itu. Total 3,3 detik.
- `CustomWordCard`: kata benar dikirim sendiri tanpa Enter dan tetap tampil 700 ms. Kata salah perlu `input.form.requestSubmit()`.
- `WordQuiz`: kartu berbalik 500 ms. Setiap kata punya 2 soal dengan urutan acak. Baca arah soal dari `[data-guide-direction]`: `toWord` dijawab kata Inggris, `toMeaning` dijawab arti. Tombol contekan adalah `button[aria-label^="Lihat contekan"]`.

Jebakan:

- `WordQuiz` memakai `position: fixed` dan latar gelap. Bungkus dengan elemen ber-`transform`, lalu matikan latarnya: `[&>.fixed]:bg-transparent [&>.fixed]:backdrop-blur-none`.
- Kolom isian bisa mengambil fokus. Set `inert = true` pada panggung.
- Untuk memperbesar komponen, pakai `transform: scale()` pada pembungkusnya. Hitung posisi kursor dari `getBoundingClientRect()`.
- Lepas `data-guide-focus` saat umpan balik tampil, supaya garis merah/hijau asli kartu terlihat.
- `StrictMode` menjalankan efek dua kali. Jangan pakai di `video/main.tsx`.

## Merekam

Butuh Google Chrome. Pasang alatnya tanpa mengubah `package.json`:

```bash
npm i --no-save puppeteer-core ffmpeg-static
npx vite --port 5199 --strictPort            # terminal lain / latar belakang
node .claude/skills/vocantara-video-iklan/scripts/record.mjs \
  --url http://localhost:5199/video/index.html --out video/out/vocantara-iklan.mp4 --frames video/out/frames
```

- Kecepatannya sekitar 5-6 frame per detik, jadi video 36 detik butuh kira-kira 3 menit. Jalankan di latar belakang.
- Saat menyusun adegan, dukung `?scene=2` di panggung, dan rekam satu adegan saja dengan `--seconds 8`.
- Tanpa `--seconds`, rekaman berhenti saat `window.__videoDone` bernilai `true` (paling lama 60 detik).

Menambahkan suara, kalau `video/audio/vo.mp3` sudah ada:

```bash
FF=$(node -p "require('ffmpeg-static')")
"$FF" -y -i video/out/vocantara-iklan.mp4 -i video/audio/vo.mp3 \
  -c:v copy -c:a aac -b:a 192k -af apad -shortest video/out/vocantara-iklan-suara.mp4
```

## Cek sebelum selesai

1. Lihat gambar per detik di `video/out/frames`: tidak ada teks terpotong, komponen kosong, atau kursor meleset.
2. Durasi dan ukuran sesuai PRD.
3. `git status`: hanya `video/` yang berubah.
4. Laporkan lokasi file dan apa yang belum dicek. Commit hanya kalau diminta.
