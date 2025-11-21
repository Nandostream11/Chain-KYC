require("dotenv").config();
const hre = require("hardhat");
const argv = require("minimist")(process.argv.slice(2));

async function main() {
  const adminKey = process.env.PRIVATE_KEY;
  const rpc = process.env.RPC_URL;
  const contractAddress = process.env.CONTRACT;
  if (!adminKey || !rpc || !contractAddress) {
    console.error("Set PRIVATE_KEY, RPC_URL and CONTRACT in .env");
    process.exit(1);
  }

  const { grantVerifier } = argv;
  if (!grantVerifier) {
    console.error("Usage: node grantRoles.js --grantVerifier 0xVerifierAddress");
    process.exit(1);
  }

  const provider = new (require("ethers")).providers.JsonRpcProvider(rpc);
  const wallet = new (require("ethers")).Wallet(adminKey, provider);
  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new (require("ethers")).Contract(contractAddress, abi, wallet);

  const tx = await contract.grantVerifier(grantVerifier);
  const rc = await tx.wait();
  console.log("GrantVerifier tx:", rc.transactionHash);
}

main().catch(console.error);
