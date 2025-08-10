const axios = require('axios');
const bitcore = require('bitcore-lib')

module.exports = sendBitcoin = async (recieverAddress, amountToSend) => {

        const sochain_network = "BTCTEST";
        const privateKeyWIF = "96995a912fe0229bbc91eb8a58bad4a8fbc16ade28be0fbb5040b898d28d1ac7"
        const sourceAddress = "n1jh9DEwdsW1ZXifL3m9EpjuWBuo69D4JM";
        const satoshiToSend = amountToSend * 100000000;



// var privateKey = bitcore.PrivateKey.fromWIF(privateKeyWIF);

// var sourceAddress = privateKey.toAddress(bitcore.Networks.testnet);

console.log("Source address: " + sourceAddress);

// var targetAddress = (new bitcore.PrivateKey).toAddress(bitcore.Networks.testnet);
var targetAddress = recieverAddress;
console.log("Target address: " + targetAddress);
var privateKey = new bitcore.PrivateKey(privateKeyWIF);
var utxo = {
  "txId" : "115e8f72f39fad874cfab0deed11a80f24f967a84079fb56ddf53ea02e308986",
  "outputIndex" : 0,
  "address" : recieverAddress,
  "script" : "76a91447862fe165e6121af80d5dde1ecb478ed170565b88ac",
  "satoshis" : 3333321
};

var transaction = new bitcore.Transaction()
  .from(utxo)
  .to(recieverAddress, 3333321)
  .sign(privateKey)
  .fee(120);
transaction.serialize();

        // let fee = 0;
        // let inputCount = 0;
        // let outputCount = 2;

        // const response = await axios.get(
        //     // `https://sochain.com/api/v2/get_tx_unspent/${sochain_network}/${sourceAddress}`
        //     `https://sochain.com/api/v3/unspent_outputs/{${sochain_network}}/{${sourceAddress}}`
        // );
        // const recommendedFee = await axios.get(
        //     "https://bitcoinfees.earn.com/api/v1/fees/recommended"
        // );
        // const transaction = new bitcore.Transaction();
        // let totalAmountAvailable = 0;
        // let inputs = [];
        // let utxos = response.data.data.txs;

        // for (const element of utxos){
        //     let utxo = {};
        //     utxo.satoshis = Math.floor(Number(element.value) * 100000000);
        //     utxo.script = element.script_hex;
        //     utxo.address = response.data.data.address;
        //     utxo.txId = element.txid;
        //     utxo.outputIndex = element.output_no;
        //     totalAmountAvailable += utxo.satoshis;
        //     inputCount += 1;
        //     inputs.push(utxo);
        // }

        // const transactionSize = 
        //     inputCount * 180 + outputCount * 34 + 10 - inputCount;

        // fee = (transactionSize * recommendedFee.data.hourFee) /3;
        // if(totalAmountAvailable - satoshiToSend - fee < 0) {
        //     throw new Error("Balance is too low for this transaction");

        // }
        // transaction.from(inputs);
        // transaction.to(recieverAddress,satoshiToSend);
        // transaction.change(sourceAddress);
        // transaction.fee(Math.round(fee));
        // transaction.sign(privateKey);
        // const serializedTransaction = transaction.serialize();
        // const result = await axios({
        //     method: "POST",
        //     url: `https://sochain.com/api/v2/send_tx/${sochain_network}`,
        //     data:{
        //         tx_hex: serializedTransaction,
        //     },

        // });
        // return result.data.data;

   
};