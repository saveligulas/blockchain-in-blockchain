const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting deployment...");

  const [deployer] = await ethers.getSigners();
  console.log(`Deploying with account: ${deployer.address}`);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Account balance: ${ethers.formatEther(balance)} ETH`);

  console.log("\n📦 Deploying MiniBlockchain...");
  const MiniBlockchain = await ethers.getContractFactory("MiniBlockchain");
  const miniBlockchain = await MiniBlockchain.deploy();
  
  await miniBlockchain.waitForDeployment();
  const contractAddress = await miniBlockchain.getAddress();
  
  console.log(`✅ MiniBlockchain deployed to: ${contractAddress}`);

  const network = await ethers.provider.getNetwork();
  console.log("\n📋 Contract Information:");
  console.log(`Network: ${network.name}`);
  console.log(`Address: ${contractAddress}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Chain ID: ${network.chainId}`);

  const deploymentTx = miniBlockchain.deploymentTransaction();
  if (deploymentTx) {
    console.log(`Deployment TX: ${deploymentTx.hash}`);
  }

  console.log("\n💾 Saving deployment info...");
  const deploymentInfo = {
	  contractAddress: contractAddress,
	  deployer: deployer.address,
	  network: network.name,
	  chainId: Number(network.chainId),
	  deploymentDate: new Date().toISOString(),
	  deploymentTx: deploymentTx?.hash || "local",
	};

  
  const deploymentPath = path.join(__dirname, "..", "deployment-info.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  
  console.log("✅ Deployment info saved to deployment-info.json");

  console.log("\n🎉 Deployment complete!");
  
  if (network.name === "sepolia") {
    console.log(`\n🔍 Verify on Etherscan: https://sepolia.etherscan.io/address/${contractAddress}`);
    console.log(`\n📝 Run this to verify source code:`);
    console.log(`npx hardhat verify --network sepolia ${contractAddress}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
