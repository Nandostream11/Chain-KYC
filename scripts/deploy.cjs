// scripts/deploy.cjs
require("dotenv").config();
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const admin = process.env.ADMIN;

  const verifierPath = path.resolve("verifier.cjs");
  const verifierCode = fs.readFileSync(verifierPath, "utf8");
  const codeHash = ethers.keccak256(ethers.toUtf8Bytes(verifierCode));

  console.log("Verifier codeHash:", codeHash);

  const KYC = await ethers.getContractFactory("KYC");
  const kyc = await KYC.deploy(admin, codeHash);

  await kyc.waitForDeployment();
  console.log("KYC deployed at:", await kyc.getAddress());
}

main().catch(console.error);
