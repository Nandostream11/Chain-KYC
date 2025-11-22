// scripts/submitKYC.cjs
require("dotenv").config();
const minimist = require("minimist");

const argv = minimist(process.argv.slice(2), {
  string: ["metadataCID"]
});

async function main() {
  const metadataCID = argv.metadataCID;

  if (!metadataCID) {
    console.error("Usage: node submitKYC.cjs --metadataCID=<cid>");
    process.exit(1);
  }

  const rpc = process.env.RPC_URL;
  const key = process.env.PRIVATE_KEY;
  const contractAddress = process.env.CONTRACT;

  if (!rpc || !key || !contractAddress) {
    console.error("Set RPC_URL, PRIVATE_KEY, CONTRACT in .env");
    process.exit(1);
  }

  const ethers = require("ethers");

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(key, provider);

  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  console.log("📌 Submitting KYC for:", wallet.address);
  console.log("MetadataCID:", metadataCID);

  const tx = await contract.submitKYC(metadataCID);
  const rc = await tx.wait();

  console.log("✅ Submitted successfully");
  console.log("Tx hash:", rc.hash);
}

main().catch(console.error);
