const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("KYCModule", (m) => {
  const kyc = m.contract("KYC");
  return { kyc };
});
