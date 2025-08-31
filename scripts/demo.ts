import { ethers } from "hardhat";
import { TipReceiver } from "../typechain-types";

/**
 * Complete demonstration of TipReceiver functionality
 * This script shows the full workflow: deploy, tip, withdraw, admin operations
 */

async function main() {
  console.log("🤖 TipReceiver Demo - Complete Workflow\n");

  const [deployer, beneficiary, tipper1, tipper2] = await ethers.getSigners();
  
  console.log("👥 Accounts:");
  console.log("  Deployer:", deployer.address);
  console.log("  Beneficiary:", beneficiary.address);
  console.log("  Tipper 1:", tipper1.address);
  console.log("  Tipper 2:", tipper2.address);
  console.log();

  // 1. Deploy the contract
  console.log("🚀 Deploying TipReceiver...");
  const TipReceiver = await ethers.getContractFactory("TipReceiver");
  const tipReceiver: TipReceiver = await TipReceiver.deploy(beneficiary.address);
  await tipReceiver.waitForDeployment();
  
  const contractAddress = await tipReceiver.getAddress();
  console.log("✅ Contract deployed to:", contractAddress);
  console.log();

  // 2. Send some tips
  console.log("💰 Sending tips...");
  
  // Tip with note
  const tip1Amount = ethers.parseEther("0.5");
  const tx1 = await tipReceiver.connect(tipper1)["tip(string)"]("Amazing AI response!", { value: tip1Amount });
  await tx1.wait();
  console.log(`  💸 Tipper1 sent ${ethers.formatEther(tip1Amount)} ETH with note`);

  // Tip without note
  const tip2Amount = ethers.parseEther("0.3");
  const tx2 = await tipReceiver.connect(tipper2)["tip()"]({ value: tip2Amount });
  await tx2.wait();
  console.log(`  💸 Tipper2 sent ${ethers.formatEther(tip2Amount)} ETH (no note)`);

  // Direct transfer tip
  const tip3Amount = ethers.parseEther("0.2");
  const tx3 = await tipper1.sendTransaction({ to: contractAddress, value: tip3Amount });
  await tx3.wait();
  console.log(`  💸 Tipper1 sent ${ethers.formatEther(tip3Amount)} ETH (direct transfer)`);

  // 3. Check contract stats
  console.log("\n📊 Contract Stats:");
  console.log("  Total received:", ethers.formatEther(await tipReceiver.totalReceived()), "ETH");
  console.log("  Total tips count:", (await tipReceiver.totalTipsCount()).toString());
  console.log("  Contract balance:", ethers.formatEther(await tipReceiver.balance()), "ETH");
  console.log("  Tipper1 total:", ethers.formatEther(await tipReceiver.totalTippedBy(tipper1.address)), "ETH");
  console.log("  Tipper2 total:", ethers.formatEther(await tipReceiver.totalTippedBy(tipper2.address)), "ETH");

  // 4. Demonstrate admin operations
  console.log("\n🔧 Admin Operations:");
  
  // Check beneficiary balance before withdrawal
  const beneficiaryBalanceBefore = await ethers.provider.getBalance(beneficiary.address);
  console.log("  Beneficiary balance before:", ethers.formatEther(beneficiaryBalanceBefore), "ETH");

  // Withdraw partial amount
  const withdrawAmount = ethers.parseEther("0.5");
  const withdrawTx = await tipReceiver.withdraw(withdrawAmount);
  await withdrawTx.wait();
  console.log(`  ✅ Withdrew ${ethers.formatEther(withdrawAmount)} ETH to beneficiary`);

  // Check beneficiary balance after withdrawal
  const beneficiaryBalanceAfter = await ethers.provider.getBalance(beneficiary.address);
  console.log("  Beneficiary balance after:", ethers.formatEther(beneficiaryBalanceAfter), "ETH");
  console.log("  Contract balance:", ethers.formatEther(await tipReceiver.balance()), "ETH");

  // 5. Demonstrate pause functionality
  console.log("\n⏸️  Testing Pause Functionality:");
  await tipReceiver.pause();
  console.log("  ✅ Contract paused");

  try {
    await tipReceiver.connect(tipper1)["tip()"]({ value: ethers.parseEther("0.1") });
    console.log("  ❌ This should not happen - tip should fail when paused");
  } catch (error) {
    console.log("  ✅ Tip correctly failed when paused");
  }

  await tipReceiver.unpause();
  console.log("  ✅ Contract unpaused");

  // Test that tipping works again
  const finalTipAmount = ethers.parseEther("0.1");
  const finalTx = await tipReceiver.connect(tipper1)["tip()"]({ value: finalTipAmount });
  await finalTx.wait();
  console.log(`  ✅ Tip of ${ethers.formatEther(finalTipAmount)} ETH successful after unpause`);

  // 6. Final stats
  console.log("\n📈 Final Stats:");
  console.log("  Total received:", ethers.formatEther(await tipReceiver.totalReceived()), "ETH");
  console.log("  Total tips count:", (await tipReceiver.totalTipsCount()).toString());
  console.log("  Contract balance:", ethers.formatEther(await tipReceiver.balance()), "ETH");

  console.log("\n🎉 Demo completed successfully!");
  console.log("🔗 Contract address:", contractAddress);
}

main().catch((error) => {
  console.error("❌ Demo failed:", error);
  process.exitCode = 1;
});