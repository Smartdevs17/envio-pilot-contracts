import "dotenv/config";
import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";

async function main() {
  // Your deployed contract address (NEW - with DCA support)
  const contractAddress = "0xF6Ee0a3a8Ea1fE73D0DFfac8419bF676276D56cB";
  
  console.log("🚀 Emitting events from EnvioPilot contract...");
  console.log("Contract address:", contractAddress);
  
  // Get RPC URL and private key from environment variables
  const rpcUrl = process.env.SEPOLIA_RPC_URL;
  const privateKey = process.env.PRIVATE_KEY;
  
  if (!rpcUrl) {
    throw new Error("SEPOLIA_RPC_URL not found. Please set it in your .env file");
  }
  
  if (!privateKey) {
    throw new Error("Private key not found. Please set PRIVATE_KEY in your .env file");
  }
  
  // Ensure private key starts with 0x
  const formattedPrivateKey = privateKey.startsWith('0x') ? privateKey : '0x' + privateKey;
  
  // Create provider and signer
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(formattedPrivateKey, provider);
  
  console.log("Using wallet:", await signer.getAddress());
  
  // Read the contract ABI from artifacts
  const artifactPath = path.join(
    process.cwd(),
    "artifacts",
    "contracts",
    "EnvioPilot.sol",
    "EnvioPilot.json"
  );
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  
  // Create contract instance
  const contract = new ethers.Contract(contractAddress, artifact.abi, signer);
  
  console.log("\n📝 Emitting PermissionGranted events...");
  
  // Emit multiple PermissionGranted events with different data
  const permissions = [
    { perm: "TRADE", amount: ethers.parseEther("100") },
    { perm: "SWAP", amount: ethers.parseEther("50") },
    { perm: "TRANSFER", amount: ethers.parseEther("200") },
  ];
  
  for (const { perm, amount } of permissions) {
    console.log(`  - Granting permission: ${perm} with amount: ${ethers.formatEther(amount)} ETH`);
    const tx = await contract.grantPermission(perm, amount);
    console.log(`    Transaction hash: ${tx.hash}`);
    await tx.wait();
    console.log(`    ✅ Confirmed!`);
  }
  
  console.log("\n💱 Emitting TradeExecuted events...");
  
  // Emit multiple TradeExecuted events with different data
  const trades = [
    { fromAmount: ethers.parseEther("10"), toAmount: ethers.parseEther("9.5") },
    { fromAmount: ethers.parseEther("25"), toAmount: ethers.parseEther("24.2") },
    { fromAmount: ethers.parseEther("5"), toAmount: ethers.parseEther("4.9") },
  ];
  
  for (const { fromAmount, toAmount } of trades) {
    console.log(`  - Executing trade: ${ethers.formatEther(fromAmount)} → ${ethers.formatEther(toAmount)} ETH`);
    const tx = await contract.executeTrade(fromAmount, toAmount);
    console.log(`    Transaction hash: ${tx.hash}`);
    await tx.wait();
    console.log(`    ✅ Confirmed!`);
  }
  
  console.log("\n✨ All events emitted successfully!");
  console.log("\n📊 Summary:");
  console.log(`  - ${permissions.length} PermissionGranted events`);
  console.log(`  - ${trades.length} TradeExecuted events`);
  console.log(`  - Total: ${permissions.length + trades.length} events`);
  console.log("\n🔍 View on Sepolia Etherscan:");
  console.log(`   https://sepolia.etherscan.io/address/${contractAddress}#events`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error.message);
    console.error(error);
    process.exit(1);
  });
