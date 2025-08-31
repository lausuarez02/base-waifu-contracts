import { ethers } from "hardhat";
import { TipReceiver } from "../typechain-types";

/**
 * Example script showing how to interact with the deployed TipReceiver contract
 * Usage: npx hardhat run scripts/interact.ts --network localhost
 */

async function main() {
  // Replace with your deployed contract address
  const contractAddress = process.env.CONTRACT_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  if (!ethers.isAddress(contractAddress)) {
    throw new Error(`Invalid contract address: ${contractAddress}`);
  }

  const [signer] = await ethers.getSigners();
  console.log("Interacting with contract as:", signer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(signer.address)));

  // Get contract instance
  const tipReceiver = await ethers.getContractAt("TipReceiver", contractAddress) as TipReceiver;

  console.log("\n=== Contract Info ===");
  console.log("Contract address:", contractAddress);
  console.log("Owner:", await tipReceiver.owner());
  console.log("Beneficiary:", await tipReceiver.beneficiary());
  console.log("Contract balance:", ethers.formatEther(await tipReceiver.balance()));
  console.log("Total received:", ethers.formatEther(await tipReceiver.totalReceived()));
  console.log("Total tips count:", await tipReceiver.totalTipsCount());

  // Example: Send a tip
  console.log("\n=== Sending Tip ===");
  const tipAmount = ethers.parseEther("0.01");
  const note = "Thanks for the great service!";
  
  try {
    const tx = await tipReceiver["tip(string)"](note, { value: tipAmount });
    console.log("Tip transaction hash:", tx.hash);
    
    const receipt = await tx.wait();
    console.log("Tip confirmed in block:", receipt?.blockNumber);
    console.log("Gas used:", receipt?.gasUsed);

    // Check updated stats
    console.log("\n=== Updated Stats ===");
    console.log("Contract balance:", ethers.formatEther(await tipReceiver.balance()));
    console.log("Total received:", ethers.formatEther(await tipReceiver.totalReceived()));
    console.log("Total tips count:", await tipReceiver.totalTipsCount());
    console.log("Your total tips:", ethers.formatEther(await tipReceiver.totalTippedBy(signer.address)));

  } catch (error) {
    console.error("Error sending tip:", error);
  }

  // Example: Check if we're the owner and can withdraw
  const owner = await tipReceiver.owner();
  if (owner.toLowerCase() === signer.address.toLowerCase()) {
    console.log("\n=== Owner Operations Available ===");
    console.log("You are the owner. You can:");
    console.log("- withdraw(0) to send all funds to beneficiary");
    console.log("- setBeneficiary(address) to change beneficiary");
    console.log("- pause() / unpause() to control tipping");
    console.log("- rescueERC20(token, to, amount) to rescue tokens");
    
    // Uncomment to actually withdraw:
    // const withdrawTx = await tipReceiver.withdraw(0);
    // console.log("Withdrawal transaction:", withdrawTx.hash);
  } else {
    console.log("\n=== User Operations ===");
    console.log("You can tip using:");
    console.log("- tip() for anonymous tips");
    console.log("- tip(note) for tips with messages");
    console.log("- Direct transfers to contract address");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});