const bitcore = require('bitcore-lib');
const axios = require('axios');

// =====================
// CONFIG
// =====================
const BLOCKCYPHER_BASE_URL = 'https://api.blockcypher.com/v1/btc/test3';
const API_TOKEN = '4a85b6f97a3546f7a42010e1edbf08ff'; // <-- replace with your BlockCypher token

// =====================
// STEP 1: Generate Testnet Wallet
// =====================
// const privateKey = new bitcore.PrivateKey(null, bitcore.Networks.testnet);
// const address = privateKey.toAddress(bitcore.Networks.testnet);
const privateKey = 'cQ8MPwAb6DZaPT7S9C39c3oE9Va4tQKWrC3HuffxE9yafBbBFSrN';
const address = 'mkssfeNn5cPeVgfMoaQ6Sb7qeSvPcTknW5'; 
// console.log("=== STEP 1: New Testnet Wallet ===");
// console.log("Address:", address.toString());
// console.log("Private Key (WIF):", privateKey.toWIF());
// console.log("Fund this address from a faucet before continuing.");
// console.log("Example faucet: https://coinfaucet.eu/en/btc-testnet/");

// =====================
// STEP 2: Check Balance
// =====================
async function checkBalance(addr) {
  const url = `${BLOCKCYPHER_BASE_URL}/addrs/${addr}?unspentOnly=true&token=${API_TOKEN}`;
  const res = await axios.get(url);
  return res.data;
}

// =====================
// STEP 3: Build & Sign Transaction
// =====================
async function sendBTC(fromPrivKey, fromAddr, toAddr, satoshisToSend) {
  // Get UTXOs
  const utxoUrl = `${BLOCKCYPHER_BASE_URL}/addrs/${fromAddr}?unspentOnly=true&token=${API_TOKEN}`;
  const utxoRes = await axios.get(utxoUrl);
  
  if (!utxoRes.data.txrefs || utxoRes.data.txrefs.length === 0) {
    throw new Error("No UTXOs found — make sure the address is funded.");
  }

  const utxos = utxoRes.data.txrefs.map(utxo => ({
    txId: utxo.tx_hash,
    outputIndex: utxo.tx_output_n,
    address: fromAddr,
    script: bitcore.Script.buildPublicKeyHashOut(fromAddr).toString(),
    satoshis: utxo.value
  }));

  // Build transaction
  const tx = new bitcore.Transaction()
    .from(utxos)
    .to(toAddr, satoshisToSend)  // amount to send
    .change(fromAddr)           // send change back
    .sign(fromPrivKey);

  return tx.serialize();
}

// =====================
// STEP 4: Broadcast Transaction
// =====================
async function broadcastTx(rawTx) {
  const url = `${BLOCKCYPHER_BASE_URL}/txs/push?token=${API_TOKEN}`;
  const res = await axios.post(url, { tx: rawTx });
  return res.data;
}

// =====================
// MAIN FLOW
// =====================
(async () => {
  try {
    // Step 2: Check balance
    const bal = await checkBalance(address.toString());
    console.log("\n=== STEP 2: Balance Info ===");
    console.log(bal);

    // If balance is zero, stop
    if (!bal.txrefs || bal.txrefs.length === 0) {
      console.log("Fund the address and re-run.");
      return;
    }

    // Step 3: Build & sign transaction
    const destinationAddress = '1HkTqFzRysMYCqJ56Usp85DB52wgSe8FZX'; // Example testnet address
    const amountToSend = 1000; // in satoshis (0.00001000 BTC)

    const rawTx = await sendBTC(
      privateKey,
      address.toString(),
      destinationAddress,
      amountToSend
    );

    console.log("\n=== STEP 3: Raw Signed TX ===");
    console.log(rawTx);

    // Step 4: Broadcast
    const result = await broadcastTx(rawTx);
    console.log("\n=== STEP 4: Broadcast Result ===");
    console.log(result);

  } catch (err) {
    console.error("Error:", err.message);
  }
})();
