import fetch from "node-fetch";
import notifier from "node-notifier";
import player from "play-sound";

const address = "n1oWBVjgam5BAkN6rVyZBcxree3CWXpd8x"; // Testnet address
const CHECK_INTERVAL = 15; // seconds

let seenTxs = new Set();
let lastConfirmed = 0;
let lastUnconfirmed = 0;

const soundPlayer = player({});

// Play sound helper
function playSound(file) {
  soundPlayer.play(file, (err) => {
    if (err) console.error("Sound error:", err);
  });
}

// Desktop notification helper
function notify(title, message, soundFile) {
  notifier.notify({
    title,
    message,
    sound: false, // We'll handle sound ourselves
  });
  if (soundFile) playSound(soundFile);
}

async function getDataFrom(baseUrl) {
  const balanceUrl = `${baseUrl}/address/${address}`;
  const balanceRes = await fetch(balanceUrl);
  const balanceData = await balanceRes.json();

  const txUrl = `${baseUrl}/address/${address}/txs`;
  const txRes = await fetch(txUrl);
  const txData = await txRes.json();

  const confirmed = balanceData.chain_stats.funded_txo_sum - balanceData.chain_stats.spent_txo_sum;
  const unconfirmed = balanceData.mempool_stats.funded_txo_sum - balanceData.mempool_stats.spent_txo_sum;

  return { confirmed, unconfirmed, txs: txData };
}

function calculateNetAmount(tx) {
  let received = 0, sent = 0;

  tx.vout.forEach(vout => {
    if (vout.scriptpubkey_address === address) {
      received += vout.value;
    }
  });

  tx.vin.forEach(vin => {
    if (vin.prevout && vin.prevout.scriptpubkey_address === address) {
      sent += vin.prevout.value;
    }
  });

  return received - sent; // Positive = received, negative = sent
}

async function checkWallet() {
  try {
    const blockstream = await getDataFrom("https://blockstream.info/testnet/api");

    // Balance changes
    if (blockstream.confirmed !== lastConfirmed || blockstream.unconfirmed !== lastUnconfirmed) {
      console.log(`\n💰 Balance Change Detected!`);
      console.log(`  Confirmed: ${blockstream.confirmed} sats`);
      console.log(`  Unconfirmed: ${blockstream.unconfirmed} sats`);

      if (blockstream.confirmed !== lastConfirmed) {
        notify(
          "Testnet Balance Updated",
          `Confirmed: ${blockstream.confirmed} sats`,
          "ping.mp3" // <-- replace with your sound file
        );
      }

      lastConfirmed = blockstream.confirmed;
      lastUnconfirmed = blockstream.unconfirmed;
    }

    // New transactions
    blockstream.txs.forEach(tx => {
      if (!seenTxs.has(tx.txid)) {
        seenTxs.add(tx.txid);
        const netAmount = calculateNetAmount(tx);
        const sign = netAmount > 0 ? "+" : netAmount < 0 ? "-" : "";

        console.log(`\n📦 New TX: ${tx.txid}`);
        console.log(`  Status: ${tx.status.confirmed ? "✅ Confirmed" : "⏳ Unconfirmed"}`);
        console.log(`  Net Change: ${sign}${Math.abs(netAmount)} sats`);
        console.log(`  Block Height: ${tx.status.block_height || "pending"}`);
        console.log(`  Time: ${tx.status.block_time || tx.status.received}`);

        notify(
          "New Testnet Transaction",
          `${sign}${Math.abs(netAmount)} sats — ${tx.status.confirmed ? "Confirmed" : "Pending"}`,
          "coin.mp3" // <-- replace with your sound file
        );
      }
    });

  } catch (err) {
    console.error("❌ Error:", err.message);
  }
}

console.log(`🚀 Live monitoring ${address} every ${CHECK_INTERVAL}s...`);
checkWallet();
setInterval(checkWallet, CHECK_INTERVAL * 1000);
