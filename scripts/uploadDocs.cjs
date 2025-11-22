// scripts/uploadDocs.cjs
const fs = require("fs");
const path = require("path");
const minimist = require("minimist");
const { uploadFile, uploadJSON } = require("./utils/ipfs.cjs");

const argv = minimist(process.argv.slice(2), { string: ["dir"] });

async function main() {
  const dir = argv.dir;
  if (!dir) {
    console.error("Usage: node scripts/uploadDocs.cjs --dir=./user-docs/");
    process.exit(1);
  }

  const files = ["selfie.jpg", "pan.jpg", "address.txt"];
  const metadata = {};

  console.log("Uploading documents from:", dir);

  for (const f of files) {
    const filePath = path.join(dir, f);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing file: ${filePath}`);
      process.exit(1);
    }
    const cid = await uploadFile(filePath);
    metadata[f] = cid;
    console.log(`Uploaded ${f}: ${cid}`);
  }

  metadata.timestamp = Date.now();
  fs.writeFileSync("metadata.json", JSON.stringify(metadata, null, 2));
  const metaCID = await uploadJSON(metadata);

  console.log("\nMetadata saved locally (metadata.json) and uploaded to Helia.");
  console.log("Local metadata.json path:", path.resolve("metadata.json"));
  console.log("Metadata CID:", metaCID);
}

main().catch(err => {
  console.error("uploadDocs error:", err);
  process.exit(1);
});
