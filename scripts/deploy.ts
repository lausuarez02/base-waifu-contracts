import { ethers } from "hardhat";
import { TipReceiver } from "../typechain-types";

async function main() {
  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  console.log("Deploying contracts with the account:", deployerAddress);

  // Get beneficiary address from environment variable or use deployer as default
  const beneficiaryAddress = process.env.BENEFICIARY_ADDRESS || deployerAddress;
  
  if (!ethers.isAddress(beneficiaryAddress)) {
    throw new Error(`Invalid beneficiary address: ${beneficiaryAddress}`);
  }

  console.log("Beneficiary address:", beneficiaryAddress);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployerAddress)));

  // Deploy the contract
  const TipReceiver = await ethers.getContractFactory("TipReceiver");
  const tipReceiver: TipReceiver = await TipReceiver.deploy(beneficiaryAddress);

  await tipReceiver.waitForDeployment();

  const contractAddress = await tipReceiver.getAddress();
  console.log("TipReceiver deployed to:", contractAddress);
  
  // Verify deployment
  console.log("Contract beneficiary:", await tipReceiver.beneficiary());
  console.log("Contract owner:", await tipReceiver.owner());

  // Save deployment info
  const network = await ethers.provider.getNetwork();
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    contractAddress,
    beneficiaryAddress,
    deployerAddress: deployerAddress,
    blockNumber: (await ethers.provider.getBlockNumber()).toString(),
    timestamp: new Date().toISOString(),
  };

  console.log("\n=== Deployment Summary ===");
  console.log(JSON.stringify(deploymentInfo, null, 2));
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});