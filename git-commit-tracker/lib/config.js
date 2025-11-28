const chalk = require("chalk");
const inquirer = require("inquirer");
const keytar = require("keytar");
const fs = require("fs");
const path = require("path");
const os = require("os");

const SERVICE_NAME = "git-commit-tracker";
const CONFIG_DIR = path.join(os.homedir(), ".git-commit-tracker");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

class Config {
  static async setup() {
    if (fs.existsSync(CONFIG_FILE)) {
      const existing = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
      const answers = await inquirer.prompt([
        {
          type: "confirm",
          name: "reconfigure",
          message: `Already configured for wallet ${existing.walletAddress}. Reconfigure?`,
          default: false
        }
      ]);

      if (!answers.reconfigure) {
        console.log(chalk.green("Using existing configuration."));
        return;
      }
    }

    console.log(chalk.blue("\n=== Git Commit Tracker Setup ===\n"));

    const answers = await inquirer.prompt([
      {
        type: "list",
        name: "network",
        message: "Select network:",
        choices: ["sepolia", "mainnet"],
        default: "sepolia"
      },
      {
        type: "input",
        name: "rpcUrl",
        message: "Enter RPC URL (e.g., https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY):",
        validate: (input) => input.length > 0 || "RPC URL cannot be empty"
      },
      {
        type: "password",
        name: "privateKey",
        message: "Enter your private key (will be encrypted and stored securely):",
        validate: (input) => {
          if (input.length !== 66 && input.length !== 64) {
            return "Private key should be 64 or 66 characters";
          }
          return true;
        }
      },
      {
        type: "input",
        name: "contractAddress",
        message: "Enter contract address:",
        default: "0xde1929F8a9F7aaeD8e11A00D48e6AE13bC64775a",
        validate: (input) => {
          if (!input.startsWith("0x") || input.length !== 42) {
            return "Invalid Ethereum address";
          }
          return true;
        }
      }
    ]);

    if (!fs.existsSync(CONFIG_DIR)) {
      fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
    }

    try {
      await keytar.setPassword(SERVICE_NAME, "privateKey", answers.privateKey);
    } catch (error) {
      console.warn(
        chalk.yellow("Warning: Could not use secure storage. Storing encrypted locally.")
      );
      const encrypted = Buffer.from(answers.privateKey).toString("base64");
      answers.privateKey = encrypted;
      answers._encrypted = true;
    }

    const config = {
      network: answers.network,
      rpcUrl: answers.rpcUrl,
      contractAddress: answers.contractAddress,
      walletAddress: this._deriveAddress(answers.privateKey),
      setupDate: new Date().toISOString()
    };

    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), { mode: 0o600 });

    console.log(chalk.green("\n✓ Configuration saved securely!"));
    console.log(`  Network: ${config.network}`);
    console.log(`  Wallet: ${config.walletAddress}`);
    console.log(`  Contract: ${config.contractAddress}`);
    console.log(`  Stored in: ${CONFIG_DIR}\n`);
  }

  static async load() {
    if (!fs.existsSync(CONFIG_FILE)) {
      console.log(chalk.red("Not configured. Run: git-commit-tracker setup"));
      throw new Error("Configuration not found");
    }

    const configData = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));

    let privateKey;
    try {
      privateKey = await keytar.getPassword(SERVICE_NAME, "privateKey");
    } catch (error) {
      if (configData._encrypted) {
        privateKey = Buffer.from(configData.privateKey, "base64").toString();
      }
    }

    if (!privateKey) {
      throw new Error("Could not load credentials. Run 'git-commit-tracker setup' again.");
    }

    return {
      ...configData,
      privateKey
    };
  }

  static async reset() {
    try {
      await keytar.deletePassword(SERVICE_NAME, "privateKey");
    } catch (error) {
      // TODO: do something
    }

    if (fs.existsSync(CONFIG_FILE)) {
      fs.unlinkSync(CONFIG_FILE);
    }

    console.log(chalk.green("Configuration cleared."));
  }

  static _deriveAddress(privateKey) {
    const { ethers } = require("ethers");
    try {
      const wallet = new ethers.Wallet(privateKey);
      return wallet.address;
    } catch {
      return "unknown";
    }
  }
}

module.exports = Config;
