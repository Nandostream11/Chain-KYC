// scripts/grantRoles.cjs
require("dotenv").config();
const minimist = require("minimist");
const ethers = require("ethers");

const argv = minimist(process.argv.slice(2), { string: ["grantVerifier"] });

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
    console.error("Usage: node grantRoles.cjs --grantVerifier 0xVerifierAddress");
    process.exit(1);
  }

  console.log("Granting VERIFIER_ROLE to:", grantVerifier);

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(adminKey, provider);

  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  // Compute the keccak256 hash of "VERIFIER_ROLE"
  const VERIFIER_ROLE = ethers.keccak256(
    ethers.toUtf8Bytes("VERIFIER_ROLE")
  );

  // Grant the role
  const tx = await contract.grantRole(VERIFIER_ROLE, grantVerifier);
  const rc = await tx.wait();

  console.log("Role granted successfully.");
  console.log("Transaction:", rc.hash);
}

main().catch(console.error);
