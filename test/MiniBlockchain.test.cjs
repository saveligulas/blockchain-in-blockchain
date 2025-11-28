const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MiniBlockchain", function () {
  let contract;
  let owner, addr1, addr2;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    const MiniBlockchainFactory = await ethers.getContractFactory("MiniBlockchain");
    contract = await MiniBlockchainFactory.deploy();
    await contract.waitForDeployment();
  });

  describe("Blockchain - Genesis Block", function () {
    it("should create genesis block on deployment", async function () {
      const genesisBlock = await contract.getBlock(0);
      expect(genesisBlock.blockNumber).to.equal(0);
      expect(genesisBlock.previousHash).to.equal(ethers.ZeroHash);
      expect(genesisBlock.transactions.length).to.equal(0);
    });

    it("should have chain length of 1 after deployment", async function () {
      const length = await contract.getChainLength();
      expect(length).to.equal(1);
    });
  });

  describe("Blockchain - Transactions", function () {
    it("should submit a transaction", async function () {
      await contract.connect(addr1).submitTransaction("Test transaction");
      const pending = await contract.getPendingTransactions();
      expect(pending.length).to.equal(1);
      expect(pending[0]).to.equal("Test transaction");
    });

    it("should reject empty transaction data", async function () {
      await expect(
        contract.connect(addr1).submitTransaction("")
      ).to.be.revertedWith("Transaction data cannot be empty");
    });

    it("should submit multiple transactions", async function () {
      await contract.connect(addr1).submitTransaction("Tx 1");
      await contract.connect(addr2).submitTransaction("Tx 2");
      await contract.connect(addr1).submitTransaction("Tx 3");
      const pending = await contract.getPendingTransactions();
      expect(pending.length).to.equal(3);
    });

    it("should return pending transaction count", async function () {
      await contract.connect(addr1).submitTransaction("Test");
      await contract.connect(addr1).submitTransaction("Test 2");
      const count = await contract.getPendingTransactionCount();
      expect(count).to.equal(2);
    });

    it("should emit TransactionSubmitted event", async function () {
      await expect(
        contract.connect(addr1).submitTransaction("Event test")
      ).to.emit(contract, "TransactionSubmitted")
       .withArgs(addr1.address, "Event test");
    });
  });

  describe("Blockchain - Mining", function () {
    it("should reject mining without pending transactions", async function () {
      await expect(
        contract.connect(owner).mineBlock(12345)
      ).to.be.revertedWith("No pending transactions to mine");
    });

    it("should mine a block with valid nonce", async function () {
      await contract.connect(addr1).submitTransaction("Test tx");
      
      const chainLength = await contract.getChainLength();
      const lastBlock = await contract.getBlock(chainLength - 1n);
      const pendingTxs = await contract.getPendingTransactions();

      let nonce = 0;
      let found = false;

      while (!found && nonce < 1000000) {
        try {
          const hash = await contract.calculateHash(
            chainLength,
            lastBlock.blockHash,
            Array.from(pendingTxs),
            nonce
          );
          if (await contract.isValidHash(hash)) {
            found = true;
            break;
          }
        } catch (e) {
        }
        nonce++;
      }

      expect(found).to.be.true;

      await contract.connect(owner).mineBlock(nonce);
      const newBlock = await contract.getLatestBlock();
      expect(newBlock.blockNumber).to.equal(1);
      expect(newBlock.miner).to.equal(owner.address);
      expect(newBlock.transactions.length).to.equal(1);
    });

    it("should clear pending transactions after mining", async function () {
      await contract.connect(addr1).submitTransaction("Test");
      
      const chainLength = await contract.getChainLength();
      const lastBlock = await contract.getBlock(chainLength - 1n);
      const pendingTxs = await contract.getPendingTransactions();

      let nonce = 0;
      for (let i = 0; i < 1000000; i++) {
        try {
          const hash = await contract.calculateHash(
            chainLength,
            lastBlock.blockHash,
            Array.from(pendingTxs),
            i
          );
          if (await contract.isValidHash(hash)) {
            nonce = i;
            break;
          }
        } catch (e) {
        }
      }

      await contract.connect(owner).mineBlock(nonce);
      const pending = await contract.getPendingTransactions();
      expect(pending.length).to.equal(0);
    });

    it("should reject invalid nonce", async function () {
      await contract.connect(addr1).submitTransaction("Test");
      
      await expect(
        contract.connect(owner).mineBlock(99999999)
      ).to.be.revertedWith("Invalid nonce: hash does not meet difficulty");
    });
  });

  describe("Blockchain - Chain Validation", function () {
    it("should validate a valid chain", async function () {
      const isValid = await contract.validateChain();
      expect(isValid).to.be.true;
    });
  });

  describe("Blockchain - Difficulty", function () {
    it("should set difficulty", async function () {
      await contract.setDifficulty(3);
      const newDifficulty = await contract.difficulty();
      expect(newDifficulty).to.equal(3);
    });

    it("should reject invalid difficulty (0)", async function () {
      await expect(contract.setDifficulty(0)).to.be.revertedWith(
        "Difficulty must be between 1 and 255"
      );
    });

    it("should reject invalid difficulty (>255)", async function () {
      await expect(contract.setDifficulty(256)).to.be.revertedWith(
        "Difficulty must be between 1 and 255"
      );
    });

    it("should emit DifficultyChanged event", async function () {
      await expect(contract.setDifficulty(3))
        .to.emit(contract, "DifficultyChanged")
        .withArgs(3);
    });
  });

  describe("Commit Tracking - Submission", function () {
    it("should submit a commit", async function () {
      const commitHash = ethers.toBeHex("0x1234567890abcdef", 20);
      const repoId = ethers.id("github.com/user/repo");
      const messageHash = ethers.id("Implement feature X");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId,
        5,
        42,
        10,
        messageHash
      );

      const commitCount = await contract.getCommitCount();
      expect(commitCount).to.equal(1);
    });

    it("should store commit metadata correctly", async function () {
      const commitHash = ethers.toBeHex("0xabcdef1234567890", 20);
      const repoId = ethers.id("github.com/user/repo");
      const messageHash = ethers.id("Fix bug");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId,
        3,
        25,
        8,
        messageHash
      );

      const commit = await contract.getCommit(0);
      expect(commit.developer).to.equal(addr1.address);
      expect(commit.filesChanged).to.equal(3);
      expect(commit.linesAdded).to.equal(25);
      expect(commit.linesRemoved).to.equal(8);
    });

    it("should support obfuscated message (messageHash = 0)", async function () {
      const commitHash = ethers.toBeHex("0xfedcba0987654321", 20);
      const repoId = ethers.id("github.com/user/private-repo");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId,
        2,
        10,
        5,
        ethers.ZeroHash
      );

      const commit = await contract.getCommit(0);
      expect(commit.messageHash).to.equal(ethers.ZeroHash);
    });

    it("should support obfuscated repo (repoId = 0)", async function () {
      const commitHash = ethers.toBeHex("0x1111111111111111", 20);
      const messageHash = ethers.id("Secret commit");

      await contract.connect(addr1).submitCommit(
        commitHash,
        ethers.ZeroHash,
        1,
        5,
        2,
        messageHash
      );

      const commit = await contract.getCommit(0);
      expect(commit.repoId).to.equal(ethers.ZeroHash);
    });

    it("should emit CommitSubmitted event", async function () {
      const commitHash = ethers.toBeHex("0xaaaaaaaaaaaaaaaa", 20);
      const repoId = ethers.id("github.com/user/repo");
      const messageHash = ethers.id("Add tests");

      await expect(
        contract.connect(addr1).submitCommit(commitHash, repoId, 4, 30, 5, messageHash)
      )
        .to.emit(contract, "CommitSubmitted")
        .withArgs(addr1.address, commitHash, repoId, 4, 30, 5, messageHash);
    });
  });

  describe("Commit Tracking - Duplicate Prevention", function () {
    it("should prevent duplicate commits (same dev, repo, hash)", async function () {
      const commitHash = ethers.toBeHex("0xdeadbeefdeadbeef", 20);
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId,
        2,
        15,
        3,
        ethers.id("First commit")
      );

      await expect(
        contract.connect(addr1).submitCommit(
          commitHash,
          repoId,
          2,
          15,
          3,
          ethers.id("Duplicate attempt")
        )
      ).to.be.revertedWith("Commit already submitted by this developer for this repo");
    });

    it("should allow same commit hash from different developer", async function () {
      const commitHash = ethers.toBeHex("0xdeadbeefdeadbeef", 20);
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId,
        2,
        15,
        3,
        ethers.id("Commit by addr1")
      );

      await contract.connect(addr2).submitCommit(
        commitHash,
        repoId,
        2,
        15,
        3,
        ethers.id("Commit by addr2")
      );

      const commitCount = await contract.getCommitCount();
      expect(commitCount).to.equal(2);
    });

    it("should allow same commit hash for different repo", async function () {
      const commitHash = ethers.toBeHex("0xdeadbeefdeadbeef", 20);
      const repoId1 = ethers.id("github.com/user/repo1");
      const repoId2 = ethers.id("github.com/user/repo2");

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId1,
        2,
        15,
        3,
        ethers.id("Commit")
      );

      await contract.connect(addr1).submitCommit(
        commitHash,
        repoId2,
        2,
        15,
        3,
        ethers.id("Commit")
      );

      const commitCount = await contract.getCommitCount();
      expect(commitCount).to.equal(2);
    });
  });

  describe("Commit Tracking - Developer Stats", function () {
    it("should aggregate commits per developer", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        2,
        10,
        5,
        ethers.id("Commit 1")
      );

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        3,
        20,
        8,
        ethers.id("Commit 2")
      );

      const commits = await contract.getDeveloperCommits(addr1.address);
      expect(commits).to.equal(2);
    });

    it("should aggregate lines added per developer", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        2,
        100,
        10,
        ethers.id("Commit 1")
      );

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        3,
        50,
        5,
        ethers.id("Commit 2")
      );

      const stats = await contract.getDeveloperStats(addr1.address);
      expect(stats[1]).to.equal(150);
    });

    it("should aggregate lines removed per developer", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        2,
        100,
        30,
        ethers.id("Commit 1")
      );

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        3,
        50,
        20,
        ethers.id("Commit 2")
      );

      const stats = await contract.getDeveloperStats(addr1.address);
      expect(stats[2]).to.equal(50);
    });

    it("should aggregate files changed per developer", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        5,
        100,
        10,
        ethers.id("Commit 1")
      );

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        7,
        50,
        5,
        ethers.id("Commit 2")
      );

      const stats = await contract.getDeveloperStats(addr1.address);
      expect(stats[3]).to.equal(12);
    });

    it("should return complete stats tuple", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        4,
        75,
        12,
        ethers.id("Commit 1")
      );

      const stats = await contract.getDeveloperStats(addr1.address);
      expect(stats[0]).to.equal(1);
      expect(stats[1]).to.equal(75);
      expect(stats[2]).to.equal(12);
      expect(stats[3]).to.equal(4);
    });

    it("should return zero stats for developer with no commits", async function () {
      const stats = await contract.getDeveloperStats(addr2.address);
      expect(stats[0]).to.equal(0);
      expect(stats[1]).to.equal(0);
      expect(stats[2]).to.equal(0);
      expect(stats[3]).to.equal(0);
    });
  });

  describe("Commit Tracking - Cross-Developer Stats", function () {
    it("should track stats independently for each developer", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        3,
        50,
        10,
        ethers.id("Commit by addr1")
      );

      await contract.connect(addr2).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        5,
        100,
        20,
        ethers.id("Commit by addr2")
      );

      const stats1 = await contract.getDeveloperStats(addr1.address);
      const stats2 = await contract.getDeveloperStats(addr2.address);

      expect(stats1[0]).to.equal(1);
      expect(stats1[1]).to.equal(50);

      expect(stats2[0]).to.equal(1);
      expect(stats2[1]).to.equal(100);
    });
  });

  describe("Commit Tracking - Getters", function () {
    it("should return commit count", async function () {
      const repoId = ethers.id("github.com/user/repo");

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x1111111111111111", 20),
        repoId,
        2,
        10,
        5,
        ethers.id("Commit 1")
      );

      await contract.connect(addr1).submitCommit(
        ethers.toBeHex("0x2222222222222222", 20),
        repoId,
        3,
        20,
        8,
        ethers.id("Commit 2")
      );

      const count = await contract.getCommitCount();
      expect(count).to.equal(2);
    });

    it("should revert on invalid commit index", async function () {
      await expect(contract.getCommit(999)).to.be.revertedWith(
        "Commit index out of bounds"
      );
    });
  });
});
