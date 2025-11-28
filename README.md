# Blockchain-in-Blockchain: Smart Contract System

A smart contract implementation that creates a complete blockchain system within Ethereum smart contracts. The system demonstrates blockchain fundamentals including blocks, transactions, mining, and consensus mechanisms entirely on-chain.

## Project Evolution

### Version 1: Basic Blockchain
- Block storage and Proof-of-Work mining
- Transaction pool and validation
- Chain integrity verification
- Difficulty adjustment

**Sepolia Deployment:** `0x75987aeAB7f300CA9711B75157dA43262aE5D8b7`

### Version 2: With Commit Tracking
Added metadata layer for cross-platform git commit tracking:
- Commit metadata storage (hash, repo, files changed, lines added/removed)
- Per-developer statistics and aggregation
- Duplicate commit prevention
- Support for obfuscated repos and commit messages
- Developer leaderboard data

**Sepolia Deployment:** `0xde1929F8a9F7aaeD8e11A00D48e6AE13bC64775a`

## Key Features

- Decentralized mining with adjustable difficulty
- On-chain transaction and commit metadata storage
- Chain validation and integrity verification
- Gas-efficient implementation
- Cross-platform git integration (GitHub, GitLab, self-hosted)

## Contract Overview

### Core Structures

**Block**
- blockNumber, timestamp, previousHash, blockHash
- miner address, transactions array, nonce

**CommitMetadata (v2)**
- developer address, commitHash, repoId
- filesChanged, linesAdded, linesRemoved
- messageHash (for privacy), timestamp

## Main Functions

### Transaction Management
- `submitTransaction(string data)` - Add transaction to pool
- `getPendingTransactions()` - View pending transactions

### Mining
- `mineBlock(uint256 nonce)` - Mine block with proof-of-work
- `calculateHash(...)` - Compute block hash
- `isValidHash(bytes32)` - Validate hash against difficulty
- `setDifficulty(uint256)` - Adjust mining difficulty

### Chain Operations
- `getBlock(uint256)` - Retrieve specific block
- `getLatestBlock()` - Get most recent block
- `getChainLength()` - Total blocks in chain
- `validateChain()` - Verify chain integrity

### Commit Tracking (v2)
- `submitCommit(...)` - Add commit metadata
- `getDeveloperStats(address)` - Retrieve aggregated stats
- `getCommitCount()` - Total commits submitted
- `getCommit(uint256)` - Retrieve specific commit

## Deployment

### Prerequisites
- Node.js 16+
- npm or yarn
- MetaMask or web3 wallet

### Local Setup
git clone <repo-url>
cd blockchain-in-blockchain
npm install --legacy-peer-deps
npx hardhat compile
npx hardhat test

### Deploy to Sepolia

#### Get Sepolia ETH from faucet
 https://www.alchemy.com/faucets/ethereum-sepolia

#### Configure .env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
PRIVATE_KEY=your_private_key
ETHERSCAN_API_KEY=your_etherscan_key

#### Deploy
npx hardhat run scripts/deploy.cjs --network sepolia

#### Verify
npx hardhat verify --network sepolia 0xCONTRACT_ADDRESS

##### Gas Costs

| Operation | Gas | Cost (Sepolia) |
|-----------|-----|----------------|
| Deploy | 2,291,449 | ~$0.02 |
| Submit Transaction | 52,765-70,021 | ~$0.00005 |
| Mine Block | 416,285-464,683 | ~$0.0004 |
| Submit Commit (v2) | 211,007-296,507 | ~$0.0002 |
| Validate Chain | 5,000 (view) | Free |

## Testing

npx hardhat test              # Run all tests
npx hardhat test --grep "Mining"  # Run specific tests
npx hardhat coverage          # View test coverage

33 total test cases covering blockchain and commit tracking features.

## API Reference

See DEPLOYMENTS.md for contract addresses and ABI file locations.

For detailed API documentation, see contracts/MiniBlockchain.sol.

## Security Notes

### Implemented
- Reentrancy protection (no external calls)
- Integer overflow/underflow protection (Solidity 0.8.20+)
- Transaction validation (non-empty data required)
- Difficulty bounds checking (1-255 range)
- Commit duplicate prevention

### Limitations
- No access control (anyone can mine, set difficulty)
- Simplified PoW (not production-ready)
- No transaction fees or rewards
- Educational use only - do not use with real funds

## Project Structure

blockchain-in-blockchain/
├── contracts/
│   └── MiniBlockchain.sol        # Smart contract
├── git-commit-tracker/ # contains the git-commit-tracker cli tool
├── test/
│   └── MiniBlockchain.test.js    # Test suite
├── scripts/
│   └── deploy.cjs                # Deployment script
├── abi/
│   ├── MiniBlockchain-v1.json    # v1 ABI
│   └── MiniBlockchain-v2.json    # v2 ABI
├── hardhat.config.cjs
├── DEPLOYMENTS.md                # Deployment history
└── package.json

## git-commit-tracker CLI tool

### What it does?

- Reads recent commits from local git repository
- Extracts: commit hash, files changed, lines added/removed, message
- Allows you to obfuscate message and repo
- Sends Metadate to v2 MiniBlockchain contract on Sepolia

### Setup

#### Install Globally

cd git-commit-tracker
npm link

#### Run initial setup

git-commit-tracker setup

Provide: Network, RPC Url, Wallet Private key, Contract address (0xde1929F8a9F7aaeD8e11A00D48e6AE13bC64775a)

#### Usage (from any git repo)

- Preview: git-commit-tracker submit 10 --dry-run
- Submit last N commits: git-commit-tracker submit N
- With Obfuscation: git-commit-tracker submit N --obfuscate-message --obfuscate-repo
- Check Configuration: git-commit-tracker status

## Links

- Sepolia Testnet: https://sepolia.etherscan.io
- Hardhat Docs: https://hardhat.org
- Solidity Docs: https://docs.soliditylang.org

## License

MIT - Educational purposes only