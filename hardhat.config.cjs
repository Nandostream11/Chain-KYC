require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    iitbhilaiBlockchain: {
      url: process.env.RPC_URL || "http://10.10.0.60:8550",
      chainId: 491002,
      accounts: [process.env.PRIVATE_KEY]
    }
  }
};
