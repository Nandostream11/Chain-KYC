# **Chain-KYC: Decentralized Risk-Categorized KYC System (Hardhat + IPFS + Helia)**

Chain-KYC is a fully on-chain KYC-record system designed to be:

* **Decentralized**
* **Tamper-proof**
* **Auditable**
* **Transparent**
* **Role-controlled**
* **File-light using IPFS CIDs**
* **Verifiable with deterministic code integrity**

It uses:

* **IIT Bhilai Blockchain** (as the smart contract network)
* **Hardhat v2**
* **Solidity (AccessControl)**
* **IPFS via Helia HTTP API**
* **Local scripts for Admin, User & Verifier flows**
* **CodeHash Attestation** to prevent verifier tampering

---

# # 🚀 **Core Idea**

Only **CIDs** of documents (PAN, Selfie, Address Proof, etc.) and **verification results** are stored on-chain.

All heavy data—images, extracted OCR text, face-matching results, and detailed verification logs—lives on **IPFS**.

**Smart contract = Source of truth + Audit ledger**
**Verifier Script = Deterministic, hash-verified, trusted logic**

---

# # 🧱 **Architecture**

```
User (Uploads Docs)
        |
        v
+----------------+
|   Helia IPFS   |
|  (CIDs only)   |
+----------------+
        |
        | metadataCID
        v
+-------------------------+
|   Chain-KYC Contract    |
|  - Risk level           |
|  - Status               |
|  - metadataCID          |
|  - reportCID            |
|  - verificationHash     |
|  - approvedVerifierCode |
+-------------------------+
        ^
        |
+--------------------------+
| Verifier Node (local)    |
| - Fetch docs via IPFS    |
| - OCR + PAN check        |
| - Face match             |
| - Build Report JSON      |
| - Upload report.json     |
| - Call verifyKYC()       |
+--------------------------+
```

---

# # 🔐 **Security Approach**

### ## 1. **Roles**

| Role         | Capabilities                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------- |
| **ADMIN**    | Create KYC records, set risk, set renewal intervals, approve verifier codeHash, grant VERIFIER_ROLE |
| **USER**     | Upload documents, submit metadataCID                                                                |
| **VERIFIER** | Perform automated verification & call verifyKYC/rejectKYC                                           |

---

### ## 2. **Report Integrity (verificationHash)**

Every verification produces a JSON report:

```
{
  ocr: {...},
  panCheck: {...},
  face: {...},
  ...
}
```

Hash:

```
keccak256(reportJSON)
```

Stored on-chain → prevents manipulation.

---

### ## 3. **CodeHash Attestation**

The verifier script must not be modified locally.

So the contract stores:

```
approvedVerifierCodeHash
```

During verifyKYC():

```
require(codeHash == approvedVerifierCodeHash)
```

Any tampering results in **automatic rejection**.

---

# # 📦 **Folder Structure**

```
Chain-KYC/
│
├── contracts/
│   └── KYC.sol
│
├── scripts/
│   ├── autoVerify.cjs
│   ├── createRecord.cjs
│   ├── submitKYC.cjs
│   ├── viewKYC.cjs
│   ├── uploadDocs.cjs
│   ├── checkStatus.cjs
│   ├── grantRoles.cjs
│   └── utils/
│       ├── ipfs.cjs
│       ├── faceMatch.cjs
│       ├── ocr.cjs
│       └── verifyPAN.cjs
│
├── verifier.cjs (canonical script)
├── hardhat.config.cjs
├── package.json
└── README.md
```

---

# # ⚙️ **Deployment & Usage Instructions**

---

# ## 1️⃣ **Deploy Contract** (Admin)

```
npm install
npx hardhat compile
npm run deploy
```

Copy the deployed contract address and store in your `.env`
```
RPC_URL=<NetworkRPCUrl>
PRIVATE_KEY=<YourAdminPrivateKey>
ADMIN=<YourAdminEOAAddress>
CONTRACT=<YourContractAddress>
```
---
In terminal: 
ipfs init
ipfs daemon

# ## 2️⃣ **Create KYC record (Admin)**
```
node scripts/createRecord.cjs --subject=<UserAddress> --risk=High --meta=bafyCID123
```

Creates an empty KYC slot for the user.

---

# ## 3️⃣ **User Uploads Documents to IPFS**

Directory must contain:

```
user-docs/
 ├── selfie.jpg
 ├── pan.jpg
 └── address.txt
```

Upload:

```
node scripts/uploadDocs.cjs --dir ./user-docs/
```

Outputs:

```
metadata.json
metadataCID
```

---

# ## 4️⃣ **Grant Verifier Role (Admin)**

```
node scripts/grantRoles.cjs --grantVerifier=<VerifierAddress>
```

---

# ## 5️⃣ **Submit KYC metadataCID (User)**

```
node scripts/submitKYC.cjs --metadataCID=<CID>
```

---

# ## 6️⃣ **Auto-Verification (Verifier)**

Runs OCR + PAN check + face match + report generation + codeHash attestation.

```
node scripts/autoVerify.cjs \
  --subject=<UserAddress> \
  --metadataPath=./metadata.json \
  --code=./verifier.js
```
Outputs:
✔ Download docs from IPFS
✔ Run OCR (stub)
✔ Run PAN format check
✔ Run face match
✔ Build a JSON report
✔ Upload report.json to IPFS
✔ Call verifyKYC() or rejectKYC()

---

# ## 7️⃣ **Check KYC Status (Anyone)**

```
node scripts/checkStatus.cjs --subject=<UserAddress>
```

---

# ## 8️⃣ **View Full KYC Record (Admin/User/Verifier)**

```
node scripts/viewKYC.cjs --subject=<UserAddress>
```

---

# # 🔍 **Manual Transparency Validation (Anyone)**

Anyone can:

### 1. Fetch user record:

```
getKYCBySubject()
```

### 2. Retrieve:

* `reportCID`
* `verificationHash`

### 3. Download report from IPFS:

```
ipfs cat <reportCID>
```

### 4. Locally compute:

```
keccak256(report.json)
```

### 5. Compare with:

* `verificationHash` stored on-chain
* Event `KYCVerified`

If both match → verification is **cryptographically proven**.

---

# # 📘 **Approach Summary**

### ✔ Minimal-storage blockchain design

Only CIDs + hashes stored on-chain → extremely efficient.

### ✔ Backend-less design

Everything runs through terminal scripts → portable & transparent.

### ✔ Deterministic verification

`verifier.js` acts as the *canonical* verification engine.

### ✔ CodeHash attestation

Smart contract enforces that verification only comes from an *approved* script.

### ✔ No heavy data on-chain

IPFS handles all files; the chain only manages pointers + integrity hashes.

### ✔ Decentralized KYC reuse

Once verified, a user can share their **ReportCID** with:

* Banks
* Exchanges
* Institutions

Anyone can cryptographically validate the identity **without re-verifying**.

# # ✅ **Verification Logic Summary**
- Anyone can fetch reportCID from the contract via getKYCBySubject()
- Download report.json from IPFS
- Compute keccak256(reportJson) and compare to verificationHash stored in the contract (or visible from the event KYCVerified), confirming immutability.
