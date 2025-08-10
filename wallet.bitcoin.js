const { PrivateKey } = require("bitcore-lib");
const {testnet, mainnet} = require("bitcore-lib/lib/networks");
const Mnemonic = require("bitcore-mnemonic");

const createWallet = (network = testnet) => {
    var privateKey = new PrivateKey();
    var address = privateKey.toAddress(network);

    return {
        privateKey: privateKey.toString(),
        address: address.toString()

    }
};

const createHDWallet = (network = "testnet") => {
    let passPhrase = new Mnemonic(Mnemonic.Words.ENGLISH);
    let xpriv = passPhrase.toHDPrivateKey(passPhrase.toString(), network);

    return{
        xpub: xpriv.xpubkey,
        privateKey: xpriv.privateKey.toString(),
        address: xpriv.publicKey.toAddress().toString(),
        mnemonic: passPhrase.toString()
    }
}
module.exports={
    createHDWallet,
    createWallet
}