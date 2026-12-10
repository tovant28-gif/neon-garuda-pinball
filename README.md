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
- **Ruang bonus Langit Garuda** — lapis kedua di atas meja (y 150–360):
  naik lewat ramp langit ketiga dari flipper kiri. Di atas sana ada dua
  mini-flipper (tombol yang sama dengan flipper bawah), tiga lane rollover
  **Bulu Emas**, satu bumper **Mata Langit**, dan lubang **Sarang Atas**
  yang melempar bola kembali ke bawah. Tiga karakter lucu menjaga ruangan:
  **Garu** si anak Garuda emas, **Lala** si cendrawasih pink, dan **Koko**
  si anak Komodo hijau — mereka melompat setiap kali lane, bumper, atau
  jackpot di atas kena. Bola tidak pernah bisa drain dari lapis atas:
  celah keluarnya jatuh aman ke inlane kanan, dan bola yang pelan lebih
  dari dua detik didorong kembali ke bawah.
- **Spinner** di jalur kanan, **slingshot** di atas flipper, dan satu
  **outlane** di kanan — kiri sengaja dibuat aman.
- **Plunger** dengan meteran kekuatan, **ball save** 10 detik setelah
  serve, dan **skill shot** kalau bola meluncur melewati rollover atas.

## Enam sistem bonus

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
6. **Langit Garuda** — masuk ruang bonus memberi 500 poin dan satu huruf
   BONUS (sekali per bola). Setiap Bulu Emas 1.000; lengkapi ketiganya
   +5.000 dan Sarang Atas menyala 15 detik. Sarang Atas yang menyala
   membayar **Jackpot Langit 25.000**, yang keempat **Super Langit
   75.000**. Tiga set lengkap dalam satu game memberi **Raja Langit**:
   pengali 2x selama 20 detik. Penghitung LANGIT n/3 terpisah dari
   jackpot multiball.

Pengali tidak pernah menumpuk: yang dipakai selalu pengali terbesar yang
sedang aktif.

## Wizard mode GARUDA JAYA

Keenam sistem bonus di atas bukan sekadar angka: selesaikan semuanya dalam
satu game — huruf BONUS lengkap, satu hadiah Sarang Misteri, satu Super
Jackpot 50.000, satu Sayap Emas x3, satu bonus akhir bola, dan satu Jackpot
Langit — dan Garuda bangun. **Wizard mode GARUDA JAYA** langsung memulai
multiball tiga bola dengan banner besar, dan selama 30 detik semua poin
berlipat dua (x2). Wizard hanya bisa didapat sekali per game; game baru
mengatur ulang keenam jejaknya.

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

112 pemeriksaan: serve dan launch, flipper, bumper, rollover, ketiga bank,
kunci dan multiball, ramp, ball save, keenam sistem bonus, wizard mode
GARUDA JAYA, dan empat adegan screenshot — termasuk masuk ramp langit, skor
lapis atas, bola kembali ke bawah tanpa drain dari lapis atas, karakter bonus
yang bereaksi saat kena hit, dan satu game autopilot 180 detik yang selesai
tanpa crash dan mencetak skor. Adegan screenshot ditargetkan: play
≥100.000 dengan LANGIT aktif, multiball 3 bola ≥150.000 dengan banner
jackpot, dan game over ≥150.000 dengan jackpot, set Bulu, dan Jackpot Langit
non-nol.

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
