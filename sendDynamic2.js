import fetch from "node-fetch";
import * as bitcoin from "bitcoinjs-lib";
import * as tinysecp from "tiny-secp256k1";
import ECPairFactory from "ecpair";

const ECPair = ECPairFactory(tinysecp);
const network = bitcoin.networks.testnet;

async function fetchFeeRate() {
  try {
    const res = await fetch("https://mempool.space/testnet/api/v1/fees/recommended");
    const data = await res.json();
    return data.fastestFee || 10;
  } catch {
    return 10;
  }
}

function getPayment(pubkey, network, address) {
  if (address.startsWith("tb1q")) {
    return bitcoin.payments.p2wpkh({ pubkey, network });
  } else if (address.startsWith("2")) {
    const p2wpkh = bitcoin.payments.p2wpkh({ pubkey, network });
    return bitcoin.payments.p2sh({ redeem: p2wpkh, network });
  } else {
    return bitcoin.payments.p2pkh({ pubkey, network });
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

function estimateTxSize(numInputs, numOutputs, inputType) {
  let inputSize;
  if (inputType === "p2pkh") inputSize = 148;
  else if (inputType === "p2sh-p2wpkh") inputSize = 91;
  else if (inputType === "p2wpkh") inputSize = 68;
  else inputSize = 148;

  const outputSize = 34;
  const txOverhead = 10;
  return txOverhead + numInputs * inputSize + numOutputs * outputSize;
}

async function buildAndSendTx(keyPair, senderAddress, recipientAddress, sendAmount) {
  const feeRate = await fetchFeeRate();
  console.log(`⛽ Fee rate: ${feeRate} sats/vbyte`);

  const payment = getPayment(keyPair.publicKey, network, senderAddress);

  const utxos = await getUTXOs(senderAddress);
  if (!utxos.length) {
    console.error("❌ No UTXOs to spend.");
    return;
  }

  const psbt = new bitcoin.Psbt({ network });
  let inputSum = 0;

  for (const utxo of utxos) {
    const rawTxHex = await getRawTransaction(utxo.txid);
    const nonWitnessUtxo = Buffer.from(rawTxHex, "hex");

    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      nonWitnessUtxo,
      witnessUtxo: {
        script: payment.output,
        value: utxo.value,
      },
      redeemScript: payment.redeem?.output,
    });

    inputSum += utxo.value;

    if (inputSum >= sendAmount + 1000) break; // buffer for fee
  }

  if (inputSum < sendAmount) {
    console.error("❌ Insufficient funds.");
    return;
  }

  const numOutputs = inputSum > sendAmount ? 2 : 1;

  const inputType = payment.redeem ? "p2sh-p2wpkh" : payment.output.length === 22 ? "p2wpkh" : "p2pkh";
  const txSize = estimateTxSize(psbt.inputCount, numOutputs, inputType);
  const fee = feeRate * txSize;

  const change = inputSum - sendAmount - fee;
  if (change < 0) {
    console.error(`❌ Insufficient funds for fee. Need ${-change} more sats.`);
    return;
  }

  psbt.addOutput({
    address: recipientAddress,
    value: sendAmount,
  });

  if (change > 0) {
    psbt.addOutput({
      address: senderAddress,
      value: change,
    });
  }

  for (let i = 0; i < psbt.inputCount; i++) {
    psbt.signInput(i, keyPair);
  }

  psbt.validateSignaturesOfAllInputs();
  psbt.finalizeAllInputs();

  const txHex = psbt.extractTransaction().toHex();

  const broadcastRes = await fetch("https://blockstream.info/testnet/api/tx", {
    method: "POST",
    body: txHex,
  });

  if (broadcastRes.ok) {
    const txid = await broadcastRes.text();
    console.log(`✅ Transaction broadcasted! TXID: ${txid}`);
  } else {
    const errorText = await broadcastRes.text();
    console.error(`❌ Broadcast failed: ${errorText}`);
  }
}

async function main() {
  // Generate new testnet keypair
  const keyPair = ECPair.makeRandom({ network });
  const { address } = bitcoin.payments.p2wpkh({ pubkey: keyPair.publicKey, network });

  const wif = keyPair.toWIF();

  console.log("🎉 New Testnet Wallet Generated!");
  console.log("  Address:", address);
  console.log("  Private Key (WIF):", wif);
  console.log("\n💡 Fund this address with testnet coins from a faucet like https://testnet.help or https://bitcoinfaucet.uo1.net\n");

  // Example: hardcode recipient and amount here, or prompt user
  const recipientAddress = "tb1q..."; // replace with your desired recipient
  const sendAmount = 5000; // sats to send

  console.log(`\n⏳ Waiting for funds in ${address} to send ${sendAmount} sats to ${recipientAddress}...\n`);

  // Wait for user to press enter to continue, or just proceed manually:
  // For demo, we'll proceed immediately (you can add prompt logic if you want)

  // You can uncomment below to wait for funds manually before sending
  // await new Promise(r => setTimeout(r, 60000)); // wait 60 seconds

  // Build and send transaction
  await buildAndSendTx(keyPair, address, recipientAddress, sendAmount);
}

main().catch(console.error);
