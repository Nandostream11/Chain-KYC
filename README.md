# Sample Hardhat Project

This project demonstrates a basic Hardhat use case. It comes with a sample contract, a test for that contract, and a Hardhat Ignition module that deploys that contract.

Try running some of the following tasks:

```shell
npx hardhat help
npx hardhat test
REPORT_GAS=true npx hardhat test
npx hardhat node
npx hardhat ignition deploy ./ignition/modules/Lock.cjs
```

# Chain-KYC (Terminal-only) — Quickstart

1. Install dependencies:
   - Node 18+, npm
   - Kubo (ipfs daemon)

2. In project root:
   npm install

3. Start IPFS:
   ipfs init
   ipfs daemon

4. Edit .env (copy .env.template -> .env):
   - RPC_URL (IIT Bhilai RPC)
   - PRIVATE_KEY (for deployer/admin)
   - CONTRACT (set after deploy)

5. Compile & deploy:
   npx hardhat compile
   npm run deploy
   (copy contract address to .env)

6. Admin: create records:
   node scripts/createRecord.cjs --subject <UserAddress> --risk Low --meta ""

7. Admin: grant verifier:
   node scripts/grantRoles.cjs --grantVerifier <VerifierAddress>

8. User: submit (use user's private key in env inline):
   PRIVATE_KEY=<UserPrivateKey> node scripts/submitKYC.cjs --doc data/id.jpg --selfie data/selfie.jpg

9. Verifier: run auto verification:
   PRIVATE_KEY=<VerifierPrivateKey> node scripts/autoVerify.cjs --subject <UserAddress>

10. Check status:
    node scripts/checkStatus.cjs --subject <UserAddress>

Reference: Hardhat setup guide (uploaded): /mnt/data/HardhatFullExecutionGuideDevanshVersion.txt


# Example Commands:
# Deploy contract:
npm run deploy
# Set CONTRACT address in .env to CONTRACT=<"YourDeployedContractAddress">

# Create KYC record(Admin):
node scripts/createRecord.cjs --subject=<UserAddress> --risk=High --meta=bafyCID123
# Upload KYC document to IPFS(User):
node scripts/uploadDocs.cjs --dir ./user-docs/
# Grant Verifier role(Admin):
node scripts/grantRoles.cjs --grantVerifier=<VerifierAddress>
# Submit KYC documents(User):
PRIVATE_KEY=<UserPrivateKey> node scripts/submitKYC.cjs --doc=data/id.jpg --selfie=data/selfie.jpg
# Auto-verify KYC(Verifier):
PRIVATE_KEY=<VerifierPrivateKey> node scripts/autoVerify.cjs --subject=<UserAddress>
# Check KYC status(anyone):
node scripts/checkStatus.cjs --subject <UserAddress>
# View KYC record(user/verifier/admin):
node scripts/viewKYC.cjs --subject=<UserAddress> 


- Anyone can fetch reportCID from the contract via getKYCBySubject()
- Download report.json from IPFS
- Compute keccak256(reportJson) and compare to verificationHash stored in the contract (or visible from the event KYCVerified), confirming immutability.