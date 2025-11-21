// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract KYC is AccessControl {
    using Counters for Counters.Counter;
    Counters.Counter private _kycIds;

    bytes32 public constant ADMIN_ROLE = DEFAULT_ADMIN_ROLE;
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    enum KYCStatus { None, Pending, Verified, Rejected, Revoked }
    enum RiskLevel { Low, Medium, High }

    struct KYCRecord {
        uint256 id;
        address subject;
        string metadataCID;
        string reportCID;
        bytes32 verificationHash; // ⭐ NEW
        KYCStatus status;
        RiskLevel risk;
        uint256 createdAt;
        uint256 updatedAt;
        uint256 nextRenewal;
    }

    mapping(uint256 => KYCRecord) private kycById;
    mapping(address => uint256) public idBySubject;
    mapping(RiskLevel => uint256) public renewalInterval;

    // ⭐ UPDATED EVENTS
    event KYCCreated(uint256 indexed id, address indexed subject, RiskLevel risk, string metadataCID);
    event KYCSubmitted(uint256 indexed id, address indexed subject, string metadataCID);
    event KYCVerified(uint256 indexed id, address indexed verifier, string reportCID, bytes32 verificationHash, uint256 nextRenewal);
    event KYCRejected(uint256 indexed id, address indexed verifier, string reasonCID, bytes32 verificationHash);
    event KYCRevoked(uint256 indexed id, address indexed admin, string reasonCID);
    event RiskIntervalUpdated(RiskLevel indexed risk, uint256 intervalSeconds);
    event RiskLevelUpdated(uint256 indexed id, RiskLevel oldRisk, RiskLevel newRisk);

    constructor(address admin) {
        _setupRole(ADMIN_ROLE, admin);
        _setupRole(VERIFIER_ROLE, admin);
        renewalInterval[RiskLevel.Low] = 365 days;
        renewalInterval[RiskLevel.Medium] = 180 days;
        renewalInterval[RiskLevel.High] = 90 days;
    }

    modifier existingRecord(uint256 kycId) {
        require(kycById[kycId].id != 0, "KYC: record does not exist");
        _;
    }

    modifier hasRecordFor(address subject) {
        require(idBySubject[subject] != 0, "KYC: no record for subject");
        _;
    }

    function createKYCRecord(address subject, RiskLevel risk, string calldata initialMetadataCID)
        external
        onlyRole(ADMIN_ROLE)
        returns (uint256)
    {
        require(idBySubject[subject] == 0, "KYC: record exists");

        _kycIds.increment();
        uint256 newId = _kycIds.current();

        kycById[newId] = KYCRecord({
            id: newId,
            subject: subject,
            metadataCID: initialMetadataCID,
            reportCID: "",
            verificationHash: bytes32(0), // ⭐ NEW
            status: bytes(initialMetadataCID).length > 0 ? KYCStatus.Pending : KYCStatus.None,
            risk: risk,
            createdAt: block.timestamp,
            updatedAt: block.timestamp,
            nextRenewal: 0
        });

        idBySubject[subject] = newId;
        emit KYCCreated(newId, subject, risk, initialMetadataCID);
        return newId;
    }

    function submitKYC(string calldata metadataCID)
        external
        hasRecordFor(msg.sender)
        returns (uint256)
    {
        uint256 id = idBySubject[msg.sender];
        KYCRecord storage rec = kycById[id];
        rec.metadataCID = metadataCID;
        rec.status = KYCStatus.Pending;
        rec.updatedAt = block.timestamp;
        emit KYCSubmitted(id, msg.sender, metadataCID);
        return id;
    }

    function submitKYCFor(address subject, string calldata metadataCID)
        external
        onlyRole(ADMIN_ROLE)
        hasRecordFor(subject)
        returns (uint256)
    {
        uint256 id = idBySubject[subject];
        KYCRecord storage rec = kycById[id];
        rec.metadataCID = metadataCID;
        rec.status = KYCStatus.Pending;
        rec.updatedAt = block.timestamp;
        emit KYCSubmitted(id, subject, metadataCID);
        return id;
    }

    // ⭐ UPDATED
    function verifyKYC(address subject, string calldata reportCID, bytes32 verificationHash)
        external
        onlyRole(VERIFIER_ROLE)
        hasRecordFor(subject)
    {
        uint256 id = idBySubject[subject];
        KYCRecord storage rec = kycById[id];

        rec.reportCID = reportCID;
        rec.verificationHash = verificationHash; // ⭐ NEW
        rec.status = KYCStatus.Verified;
        rec.updatedAt = block.timestamp;

        uint256 interval = renewalInterval[rec.risk];
        rec.nextRenewal = interval > 0 ? block.timestamp + interval : 0;

        emit KYCVerified(id, msg.sender, reportCID, verificationHash, rec.nextRenewal);
    }

    // ⭐ UPDATED
    function rejectKYC(address subject, string calldata reasonCID, bytes32 verificationHash)
        external
        onlyRole(VERIFIER_ROLE)
        hasRecordFor(subject)
    {
        uint256 id = idBySubject[subject];
        KYCRecord storage rec = kycById[id];

        rec.status = KYCStatus.Rejected;
        rec.reportCID = reasonCID;
        rec.verificationHash = verificationHash; // ⭐ NEW
        rec.updatedAt = block.timestamp;

        emit KYCRejected(id, msg.sender, reasonCID, verificationHash);
    }

    function revokeKYC(address subject, string calldata reasonCID)
        external
        onlyRole(ADMIN_ROLE)
        hasRecordFor(subject)
    {
        uint256 id = idBySubject[subject];
        KYCRecord storage rec = kycById[id];
        rec.status = KYCStatus.Revoked;
        rec.reportCID = reasonCID;
        rec.updatedAt = block.timestamp;
        rec.nextRenewal = 0;
        emit KYCRevoked(id, msg.sender, reasonCID);
    }

    // (rest unchanged)
    function updateRiskLevel(address subject, RiskLevel newRisk)
        external
        onlyRole(ADMIN_ROLE)
        hasRecordFor(subject)
    {
        uint256 id = idBySubject[subject];
        KYCRecord storage rec = kycById[id];
        RiskLevel oldRisk = rec.risk;
        rec.risk = newRisk;
        rec.updatedAt = block.timestamp;
        emit RiskLevelUpdated(id, oldRisk, newRisk);
    }

    function setRenewalInterval(RiskLevel risk, uint256 intervalSeconds)
        external
        onlyRole(ADMIN_ROLE)
    {
        renewalInterval[risk] = intervalSeconds;
        emit RiskIntervalUpdated(risk, intervalSeconds);
    }

    function getKYCBySubject(address subject) external view returns (KYCRecord memory) {
        uint256 id = idBySubject[subject];
        require(id != 0, "KYC: no record");
        return kycById[id];
    }

    function getKYCById(uint256 id) external view existingRecord(id) returns (KYCRecord memory) {
        return kycById[id];
    }

    function getNextRenewal(address subject) external view hasRecordFor(subject) returns (uint256) {
        uint256 id = idBySubject[subject];
        return kycById[id].nextRenewal;
    }

    function isDueForRenewal(address subject) external view hasRecordFor(subject) returns (bool) {
        uint256 id = idBySubject[subject];
        uint256 nr = kycById[id].nextRenewal;
        return (nr != 0 && block.timestamp >= nr);
    }

    function getRiskLevel(address subject) external view hasRecordFor(subject) returns (RiskLevel) {
        uint256 id = idBySubject[subject];
        return kycById[id].risk;
    }
}
