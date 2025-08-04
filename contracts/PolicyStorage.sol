// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract PolicyStorage {
    // Structure to store policy information
    struct Policy {
        bytes32 policyHash;
        address policyHolder;
        uint256 timestamp;
        bool isActive;
    }
    
    // Mapping from policy ID to Policy
    mapping(uint256 => Policy) public policies;
    
    // Mapping from policy hash to policy ID
    mapping(bytes32 => uint256) public hashToId;
    
    // Counter for policy IDs
    uint256 public policyCounter;
    
    // Owner of the contract (insurance company)
    address public owner;
    
    // Events
    event PolicyStored(uint256 indexed policyId, bytes32 indexed policyHash, address indexed policyHolder);
    event PolicyDeactivated(uint256 indexed policyId);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier validPolicyId(uint256 _policyId) {
        require(_policyId > 0 && _policyId <= policyCounter, "Invalid policy ID");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        policyCounter = 0;
    }
    
    /**
     * Store a new policy hash
     * @param _policyHash Hash of the policy document
     * @param _policyHolder Address of the policy holder
     */
    function storePolicy(bytes32 _policyHash, address _policyHolder) public onlyOwner returns (uint256) {
        require(_policyHash != bytes32(0), "Policy hash cannot be empty");
        require(_policyHolder != address(0), "Policy holder address cannot be zero");
        require(hashToId[_policyHash] == 0, "Policy hash already exists");
        
        policyCounter++;
        
        policies[policyCounter] = Policy({
            policyHash: _policyHash,
            policyHolder: _policyHolder,
            timestamp: block.timestamp,
            isActive: true
        });
        
        hashToId[_policyHash] = policyCounter;
        
        emit PolicyStored(policyCounter, _policyHash, _policyHolder);
        
        return policyCounter;
    }
    
    /**
     * Verify if a policy hash exists and is active
     * @param _policyHash Hash to verify
     */
    function verifyPolicy(bytes32 _policyHash) public view returns (bool exists, bool isActive, address policyHolder) {
        uint256 policyId = hashToId[_policyHash];
        
        if (policyId == 0) {
            return (false, false, address(0));
        }
        
        Policy memory policy = policies[policyId];
        return (true, policy.isActive, policy.policyHolder);
    }
    
    /**
     * Get policy details by ID
     * @param _policyId Policy ID to retrieve
     */
    function getPolicy(uint256 _policyId) public view validPolicyId(_policyId) returns (
        bytes32 policyHash,
        address policyHolder,
        uint256 timestamp,
        bool isActive
    ) {
        Policy memory policy = policies[_policyId];
        return (policy.policyHash, policy.policyHolder, policy.timestamp, policy.isActive);
    }
    
    /**
     * Deactivate a policy
     * @param _policyId Policy ID to deactivate
     */
    function deactivatePolicy(uint256 _policyId) public onlyOwner validPolicyId(_policyId) {
        policies[_policyId].isActive = false;
        emit PolicyDeactivated(_policyId);
    }
    
    /**
     * Get total number of policies
     */
    function getTotalPolicies() public view returns (uint256) {
        return policyCounter;
    }
}