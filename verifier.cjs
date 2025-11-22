
/**
 * verifier.cjs
 *
 * Canonical deterministic KYC Verifier module.
 * - Performs OCR
 * - Validates PAN format
 * - Performs face comparison
 * - Generates structured verification result
 * - DOES NOT interact with blockchain or IPFS
 *
 * IMPORTANT:
 *   The keccak256 hash of this file must match
 *   the approvedVerifierCodeHash stored on-chain.
 */

const path = require("path");

// Local deterministic utilities (bundled via Option A)
const { runOCR } = require(path.join(__dirname, "scripts", "utils", "ocr.cjs"));
const { verifyPAN } = require(path.join(__dirname, "scripts", "utils", "verifyPAN.cjs"));
const { faceMatch } = require(path.join(__dirname, "scripts", "utils", "faceMatch.cjs"));

/**
 * verify(panImageBuffer, selfieBuffer, metadata)
 *
 * Inputs:
 *  - panImageBuffer: Buffer of PAN card image (binary)
 *  - selfieBuffer: Buffer of selfie image (binary)
 *  - metadata: object (parsed metadata.json)
 *
 * Output:
 *  - deterministic verification result object
 */
module.exports.verify = async function (panImageBuffer, selfieBuffer, metadata) {
  const start = Date.now();

  // 1) Run OCR on PAN image
  const ocr = await runOCR(panImageBuffer);

  // 2) Validate PAN format
  const panRaw = ocr.PAN || ocr.pan || "";
  const panCheck = await verifyPAN(panRaw);

  // 3) Face matching
  const face = await faceMatch(panImageBuffer, selfieBuffer);

  // 4) Build deterministic verification result
  //    Keep keys stable and order-insensitive for JSON serialization.
  const result = {
    verifiedAt: Date.now(),
    durationMs: Date.now() - start,
    ocr: {
      PAN: panRaw || null,
      name: ocr.name || null
    },
    panCheck: {
      valid: !!(panCheck && panCheck.valid),
      pan: panRaw || null
    },
    face: {
      score: typeof face === "object" && ("score" in face) ? face.score : (typeof face === "number" ? face : 0),
      match: typeof face === "object" ? !!face.match : !!(face >= 0.75),
      reason: (typeof face === "object" && face.reason) ? face.reason : null
    },
    metadataSummary: {
      // include deterministic metadata keys list (sorted)
      keys: Array.isArray(metadata) ? [] : Object.keys(metadata || {}).sort()
    },
    finalDecision:
      ( (typeof face === "object" ? !!face.match : (face >= 0.75)) && (panCheck && panCheck.valid) )
        ? "PASS" : "FAIL"
  };

  return result;
};
