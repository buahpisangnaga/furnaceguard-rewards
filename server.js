// FurnaceGuard Rewards — demo server (Stellar TESTNET only).
// Demo keys live in .env.local (mode 600, gitignored). Never use mainnet keys here.
const http = require("http");
const fs = require("fs");
const path = require("path");
const {
  Keypair, Contract, TransactionBuilder, Networks, rpc, nativeToScVal, scValToNative, Address,
} = require("@stellar/stellar-sdk");

const ROOT = __dirname;
for (const line of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));
const RPC_URL = "https://soroban-testnet.stellar.org";
const HORIZON = "https://horizon-testnet.stellar.org";
const server = new rpc.Server(RPC_URL);
const supervisor = Keypair.fromSecret(process.env.SUPERVISOR_SECRET);
const worker = Keypair.fromSecret(process.env.WORKER_SECRET);
const contract = new Contract(config.contractId);
const STATUS = ["Terbuka", "Menunggu verifikasi", "Selesai — reward terkirim", "Dibatalkan (refund)"];

async function invoke(signer, method, args) {
  const account = await server.getAccount(signer.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: "1000000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(120)
    .build();
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(signer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("sendTransaction ERROR: " + JSON.stringify(sent.errorResult));
  let res = await server.getTransaction(sent.hash);
  for (let i = 0; i < 30 && res.status === "NOT_FOUND"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await server.getTransaction(sent.hash);
  }
  if (res.status !== "SUCCESS") throw new Error("tx " + sent.hash + " status " + res.status);
  return { hash: sent.hash, returnValue: res.returnValue ? scValToNative(res.returnValue) : null };
}

async function read(method, args) {
  const account = await server.getAccount(supervisor.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error("simulate " + method + ": " + sim.error);
  return scValToNative(sim.result.retval);
}

async function balance(pub) {
  const r = await fetch(`${HORIZON}/accounts/${pub}`);
  if (!r.ok) return "0";
  const j = await r.json();
  const native = j.balances.find((b) => b.asset_type === "native");
  return native ? native.balance : "0";
}

const addr = (pub) => new Address(pub).toScVal();
const u64 = (n) => nativeToScVal(BigInt(n), { type: "u64" });

async function state() {
  const count = Number(await read("task_count", []));
  const tasks = [];
  for (let id = 1; id <= count; id++) {
    const t = await read("get_task", [u64(id)]);
    tasks.push({
      id: Number(t.id),
      title: t.title,
      rewardXlm: Number(t.reward) / 1e7,
      status: STATUS[t.status] || String(t.status),
      statusCode: t.status,
      supervisor: t.supervisor,
      worker: t.worker,
    });
  }
  return {
    contractId: config.contractId,
    supervisor: supervisor.publicKey(),
    worker: worker.publicKey(),
    supervisorBalance: await balance(supervisor.publicKey()),
    workerBalance: await balance(worker.publicKey()),
    tasks,
  };
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj, (k, v) => (typeof v === "bigint" ? v.toString() : v));
  res.writeHead(code, { "content-type": "application/json" });
  res.end(body);
}

const app = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(ROOT, "frontend", "index.html")));
    }
    if (req.method === "GET" && url.pathname === "/api/state") {
      return sendJson(res, 200, await state());
    }
    if (req.method === "POST") {
      let body = "";
      req.on("data", (c) => (body += c));
      await new Promise((r) => req.on("end", r));
      const data = body ? JSON.parse(body) : {};
      if (url.pathname === "/api/tasks") {
        const reward = BigInt(Math.round(Number(data.rewardXlm) * 1e7));
        if (!data.title || reward <= 0n) return sendJson(res, 400, { error: "title/reward tidak valid" });
        const out = await invoke(supervisor, "create_task", [
          addr(supervisor.publicKey()),
          addr(worker.publicKey()),
          nativeToScVal(String(data.title), { type: "string" }),
          nativeToScVal(reward, { type: "i128" }),
        ]);
        return sendJson(res, 200, { hash: out.hash, taskId: Number(out.returnValue) });
      }
      const m = url.pathname.match(/^\/api\/tasks\/(\d+)\/(complete|verify|cancel)$/);
      if (m) {
        const id = u64(m[1]);
        const out =
          m[2] === "complete"
            ? await invoke(worker, "complete_task", [addr(worker.publicKey()), id])
            : m[2] === "verify"
              ? await invoke(supervisor, "verify_release", [addr(supervisor.publicKey()), id])
              : await invoke(supervisor, "cancel_refund", [addr(supervisor.publicKey()), id]);
        return sendJson(res, 200, { hash: out.hash });
      }
    }
    sendJson(res, 404, { error: "not found" });
  } catch (e) {
    sendJson(res, 500, { error: String(e.message || e) });
  }
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => console.log(`FurnaceGuard demo: http://localhost:${PORT} (testnet, contract ${config.contractId})`));
