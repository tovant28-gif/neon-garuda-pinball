# Neon Garuda Pinball

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/tovant28-gif/neon-garuda-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/tovant28-gif/neon-garuda-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

Game pinball 3D bertema Garuda bercahaya neon, dibuat untuk bounty
[make.fun "Make the best pinball game"](https://make.fun/bounty/best-pinball-game-20261208-1600).
Mejanya digambar penuh dalam 3D (Three.js): langit malam berbintang, siluet
Garuda emas di tengah meja, dan cahaya neon merah muda, emas, dan cyan di
setiap sudut. Tidak ada yang dimuat dari internet — semua file ada di repo ini
dan gamenya jalan luring di desktop Chrome.

## Meja

- **Dua flipper emas** di bawah, dengan pantulan yang benar-benar melempar
  bola, bukan sekadar memantul.
- **Tiga bumper** di atas meja, masing-masing dengan bola cahaya yang menyala
  saat dipukul.
- **Dua ramp sayap** — sayap kiri merah muda-emas dan sayap kanan cyan-emas —
  yang dilalui bola seperti menaiki busur.
- **Bank target UDA, JAYA, dan GAR**: tiga rollover di atas, empat drop target
  di kiri, tiga standup di kanan. Menyelesaikan satu bank saja sudah
  menyalakan sarang; menyelesaikan ketiganya memberi bonus GARUDA JAYA 3.000.
  Progres bank yang belum selesai tidak hilang saat bola habis — hanya bank
  yang sudah selesai yang dihitung ulang.
- **Sarang di tengah meja**: tempat bola dikunci dan tempat misteri dibagikan.
- **Spinner** di jalur kanan, **slingshot** di atas flipper, dan satu
  **outlane** di kanan — kiri sengaja dibuat aman.
- **Plunger** dengan meteran kekuatan, **ball save** 10 detik setelah
  serve, dan **skill shot** kalau bola meluncur melewati rollover atas.

## Lima sistem bonus

1. **Huruf BONUS** — setiap kali bola menaiki ramp, satu huruf menyala:
   B-O-N-U-S. Lima huruf lengkap memberi satu bola ekstra.
2. **Sarang Misteri** — bola yang masuk sarang saat sarang belum menyala
   mendapat hadiah acak: 5.000 poin, huruf BONUS gratis, ball save 10 detik,
   pengali 2x selama 10 detik, atau bumper emas 15 detik.
3. **Super Jackpot 50.000** — kunci dua bola di sarang untuk memulai
   multiball (tiga bola langsung main: dua yang terkunci plus satu bola
   baru). Selama multiball, setiap ramp memberi jackpot 10.000, dan ramp
   keempat dalam satu multiball membayar Super Jackpot 50.000 sekaligus.
4. **Sayap Emas x3** — naiki kedua ramp sayap dalam 10 detik dan semua poin
   berlipat tiga selama 30 detik.
5. **Bonus akhir bola** — saat bola habis, huruf BONUS yang belum menyala,
   bank yang selesai, dan bola bumper yang menyala dihitung jadi bonus
   penutup sebelum bola berikutnya diserve.

Pengali tidak pernah menumpuk: yang dipakai selalu pengali terbesar yang
sedang aktif.

## Cara main

| Tombol | Fungsi |
| --- | --- |
| Z / A / panah kiri, atau ketuk kiri layar | Flipper kiri |
| / / X / panah kanan, atau ketuk kanan layar | Flipper kanan |
| Spasi / panah bawah (tahan lalu lepas) | Plunger — makin lama ditahan, makin kuat |
| Q / E | Nudge kiri / kanan (tiga kali dalam 2,5 detik = tilt) |
| Enter | Mulai / mulai lagi |
| P / Esc | Jeda |
| M | Bisukan suara |

Musik dan efek suara dibuat langsung dengan WebAudio — tidak ada file suara.

## Menjalankan

Butuh Node 22 dan Chrome desktop. Tidak ada build step:

```sh
node serve.ts
```

Lalu buka <http://localhost:8080> di Chrome. Atau sajikan folder `game/`
dengan server statis apa pun dan buka `index.html`.

## Tes

Fisika dan aturannya diuji tanpa browser, dengan Node:

```sh
node test-world.mjs
```

91 pemeriksaan: serve dan launch, flipper, bumper, rollover, ketiga bank,
kunci dan multiball, ramp, ball save, kelima sistem bonus, dan empat adegan
screenshot — termasuk satu game autopilot 180 detik yang selesai tanpa crash
dan mencetak skor.

## Struktur

- `game/` — game lengkap sebagai file statis: `index.html`, `src/` (fisika
  dan aturan di `world.js`, renderer 3D di `render3d.js`, HUD, input, audio,
  efek, dan adegan screenshot), `vendor/three.min.js`.
- `main.ts` — menyalin `game/` dan `screenshots/` ke folder output dan
  menulis `dossier.json` dengan `buildDossier` dari `vendor/makefun-game.ts`.
- `serve.ts` — server statis kecil untuk main lokal.
- `shots.json` — empat adegan screenshot: judul, permainan, multiball, dan
  game over.
- `screenshots/` — empat JPEG asli dari render game ini sendiri.
- `vendor/makefun-game.ts` — salinan kit make.fun, tanpa diubah.
- `LICENSE` — MIT.
