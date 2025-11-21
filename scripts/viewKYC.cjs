// scripts/viewKYC.cjs
const ethers = require("ethers");
const minimist = require("minimist");
require("dotenv").config();
const fs = require("fs");

const argv = minimist(process.argv.slice(2), {
  string: ["subject"]
});

async function main() {
  const subject = argv.subject;
  if (!subject) {
    console.error("Usage: node viewKYC.cjs --subject=0xUSER");
    process.exit(1);
  }

  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new ethers.Contract(process.env.CONTRACT, abi, provider);

  try {
    const data = await contract.getKYCBySubject(subject);

    console.log("===== KYC RECORD =====");
    console.log("ID:", data.id.toString());
    console.log("Subject:", data.subject);
    console.log("MetadataCID:", data.metadataCID);
    console.log("ReportCID:", data.reportCID);
    console.log("Status:", ["None", "Pending", "Verified", "Rejected", "Revoked"][data.status]);
    console.log("Risk:", ["Low", "Medium", "High"][data.risk]);
    console.log("Created:", new Date(Number(data.createdAt) * 1000));
    console.log("Updated:", new Date(Number(data.updatedAt) * 1000));
    console.log("Next Renewal:", data.nextRenewal.toString());
  } catch (err) {
    console.error("❌ Error reading KYC:", err.message);
  }
}

main();
