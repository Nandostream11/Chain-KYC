// utils/ipfs.cjs
const fs = require("fs");
const path = require("path");
const filetype = require("mime-types");

// dynamic import for Helia (ESM) inside CommonJS
async function getHelia() {
  const { createHelia } = await import("helia");
  const { unixfs } = await import("@helia/unixfs");
  return { createHelia, unixfs };
}

let heliaInstance = null;
let ufsInstance = null;

async function init() {
  if (!heliaInstance) {
    const { createHelia, unixfs } = await getHelia();
    heliaInstance = await createHelia();
    ufsInstance = unixfs(heliaInstance);
  }
  return { ufs: ufsInstance };
}

async function uploadFile(filepath) {
  const { ufs } = await init();
  const bytes = fs.readFileSync(filepath);
  const cid = await ufs.addBytes(bytes);
  return cid.toString();
}

async function uploadJSON(obj) {
  const { ufs } = await init();
  const bytes = Buffer.from(JSON.stringify(obj, null, 2));
  const cid = await ufs.addBytes(bytes);
  return cid.toString();
}

async function downloadFile(cid, utf8 = false) {
  const { ufs } = await init();
  const bytes = [];
  for await (const chunk of ufs.cat(cid)) bytes.push(chunk);
  const buf = Buffer.concat(bytes);
  return utf8 ? buf.toString("utf8") : buf;
}

module.exports = {
  uploadFile,
  uploadJSON,
  downloadFile
};
