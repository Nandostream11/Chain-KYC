const ethers = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const KYC = await ethers.getContractFactory("KYC");
  const kyc = await KYC.deploy(deployer.address);   // constructor(admin)

  await kyc.waitForDeployment();  // ethers v6 replacement for .deployed()

  console.log("KYC deployed at:", await kyc.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
