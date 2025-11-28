const chalk = require("chalk");
const inquirer = require("inquirer");
const { program } = require("commander");
const Config = require("../lib/config");
const Tracker = require("../lib/tracker");

program
  .name("git-commit-tracker")
  .description("Track git commits on Ethereum blockchain")
  .version("1.0.0");

program
  .command("setup")
  .description("Configure wallet and RPC settings")
  .action(async () => {
    await Config.setup();
  });

program
  .command("submit [count]")
  .description("Submit git commits to blockchain")
  .option("--obfuscate-message", "Hide commit messages")
  .option("--obfuscate-repo", "Hide repository name")
  .option("--dry-run", "Preview without submitting")
  .action(async (count, options) => {
    try {
      const config = await Config.load();
      if (!config) {
        console.log(chalk.red("Not configured. Run: git-commit-tracker setup"));
        process.exit(1);
      }

      const tracker = new Tracker(config);
      const commitCount = parseInt(count) || 10;

      await tracker.submitCommits(
        commitCount,
        options.obfuscateMessage || false,
        options.obfuscateRepo || false,
        options.dryRun || false
      );
    } catch (error) {
      console.error(chalk.red("Error:"), error.message);
      process.exit(1);
    }
  });

program
  .command("status")
  .description("Show configuration status")
  .action(async () => {
    try {
      const config = await Config.load();
      if (!config) {
        console.log(chalk.yellow("Not configured. Run: git-commit-tracker setup"));
        return;
      }

      console.log(chalk.green("Configuration Status:"));
      console.log(`  Network: ${config.network}`);
      console.log(`  Contract: ${config.contractAddress}`);
      console.log(`  Wallet: ${config.walletAddress}`);
    } catch (error) {
      console.error(chalk.red("Error:"), error.message);
    }
  });

program
  .command("reset")
  .description("Clear all stored credentials")
  .action(async () => {
    const answers = await inquirer.prompt([
      {
        type: "confirm",
        name: "confirm",
        message: "Are you sure? This will delete all stored credentials.",
        default: false
      }
    ]);

    if (answers.confirm) {
      await Config.reset();
      console.log(chalk.green("Configuration cleared."));
    }
  });

program.parse(process.argv);
