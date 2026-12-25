// Generate demo testnet keys (supervisor + worker), fund via friendbot,
// write secrets to .env.local (mode 600) and public addresses to accounts.json.
const fs = require("fs");
const path = require("path");
const { Keypair } = require("@stellar/stellar-sdk");

const ROOT = path.join(__dirname, "..");
async function fund(pub) {
  const r = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(pub)}`);
  const j = await r.json();
  if (!r.ok) throw new Error("friendbot " + pub + ": " + JSON.stringify(j));
  return j.hash;
}
(async () => {
  if (fs.existsSync(path.join(ROOT, ".env.local"))) {
    console.log(".env.local already exists — not overwriting keys.");
    console.log(fs.readFileSync(path.join(ROOT, "accounts.json"), "utf8"));
    return;
  }
  const supervisor = Keypair.random();
  const worker = Keypair.random();
  const supHash = await fund(supervisor.publicKey());
  const workHash = await fund(worker.publicKey());
  fs.writeFileSync(
    path.join(ROOT, ".env.local"),
    `SUPERVISOR_SECRET=${supervisor.secret()}\nWORKER_SECRET=${worker.secret()}\n`,
    { mode: 0o600 }
  );
  const accounts = {
    network: "testnet",
    supervisor: supervisor.publicKey(),
    worker: worker.publicKey(),
    friendbotTx: { supervisor: supHash, worker: workHash },
  };
  fs.writeFileSync(path.join(ROOT, "accounts.json"), JSON.stringify(accounts, null, 2) + "\n");
  console.log(JSON.stringify(accounts, null, 2));
})();
