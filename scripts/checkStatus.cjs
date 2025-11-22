require("dotenv").config();
const argv = require("minimist")(process.argv.slice(2),{
  string: ["subject"]
});

async function main() {
  const rpc = process.env.RPC_URL;
  const contractAddress = process.env.CONTRACT;
  const { subject } = argv;

  if (!rpc || !contractAddress || !subject) {
    console.error("Usage: node checkStatus.js --subject 0xUser");
    process.exit(1);
  }

  const ethers = require("ethers");
  const provider = new ethers.JsonRpcProvider(rpc);
  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new ethers.Contract(contractAddress, abi, provider);

  const rec = await contract.getKYCBySubject(subject);
  const statuses = ["None","Pending","Verified","Rejected","Revoked"];
  console.log("Status:", statuses[rec.status]);
  console.log("MetadataCID:", rec.metadataCID);
  console.log("ReportCID:", rec.reportCID);
  console.log("NextRenewal:", rec.nextRenewal.toString());
  console.log("Risk:", rec.risk.toString()); // 0 Low,1 Medium,2 High
}

main().catch(console.error);
