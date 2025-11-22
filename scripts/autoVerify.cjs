// scripts/autoVerify.cjs
require("dotenv").config();
const minimist = require("minimist");
const path = require("path");
const fs = require("fs");
const ethers = require("ethers");

// utils (Helia-based IPFS)
const { downloadFile, uploadJSON } = require("./utils/ipfs.cjs");
const { runOCR } = require("./utils/ocr.cjs");
const { faceMatch } = require("./utils/faceMatch.cjs");
const { verifyPAN } = require("./utils/verifyPAN.cjs");

// CLI args
const argv = minimist(process.argv.slice(2), {
  string: ["subject", "contract", "code", "metadataPath"]
});

async function main() {
  console.log("\n=== 🔍 AUTO VERIFICATION SCRIPT STARTED ===\n");

  const subject = argv.subject;
  const metadataPath = argv.metadataPath;
  const contractAddress = argv.contract || process.env.CONTRACT;
  const rpc = process.env.RPC_URL;
  const verifierKey = process.env.PRIVATE_KEY;
  const codePath = argv.code || path.resolve("verifier.cjs");   // <— IMPORTANT

  if (!subject || !metadataPath) {
    console.error("❌ Usage: node autoVerify.cjs --subject 0xUser --metadataPath=metadata.json");
    process.exit(1);
  }

  // -----------------------------------------------
  // 1. Blockchain Connection
  // -----------------------------------------------
  console.log("[1/12] Connecting to blockchain...");

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(verifierKey, provider);
  const abi = require("../artifacts/contracts/KYC.sol/KYC.json").abi;
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  console.log("     ✔ Connected as verifier:", wallet.address);


  // -----------------------------------------------
  // 2. Load metadata.json
  // -----------------------------------------------
  console.log("\n[2/12] Loading metadata.json...");

  if (!fs.existsSync(metadataPath)) {
    console.error("❌ metadata.json not found at:", metadataPath);
    process.exit(1);
  }

  const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
  console.log("     ✔ Loaded metadata:", metadataPath);


  // -----------------------------------------------
  // 3. Extract document CIDs
  // -----------------------------------------------
  console.log("\n[3/12] Extracting CIDs from metadata...");

  const selfieCid = metadata["selfie.jpg"];
  const panCid = metadata["pan.jpg"];

  if (!selfieCid || !panCid) {
    console.error("❌ Missing required CIDs. Keys found:", Object.keys(metadata));
    process.exit(1);
  }

  console.log("     ✔ selfie CID:", selfieCid);
  console.log("     ✔ pan CID:", panCid);


  // -----------------------------------------------
  // 4–5. Download files from Helia
  // -----------------------------------------------
  console.log("\n[4/12] Downloading PAN...");
  const idBuf = await downloadFile(panCid, false);
  console.log("     ✔ PAN downloaded");

  console.log("\n[5/12] Downloading selfie...");
  const selfieBuf = await downloadFile(selfieCid, false);
  console.log("     ✔ Selfie downloaded");


  // -----------------------------------------------
  // 6. OCR
  // -----------------------------------------------
  console.log("\n[6/12] Running OCR...");
  const ocrResult = await runOCR(idBuf);
  console.log("     ✔ OCR result:", ocrResult);


  // -----------------------------------------------
  // 7. PAN check
  // -----------------------------------------------
  console.log("\n[7/12] Checking PAN format...");
  const panCheck = await verifyPAN(ocrResult.PAN || ocrResult.pan || "");
  console.log("     ✔ PAN valid:", panCheck.valid);


  // -----------------------------------------------
  // 8. Face matching
  // -----------------------------------------------
  console.log("\n[8/12] Running face match...");
  const faceRes = await faceMatch(idBuf, selfieBuf);
  console.log("     ✔ Face match:", faceRes);


  // -----------------------------------------------
  // 9. Build verification report + hash
  // -----------------------------------------------
  console.log("\n[9/12] Building verification report...");

  const report = {
    subject,
    timestamp: Date.now(),
    metadata,
    ocr: ocrResult,
    panCheck,
    face: faceRes
  };

  const verificationHash = ethers.keccak256(
    ethers.toUtf8Bytes(JSON.stringify(report))
  );

  console.log("     ✔ verificationHash:", verificationHash);


  // -----------------------------------------------
  // 10. Compute codeHash from verifier.cjs
  // -----------------------------------------------
  console.log("\n[10/12] Computing codeHash...");

  let codeHash = ethers.ZeroHash;

  if (fs.existsSync(codePath)) {
    const codeBytes = fs.readFileSync(codePath, "utf8");
    codeHash = ethers.keccak256(ethers.toUtf8Bytes(codeBytes));
    console.log("     ✔ Computed codeHash:", codeHash);
  } else {
    console.error("❌ verifier.cjs missing — cannot compute codeHash.");
    process.exit(1);
  }

  // Chain enforcement — ADD THIS:
  const approved = await contract.approvedVerifierCodeHash();
  if (approved !== codeHash) {
    console.error("\n❌ CRITICAL: Verifier code hash mismatch!");
    console.error("   approved on chain:", approved);
    console.error("   local codeHash:   ", codeHash);
    console.error("\n   Fix: Redeploy contract with new codeHash OR use the canonical verifier.cjs\n");
    process.exit(1);
  }


  // -----------------------------------------------
  // 11. Upload verification report to IPFS
  // -----------------------------------------------
  console.log("\n[11/12] Uploading report to IPFS...");
  const reportCID = await uploadJSON(report);
  console.log("     ✔ Report CID:", reportCID);


  // -----------------------------------------------
  // 12. Send verification to contract
  // -----------------------------------------------
  console.log("\n[12/12] Final decision & transaction...");

  const passed = faceRes.match === true && panCheck.valid === true;

  if (passed) {
    console.log("     ✔ PASSED — calling verifyKYC()...");
    const tx = await contract.verifyKYC(subject, reportCID, verificationHash, codeHash);
    const rc = await tx.wait();
    console.log("\n🎉 verifyKYC TX:", rc.hash);
  } else {
    console.log("     ❌ FAILED — calling rejectKYC()...");
    const tx = await contract.rejectKYC(subject, reportCID, verificationHash, codeHash);
    const rc = await tx.wait();
    console.log("\n🚫 rejectKYC TX:", rc.hash);
  }

  console.log("\n=== ✅ Verification complete ===\n");
}

// FATAL ERROR HANDLER
main().catch(err => {
  console.error("\n❌ FATAL ERROR:", err);
  process.exit(1);
});
