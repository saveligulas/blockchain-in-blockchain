const { ethers } = require("ethers");
const { execSync } = require("child_process");
const chalk = require("chalk");

const CONTRACT_ABI = [
  "function submitCommit(bytes20 commitHash, bytes32 repoId, uint32 filesChanged, uint32 linesAdded, uint32 linesRemoved, bytes32 messageHash) external"
];

class Tracker {
  constructor(config) {
    this.config = config;
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.wallet = new ethers.Wallet(config.privateKey, this.provider);
    this.contract = new ethers.Contract(
      config.contractAddress,
      CONTRACT_ABI,
      this.wallet
    );
  }

  async submitCommits(count, obfuscateMessage, obfuscateRepo, dryRun) {
    const commits = this.getCommits(count);

    if (commits.length === 0) {
      console.log(chalk.yellow("No commits found"));
      return;
    }

    console.log(chalk.blue(`\nFound ${commits.length} commits`));
    console.log(`Obfuscate message: ${obfuscateMessage}`);
    console.log(`Obfuscate repo: ${obfuscateRepo}`);
    console.log(`Dry run: ${dryRun}\n`);

    if (dryRun) {
      commits.forEach((c) => {
        console.log(
          `${chalk.cyan(c.hash.substring(0, 7))} | ${c.subject} | ${c.stats.filesChanged} files`
        );
      });
    } else {
      let submitted = 0;
      for (const commit of commits) {
        try {
          const success = await this.submitCommit(
            commit,
            obfuscateMessage,
            obfuscateRepo
          );
          if (success) submitted++;
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(chalk.red(`Failed: ${commit.hash.substring(0, 7)}`));
        }
      }
      console.log(chalk.green(`\n✓ Submitted ${submitted} commits`));
    }
  }

  getCommits(count) {
    try {
      const output = execSync(
        `git log -${count} --format="%H|%s|%an|%ae" --numstat`,
        { encoding: "utf-8" }
      );

      const commits = [];
      const lines = output.split("\n").filter((l) => l);

      let currentCommit = null;
      let statsLines = [];

      for (const line of lines) {
        if (line.includes("|")) {
          if (currentCommit && statsLines.length > 0) {
            currentCommit.stats = this.parseStats(statsLines);
            commits.push(currentCommit);
          }

          const [hash, subject, author, email] = line.split("|");
          currentCommit = { hash, subject, author, email };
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
    } catch (error) {
      console.error(chalk.red("Error getting commits:"), error.message);
      return [];
    }
  }

  parseStats(statsLines) {
    let filesChanged = 0;
    let linesAdded = 0;
    let linesRemoved = 0;

    for (const line of statsLines) {
      const [added, removed] = line.split("\t").map((x) => parseInt(x) || 0);
      filesChanged++;
      linesAdded += added;
      linesRemoved += removed;
    }

    return { filesChanged, linesAdded, linesRemoved };
  }

  async submitCommit(commit, obfuscateMessage, obfuscateRepo) {
  try {
		const commitHashBytes = "0x" + commit.hash.substring(0, 40);
		const repoId = obfuscateRepo ? ethers.ZeroHash : ethers.id("repo");

		let messageHash = ethers.ZeroHash;
		if (!obfuscateMessage) {
		  messageHash = ethers.id(commit.subject);
		}

		const MAX_UINT32 = 4294967295;
		const filesChanged = Math.min(commit.stats.filesChanged, MAX_UINT32);
		const linesAdded = Math.min(commit.stats.linesAdded, MAX_UINT32);
		const linesRemoved = Math.min(commit.stats.linesRemoved, MAX_UINT32);

		console.log(`Submitting: ${chalk.cyan(commit.hash.substring(0, 7))}`);

		const tx = await this.contract.submitCommit(
		  commitHashBytes,
		  repoId,
		  filesChanged,
		  linesAdded,
		  linesRemoved,
		  messageHash
		);

		console.log(`  TX: ${chalk.yellow(tx.hash)}`);
		const receipt = await tx.wait();
		console.log(chalk.green(`  ✓ Block ${receipt.blockNumber}`));

		return true;
	  } catch (error) {
		if (error.message.includes("already submitted")) {
		  console.log(`  (already tracked)`);
		  return false;
		}
		console.error(chalk.red(`  ERROR: ${error.message}`));
		return false;
	  }
	}

}

module.exports = Tracker;
