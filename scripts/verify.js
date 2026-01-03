import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import https from "https";

async function main() {
  const contractAddress = "0xaBC0Ef3Ae0b4c8D64AE27b78695F176167819527";
  
  console.log(`Verifying contract at ${contractAddress} on Sepolia...`);
  
  // Check for API key
  const apiKey = process.env.ETHERSCAN_API_KEY || process.env.ETHERSCAN_API_KEY_SEPOLIA;
  
  if (!apiKey) {
    console.log("\n⚠️  No Etherscan API key found in environment variables.");
    console.log("\n📝 To verify your contract, you need a FREE Etherscan API key:");
    console.log("   1. Go to: https://etherscan.io/myapikey");
    console.log("   2. Sign up/login (it's free!)");
    console.log("   3. Create a new API key");
    console.log("   4. Add it to your .env file:");
    console.log("      ETHERSCAN_API_KEY=your_api_key_here");
    console.log("\n💡 Alternatively, use Hardhat's built-in verification:");
    console.log("   npx hardhat verify --network sepolia " + contractAddress);
    console.log("\n");
    process.exit(1);
  }
  
  // Read the build info to get the full compiler input
  const buildInfoPath = path.join(
    process.cwd(),
    "artifacts",
    "build-info",
    "solc-0_8_20-0f5d3e4477c1ad79ef789aefee161d11b4cefef3.json"
  );
  const buildInfo = JSON.parse(fs.readFileSync(buildInfoPath, "utf8"));
  const compilerInput = buildInfo.input;
  
  // Using Etherscan API V2 with API key
  console.log("Using Etherscan API V2...");
  
  const chainId = "11155111"; // Sepolia
  
  // Body data using standard-json-input format (V2 API format)
  // Note: chainid and apikey go in the URL query parameters
  const bodyData = {
    module: "contract",
    action: "verifysourcecode",
    contractaddress: contractAddress,
    sourceCode: JSON.stringify(compilerInput),
    codeformat: "solidity-standard-json-input",
    contractname: "contracts/EnvioPilot.sol:EnvioPilot",
    compilerversion: "v0.8.20+commit.a1b79de6",
    constructorArguements: ""
  };
  
  const formData = new URLSearchParams();
  Object.entries(bodyData).forEach(([key, value]) => {
    formData.append(key, String(value));
  });
  
  const postData = formData.toString();
  
  console.log("Submitting verification request to Etherscan API V2...");
  console.log("Request size:", (postData.length / 1024).toFixed(2), "KB");
  
  // Use https module for better compatibility
  // chainid and apikey must be in the URL as query parameters
  const options = {
    hostname: "api.etherscan.io",
    path: `/v2/api?chainid=${chainId}&apikey=${apiKey}`,
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Content-Length": Buffer.byteLength(postData)
    },
    timeout: 60000 // 60 second timeout
  };
  
  const result = await new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";
      
      res.on("data", (chunk) => {
        data += chunk;
      });
      
      res.on("end", () => {
        try {
          console.log("Response status:", res.statusCode);
          const jsonResult = JSON.parse(data);
          resolve(jsonResult);
        } catch (e) {
          console.error("Failed to parse response:", data);
          reject(new Error("Invalid JSON response from Etherscan"));
        }
      });
    });
    
    req.on("error", (error) => {
      console.error("Request error details:", error);
      reject(error);
    });
    
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timeout - Etherscan API took too long to respond"));
    });
    
    req.write(postData);
    req.end();
  });
  
  console.log("API Response:", JSON.stringify(result, null, 2));
  
  if (result.status === "1" || result.status === 1) {
    console.log("✅ Verification submitted successfully!");
    if (result.result) {
      console.log("GUID:", result.result);
    }
    console.log("Check status at: https://sepolia.etherscan.io/address/" + contractAddress);
  } else {
    const resultMsg = result.result || result.message || "";
    if (resultMsg.toLowerCase().includes("already verified")) {
      console.log("✅ Contract is already verified!");
      console.log("View at: https://sepolia.etherscan.io/address/" + contractAddress);
    } else {
      throw new Error(resultMsg || "Verification failed");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Verification failed:", error.message);
    if (error.stack) {
      console.error("Stack trace:", error.stack);
    }
    process.exit(1);
  });
