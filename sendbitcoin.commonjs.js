const bitcore = require('bitcore-lib');
const fetch = require('node-fetch');

// ------------- CONFIG -------------
// Replace with your TESTNET WIF
const privateKeyWIF = 'e11f224a080b59610407aba758f238a7869b8955ff19891e85dc09551ef5c535';
const recipientAddress = 'mqpsdF75Pkg1SRpx4mAvzT3GX6KBUF3Rbc'; // Testnet address to send to
const satoshisToSend = 1000; // Amount to send in satoshis (0.0005 BTC) 50000
const minerFee = 100; // Miner fee in satoshis 500
// -----------------------------------

const network = bitcore.Networks.testnet;
const privateKey = bitcore.PrivateKey.fromWIF(privateKeyWIF);
const senderAddress = privateKey.toAddress(network).toString();

console.log("🔑 Sender Address:", senderAddress);

// Step 1: Fetch UTXOs for sender address
async function getUTXOs(address) {
  console.log("📡 Fetching UTXOs...");
  const res = await fetch(`https://api.blockcypher.com/v1/btc/test3/addrs/${address}?unspentOnly=true`);
  const data = await res.json();

  if (!data.txrefs || data.txrefs.length === 0) {
    throw new Error("No UTXOs found. Fund your address using a testnet faucet.");
  }
  return data.txrefs.map(utxo => ({
    txId: utxo.tx_hash,
    outputIndex: utxo.tx_output_n,
    address: address,
    script: bitcore.Script.buildPublicKeyHashOut(address).toString(),
    satoshis: utxo.value
  }));
}

// Step 2: Build and sign transaction
function buildTransaction(utxos) {
  const tx = new bitcore.Transaction()
    .from(utxos)
    .to(recipientAddress, satoshisToSend)
    .change(senderAddress)
    .fee(minerFee)
    .sign(privateKey);

  console.log("📝 Raw TX:", tx.serialize());
  return tx;
}

// Step 3: Broadcast transaction
async function broadcastTransaction(tx) {
  console.log("🚀 Broadcasting TX...");
  const res = await fetch('https://api.blockcypher.com/v1/btc/test3/txs/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tx: tx.serialize() })
  });
  const data = await res.json();
  console.log("✅ Broadcast result:", data);
}

// Step 4: Run the flow
(async () => {
  try {
    const utxos = await getUTXOs(senderAddress);
    const tx = buildTransaction(utxos);
    await broadcastTransaction(tx);
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
})();
