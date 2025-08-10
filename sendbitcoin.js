// const bitcore = require('bitcore-lib');
import pkg from 'bitcore-lib';
import fetch from  'node-fetch';
const bitcore = pkg;

// ------------- CONFIG -------------
// Replace with your TESTNET WIF
const privateKeyWIF = 'L11WoriHQYcFQpDq9rLQRvdZ9UgFvevMcCGQ1CnUbViweb5HV17u';
const recipientAddress = '1ERaGeXxeJip3XSUZxhQBmMXLST7UBM2FV'; // Testnet address to send to
const satoshisToSend = 50000; // Amount to send in satoshis (0.0005 BTC) 50000
const minerFee = 500; // Miner fee in satoshis 500
// -----------------------------------
const API_KEY = '4a85b6f97a3546f7a42010e1edbf08ff'
const network = bitcore.Networks.testnet;
const privateKey = bitcore.PrivateKey.fromWIF(privateKeyWIF);
const senderAddress = privateKey.toAddress(network).toString();

console.log("🔑 Sender Address:", senderAddress);

// Step 1: Fetch UTXOs for sender address
async function getUTXOs(address) {
  console.log("📡 Fetching UTXOs...");
  const res = await fetch(`https://api.blockcypher.com/v1/btc/test3/addrs/${address}?unspentOnly=true&token=${API_KEY}`);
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
