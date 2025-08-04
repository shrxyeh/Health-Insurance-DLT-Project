const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

// Connect to private blockchain
const web3 = new Web3('http://localhost:8545');

async function main() {
    try {
        console.log(' Connecting to Ethereum private chain...');
        
        // Test connection
        const isConnected = await web3.eth.net.isListening();
        if (!isConnected) {
            throw new Error('Cannot connect to Ethereum node. Make sure Ganache is running on port 8545');
        }
        console.log('✅ Connected to private blockchain');
        
        // Get accounts
        const accounts = await web3.eth.getAccounts();
        if (accounts.length === 0) {
            throw new Error('No accounts found. Make sure Ganache is running with accounts');
        }
        
        const owner = accounts[0];
        const policyHolder = accounts[1];
        
        console.log('\n Account Information:');
        console.log('Owner:', owner);
        console.log('Policy Holder:', policyHolder);
        
        // Load contract ABI and address
        const contractPath = path.join(__dirname, '../build/contracts/PolicyStorage.json');
        if (!fs.existsSync(contractPath)) {
            throw new Error('Contract not found. Run "truffle migrate" first');
        }
        
        const contractData = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
        
        const networkId = await web3.eth.net.getId();
        const deployedNetwork = contractData.networks[networkId];
        
        if (!deployedNetwork) {
            throw new Error(`Contract not deployed on network ${networkId}. Run "truffle migrate" first`);
        }
        
        const contractAddress = deployedNetwork.address;
        console.log('\n Contract Information:');
        console.log('Contract Address:', contractAddress);
        console.log('Network ID:', networkId);
        
        // Create contract instance
        const contract = new web3.eth.Contract(contractData.abi, contractAddress);
        
        // Create a sample policy hash
        const policyData = `Policy-${Date.now()}-John-Doe-Health-Insurance`;
        const policyHash = web3.utils.keccak256(policyData);
        
        console.log('\n --- Storing New Policy ---');
        console.log('Policy Data:', policyData);
        console.log('Policy Hash:', policyHash);
        
        const existingPolicy = await contract.methods.verifyPolicy(policyHash).call();
        
        if (existingPolicy.exists) {
            console.log('  Policy already exists!');
        } else {
            // Store policy
            console.log(' Storing policy on blockchain...');
            const result = await contract.methods.storePolicy(policyHash, policyHolder).send({
                from: owner,
                gas: 500000,
                gasPrice: web3.utils.toWei('20', 'gwei')
            });
            
            console.log('✅ Policy stored successfully!');
            console.log('Transaction Hash:', result.transactionHash);
            console.log('Gas Used:', result.gasUsed);
        }
        
        // Verify policy
        console.log('\n --- Verifying Policy ---');
        const verification = await contract.methods.verifyPolicy(policyHash).call();
        console.log('Policy exists:', verification.exists);
        console.log('Policy active:', verification.isActive);
        console.log('Policy holder:', verification.policyHolder);
        
        // Get total policies
        const totalPolicies = await contract.methods.getTotalPolicies().call();
        console.log('\n Total policies stored:', totalPolicies.toString());
        
        // Get policy details for the first policy (if exists)
        if (totalPolicies > 0) {
            const policyDetails = await contract.methods.getPolicy(1).call();
            console.log('\n --- First Policy Details ---');
            console.log('Policy Hash:', policyDetails.policyHash);
            console.log('Policy Holder:', policyDetails.policyHolder);
            console.log('Timestamp:', new Date(Number(policyDetails.timestamp) * 1000).toLocaleString());
            console.log('Is Active:', policyDetails.isActive);
        }
        
        // Test with an invalid hash
        console.log('\n❌ --- Testing Invalid Policy ---');
        const invalidHash = web3.utils.keccak256('Invalid-Policy-Data');
        const invalidVerification = await contract.methods.verifyPolicy(invalidHash).call();
        console.log('Invalid policy exists:', invalidVerification.exists);
        
        console.log('\n🎉 All tests completed successfully!');
        
    } catch (error) {
        console.error(' Error:', error.message);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n Shutting down gracefully...');
    process.exit(0);
});

main();