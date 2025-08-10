const bitcore = require('bitcore-lib');
const fetch = require('node-fetch');

// ---------- CONFIG ----------
const privateKeyWIF = 'cUD8y3g...replace_with_your_testnet_wif'; // Your testnet WIF
const recipientAddress = 'mjSk1Ny9spzU2fouzYgLqGUD8U41iR35QN'; // Destination address
const feeRateTarget = '2'; // Block target for fee estimation (e.g., 2 = ~20 min)
// ----------------------------

const network = bitcore.Networks.testnet;
const privateKey = bitcore.PrivateKey.fromWIF(privateKeyWIF);
const senderAddress = privateKey.toAddress(network).toString();

console.log("🔑 Sender Address:", senderAddress);

// Fetch UTXOs from BlockCypher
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

// Get fee rate from Blockstream Testnet API
async function getFeeRate() {
  console.log("📡 Fetching fee rate...");
  const res = await fetch(`https://blockstream.info/testnet/api/fee-estimates`);
  const data = await res.json();

  if (!data[feeRateTarget]) {
    throw new Error("Could not get fee rate from API.");
  }

  const satsPerVByte = data[feeRateTarget];
  console.log(`💲 Estimated fee rate: ${satsPerVByte} sat/vB`);
  return satsPerVByte;
}

// Build transaction sweeping all funds
function buildSweepTransaction(utxos, satsPerVByte) {
  const totalBalance = utxos.reduce((sum, utxo) => sum + utxo.satoshis, 0);

  // Estimate size: ~180 bytes per input + 34 per output + 10 overhead
  const estimatedSize = utxos.length * 180 + 34 + 10;
  const minerFee = Math.ceil(estimatedSize * satsPerVByte);

  const amountToSend = totalBalance - minerFee;
  if (amountToSend <= 0) {
    throw new Error(`Not enough balance. Balance: ${totalBalance} sats, Fee: ${minerFee} sats`);
  }

  console.log(`💰 Balance: ${totalBalance} sats`);
  console.log(`➡️ Sending: ${amountToSend} sats`);
  console.log(`💸 Fee: ${minerFee} sats (size: ${estimatedSize} vB)`);

  return new bitcore.Transaction()
    .from(utxos)
    .to(recipientAddress, amountToSend)
    .fee(minerFee)
    .sign(privateKey);
}

// Broadcast transaction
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

// Main
(async () => {
  try {
    const utxos = await getUTXOs(senderAddress);
    const feeRate = await getFeeRate();
    const tx = buildSweepTransaction(utxos, feeRate);
    console.log("📝 Raw TX:", tx.serialize());
    await broadcastTransaction(tx);
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
})();