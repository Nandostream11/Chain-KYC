const ethers = require("ethers");
const minimist = require("minimist");
require("dotenv").config();

// Force minimist to treat these as strings
const argv = minimist(process.argv.slice(2), {
  string: ["subject", "risk", "meta"]
});

async function main() {
  const adminKey = process.env.PRIVATE_KEY;
  const rpc = process.env.RPC_URL;
  const contractAddress = process.env.CONTRACT;

  if (!adminKey || !rpc || !contractAddress) {
    console.error("❌ Set PRIVATE_KEY, RPC_URL and CONTRACT in .env");
    process.exit(1);
  }

  const subject = argv.subject;
  const risk = argv.risk || "Low";
  const meta = argv.meta || "";

  if (!subject) {
    console.error("Usage:");
    console.error("node createRecord.cjs --subject=\"0x...\" --risk=Low --meta=CID");
    process.exit(1);
  }

  // Create provider & wallet
  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(adminKey, provider);

  // Load ABI
  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;

  // Contract
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  const riskEnum = { Low: 0, Medium: 1, High: 2 }[risk];

  console.log("📌 Creating KYC record...");
  console.log("Subject:", subject);
  console.log("Risk:", risk);

  const tx = await contract.createKYCRecord(subject, riskEnum, meta);
  const rc = await tx.wait();

  console.log("✅ KYC record created successfully!");
  console.log("Transaction:", rc.hash);
}

main().catch(console.error);
