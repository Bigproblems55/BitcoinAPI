// const fetch = require('node-fetch');
import fetch from "node-fetch";

const address = "mkssfeNn5cPeVgfMoaQ6Sb7qeSvPcTknW5"; // Replace with your testnet address
const API_TOKEN = '4a85b6f97a3546f7a42010e1edbf08ff'; 
async function checkBalance() {
  try {
    // Using BlockCypher Testnet API
    const res = await fetch(`https://api.blockcypher.com/v1/btc/test3/addrs/${address}/full`);
    const data = await res.json();



console.log(JSON.stringify(data, null, 2));
    console.log("📍 Address:", address);
    console.log("💰 Balance:", data.balance, "satoshis");
    console.log("💰 Unconfirmed:", data.unconfirmed_balance, "satoshis");
    console.log("💰 Total Received:", data.total_received, "satoshis");
    console.log("💰 Total Sent:", data.total_sent, "satoshis");
  } catch (err) {
    console.error("❌ Error fetching balance:", err.message);
  }
}

checkBalance();
 

// const address = "muGfL5FsQV9hcnV8TKee5Cc1sRcVHiWnsn"; // testnet P2PKH address

async function checkBalanceBlockstream() {
  const url = `https://blockstream.info/testnet/api/address/${address}`;
  const res = await fetch(url);
  const data = await res.json();

  console.log("=== Blockstream ===");
  console.log("📍 Address:", address);
  console.log("💰 Confirmed balance:", data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum, "satoshis");
  console.log("💰 Unconfirmed balance:", data.mempool_stats.funded_txo_sum - data.mempool_stats.spent_txo_sum, "satoshis");
}

async function checkBalanceMempool() {
  const url = `https://mempool.space/testnet/api/address/${address}`;
  const res = await fetch(url);
  const data = await res.json();

  console.log("=== Mempool.space ===");
  console.log("📍 Address:", address);
  console.log("💰 Confirmed balance:", data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum, "satoshis");
  console.log("💰 Unconfirmed balance:", data.mempool_stats.funded_txo_sum - data.mempool_stats.spent_txo_sum, "satoshis");
}

(async () => {
  await checkBalanceBlockstream();
  console.log("");
  await checkBalanceMempool();
})();

