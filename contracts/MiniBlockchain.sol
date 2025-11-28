// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MiniBlockchain
 * @dev A blockchain implementation stored within Ethereum smart contracts.
 * Includes PoW mining, transaction pools, and commit metadata tracking.
 */
contract MiniBlockchain {
    
    // ============ STRUCTS ============
    
    struct Block {
        uint256 blockNumber;
        uint256 timestamp;
        bytes32 previousHash;
        bytes32 blockHash;
        address miner;
        string[] transactions;
        uint256 nonce;
    }

    struct CommitMetadata {
        address developer;
        bytes20 commitHash;
        bytes32 repoId;
        uint32 filesChanged;
        uint32 linesAdded;
        uint32 linesRemoved;
        bytes32 messageHash;
        uint256 timestamp;
    }

    // ============ STATE VARIABLES ============

    Block[] public blockchain;
    string[] public pendingTransactions;
    CommitMetadata[] public commits;

    uint256 public difficulty = 2;
    uint256 public miningReward = 1 ether;

    mapping(bytes32 => bool) private commitExists;
    mapping(address => uint256) public commitsByDeveloper;
    mapping(address => uint256) public totalLinesAddedByDeveloper;
    mapping(address => uint256) public totalLinesRemovedByDeveloper;
    mapping(address => uint256) public totalFilesChangedByDeveloper;

    // ============ EVENTS ============

    event TransactionSubmitted(address indexed sender, string data);
    event BlockMined(uint256 indexed blockNumber, address indexed miner, bytes32 blockHash);
    event CommitSubmitted(
        address indexed developer,
        bytes20 indexed commitHash,
        bytes32 indexed repoId,
        uint32 filesChanged,
        uint32 linesAdded,
        uint32 linesRemoved,
        bytes32 messageHash
    );
    event DifficultyChanged(uint256 newDifficulty);

    // ============ CONSTRUCTOR ============

    constructor() {
        // Create genesis block
        Block memory genesisBlock = Block({
            blockNumber: 0,
            timestamp: block.timestamp,
            previousHash: bytes32(0),
            blockHash: keccak256(abi.encodePacked(uint256(0), bytes32(0), "", uint256(0))),
            miner: msg.sender,
            transactions: new string[](0),
            nonce: 0
        });
        blockchain.push(genesisBlock);
    }

    // ============ TRANSACTION POOL ============

    function submitTransaction(string memory data) external {
        require(bytes(data).length > 0, "Transaction data cannot be empty");
        pendingTransactions.push(data);
        emit TransactionSubmitted(msg.sender, data);
    }

    function getPendingTransactions() external view returns (string[] memory) {
        return pendingTransactions;
    }

    function getPendingTransactionCount() external view returns (uint256) {
        return pendingTransactions.length;
    }

    // ============ MINING ============

    function mineBlock(uint256 nonce) external {
        require(pendingTransactions.length > 0, "No pending transactions to mine");

        uint256 blockNumber = blockchain.length;
        bytes32 previousHash = blockchain[blockNumber - 1].blockHash;
        bytes32 calculatedHash = calculateHash(blockNumber, previousHash, pendingTransactions, nonce);

        require(isValidHash(calculatedHash), "Invalid nonce: hash does not meet difficulty");

        Block memory newBlock = Block({
            blockNumber: blockNumber,
            timestamp: block.timestamp,
            previousHash: previousHash,
            blockHash: calculatedHash,
            miner: msg.sender,
            transactions: pendingTransactions,
            nonce: nonce
        });

        blockchain.push(newBlock);
        delete pendingTransactions;

        emit BlockMined(blockNumber, msg.sender, calculatedHash);
    }

    function calculateHash(
        uint256 blockNumber,
        bytes32 prevHash,
        string[] memory transactions,
        uint256 nonce
    ) public pure returns (bytes32) {
        return keccak256(abi.encode(blockNumber, prevHash, transactions, nonce));
    }

    function isValidHash(bytes32 hash) public view returns (bool) {
        uint256 threshold = 2 ** (256 - difficulty);
        return uint256(hash) < threshold;
    }

    // ============ CHAIN QUERIES ============

    function getBlock(uint256 blockNumber) external view returns (Block memory) {
        require(blockNumber < blockchain.length, "Block does not exist");
        return blockchain[blockNumber];
    }

    function getLatestBlock() external view returns (Block memory) {
        return blockchain[blockchain.length - 1];
    }

    function getChainLength() external view returns (uint256) {
        return blockchain.length;
    }

    function validateChain() external view returns (bool) {
        for (uint256 i = 1; i < blockchain.length; i++) {
            Block memory currentBlock = blockchain[i];
            Block memory previousBlock = blockchain[i - 1];

            if (currentBlock.previousHash != previousBlock.blockHash) {
                return false;
            }

            bytes32 expectedHash = calculateHash(
                currentBlock.blockNumber,
                currentBlock.previousHash,
                currentBlock.transactions,
                currentBlock.nonce
            );

            if (currentBlock.blockHash != expectedHash) {
                return false;
            }
        }
        return true;
    }

    // ============ DIFFICULTY ============

    function setDifficulty(uint256 newDifficulty) external {
        require(newDifficulty >= 1 && newDifficulty <= 255, "Difficulty must be between 1 and 255");
        difficulty = newDifficulty;
        emit DifficultyChanged(newDifficulty);
    }

    // ============ COMMIT TRACKING ============

    function submitCommit(
        bytes20 commitHash,
        bytes32 repoId,
        uint32 filesChanged,
        uint32 linesAdded,
        uint32 linesRemoved,
        bytes32 messageHash
    ) external {
        bytes32 key = _commitKey(msg.sender, repoId, commitHash);
        require(!commitExists[key], "Commit already submitted by this developer for this repo");

        commitExists[key] = true;

        CommitMetadata memory meta = CommitMetadata({
            developer: msg.sender,
            commitHash: commitHash,
            repoId: repoId,
            filesChanged: filesChanged,
            linesAdded: linesAdded,
            linesRemoved: linesRemoved,
            messageHash: messageHash,
            timestamp: block.timestamp
        });

        commits.push(meta);
        commitsByDeveloper[msg.sender] += 1;
        totalLinesAddedByDeveloper[msg.sender] += linesAdded;
        totalLinesRemovedByDeveloper[msg.sender] += linesRemoved;
        totalFilesChangedByDeveloper[msg.sender] += filesChanged;

        emit CommitSubmitted(
            msg.sender,
            commitHash,
            repoId,
            filesChanged,
            linesAdded,
            linesRemoved,
            messageHash
        );
    }

    function getDeveloperStats(address developer)
        external
        view
        returns (
            uint256 commitCount,
            uint256 linesAdded,
            uint256 linesRemoved,
            uint256 filesChanged
        )
    {
        return (
            commitsByDeveloper[developer],
            totalLinesAddedByDeveloper[developer],
            totalLinesRemovedByDeveloper[developer],
            totalFilesChangedByDeveloper[developer]
        );
    }

    function getCommitCount() external view returns (uint256) {
        return commits.length;
    }

    function getCommit(uint256 index) external view returns (CommitMetadata memory) {
        require(index < commits.length, "Commit index out of bounds");
        return commits[index];
    }

    function getDeveloperCommits(address developer) external view returns (uint256) {
        return commitsByDeveloper[developer];
    }

    // ============ INTERNAL HELPERS ============

    function _commitKey(
        address developer,
        bytes32 repoId,
        bytes20 commitHash
    ) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(developer, repoId, commitHash));
    }
}
