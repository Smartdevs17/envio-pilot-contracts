import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  console.log("Deploying EnvioPilot to Sepolia...");
  
  // Get contract artifact from Hardhat
  const artifact = await hre.artifacts.readArtifact("EnvioPilot");
  
  // Get RPC URL and private key directly from environment variables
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
  
  // Create provider and signer using ethers directly
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(formattedPrivateKey, provider);
  
  // Deploy contract using ContractFactory
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const envioPilot = await factory.deploy();
  await envioPilot.waitForDeployment();
  
  const address = await envioPilot.getAddress();
  console.log("Contract deployed to:", address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
