#!/usr/bin/env node
// Just run node sweep.js <WIF> <recipientAddress>
// Check transaction on https://blockstream.info/testnet/tx/<TXID>

const bitcore = require('bitcore-lib');
const fetch = require('node-fetch');

const args = process.argv.slice(2);

if (args.length < 2) {
  console.error("Usage: node sweep.js <WIF> <recipientAddress>");
  process.exit(1);
}

const privateKeyWIF = args[0];
const recipientAddress = args[1];
const network = bitcore.Networks.testnet;
const privateKey = bitcore.PrivateKey.fromWIF(privateKeyWIF);
const senderAddress = privateKey.toAddress(network).toString();

console.log("🔑 Sender Address:", senderAddress);

async function getUTXOs(address) {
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

async function getFeeRate() {
  const res = await fetch(`https://blockstream.info/testnet/api/fee-estimates`);
  const data = await res.json();
  const targetBlocks = "2"; // Target confirmation speed
  if (!data[targetBlocks]) throw new Error("Could not get fee rate from API.");
  return data[targetBlocks]; // sat/vB
}

function buildSweepTransaction(utxos, satsPerVByte) {
  const totalBalance = utxos.reduce((sum, utxo) => sum + utxo.satoshis, 0);
  const estimatedSize = utxos.length * 180 + 34 + 10; // vbytes
  const minerFee = Math.ceil(estimatedSize * satsPerVByte);

  if (totalBalance <= minerFee) {
    throw new Error(`Not enough balance. Balance: ${totalBalance} sats, Fee: ${minerFee} sats`);
  }

  const amountToSend = totalBalance - minerFee;

  console.log(`💰 Balance: ${totalBalance} sats`);
  console.log(`➡️ Sending: ${amountToSend} sats`);
  console.log(`💸 Fee: ${minerFee} sats (size: ${estimatedSize} vB)`);

  return new bitcore.Transaction()
    .from(utxos)
    .to(recipientAddress, amountToSend)
    .fee(minerFee)
    .sign(privateKey);
}

async function broadcastTransaction(tx) {
  const res = await fetch('https://api.blockcypher.com/v1/btc/test3/txs/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tx: tx.serialize() })
  });
  return await res.json();
}

(async () => {
  try {
    const utxos = await getUTXOs(senderAddress);
    const feeRate = await getFeeRate();
    const tx = buildSweepTransaction(utxos, feeRate);
    console.log("📝 Raw TX:", tx.serialize());
    const broadcastRes = await broadcastTransaction(tx);
    console.log("✅ Broadcast Result:", broadcastRes);
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
})();
