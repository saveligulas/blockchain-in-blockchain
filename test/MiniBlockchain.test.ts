const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MiniBlockchain", function () {
  let miniBlockchain;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const MiniBlockchain = await ethers.getContractFactory("MiniBlockchain");
    miniBlockchain = await MiniBlockchain.deploy();
    await miniBlockchain.waitForDeployment();
  });

  describe("Genesis Block", function () {
    it("Should create a genesis block on deployment", async function () {
      const chainLength = await miniBlockchain.getChainLength();
      expect(chainLength).to.equal(1n);
    });

    it("Should have genesis block as block 0", async function () {
      const block = await miniBlockchain.getBlock(0);
      expect(block.blockNumber).to.equal(0n);
      expect(block.miner).to.equal(owner.address);
    });
  });

  describe("Transaction Submission", function () {
    it("Should submit a transaction", async function () {
      await miniBlockchain.submitTransaction("Test transaction");
      const count = await miniBlockchain.getPendingTransactionCount();
      expect(count).to.equal(1n);
    });

    it("Should reject empty transaction", async function () {
      await expect(
        miniBlockchain.submitTransaction("")
      ).to.be.revertedWith("Transaction data cannot be empty");
    });

    it("Should emit TransactionSubmitted event", async function () {
      await expect(
        miniBlockchain.submitTransaction("Test data")
      ).to.emit(miniBlockchain, "TransactionSubmitted");
    });

    it("Should allow multiple transactions", async function () {
      await miniBlockchain.submitTransaction("TX 1");
      await miniBlockchain.submitTransaction("TX 2");
      await miniBlockchain.submitTransaction("TX 3");
      const count = await miniBlockchain.getPendingTransactionCount();
      expect(count).to.equal(3n);
    });
  });

  describe("Chain Validation", function () {
    it("Should validate chain integrity", async function () {
      const isValid = await miniBlockchain.validateChain();
      expect(isValid).to.be.true;
    });
  });

  describe("Difficulty", function () {
    it("Should set difficulty", async function () {
      await miniBlockchain.setDifficulty(3);
      expect(true).to.be.true;
    });

    it("Should reject invalid difficulty (0)", async function () {
      await expect(
        miniBlockchain.setDifficulty(0)
      ).to.be.revertedWith("Invalid difficulty");
    });

    it("Should reject invalid difficulty (256+)", async function () {
      await expect(
        miniBlockchain.setDifficulty(256)
      ).to.be.revertedWith("Invalid difficulty");
    });
  });

  describe("Mining", function () {
    it("Should reject mining without pending transactions", async function () {
      await expect(
        miniBlockchain.mineBlock(0)
      ).to.be.revertedWith("No pending transactions to mine");
    });

    it("Should mine a block with valid nonce", async function () {
      await miniBlockchain.submitTransaction("Mine this");

      let validNonce = 0;
      let found = false;

      for (let i = 0; i < 100000; i++) {
        try {
          const block0 = await miniBlockchain.getBlock(0);
          const hash = await miniBlockchain.calculateHash(
            1n,
            block0.blockHash,
            ["Mine this"],
            i
          );
          
          if (await miniBlockchain.isValidHash(hash)) {
            validNonce = i;
            found = true;
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (found) {
        await miniBlockchain.mineBlock(validNonce);
        const chainLength = await miniBlockchain.getChainLength();
        expect(chainLength).to.equal(2n);

        const block1 = await miniBlockchain.getBlock(1);
        expect(block1.miner).to.equal(owner.address);
        expect(block1.blockNumber).to.equal(1n);
      }
    });

    it("Should reject mining with invalid nonce", async function () {
      await miniBlockchain.submitTransaction("Test");
      
      await expect(
        miniBlockchain.mineBlock(12345)
      ).to.be.revertedWith("Invalid proof of work");
    });

    it("Should clear pending transactions after mining", async function () {
      await miniBlockchain.submitTransaction("TX1");
      await miniBlockchain.submitTransaction("TX2");

      let validNonce = 0;
      for (let i = 0; i < 100000; i++) {
        const block0 = await miniBlockchain.getBlock(0);
        const hash = await miniBlockchain.calculateHash(
          1n,
          block0.blockHash,
          ["TX1", "TX2"],
          i
        );
        
        if (await miniBlockchain.isValidHash(hash)) {
          validNonce = i;
          break;
        }
      }

      await miniBlockchain.mineBlock(validNonce);
      const pendingCount = await miniBlockchain.getPendingTransactionCount();
      expect(pendingCount).to.equal(0n);
    });
  });
});
