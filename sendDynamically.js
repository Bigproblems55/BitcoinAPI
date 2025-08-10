import fetch from "node-fetch";
import * as bitcoin from "bitcoinjs-lib";
import { initEccLib } from "bitcoinjs-lib";
import * as tinysecp from "tiny-secp256k1";
import ECPairFactory from "ecpair";

initEccLib(tinysecp);

const ECPair = ECPairFactory(tinysecp);
const network = bitcoin.networks.testnet;

// ===== CONFIG =====
const senderWIF = "cRwSWx5DKZDSmQYBVcWXoPfsGsuWZdnsZ1qUut56Zv8KfWaWcLCX"; // Replace with your WIF
const senderAddress = "n1oWBVjgam5BAkN6rVyZBcxree3CWXpd8x"; // Replace with sender address (P2PKH)
const recipientAddress = "mkssfeNn5cPeVgfMoaQ6Sb7qeSvPcTknW5"; // Replace with recipient address
const sendAmount = 1000; // sats
// ===================

const keyPair = ECPair.fromWIF(senderWIF, network);
let feeRate = 10;

async function fetchFeeRate() {
  try {
    const res = await fetch("https://mempool.space/testnet/api/v1/fees/recommended");
    const data = await res.json();
    feeRate = data.fastestFee || 10;
    console.log(`⛽ Fee rate set to ${feeRate} sats/vbyte`);
  } catch {
    console.warn("⚠️ Could not fetch fee rate, using default 10 sats/vbyte");
  }
}

function detectPaymentType(address, pubkey) {
  const pubkeyBuffer = Buffer.from(pubkey);
  if (address.startsWith("tb1q")) {
    return { type: "p2wpkh", payment: bitcoin.payments.p2wpkh({ pubkey: pubkeyBuffer, network }) };
  } else if (address.startsWith("2")) {
    const p2wpkh = bitcoin.payments.p2wpkh({ pubkey: pubkeyBuffer, network });
    return { type: "p2sh-p2wpkh", payment: bitcoin.payments.p2sh({ redeem: p2wpkh, network }) };
  } else {
    return { type: "p2pkh", payment: bitcoin.payments.p2pkh({ pubkey: pubkeyBuffer, network }) };
  }
}

async function getUTXOs(address) {
  const res = await fetch(`https://blockstream.info/testnet/api/address/${address}/utxo`);
  return await res.json();
}

async function getRawTransaction(txid) {
  const res = await fetch(`https://blockstream.info/testnet/api/tx/${txid}/hex`);
  return await res.text();
}

function estimateTxSize(numInputs, numOutputs, type) {
  const sizes = { p2pkh: 148, "p2sh-p2wpkh": 91, p2wpkh: 68 };
  const inputSize = sizes[type] || 148;
  return 10 + numInputs * inputSize + numOutputs * 34;
}

// One validator (Buffer-safe)
function validator(pubkey, msghash, signature) {
  const pk = Buffer.isBuffer(pubkey) ? pubkey : Buffer.from(pubkey);
  const mh = Buffer.isBuffer(msghash) ? msghash : Buffer.from(msghash);
  const sig = Buffer.isBuffer(signature) ? signature : Buffer.from(signature);
  return ECPair.fromPublicKey(pk).verify(mh, sig);
}

async function buildAndSendTx() {
  await fetchFeeRate();

  const { type: inputType, payment } = detectPaymentType(senderAddress, keyPair.publicKey);
  console.log(`📦 Input type detected: ${inputType}`);

  const utxos = await getUTXOs(senderAddress);
  if (!utxos.length) {
    console.error("❌ No UTXOs available to spend.");
    return;
  }

  const psbt = new bitcoin.Psbt({ network });
  let inputSum = 0;

  for (const utxo of utxos) {
    const rawTxHex = await getRawTransaction(utxo.txid);
    const nonWitnessUtxo = Buffer.from(rawTxHex, "hex");

    if (inputType === "p2pkh") {
      psbt.addInput({ hash: utxo.txid, index: utxo.vout, nonWitnessUtxo });
    } else if (inputType === "p2wpkh") {
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        witnessUtxo: { script: payment.output, value: utxo.value }
      });
    } else if (inputType === "p2sh-p2wpkh") {
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        witnessUtxo: { script: payment.output, value: utxo.value },
        redeemScript: payment.redeem.output
      });
    }

    inputSum += utxo.value;
    if (inputSum >= sendAmount + 1000) break;
  }

  const numOutputs = inputSum > sendAmount ? 2 : 1;
  const fee = feeRate * estimateTxSize(psbt.inputCount, numOutputs, inputType);
  const change = inputSum - sendAmount - fee;

  if (change < 0) {
    console.error(`❌ Insufficient funds. Need ${-change} more sats.`);
    return;
  }

  psbt.addOutput({ address: recipientAddress, value: sendAmount });
  if (change > 0) psbt.addOutput({ address: senderAddress, value: change });

  // --- SIGN EXACTLY ONCE, with a Buffer-wrapping signer ---
  const signer = {
    publicKey: Buffer.from(keyPair.publicKey),
    sign: (hash) => Buffer.from(keyPair.sign(hash)), // ensure Buffer
  };
  for (let i = 0; i < psbt.inputCount; i++) {
    psbt.signInput(i, signer);
  }
  // (Do NOT also call psbt.signInput(i, keyPair))

  // Validate & finalize
  psbt.validateSignaturesOfAllInputs(validator);
  psbt.finalizeAllInputs();

  const txHex = psbt.extractTransaction().toHex();
  console.log("📜 Transaction Hex:", txHex);

  const broadcastRes = await fetch("https://blockstream.info/testnet/api/tx", {
    method: "POST",
    body: txHex
  });

  if (broadcastRes.ok) {
    console.log(`✅ Broadcasted! TXID: ${await broadcastRes.text()}`);
  } else {
    console.error(`❌ Broadcast failed: ${await broadcastRes.text()}`);
  }
}

buildAndSendTx().catch(console.error);
