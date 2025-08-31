// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title TipReceiver - Simple, gas-efficient tipping contract for an AI bot on Base
/// @author You
/// @notice Accepts native-coin tips (ETH). Records sender and amount via events and aggregates per-sender totals.
/// @dev Follows common best practices: pull-pattern withdraw, pausable, reentrancy guard, 2-step ownership transfer, event-driven accounting.

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract TipReceiver is Ownable2Step, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ============ Errors ============
    error ZeroAddress();
    error ZeroAmount();
    error TransferFailed();

    // ============ Events ============
    /// @notice Emitted on every native-coin tip
    event Tipped(address indexed from, uint256 amount, string note);

    /// @notice Emitted when funds are withdrawn to the beneficiary
    event Withdrawn(address indexed to, uint256 amount);

    /// @notice Emitted when the beneficiary is changed
    event BeneficiaryChanged(address indexed oldBeneficiary, address indexed newBeneficiary);

    /// @notice Emitted if the owner rescues accidentally sent ERC20 tokens
    event RescueERC20(address indexed token, address indexed to, uint256 amount);

    // ============ Storage ============
    /// @notice Wallet that ultimately receives the companion revenue
    address public beneficiary;

    /// @notice Total native-coin received by the contract (cumulative)
    uint256 public totalReceived;

    /// @notice Number of tip transactions recorded
    uint256 public totalTipsCount;

    /// @notice Aggregated total tipped by each address (native-coin only)
    mapping(address => uint256) public totalTippedBy;

    // ============ Constructor ============
    /// @param _beneficiary The wallet that will receive withdrawals (e.g., the companion or companion operator)
    constructor(address _beneficiary) Ownable(msg.sender) {
        if (_beneficiary == address(0)) revert ZeroAddress();
        beneficiary = _beneficiary;
    }

    // ============ Tipping (Native Coin) ============
    /// @notice Tip using native coin with an optional note. Emits a Tipped event and updates aggregates.
    function tip(string calldata note) external payable whenNotPaused {
        _recordTip(msg.sender, msg.value, note);
    }

    /// @notice Tip using native coin without a note.
    function tip() external payable whenNotPaused {
        _recordTip(msg.sender, msg.value, "");
    }

    /// @dev Accepts plain transfers as tips and records them. We manually replicate the pause check.
    receive() external payable {
        if (paused()) revert("Pausable: paused");
        _recordTip(msg.sender, msg.value, "");
    }

    /// @dev Fallback also treats any value as a tip.
    fallback() external payable {
        if (msg.value > 0) {
            if (paused()) revert("Pausable: paused");
            _recordTip(msg.sender, msg.value, "");
        }
    }

    /// @dev Internal helper to record tip and emit event.
    function _recordTip(address from, uint256 amount, string memory note) internal {
        if (amount == 0) revert ZeroAmount();
        unchecked {
            totalReceived += amount;
            totalTipsCount += 1;
            totalTippedBy[from] += amount;
        }
        emit Tipped(from, amount, note);
    }

    // ============ Admin Controls ============
    /// @notice Withdraws native-coin balance to the beneficiary. If amount==0, withdraws full balance.
    function withdraw(uint256 amount) external onlyOwner nonReentrant {
        uint256 toSend = amount == 0 ? address(this).balance : amount;
        if (toSend == 0) revert ZeroAmount();
        (bool ok, ) = payable(beneficiary).call{value: toSend}("");
        if (!ok) revert TransferFailed();
        emit Withdrawn(beneficiary, toSend);
    }

    /// @notice Set a new beneficiary wallet.
    function setBeneficiary(address newBeneficiary) external onlyOwner {
        if (newBeneficiary == address(0)) revert ZeroAddress();
        address old = beneficiary;
        beneficiary = newBeneficiary;
        emit BeneficiaryChanged(old, newBeneficiary);
    }

    /// @notice Pause tipping in emergencies.
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause tipping.
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Rescue accidentally sent ERC20 tokens (not tips) to a safe address.
    function rescueERC20(IERC20 token, address to, uint256 amount) external onlyOwner nonReentrant {
        if (to == address(0)) revert ZeroAddress();
        token.safeTransfer(to, amount);
        emit RescueERC20(address(token), to, amount);
    }

    // ============ Views ============
    /// @return Current native-coin balance held by the contract
    function balance() external view returns (uint256) {
        return address(this).balance;
    }
}