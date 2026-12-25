// Deploy FurnaceGuard WASM to Stellar testnet with native XLM SAC as reward token.
// Writes config.json { contractId, tokenId, deployTx, uploadTx }.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  Keypair, TransactionBuilder, Networks, Operation, Address, rpc, Asset, xdr,
} = require("@stellar/stellar-sdk");

const ROOT = path.join(__dirname, "..");
for (const line of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}
const server = new rpc.Server("https://soroban-testnet.stellar.org");
const deployer = Keypair.fromSecret(process.env.SUPERVISOR_SECRET);
const tokenId = Asset.native().contractId(Networks.TESTNET);

async function submit(op) {
  const account = await server.getAccount(deployer.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: "1000000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(op)
    .setTimeout(120)
    .build();
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(deployer);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error("send ERROR " + JSON.stringify(sent.errorResult));
  let res = await server.getTransaction(sent.hash);
  for (let i = 0; i < 30 && res.status === "NOT_FOUND"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await server.getTransaction(sent.hash);
  }
  if (res.status !== "SUCCESS") throw new Error("tx " + sent.hash + " " + res.status);
  return { hash: sent.hash, returnValue: res.returnValue };
}

(async () => {
  if (fs.existsSync(path.join(ROOT, "config.json"))) {
    console.log("config.json exists — already deployed:");
    console.log(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));
    return;
  }
  const wasm = fs.readFileSync(
    path.join(ROOT, "target/wasm32v1-none/release/furnaceguard.wasm")
  );
  const wasmHash = crypto.createHash("sha256").update(wasm).digest();
  const upload = await submit(Operation.uploadContractWasm({ wasm }));
  console.log("upload tx:", upload.hash);

  const create = await submit(
    Operation.createCustomContract({
      address: new Address(deployer.publicKey()),
      wasmHash,
      constructorArgs: [new Address(tokenId).toScVal()],
    })
  );
  const contractId = Address.fromScVal(create.returnValue).toString();
  const config = {
    network: "testnet",
    contractId,
    tokenId,
    wasmHash: wasmHash.toString("hex"),
    uploadTx: upload.hash,
    deployTx: create.hash,
    explorer: `https://stellar.expert/explorer/testnet/contract/${contractId}`,
  };
  fs.writeFileSync(path.join(ROOT, "config.json"), JSON.stringify(config, null, 2) + "\n");
  console.log(JSON.stringify(config, null, 2));
})();
