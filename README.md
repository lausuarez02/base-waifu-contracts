# TipReceiver - Companion Contracts

A simple, gas-efficient tipping contract for an AI companion on Base. This contract allows users to tip with ETH and provides secure fund management for companion operators.

## Features

- ✅ **Gas-efficient tipping** with ETH
- ✅ **Event-driven accounting** - tips recorded via events for off-chain indexing
- ✅ **Aggregated totals** per tipper address
- ✅ **Security best practices**: ReentrancyGuard, Pausable, 2-step ownership transfer
- ✅ **Pull-pattern withdrawals** to beneficiary
- ✅ **ERC20 rescue** functionality for accidentally sent tokens
- ✅ **Optional tip notes** for user messages

## How the Contracts Work

### TipReceiver Contract

The `TipReceiver` contract is the main contract that handles tipping functionality for AI companions. Here's how it works:

#### Core Functionality
1. **Tipping**: Users can send ETH tips directly to the contract via:
   - `tip()` function for simple tips
   - `tip(string note)` function for tips with messages
   - Direct ETH transfers (via receive/fallback functions)

2. **Event Recording**: Every tip emits a `Tipped` event containing:
   - Tipper's address
   - Tip amount
   - Optional note/message

3. **Aggregation**: The contract tracks:
   - Total ETH received across all tips
   - Total number of tip transactions
   - Individual totals per tipper address

#### Security Features
- **ReentrancyGuard**: Prevents reentrancy attacks on withdraw operations
- **Pausable**: Owner can pause tipping in emergencies
- **Ownable2Step**: Secure two-step ownership transfer
- **Pull Withdrawals**: Funds accumulate safely until owner withdraws to beneficiary

#### Admin Functions (Owner Only)
- `withdraw(amount)`: Send funds to beneficiary (0 = withdraw all)
- `setBeneficiary(address)`: Change who receives withdrawn funds
- `pause()/unpause()`: Emergency controls
- `rescueERC20()`: Recover accidentally sent tokens

### MockERC20 Contract

A simple ERC20 token used for testing the rescue functionality. Not needed for production deployment.

## Contract Architecture

The system follows these design principles:

- **Event-driven**: Tips are recorded via `Tipped` events instead of storing arrays on-chain
- **Pull over Push**: Funds accumulate in the contract until owner withdraws to beneficiary
- **Security-first**: Uses OpenZeppelin's battle-tested security patterns
- **Gas-optimized**: Minimal storage operations with `unchecked` arithmetic where safe

## Quick Start

### 1. Installation

```bash
npm install
```

### 2. Compile Contracts

```bash
npx hardhat compile
```

### 3. Run Tests

```bash
npx hardhat test
```

### 4. Deploy to Base

#### Environment Setup
Create a `.env` file with:
```bash
# Required for deployment
PRIVATE_KEY=your_private_key_here
BENEFICIARY_ADDRESS=0x1234567890123456789012345678901234567890

# Base network URLs (optional, defaults provided)
BASE_RPC_URL=https://mainnet.base.org
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# For contract verification
BASESCAN_API_KEY=your_basescan_api_key

# Development
REPORT_GAS=true
```

#### Deploy to Base Sepolia (Testnet)
```bash
npm run deploy:base-sepolia
```

#### Deploy to Base Mainnet
```bash
npm run deploy:base
```

#### Verify Contract on Basescan
```bash
npx hardhat verify --network base <CONTRACT_ADDRESS> <BENEFICIARY_ADDRESS>
```

### 5. Local Development

Start a local Hardhat node:
```bash
npx hardhat node
```

In another terminal, deploy:
```bash
npm run deploy:localhost
```

### 5. Interact with Contract

```bash
# Set CONTRACT_ADDRESS environment variable or edit scripts/interact.ts
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3 npx hardhat run scripts/interact.ts --network localhost
```

## Usage Examples

### Tipping

```typescript
// Simple tip without note
await tipReceiver.connect(user).tip({ value: ethers.parseEther("0.01") });

// Tip with note
await tipReceiver.connect(user)["tip(string)"]("Great answer!", { 
  value: ethers.parseEther("0.01") 
});

// Direct transfer (also works)
await user.sendTransaction({ 
  to: contractAddress, 
  value: ethers.parseEther("0.01") 
});
```

### Admin Operations (Owner Only)

```typescript
// Withdraw all funds to beneficiary
await tipReceiver.withdraw(0);

// Withdraw specific amount
await tipReceiver.withdraw(ethers.parseEther("1.0"));

// Change beneficiary
await tipReceiver.setBeneficiary(newBeneficiaryAddress);

// Emergency pause
await tipReceiver.pause();
await tipReceiver.unpause();

// Rescue accidentally sent ERC20 tokens
await tipReceiver.rescueERC20(tokenAddress, rescueToAddress, amount);
```

### Reading Contract State

```typescript
// Get contract stats
const totalReceived = await tipReceiver.totalReceived();
const totalTips = await tipReceiver.totalTipsCount();
const balance = await tipReceiver.balance();

// Get user-specific data
const userTotal = await tipReceiver.totalTippedBy(userAddress);

// Get contract info
const beneficiary = await tipReceiver.beneficiary();
const owner = await tipReceiver.owner();
```

## Contract Events

The contract emits these events for off-chain tracking:

- `Tipped(address indexed from, uint256 amount, string note)` - Every tip
- `Withdrawn(address indexed to, uint256 amount)` - Fund withdrawals
- `BeneficiaryChanged(address indexed old, address indexed new)` - Beneficiary updates
- `RescueERC20(address indexed token, address indexed to, uint256 amount)` - Token rescues

## Security Features

- **ReentrancyGuard**: Prevents reentrancy attacks on withdraw and rescue functions
- **Pausable**: Emergency stop functionality for tipping operations
- **Ownable2Step**: Secure two-step ownership transfer process
- **SafeERC20**: Safe token transfer operations for rescue functionality
- **Custom Errors**: Gas-efficient error handling

## Development

### Project Structure

```
companion-contracts/
├── contracts/
│   ├── TipReceiver.sol      # Main tipping contract
│   └── test/
│       └── MockERC20.sol     # Mock token for testing
├── scripts/
│   ├── deploy.ts             # Deployment script
│   └── interact.ts           # Interaction examples
├── test/
│   └── TipReceiver.test.ts  # Comprehensive test suite
├── hardhat.config.ts         # Hardhat configuration
└── package.json              # Dependencies and scripts
```

### Available Scripts

- `npm run compile` - Compile contracts
- `npm run test` - Run test suite
- `npm run deploy:localhost` - Deploy to local network
- `npm run deploy:base` - Deploy to Base Mainnet
- `npm run deploy:base-sepolia` - Deploy to Base Sepolia testnet
- `npm run deploy:sepolia` - Deploy to Ethereum Sepolia
- `npm run node` - Start local Hardhat node
- `npm run clean` - Clean artifacts and cache
- `npm run coverage` - Generate test coverage report
- `npm run lint` - Lint Solidity files

### Environment Variables

Create a `.env` file and configure:

```bash
# Required for deployment
PRIVATE_KEY=your_private_key_here
BENEFICIARY_ADDRESS=0x1234567890123456789012345678901234567890

# Base network URLs (optional, defaults provided)
BASE_RPC_URL=https://mainnet.base.org
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# Contract verification on Basescan
BASESCAN_API_KEY=your_basescan_api_key

# Development
REPORT_GAS=true
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### Getting Base Testnet ETH

To test on Base Sepolia, get free testnet ETH from:
- [Base Sepolia Faucet](https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet)
- [Superchain Faucet](https://app.optimism.io/faucet?utm_source=basedocs)

## Base Deployment Guide

This contract is optimized for Base where gas costs are low, making micro-tips economical.

### Prerequisites
1. Node.js and npm installed
2. Private key with ETH on Base (or Base Sepolia for testing)
3. Basescan API key for contract verification (optional)

### Step-by-Step Deployment

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   Create `.env` file with your private key and beneficiary address

3. **Compile contracts**:
   ```bash
   npm run compile
   ```

4. **Run tests** (optional but recommended):
   ```bash
   npm run test
   ```

5. **Deploy to Base Sepolia** (testnet):
   ```bash
   npm run deploy:base-sepolia
   ```

6. **Deploy to Base Mainnet**:
   ```bash
   npm run deploy:base
   ```

7. **Verify contract** (optional):
   ```bash
   npx hardhat verify --network base <CONTRACT_ADDRESS> <BENEFICIARY_ADDRESS>
   ```

### Available Networks
- `base`: Base Mainnet (Chain ID: 8453)
- `base-sepolia`: Base Sepolia Testnet (Chain ID: 84532)
- `localhost`: Local development (Chain ID: 31337)
- `sepolia`: Ethereum Sepolia (Chain ID: 11155111)

## Latest Deployment

The companion contracts have been successfully deployed to Base Mainnet:

```json
{
  "network": "base",
  "chainId": "8453",
  "contractAddress": "0x91880073Ab94B587D721C939355f8D25a74D39dE",
  "beneficiaryAddress": "0x52eF0e850337ecEC348C41919862dBAac42F620B",
  "deployerAddress": "0x52eF0e850337ecEC348C41919862dBAac42F620B",
  "blockNumber": "34907242",
  "timestamp": "2025-08-31T01:30:32.317Z"
}
```

### How Waifu Contracts Work on Base

The TipReceiver contract serves as a companion tipping system optimized for Base's low gas costs. Here's how it works:

**For Users (Tippers):**
- Send ETH tips directly to the contract address: `0x91880073Ab94B587D721C939355f8D25a74D39dE`
- Tips can include optional messages/notes
- All tips are recorded permanently via events
- Micro-tips are economical due to Base's low gas fees

**For Companions:**
- Contract owner can withdraw accumulated tips to the beneficiary address
- All tip activity is tracked via on-chain events for transparent accounting
- Emergency controls (pause/unpause) available for security
- Built-in protection against common smart contract vulnerabilities

**Why Base:**
- Ultra-low gas costs make small tips (even $0.01) economically viable
- Fast finality ensures quick tip confirmations
- Ethereum-compatible tooling and security guarantees
- Growing Base ecosystem perfect for companion monetization

The contract accumulates tips safely until withdrawn, providing a reliable monetization mechanism for AI companions on Base.
