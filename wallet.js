// create-testnet-wallet.js
const bitcore = require('bitcore-lib');
const fs = require('fs');

// Create a new private key for testnet
const privateKey = new bitcore.PrivateKey(bitcore.Networks.testnet);
const wif = privateKey.toWIF();
const address = privateKey.toAddress(bitcore.Networks.testnet).toString();

const wallet = {
  network: 'testnet',
  address,
  wif,
  createdAt: new Date().toISOString()
};

// Save to wallet.json in the current folder (WARNING: contains private key)
fs.writeFileSync('wallet.json', JSON.stringify(wallet, null, 2), { mode: 0o600 });

console.log('✅ Testnet wallet generated!');
console.log('Address:', address);
console.log('WIF (private key) — KEEP SECRET:', wif);
console.log('Saved to ./wallet.json');
console.log('');
console.log('Next steps:');
console.log(`1) Fund this address using a faucet (example): https://coinfaucet.eu/en/btc-testnet/`);
console.log(`2) Check balance: curl https://api.blockcypher.com/v1/btc/test3/addrs/${address}/balance`);
