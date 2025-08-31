import { expect } from "chai";
import { ethers } from "hardhat";
import "@nomicfoundation/hardhat-chai-matchers";
import { TipReceiver } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

describe("TipReceiver", function () {
  let tipReceiver: TipReceiver;
  let owner: SignerWithAddress;
  let beneficiary: SignerWithAddress;
  let tipper1: SignerWithAddress;
  let tipper2: SignerWithAddress;
  let otherAccount: SignerWithAddress;

  async function deployTipReceiverFixture() {
    const [owner, beneficiary, tipper1, tipper2, otherAccount] = await ethers.getSigners();

    const TipReceiver = await ethers.getContractFactory("TipReceiver");
    const tipReceiver = await TipReceiver.deploy(beneficiary.address);

    return { tipReceiver, owner, beneficiary, tipper1, tipper2, otherAccount };
  }

  beforeEach(async function () {
    ({ tipReceiver, owner, beneficiary, tipper1, tipper2, otherAccount } = await loadFixture(deployTipReceiverFixture));
  });

  describe("Deployment", function () {
    it("Should set the right beneficiary", async function () {
      expect(await tipReceiver.beneficiary()).to.equal(beneficiary.address);
    });

    it("Should set the right owner", async function () {
      expect(await tipReceiver.owner()).to.equal(owner.address);
    });

    it("Should initialize with zero values", async function () {
      expect(await tipReceiver.totalReceived()).to.equal(0);
      expect(await tipReceiver.totalTipsCount()).to.equal(0);
      expect(await tipReceiver.balance()).to.equal(0);
    });

    it("Should revert if beneficiary is zero address", async function () {
      const TipReceiver = await ethers.getContractFactory("TipReceiver");
      await expect(TipReceiver.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        TipReceiver,
        "ZeroAddress"
      );
    });
  });

  describe("Tipping", function () {
    const tipAmount = ethers.parseEther("1.0");

    it("Should accept tips via tip() function", async function () {
      await expect(tipReceiver.connect(tipper1)["tip()"]({ value: tipAmount }))
        .to.emit(tipReceiver, "Tipped")
        .withArgs(tipper1.address, tipAmount, "");

      expect(await tipReceiver.totalReceived()).to.equal(tipAmount);
      expect(await tipReceiver.totalTipsCount()).to.equal(1);
      expect(await tipReceiver.totalTippedBy(tipper1.address)).to.equal(tipAmount);
      expect(await tipReceiver.balance()).to.equal(tipAmount);
    });

    it("Should accept tips via tip(string) function with note", async function () {
      const note = "Great job!";
      await expect(tipReceiver.connect(tipper1)["tip(string)"](note, { value: tipAmount }))
        .to.emit(tipReceiver, "Tipped")
        .withArgs(tipper1.address, tipAmount, note);

      expect(await tipReceiver.totalReceived()).to.equal(tipAmount);
      expect(await tipReceiver.totalTipsCount()).to.equal(1);
      expect(await tipReceiver.totalTippedBy(tipper1.address)).to.equal(tipAmount);
    });

    it("Should accept tips via receive() function", async function () {
      await expect(tipper1.sendTransaction({ to: await tipReceiver.getAddress(), value: tipAmount }))
        .to.emit(tipReceiver, "Tipped")
        .withArgs(tipper1.address, tipAmount, "");

      expect(await tipReceiver.totalReceived()).to.equal(tipAmount);
      expect(await tipReceiver.totalTipsCount()).to.equal(1);
      expect(await tipReceiver.totalTippedBy(tipper1.address)).to.equal(tipAmount);
    });

    it("Should accumulate tips from multiple users", async function () {
      const tip1 = ethers.parseEther("1.0");
      const tip2 = ethers.parseEther("2.0");

      await tipReceiver.connect(tipper1)["tip()"]({ value: tip1 });
      await tipReceiver.connect(tipper2)["tip()"]({ value: tip2 });

      expect(await tipReceiver.totalReceived()).to.equal(tip1 + tip2);
      expect(await tipReceiver.totalTipsCount()).to.equal(2);
      expect(await tipReceiver.totalTippedBy(tipper1.address)).to.equal(tip1);
      expect(await tipReceiver.totalTippedBy(tipper2.address)).to.equal(tip2);
    });

    it("Should accumulate tips from same user", async function () {
      const tip1 = ethers.parseEther("1.0");
      const tip2 = ethers.parseEther("0.5");

      await tipReceiver.connect(tipper1)["tip()"]({ value: tip1 });
      await tipReceiver.connect(tipper1)["tip()"]({ value: tip2 });

      expect(await tipReceiver.totalReceived()).to.equal(tip1 + tip2);
      expect(await tipReceiver.totalTipsCount()).to.equal(2);
      expect(await tipReceiver.totalTippedBy(tipper1.address)).to.equal(tip1 + tip2);
    });

    it("Should revert on zero amount tip", async function () {
      await expect(tipReceiver.connect(tipper1)["tip()"]({ value: 0 }))
        .to.be.revertedWithCustomError(tipReceiver, "ZeroAmount");
    });

    it("Should revert when paused", async function () {
      await tipReceiver.pause();
      await expect(tipReceiver.connect(tipper1)["tip()"]({ value: tipAmount }))
        .to.be.revertedWithCustomError(tipReceiver, "EnforcedPause");
    });
  });

  describe("Withdrawal", function () {
    const tipAmount = ethers.parseEther("2.0");

    beforeEach(async function () {
      // Add some funds to the contract
      await tipReceiver.connect(tipper1)["tip()"]({ value: tipAmount });
    });

    it("Should allow owner to withdraw full balance", async function () {
      const initialBalance = await ethers.provider.getBalance(beneficiary.address);
      
      await expect(tipReceiver.withdraw(0))
        .to.emit(tipReceiver, "Withdrawn")
        .withArgs(beneficiary.address, tipAmount);

      const finalBalance = await ethers.provider.getBalance(beneficiary.address);
      expect(finalBalance).to.equal(initialBalance + tipAmount);
      expect(await tipReceiver.balance()).to.equal(0);
    });

    it("Should allow owner to withdraw partial amount", async function () {
      const withdrawAmount = ethers.parseEther("1.0");
      const initialBalance = await ethers.provider.getBalance(beneficiary.address);
      
      await expect(tipReceiver.withdraw(withdrawAmount))
        .to.emit(tipReceiver, "Withdrawn")
        .withArgs(beneficiary.address, withdrawAmount);

      const finalBalance = await ethers.provider.getBalance(beneficiary.address);
      expect(finalBalance).to.equal(initialBalance + withdrawAmount);
      expect(await tipReceiver.balance()).to.equal(tipAmount - withdrawAmount);
    });

    it("Should revert if non-owner tries to withdraw", async function () {
      await expect(tipReceiver.connect(tipper1).withdraw(0))
        .to.be.revertedWithCustomError(tipReceiver, "OwnableUnauthorizedAccount");
    });

    it("Should revert if trying to withdraw from empty contract", async function () {
      // First withdraw all funds
      await tipReceiver.withdraw(0);
      
      // Try to withdraw again
      await expect(tipReceiver.withdraw(0))
        .to.be.revertedWithCustomError(tipReceiver, "ZeroAmount");
    });
  });

  describe("Beneficiary Management", function () {
    it("Should allow owner to change beneficiary", async function () {
      await expect(tipReceiver.setBeneficiary(otherAccount.address))
        .to.emit(tipReceiver, "BeneficiaryChanged")
        .withArgs(beneficiary.address, otherAccount.address);

      expect(await tipReceiver.beneficiary()).to.equal(otherAccount.address);
    });

    it("Should revert if non-owner tries to change beneficiary", async function () {
      await expect(tipReceiver.connect(tipper1).setBeneficiary(otherAccount.address))
        .to.be.revertedWithCustomError(tipReceiver, "OwnableUnauthorizedAccount");
    });

    it("Should revert if setting beneficiary to zero address", async function () {
      await expect(tipReceiver.setBeneficiary(ethers.ZeroAddress))
        .to.be.revertedWithCustomError(tipReceiver, "ZeroAddress");
    });
  });

  describe("Pause Functionality", function () {
    it("Should allow owner to pause and unpause", async function () {
      // Initially not paused
      expect(await tipReceiver.paused()).to.be.false;

      // Pause
      await tipReceiver.pause();
      expect(await tipReceiver.paused()).to.be.true;

      // Unpause
      await tipReceiver.unpause();
      expect(await tipReceiver.paused()).to.be.false;
    });

    it("Should revert tips when paused", async function () {
      await tipReceiver.pause();
      
      await expect(tipReceiver.connect(tipper1)["tip()"]({ value: ethers.parseEther("1.0") }))
        .to.be.revertedWithCustomError(tipReceiver, "EnforcedPause");
    });

    it("Should revert direct transfers when paused", async function () {
      await tipReceiver.pause();
      
      await expect(tipper1.sendTransaction({ 
        to: await tipReceiver.getAddress(), 
        value: ethers.parseEther("1.0") 
      })).to.be.reverted;
    });

    it("Should revert if non-owner tries to pause", async function () {
      await expect(tipReceiver.connect(tipper1).pause())
        .to.be.revertedWithCustomError(tipReceiver, "OwnableUnauthorizedAccount");
    });
  });

  describe("ERC20 Rescue", function () {
    let mockToken: any;

    beforeEach(async function () {
      // Deploy a mock ERC20 token for testing
      const MockERC20 = await ethers.getContractFactory("MockERC20");
      mockToken = await MockERC20.deploy("Mock Token", "MOCK", ethers.parseEther("1000"));
      
      // Send some tokens to the contract accidentally
      await mockToken.transfer(await tipReceiver.getAddress(), ethers.parseEther("100"));
    });

    it("Should allow owner to rescue ERC20 tokens", async function () {
      const rescueAmount = ethers.parseEther("50");
      
      await expect(tipReceiver.rescueERC20(await mockToken.getAddress(), beneficiary.address, rescueAmount))
        .to.emit(tipReceiver, "RescueERC20")
        .withArgs(await mockToken.getAddress(), beneficiary.address, rescueAmount);

      expect(await mockToken.balanceOf(beneficiary.address)).to.equal(rescueAmount);
    });

    it("Should revert if non-owner tries to rescue tokens", async function () {
      await expect(tipReceiver.connect(tipper1).rescueERC20(await mockToken.getAddress(), beneficiary.address, ethers.parseEther("50")))
        .to.be.revertedWithCustomError(tipReceiver, "OwnableUnauthorizedAccount");
    });

    it("Should revert if rescuing to zero address", async function () {
      await expect(tipReceiver.rescueERC20(await mockToken.getAddress(), ethers.ZeroAddress, ethers.parseEther("50")))
        .to.be.revertedWithCustomError(tipReceiver, "ZeroAddress");
    });
  });

  describe("Gas Optimization Tests", function () {
    it("Should be gas efficient for multiple tips", async function () {
      const tipAmount = ethers.parseEther("0.1");
      
      // First tip to warm up storage
      const tx1 = await tipReceiver.connect(tipper1)["tip()"]({ value: tipAmount });
      const receipt1 = await tx1.wait();
      
      // Second tip from same user (should be cheaper)
      const tx2 = await tipReceiver.connect(tipper1)["tip()"]({ value: tipAmount });
      const receipt2 = await tx2.wait();
      
      console.log(`First tip gas used: ${receipt1?.gasUsed}`);
      console.log(`Second tip gas used: ${receipt2?.gasUsed}`);
      
      // Second tip should use less gas due to warm storage
      expect(receipt2?.gasUsed).to.be.lessThan(receipt1?.gasUsed);
    });
  });
});