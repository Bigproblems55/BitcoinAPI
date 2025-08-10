import fetch from "node-fetch";

const address = "mkssfeNn5cPeVgfMoaQ6Sb7qeSvPcTknW5";

async function checkUTXOs() {
  const res = await fetch(`https://blockstream.info/testnet/api/address/${address}/utxo`);
  const utxos = await res.json();
  console.log("UTXOs:", utxos);
}

checkUTXOs();
