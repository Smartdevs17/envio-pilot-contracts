import hre from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const contractAddress = "0xaBC0Ef3Ae0b4c8D64AE27b78695F176167819527";
  
  console.log("=".repeat(60));
  console.log("📋 Contract Verification Information");
  console.log("=".repeat(60));
  console.log("\n📍 Contract Address:");
  console.log(`   ${contractAddress}`);
  console.log("\n🌐 Verification URL:");
  console.log(`   https://sepolia.etherscan.io/address/${contractAddress}`);
  console.log("\n⚙️  Verification Settings:");
  console.log("   Compiler Version: 0.8.20");
  console.log("   License: MIT");
  console.log("   Optimization: No");
  console.log("   Runs: 200");
  console.log("\n📝 Steps to Verify:");
  console.log("   1. Go to the verification URL above");
  console.log("   2. Click the 'Contract' tab");
  console.log("   3. Click 'Verify and Publish'");
  console.log("   4. Select 'Solidity (Single file)'");
  console.log("   5. Enter the settings above");
  console.log("   6. Paste the source code below");
  console.log("\n" + "=".repeat(60));
  console.log("📄 Source Code:");
  console.log("=".repeat(60));
  
  // Read and display the contract source
  const contractPath = path.join(process.cwd(), "contracts", "EnvioPilot.sol");
  const contractSource = fs.readFileSync(contractPath, "utf8");
  console.log(contractSource);
  
  console.log("\n" + "=".repeat(60));
  console.log("✅ Copy the source code above and paste it in Etherscan");
  console.log("=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

