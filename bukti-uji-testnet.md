# Bukti uji Stellar testnet — FurnaceGuard Rewards

Diuji 22 Des 2026. Semua transaksi testnet (XLM gratis dari friendbot, tanpa uang asli).

- Contract ID: `CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E`
  - Explorer: https://stellar.expert/explorer/testnet/contract/CB3A7WNMK4QWCHJUAR2TCOTPXRGH6HPGPO2VOSTC4TCQEVN5WABXRC5E
- Token reward: XLM native SAC testnet `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Supervisor (demo): `GCECHASHSTZ477DWZZKUKXAU6WWUXYS2J76GXX63OY3F3OVRZ42FVSYD`
- Pekerja (demo): `GDIAJ2Z3O7QUWPR2LYMOXUFZ7RONO6OWB7YFAYTEAGIEM6J2BPFUGVBT`

## Transaksi

| Langkah | Hash | Explorer |
|---|---|---|
| Upload WASM | `d4de1906aef9243a54099fe2d86d7cfb1f792ac09eee3a39c20bfc3eec4179ce` | https://stellar.expert/explorer/testnet/tx/d4de1906aef9243a54099fe2d86d7cfb1f792ac09eee3a39c20bfc3eec4179ce |
| Deploy kontrak | `7ed867131574fb965ffcd45993d437a20037d1c48f0f518d7cc8d05a26dda34c` | https://stellar.expert/explorer/testnet/tx/7ed867131574fb965ffcd45993d437a20037d1c48f0f518d7cc8d05a26dda34c |
| create_task #1 "Cek APAR tidak terhalang" (kunci 5 XLM) | `b7152031ac7fcbcecaa905ba946dcb0d009717f075fb9133e666a8ed312ae125` | https://stellar.expert/explorer/testnet/tx/b7152031ac7fcbcecaa905ba946dcb0d009717f075fb9133e666a8ed312ae125 |
| complete_task #1 (pekerja) | `ebe238179446704341f746f8956c4e3852b1acd531d84efee969b63e4f432ab8` | https://stellar.expert/explorer/testnet/tx/ebe238179446704341f746f8956c4e3852b1acd531d84efee969b63e4f432ab8 |
| verify_release #1 (5 XLM ke pekerja) | `5df324b477281bcb261c8f1cc764b3f9dfa3a0b3235ad931d69c9321b9b9d579` | https://stellar.expert/explorer/testnet/tx/5df324b477281bcb261c8f1cc764b3f9dfa3a0b3235ad931d69c9321b9b9d579 |
| create_task #2 "Platform ruang 61-62 bersih" (kunci 8 XLM) | `f18c49ca06fb53b79e20f2e08499b746bc5a3c5b846224137ea328170e678c3b` | https://stellar.expert/explorer/testnet/tx/f18c49ca06fb53b79e20f2e08499b746bc5a3c5b846224137ea328170e678c3b |
| cancel_refund #2 (8 XLM kembali ke supervisor) | `21f38318acf1e8ba6fe39fc1354e64f909778b06c898a3b03f61505a6260c794` | https://stellar.expert/explorer/testnet/tx/21f38318acf1e8ba6fe39fc1354e64f909778b06c898a3b03f61505a6260c794 |

Verifikasi independen via Horizon testnet: tx verify_release `successful: true`, ledger 6376117.
Saldo pekerja setelah alur: 10.004,9996080 XLM testnet (10.000 dari friendbot + 5 reward − fee).
