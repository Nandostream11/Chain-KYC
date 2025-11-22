// scripts/deploy.cjs
require("dotenv").config();
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {

  const admin = process.env.ADMIN;
  if (!admin) {
    throw new Error("Missing ADMIN=0x... in .env");
  }

  console.log("Admin:", admin);

  // -------------------------------
  // Load & hash verifier.cjs
  // -------------------------------
  const verifierPath = path.resolve("verifier.cjs");
  if (!fs.existsSync(verifierPath)) {
    throw new Error("verifier.cjs not found!");
  }

  const verifierCode = fs.readFileSync(verifierPath, "utf8");
  const codeHash = ethers.keccak256(ethers.toUtf8Bytes(verifierCode));

  console.log("Verifier codeHash:", codeHash);

  // -------------------------------
  // Deploy Contract
  // -------------------------------
  const KYC = await ethers.getContractFactory("KYC");

  console.log("Deploying KYC contract...");
  const kyc = await KYC.deploy(admin, codeHash);

  await kyc.waitForDeployment();
  const address = await kyc.getAddress();

  console.log("KYC deployed at:", address);
}

main().catch(console.error);
