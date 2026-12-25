# FurnaceGuard Rewards

**Escrow micro-reward keselamatan shift di Stellar (Soroban testnet).**

Checklist keselamatan/6S di pabrik sering cuma kertas: tidak ada bukti siapa
menyelesaikan apa, dan tidak ada insentif kecil yang transparan. FurnaceGuard
mengubahnya jadi alur on-chain yang bisa diaudit:

1. **Supervisor** membuat tugas keselamatan (mis. "Cek APAR tidak terhalang")
   dan mengunci reward XLM di kontrak Soroban.
2. **Pekerja** menandai tugas selesai.
3. **Supervisor** memverifikasi — kontrak melepas reward ke wallet pekerja.
4. Tugas yang masih terbuka bisa dibatalkan supervisor (refund otomatis).

Setiap langkah adalah transaksi Stellar yang bisa dicek siapa pun di explorer.
Data demo adalah data contoh, bukan data perusahaan.

## Live di testnet

- Contract ID: `CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E))
- Token reward: XLM native (Stellar Asset Contract testnet
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`)
- Bukti transaksi uji end-to-end: lihat `bukti-uji-testnet.md`

## Struktur

```
contracts/furnaceguard/src/lib.rs   Kontrak Soroban (Rust): create_task,
                                    complete_task, verify_release,
                                    cancel_refund, get_task, task_count
server.js                           Demo server Node: tanda tangan demo
                                    testnet + API untuk frontend
frontend/index.html                 UI satu halaman (Bahasa Indonesia)
scripts/setup-keys.js               Buat akun demo + danai friendbot
scripts/deploy.js                   Upload WASM + deploy kontrak
config.json / accounts.json         Alamat publik hasil deploy (tanpa secret)
```

## Cara menjalankan demo (jalur cepat untuk juri)

Butuh Node.js 18+. Kontraknya sudah ter-deploy di testnet (`config.json`),
jadi tidak perlu build/deploy ulang dan tidak perlu wallet atau kartu:

```bash
npm install
node scripts/setup-keys.js   # buat akun demo supervisor+pekerja, danai friendbot (gratis)
node server.js               # buka http://localhost:8787
```

`setup-keys.js` menulis secret akun demo testnet ke `.env.local` (mode 600,
sudah di-gitignore) dan alamat publiknya ke `accounts.json`. Secret itu
hanya untuk testnet; jangan pernah taruh secret mainnet di sini. Kalau
`.env.local` sudah ada, script tidak menimpa kunci yang lama.

### Deploy kontrak sendiri (opsional)

```bash
# build kontrak (butuh Rust + stellar-cli):
stellar contract build
node scripts/deploy.js       # deploy ke testnet, tulis config.json baru
node server.js
```

## Tes kontrak

```bash
cargo test
```

Dua tes: alur penuh create → complete → release (saldo pekerja bertambah),
dan cancel → refund ke supervisor.

## Batasan jujur (MVP hackathon)

- Demo server memegang secret akun demo testnet supaya juri tidak perlu setup
  wallet. Versi produksi harus pakai wallet pengguna (mis. Freighter) dan
  tanda tangan di sisi klien.
- Satu supervisor + satu pekerja demo; kontraknya sendiri mendukung
  supervisor/pekerja berbeda per tugas.
- Belum ada bukti foto/anti-cheat; verifikasi supervisor adalah gerbangnya,
  sama seperti praktik 6S nyata (inspeksi berlapis).
- Testnet saja. Mainnet butuh audit dan keputusan token/reward nyata.
