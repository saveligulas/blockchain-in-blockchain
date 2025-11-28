# Blockchain-in-Blockchain: Smart Contract System

A innovative smart contract implementation that creates an entire blockchain system within Ethereum smart contracts. This project demonstrates blockchain fundamentals by simulating blocks, transactions, mining, and consensus mechanisms entirely on-chain.

---

## 🎯 Project Overview

**Blockchain-in-Blockchain** is a meta-blockchain architecture where:
- Users submit transactions to a transaction pool
- Miners compete to create new blocks using simplified proof-of-work
- Blocks are cryptographically linked via hash chains
- The entire blockchain state is stored on Ethereum (Sepolia testnet)
- Anyone can verify chain integrity and explore block history

### Key Features

✅ **Decentralized Mining** - Anyone can mine blocks and earn rewards  
✅ **Transaction Pool** - Pending transactions queued for inclusion  
✅ **Proof-of-Work** - Simple difficulty-based consensus mechanism  
✅ **Chain Verification** - Validate entire blockchain integrity  
✅ **On-Chain Storage** - Complete blockchain history stored in contract  
✅ **Gas Efficient** - Optimized Solidity implementation  

---

## 📋 Contract Addresses

| Network | Contract | Address |
|---------|----------|---------|
| **Sepolia Testnet** | MiniBlockchain | `0x...` |
| **Local (Hardhat)** | MiniBlockchain | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |

**Note:** Update with actual Sepolia address after deployment.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────┐
│   MiniBlockchain Smart Contract     │
├─────────────────────────────────────┤
│                                     │
│  ┌──────────────────────────────┐   │
│  │   Blockchain Storage         │   │
│  │  - Block[] array             │   │
│  │  - mapping(id → Block)       │   │
│  │  - chainLength counter       │   │
│  └──────────────────────────────┘   │
│                                     │
│  ┌──────────────────────────────┐   │
│  │   Transaction Pool           │   │
│  │  - pendingTransactions[]      │   │
│  └──────────────────────────────┘   │
│                                     │
│  ┌──────────────────────────────┐   │
│  │   Mining Engine              │   │
│  │  - Difficulty control        │   │
│  │  - Hash calculation          │   │
│  │  - PoW validation            │   │
│  └──────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

### Block Structure

```solidity
struct Block {
    uint256 blockNumber;      // Sequential block ID
    uint256 timestamp;        // Block creation time
    bytes32 previousHash;     // Hash of previous block
    bytes32 blockHash;        // This block's hash
    address miner;            // Who mined this block
    string[] transactions;    // Transaction data
    uint256 nonce;            // Proof-of-work nonce
}
```

---

## 📖 How to Interact

### 1. Submit a Transaction

Submit data to be included in the next block.

```solidity
function submitTransaction(string memory data) external
```

**Parameters:**
- `data` (string): Transaction data (cannot be empty)

**Example (Web3.js):**
```javascript
const tx = await contract.submitTransaction("Hello Blockchain!");
await tx.wait();
console.log("Transaction submitted!");
```

**Example (Ethers.js v6):**
```javascript
const tx = await contract.submitTransaction("My transaction data");
const receipt = await tx.wait();
console.log("Submitted:", receipt?.blockNumber);
```

**Gas Cost:** ~65,000 gas (varies with data size)

---

### 2. Mine a Block

Mine a new block by finding a valid nonce that satisfies the proof-of-work requirement.

```solidity
function mineBlock(uint256 nonce) external
```

**Parameters:**
- `nonce` (uint256): The proof-of-work solution

**How Mining Works:**
1. Contract calculates: `hash = keccak256(blockNumber, prevHash, transactions, nonce)`
2. Hash must be less than difficulty threshold: `2^(256 - difficulty)`
3. If valid, block is added to chain
4. Pending transactions are cleared

**Example Mining Algorithm (JavaScript):**
```javascript
async function findAndMineBlock(contract) {
  const difficulty = await contract.difficulty();
  const chainLength = await contract.getChainLength();
  const lastBlock = await contract.getBlock(chainLength - 1n);
  const pendingTxs = await contract.getPendingTransactions();
  
  let nonce = 0;
  let found = false;
  
  while (!found && nonce < 1000000) {
    const hash = await contract.calculateHash(
      chainLength,
      lastBlock.blockHash,
      pendingTxs,
      nonce
    );
    
    if (await contract.isValidHash(hash)) {
      console.log(`Found valid nonce: ${nonce}`);
      const tx = await contract.mineBlock(nonce);
      await tx.wait();
      found = true;
      break;
    }
    nonce++;
  }
  
  if (!found) console.log("Mining failed - no valid nonce found");
}
```

**Gas Cost:** ~440,000 gas (varies with transaction count)

---

### 3. View Block Data

Retrieve a specific block from the blockchain.

```solidity
function getBlock(uint256 blockNumber) external view returns (Block memory)
```

**Parameters:**
- `blockNumber` (uint256): Block index (0 = genesis)

**Returns:** Block struct with all data

**Example:**
```javascript
const block = await contract.getBlock(0);
console.log(`Block ${block.blockNumber}:`);
console.log(`  Miner: ${block.miner}`);
console.log(`  Hash: ${block.blockHash}`);
console.log(`  Transactions: ${block.transactions.length}`);
```

---

### 4. Get Latest Block

Retrieve the most recently mined block.

```solidity
function getLatestBlock() external view returns (Block memory)
```

**Example:**
```javascript
const latest = await contract.getLatestBlock();
console.log(`Latest block: #${latest.blockNumber}`);
```

---

### 5. Check Chain Length

Get total number of blocks in the blockchain.

```solidity
function getChainLength() external view returns (uint256)
```

**Example:**
```javascript
const length = await contract.getChainLength();
console.log(`Blockchain has ${length} blocks`);
```

---

### 6. Validate Chain Integrity

Verify that the entire blockchain is valid (all hashes properly linked).

```solidity
function validateChain() external view returns (bool)
```

**Returns:** `true` if chain is valid, `false` if tampered

**Example:**
```javascript
const isValid = await contract.validateChain();
console.log(`Chain integrity: ${isValid ? "✅ Valid" : "❌ Invalid"}`);
```

---

### 7. View Pending Transactions

See all transactions waiting to be mined.

```solidity
function getPendingTransactions() external view returns (string[] memory)
```

**Example:**
```javascript
const pending = await contract.getPendingTransactions();
console.log(`Pending transactions: ${pending.length}`);
pending.forEach((tx, i) => console.log(`  ${i}: ${tx}`));
```

---

### 8. Adjust Mining Difficulty

Change the difficulty of mining new blocks (admin function).

```solidity
function setDifficulty(uint256 newDifficulty) external
```

**Parameters:**
- `newDifficulty` (uint256): New difficulty (1-255)

**Higher difficulty = harder mining**

**Example:**
```javascript
// Make mining harder
await contract.setDifficulty(3);

// Make mining easier
await contract.setDifficulty(1);
```

---

## 🔧 Setup & Installation

### Prerequisites

- Node.js 16+
- npm or yarn
- MetaMask or another Web3 wallet

### Local Setup

```bash
# Clone repository
git clone <repo-url>
cd blockchain-in-blockchain

# Install dependencies
npm install --legacy-peer-deps

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# View test coverage
npx hardhat test --coverage
```

### Deploy Locally

```bash
# Start local Hardhat node
npx hardhat node

# In another terminal, deploy
npx hardhat run scripts/deploy.cjs --network hardhat
```

---

## 🌐 Deploy to Sepolia Testnet

### 1. Get Sepolia ETH

Visit one of these faucets:
- [Alchemy Faucet](https://www.alchemy.com/faucets/ethereum-sepolia)
- [QuickNode Faucet](https://faucet.quicknode.com/ethereum/sepolia)
- [PoW Faucet](https://sepolia-faucet.pk910.de/)

### 2. Configure Environment

Create `.env` file:
```
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY
PRIVATE_KEY=your_metamask_private_key
ETHERSCAN_API_KEY=your_etherscan_key
```

### 3. Deploy

```bash
npx hardhat run scripts/deploy.cjs --network sepolia
```

### 4. Verify on Etherscan

```bash
npx hardhat verify --network sepolia 0xCONTRACT_ADDRESS
```

---

## 📊 Gas Costs

| Operation | Gas Cost | Cost (Sepolia) |
|-----------|----------|----------------|
| Deploy Contract | 2,291,449 | ~$0.02 |
| Submit Transaction | 52,765-70,021 | ~$0.00005 |
| Mine Block | 416,285-464,683 | ~$0.0004 |
| Validate Chain | ~5,000 (view) | Free |
| Set Difficulty | 26,723 | ~$0.00003 |

---

## 🧪 Testing

Run the full test suite:

```bash
npx hardhat test
```

Run specific test:

```bash
npx hardhat test test/MiniBlockchain.test.ts --grep "Mining"
```

Run with coverage:

```bash
npx hardhat coverage
```

**Test Cases (14 total):**
- ✅ Genesis block creation
- ✅ Transaction submission
- ✅ Block mining with valid nonce
- ✅ Chain validation
- ✅ Difficulty adjustment
- ✅ Multiple transactions per block
- ✅ Invalid nonce rejection

---

## 🔒 Security Considerations

### What's Implemented
- ✅ Reentrancy protection (no external calls)
- ✅ Integer overflow/underflow protection (Solidity 0.8.20+)
- ✅ Transaction validation (non-empty data required)
- ✅ Difficulty bounds checking (1-255 range)

### Limitations
- ⚠️ No access control (anyone can mine, set difficulty)
- ⚠️ Simplified PoW (not cryptographically secure)
- ⚠️ No transaction fees or rewards
- ⚠️ No double-spend protection

### Educational Purpose
This contract is designed for **learning**, not production use. Do not use with real funds.

---

## 🚀 API Reference

### View Functions (Read-Only, Free)

| Function | Returns | Gas |
|----------|---------|-----|
| `getBlock(blockNumber)` | Block struct | ~5,000 |
| `getLatestBlock()` | Block struct | ~5,000 |
| `getChainLength()` | uint256 | ~100 |
| `validateChain()` | bool | ~50,000 |
| `getPendingTransactionCount()` | uint256 | ~100 |
| `getPendingTransactions()` | string[] | ~100 |
| `isValidHash(hash)` | bool | ~500 |
| `calculateHash(...)` | bytes32 | ~5,000 |
| `difficulty` | uint256 | ~100 |

### State-Changing Functions

| Function | Gas | Parameters |
|----------|-----|-----------|
| `submitTransaction(data)` | 52,765-70,021 | string data |
| `mineBlock(nonce)` | 416,285-464,683 | uint256 nonce |
| `setDifficulty(newDifficulty)` | 26,723 | uint256 (1-255) |

### Events

```solidity
event TransactionSubmitted(address indexed sender, string data);
event BlockMined(uint256 indexed blockNumber, address indexed miner, bytes32 blockHash);
```

---

## 📁 Project Structure

```
blockchain-in-blockchain/
├── contracts/
│   └── MiniBlockchain.sol          # Main smart contract
├── test/
│   └── MiniBlockchain.test.ts      # Test suite
├── scripts/
│   └── deploy.cjs                  # Deployment script
├── artifacts/
│   └── contracts/
│       └── MiniBlockchain.json     # ABI + bytecode
├── hardhat.config.cjs              # Hardhat configuration
├── package.json                    # Dependencies
├── .env.example                    # Environment template
└── README.md                        # This file
```

---

## 🔗 Useful Links

- **Sepolia Testnet**: https://sepolia.etherscan.io
- **Hardhat Docs**: https://hardhat.org
- **Solidity Docs**: https://docs.soliditylang.org
- **Ethers.js v6**: https://docs.ethers.org/v6/
- **Web3.js**: https://web3js.readthedocs.io/

---

## 👥 Contributing

To improve this project:

1. Fork the repository
2. Create a feature branch
3. Make changes and test thoroughly
4. Submit a pull request

---

## 📄 License

MIT License - Feel free to use and modify for educational purposes.

---

## ❓ FAQ

**Q: Can I mine blocks without submitting transactions?**  
A: No - `mineBlock()` will revert if there are no pending transactions.

**Q: What happens if two miners find valid nonces at the same time?**  
A: The first transaction on-chain wins. This is a limitation of the simplified design.

**Q: Can I increase the difficulty to make mining harder?**  
A: Yes - call `setDifficulty(n)` where n is 1-255. Higher = harder.

**Q: Is this contract audited?**  
A: No - this is for educational purposes only. Do not use with real funds.

**Q: How do I get the contract ABI?**  
A: Find it in `artifacts/contracts/MiniBlockchain.json` under the "abi" key.

---

## 📞 Support

For questions or issues:
1. Check this README first
2. Review test cases in `test/MiniBlockchain.test.ts`
3. Open an issue on GitHub

---

**Happy mining! 🚀**