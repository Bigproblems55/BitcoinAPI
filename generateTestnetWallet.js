const bitcore = require('bitcore-lib');
const axios = require('axios');

// =====================
// CONFIG
// =====================
const BLOCKCYPHER_BASE_URL = 'https://api.blockcypher.com/v1/btc/test3';
// const API_TOKEN = '4a85b6f97a3546f7a42010e1edbf08ff'; // <-- replace with your BlockCypher token

// =====================
// STEP 1: Generate Testnet Wallet
// =====================
const privateKey = new bitcore.PrivateKey(null, bitcore.Networks.testnet);
const address = privateKey.toAddress(bitcore.Networks.testnet);
// const privateKey = 'cQ8MPwAb6DZaPT7S9C39c3oE9Va4tQKWrC3HuffxE9yafBbBFSrN';
// const address = 'mkssfeNn5cPeVgfMoaQ6Sb7qeSvPcTknW5'; 
console.log("=== STEP 1: New Testnet Wallet ===");
console.log("Address:", address.toString());
console.log("Private Key (WIF):", privateKey.toWIF());
console.log("Fund this address from a faucet before continuing.");
console.log("Example faucet: https://coinfaucet.eu/en/btc-testnet/");
