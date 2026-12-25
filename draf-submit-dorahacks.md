# Draf materi submit DoraHacks — Stellar Hacks: Full Orbit

**BELUM disubmit.** Registrasi/submit butuh akun Adi + konfirmasi eksplisit terpisah.
Deadline: 30 Des 2026 04:00 WITA. Target submit internal: sebelum 29 Des 2026 20:00 WITA.
Halaman lomba: https://dorahacks.io/hackathon/stellar-hacks-full-orbit

---

## Title

FurnaceGuard Rewards — On-chain safety-task escrow for shift workers

## Tagline / one-liner

Supervisors lock XLM rewards in a Soroban escrow for safety/6S checklist
tasks; workers complete them, supervisors verify, and the contract pays out —
every step auditable on Stellar.

## Description (English, for judges)

In coke plants and factories, shift safety checklists (fire-extinguisher
access, clean platforms, door-frame inspection) are usually paper: no proof
of who did what, and no transparent micro-incentive to do it well.

FurnaceGuard Rewards turns that checklist into an on-chain workflow on
Stellar testnet:

1. A supervisor creates a safety task and locks an XLM reward in our Soroban
   escrow contract (`create_task`).
2. The assigned worker marks the task done (`complete_task`).
3. The supervisor verifies on the floor; the contract releases the reward
   straight to the worker's wallet (`verify_release`).
4. Open tasks can be cancelled with an automatic refund (`cancel_refund`).

The contract is intentionally small and fully tested (Rust/Soroban,
`cargo test`): per-task supervisor/worker authorization, status machine
(Open → Completed → Released/Cancelled), events for every transition, and
the native XLM Stellar Asset Contract as the reward token. A one-page web
UI (Bahasa Indonesia, the language of the floor it was built for) drives the
real testnet flow and shows every transaction hash with an explorer link.

Built by a thermal-control vice foreman in a coking plant, from real
findings: a blocked fire extinguisher, a dirty platform at chambers 61–62,
a worn door frame at chamber 44. Demo data is illustrative, not company data.

## How it works / tech

- Soroban contract (Rust, soroban-sdk 30.1.0), deployed on Stellar testnet
- Contract ID: `CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E`
- Explorer: https://stellar.expert/explorer/testnet/contract/CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E
- Reward token: native XLM SAC (testnet) `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Frontend: single-page HTML/JS + small Node demo server signing with demo
  testnet accounts (friendbot-funded) so judges need no wallet setup;
  production would use user wallets (e.g. Freighter) client-side.
- Verified end-to-end on testnet 22 Dec 2026 (create → complete → release
  5 XLM; create → cancel/refund 8 XLM). Tx hashes in `bukti-uji-testnet.md`.
  Example release tx:
  https://stellar.expert/explorer/testnet/tx/5df324b477281bcb261c8f1cc764b3f9dfa3a0b3235ad931d69c9321b9b9d579

## Links (isi sebelum submit)

- Repo publik: _(belum dibuat — perlu push ke GitHub atas persetujuan Adi)_
- Demo video (opsional): _(belum dibuat)_
- Contract explorer: https://stellar.expert/explorer/testnet/contract/CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E

## Checklist sebelum submit

- [ ] Push repo publik (tanpa `.env.local`, `tools/`, `target/`, `node_modules/`)
- [x] Tes run bersih dari salinan tanpa `.env.local`/`node_modules` (22 Des):
      `npm install` OK, server nyala dan halaman demo tampil (HTTP 200),
      tidak ada secret di file repo. Langkah friendbot akun demo baru belum
      teruji ulang dari sesi latar (jaringan keluar ditolak) — jalur itu
      sudah teruji saat build pagi 22 Des.
- [x] Screenshot demo (`demo-screenshot.png`, dibuat 23 Des 2026 dari status
      testnet asli: tugas #1 reward terkirim, #2 refund; saldo dicek via
      Horizon testnet hari itu). Video demo pendek masih opsional.
- [ ] Registrasi akun DoraHacks atas nama Adi + submit sebelum 29 Des 20:00 WITA
- [ ] Kalau menang: verifikasi identitas + formulir pajak W-8BEN untuk payout XLM
