const ethers = require("hardhat");

async function main() {
  const contractAddress = "0xC384C937Eb0C6877Ed45fAecbe751B4183e15d08";

  // Load deployed contract
  const kyc = await ethers.getContractAt("KYC", contractAddress);
  
  // The subject whose KYC you want to read/update
  const subject = "0x1234567890123456789012345678901234567890";

  console.log("Reading KYC record for:", subject);

  try {
    const rec = await kyc.getKYCBySubject(subject);
    console.log("\n--- Existing KYC Record ---");
    console.log("ID:", rec.id.toString());
    console.log("Status:", rec.status);
    console.log("Risk Level:", rec.risk);
    console.log("Metadata CID:", rec.metadataCID);
    console.log("Report CID:", rec.reportCID);
    console.log("Next Renewal:", rec.nextRenewal.toString());
  } catch (e) {
    console.log("No record found. Create one using createKYCRecord().");
  }

  // ---------------------------------------------
  // Example: Submit new KYC metadata (user action)
  // ---------------------------------------------
  console.log("\nSubmitting new metadata...");

  const submitTx = await kyc.submitKYC("ipfs://new-metadata-cid-123");
  await submitTx.wait();

  console.log("KYC metadata submitted.");

  // ---------------------------------------------
  // Example: Verify KYC (VERIFIER ROLE required)
  // ---------------------------------------------
  console.log("\nVerifying KYC...");

  const verifyTx = await kyc.verifyKYC(
    subject,
    "ipfs://kyc-report-cid-987"
  );
  await verifyTx.wait();

  console.log("KYC verified.");

  // ---------------------------------------------
  // Read updated record
  // ---------------------------------------------
  const updated = await kyc.getKYCBySubject(subject);

  console.log("\n--- Updated KYC Record ---");
  console.log("ID:", updated.id.toString());
  console.log("Status:", updated.status);       // 2 = Verified
  console.log("Risk Level:", updated.risk);
  console.log("Report CID:", updated.reportCID);
  console.log("Next Renewal:", updated.nextRenewal.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});