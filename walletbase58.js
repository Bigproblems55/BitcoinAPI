const bitcore = require('bitcore-lib');

// Generate a new private key
const privateKey = new bitcore.PrivateKey();

// Get the corresponding public key
const publicKey = privateKey.toPublicKey();

// Create a P2PKH address (legacy Bitcoin address)
const address = publicKey.toAddress(bitcore.Networks.testnet);

console.log('Private Key WIF:', privateKey.toWIF());
console.log('Bitcoin Address:', address.toString());

// // Make new address; returns private key/public key/address
// $.post('https://api.blockcypher.com/v1/bcy/test/addrs?token=$')
//   .then(function(d) {console.log(d)});
//  {
// // > "private": "26415016a2fb49f51aef161cb35bd537be07b75a6ac1e297d3b7a370cc85433b",
// // > "public": "02c572d062fefcc8c3e1bf5016450addcedb89cd7e4507d8a323f327b4ad1018e0",
// // > "address": "CFqoZmZ3ePwK5wnkhxJjJAQKJ82C7RJdmd"
//  }

// // Fund prior address with faucet
// var data = {"address": "CFqoZmZ3ePwK5wnkhxJjJAQKJ82C7RJdmd", "amount": 100000}
// $.post('https://api.blockcypher.com/v1/bcy/test/faucet?token=$YOUR_TOKEN', JSON.stringify(data))
//   .then(function(d) {console.log(d)});
//  {
// // >   "tx_ref": "02dbf5585d438a1cba82a9041dd815635a6b0df684225cb5271e11397a759479"
//  }
