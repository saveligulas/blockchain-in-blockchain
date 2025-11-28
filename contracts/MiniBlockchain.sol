// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MiniBlockchain {
    // ============ Data Structures ============
    
    struct Block {
        uint256 blockNumber;
        uint256 timestamp;
        bytes32 previousHash;
        bytes32 blockHash;
        address miner;
        string[] transactions;
        uint256 nonce;
    }
    
    // ============ State Variables ============
    
    Block[] public blockchain;
    mapping(uint256 => Block) public blocks;
    uint256 public chainLength;
    uint256 public miningReward = 0.001 ether;
    uint256 public difficulty = 2;
    
    string[] public pendingTransactions;
    
    // ============ Events ============
    
    event BlockMined(uint256 indexed blockNumber, address indexed miner, bytes32 blockHash);
    event TransactionSubmitted(address indexed sender, string data);
    
    // ============ Constructor ============
    
    constructor() {
        string[] memory genesisTransactions = new string[](1);
        genesisTransactions[0] = "Genesis Block";
        
        bytes32 genesisHash = keccak256(
            abi.encode(uint256(0), block.timestamp, bytes32(0), genesisTransactions, uint256(0))
        );
        
        Block memory genesisBlock = Block({
            blockNumber: 0,
            timestamp: block.timestamp,
            previousHash: bytes32(0),
            blockHash: genesisHash,
            miner: msg.sender,
            transactions: genesisTransactions,
            nonce: 0
        });
        
        blockchain.push(genesisBlock);
        blocks[0] = genesisBlock;
        chainLength = 1;
    }
    
    // ============ Transaction Functions ============
    
    function submitTransaction(string memory data) external {
        require(bytes(data).length > 0, "Transaction data cannot be empty");
        pendingTransactions.push(data);
        emit TransactionSubmitted(msg.sender, data);
    }
    
    function getPendingTransactionCount() external view returns (uint256) {
        return pendingTransactions.length;
    }
    
    // ============ Mining Functions ============
    
    function mineBlock(uint256 nonce) external {
        require(pendingTransactions.length > 0, "No pending transactions to mine");
        
        Block memory lastBlock = blockchain[chainLength - 1];
        
        bytes32 hash = calculateHash(
            chainLength,
            lastBlock.blockHash,
            pendingTransactions,
            nonce
        );
        
        require(isValidHash(hash), "Invalid proof of work");
        
        Block memory newBlock = Block({
            blockNumber: chainLength,
            timestamp: block.timestamp,
            previousHash: lastBlock.blockHash,
            blockHash: hash,
            miner: msg.sender,
            transactions: pendingTransactions,
            nonce: nonce
        });
        
        blockchain.push(newBlock);
        blocks[chainLength] = newBlock;
        chainLength++;
        
        delete pendingTransactions;
        
        emit BlockMined(newBlock.blockNumber, msg.sender, hash);
    }
    
    function calculateHash(
        uint256 blockNumber,
        bytes32 previousHash,
        string[] memory transactions,
        uint256 nonce
    ) public pure returns (bytes32) {
        return keccak256(abi.encode(blockNumber, previousHash, transactions, nonce));
    }
    
    function isValidHash(bytes32 hash) public view returns (bool) {
        uint256 target = uint256(hash);
        uint256 threshold = 2 ** (256 - difficulty);
        return target < threshold;
    }
    
    // ============ Query Functions ============
    
    function getBlock(uint256 blockNumber) external view returns (Block memory) {
        require(blockNumber < chainLength, "Block does not exist");
        return blocks[blockNumber];
    }
    
    function getLatestBlock() external view returns (Block memory) {
        return blockchain[chainLength - 1];
    }
    
    function validateChain() external view returns (bool) {
        for (uint256 i = 1; i < chainLength; i++) {
            if (blockchain[i].previousHash != blockchain[i - 1].blockHash) {
                return false;
            }
        }
        return true;
    }
    
    function getChainLength() external view returns (uint256) {
        return chainLength;
    }
    
    // ============ Admin Functions ============
    
    function setDifficulty(uint256 newDifficulty) external {
        require(newDifficulty > 0 && newDifficulty < 256, "Invalid difficulty");
        difficulty = newDifficulty;
    }
}
