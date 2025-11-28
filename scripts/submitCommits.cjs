const { ethers } = require("ethers");
const { execSync } = require("child_process");
const path = require("path");
require("dotenv").config();

const CONTRACT_ADDRESS = "0xde1929F8a9F7aaeD8e11A00D48e6AE13bC64775a"; // v2 address
const RPC_URL = process.env.SEPOLIA_RPC_URL;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

const CONTRACT_ABI = [
  "function submitCommit(bytes20 commitHash, bytes32 repoId, uint32 filesChanged, uint32 linesAdded, uint32 linesRemoved, bytes32 messageHash) external"
];

class GitCommitTracker {
  constructor(repoPath = ".") {
    this.repoPath = repoPath;
    this.provider = new ethers.JsonRpcProvider(RPC_URL);
    this.wallet = new ethers.Wallet(PRIVATE_KEY, this.provider);
    this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.wallet);
  }

  getRepoId(obfuscate = false) {
    if (obfuscate) {
      return ethers.ZeroHash;
    }

    try {
      const remoteUrl = execSync("git config --get remote.origin.url", {
        cwd: this.repoPath,
        encoding: "utf-8"
      }).trim();

      let normalized = remoteUrl
        .replace(/\.git$/, "")
        .replace(/^git@/, "")
        .replace(/^https:\/\//, "")
        .replace(/:/g, "/");

      return ethers.id(normalized);
    } catch (e) {
      console.error("Could not get repo URL:", e.message);
      return ethers.ZeroHash;
    }
  }

  getCommits(count = 10) {
    try {
      const output = execSync(
        `git log -${count} --format="%H|%s|%an|%ae" --numstat`,
        {
          cwd: this.repoPath,
          encoding: "utf-8"
        }
      );

      const commits = [];
      const lines = output.split("\n").filter(l => l);

      let currentCommit = null;
      let statsLines = [];

      for (const line of lines) {
        if (line.includes("|")) {
          // This is a commit header line
          if (currentCommit && statsLines.length > 0) {
            currentCommit.stats = this.parseStats(statsLines);
            commits.push(currentCommit);
          }

          const [hash, subject, author, email] = line.split("|");
          currentCommit = {
            hash,
            subject,
            author,
            email
          };
          statsLines = [];
        } else if (line.match(/^\d+\s+\d+\s+/)) {
          statsLines.push(line);
        }
      }

      if (currentCommit && statsLines.length > 0) {
        currentCommit.stats = this.parseStats(statsLines);
        commits.push(currentCommit);
      }

      return commits;
    } catch (e) {
      console.error("Could not get commits:", e.message);
      return [];
    }
  }

  // Parse git numstat output
  parseStats(statsLines) {
    let filesChanged = 0;
    let linesAdded = 0;
    let linesRemoved = 0;

    for (const line of statsLines) {
      const [added, removed] = line.split("\t").map(x => parseInt(x) || 0);
      filesChanged++;
      linesAdded += added;
      linesRemoved += removed;
    }

    return { filesChanged, linesAdded, linesRemoved };
  }

  async submitCommit(commit, obfuscateMessage = false, obfuscateRepo = false) {
    try {
      const commitHashBytes = "0x" + commit.hash.substring(0, 40);

      const repoId = this.getRepoId(obfuscateRepo);

      let messageHash = ethers.ZeroHash;
      if (!obfuscateMessage) {
        messageHash = ethers.id(commit.subject);
      }

      const MAX_UINT32 = 4294967295;
      const filesChanged = Math.min(commit.stats.filesChanged, MAX_UINT32);
      const linesAdded = Math.min(commit.stats.linesAdded, MAX_UINT32);
      const linesRemoved = Math.min(commit.stats.linesRemoved, MAX_UINT32);

      console.log(`Submitting commit: ${commit.hash.substring(0, 7)}`);
      console.log(`  Subject: ${commit.subject}`);
      console.log(`  Files: ${filesChanged}, Added: ${linesAdded}, Removed: ${linesRemoved}`);

      const tx = await this.contract.submitCommit(
        commitHashBytes,
        repoId,
        filesChanged,
        linesAdded,
        linesRemoved,
        messageHash
      );

      console.log(`Transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(`Confirmed in block ${receipt.blockNumber}`);

      return true;
    } catch (e) {
      if (e.message.includes("Commit already submitted")) {
        console.log(`Commit already tracked: ${commit.hash.substring(0, 7)}`);
        return false;
      }
      console.error(`Error submitting commit: ${e.message}`);
      throw e;
    }
  }

  async submitMultipleCommits(commits, obfuscateMessage = false, obfuscateRepo = false) {
    let submitted = 0;
    let skipped = 0;

    for (const commit of commits) {
      try {
        const success = await this.submitCommit(commit, obfuscateMessage, obfuscateRepo);
        if (success) submitted++;
        else skipped++;

        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.error(`Failed to submit commit ${commit.hash.substring(0, 7)}`);
      }
    }

    console.log(`\nSummary: ${submitted} submitted, ${skipped} skipped`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const count = parseInt(args[0]) || 5;
  const obfuscateMessage = args.includes("--obfuscate-message");
  const obfuscateRepo = args.includes("--obfuscate-repo");
  const dryRun = args.includes("--dry-run");

  const tracker = new GitCommitTracker(".");
  const commits = tracker.getCommits(count);

  if (commits.length === 0) {
    console.error("No commits found");
    process.exit(1);
  }

  console.log(`Found ${commits.length} commits`);
  console.log(`Obfuscate message: ${obfuscateMessage}`);
  console.log(`Obfuscate repo: ${obfuscateRepo}`);
  console.log(`Dry run: ${dryRun}\n`);

  if (dryRun) {
    commits.forEach(c => {
      console.log(`${c.hash.substring(0, 7)} | ${c.subject} | ${c.stats.filesChanged} files`);
    });
  } else {
    await tracker.submitMultipleCommits(commits, obfuscateMessage, obfuscateRepo);
  }
}

main().catch(console.error);
