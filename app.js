const {testnet} = require("bitcore-lib/lib/networks");
const { createWallet,createHDWallet } = require("./wallet.bitcoin.js");
// const sendBitcoin = require("./send.bitcoin");

// sendBitcoin("tb1qlj64u6fqutr0xue85kl55fx0gt4m4urun25p7q",0.0001)
//     .then((result) =>{
//         console.log(result)
//     })
//     .catch((error) =>{
//         console.log(error);
//     });

console.log('wallet.bitcoin' , createHDWallet(testnet))