import hre from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const contractAddress = "0xaBC0Ef3Ae0b4c8D64AE27b78695F176167819527";
  
  console.log(`Verifying contract at ${contractAddress} on Sepolia...`);
  
  // Read the build info to get the full compiler input (required for V2 API)
  const buildInfoPath = path.join(
    process.cwd(),
    "artifacts",
    "build-info",
    "solc-0_8_20-0f5d3e4477c1ad79ef789aefee161d11b4cefef3.json"
  );
  const buildInfo = JSON.parse(fs.readFileSync(buildInfoPath, "utf8"));
  const compilerInput = buildInfo.input;
  
  // Get compilation artifacts
  const artifact = await hre.artifacts.readArtifact("EnvioPilot");
  
  // Use Etherscan API V2 - the main endpoint with chainid parameter
  const etherscanUrl = "https://api.etherscan.io/v2/api";
  const chainId = "11155111"; // Sepolia
  
  // Prepare verification data for Etherscan API V2
  // V2 API uses standard-json-input format (not single-file)
  const queryParams = new URLSearchParams({
    module: "contract",
    action: "verifysourcecode",
    chainid: chainId,
  });
  
  // API key - try without first, add if needed
  const apiKey = process.env.ETHERSCAN_API_KEY || process.env.ETHERSCAN_API_KEY_SEPOLIA;
  if (apiKey) {
    queryParams.append("apikey", apiKey);
  }
  
  // Body parameters for V2 API - uses standard-json-input
  const bodyData = {
    contractaddress: contractAddress,
    sourceCode: JSON.stringify(compilerInput), // Full compiler input as JSON string
    codeformat: "solidity-standard-json-input",
    contractname: "contracts/EnvioPilot.sol:EnvioPilot",
    compilerversion: "v0.8.20+commit.a1b79de6",
    constructorArguements: ""
  };
  
  const formData = new URLSearchParams();
  Object.entries(bodyData).forEach(([key, value]) => {
    formData.append(key, String(value));
  });
  
  // Combine query params with the URL
  const fullUrl = `${etherscanUrl}?${queryParams.toString()}`;
  
  console.log("Submitting verification request to Etherscan API V2...");
  console.log("Using standard-json-input format (V2 API)...");
  
  const response = await fetch(fullUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData.toString(),
  });
  
  const responseText = await response.text();
  let result;
  
  try {
    result = JSON.parse(responseText);
  } catch (e) {
    console.error("❌ Invalid JSON response:", responseText.substring(0, 500));
    throw new Error("Invalid response from Etherscan API");
  }
  
  if (result.status === "1" || result.status === 1) {
    console.log("✅ Verification submitted successfully!");
    if (result.result) {
      console.log("GUID:", result.result);
    }
    console.log("Check status at: https://sepolia.etherscan.io/address/" + contractAddress);
  } else {
    // Check if it's already verified
    const resultMsg = result.result || result.message || "";
    if (resultMsg.toLowerCase().includes("already verified") || 
        resultMsg.toLowerCase().includes("contract source code already verified")) {
      console.log("✅ Contract is already verified!");
      console.log("View at: https://sepolia.etherscan.io/address/" + contractAddress);
    } else if (resultMsg.toLowerCase().includes("api key")) {
      console.log("⚠️  API key may be required. Trying with empty API key...");
      // Try one more time with explicit empty API key
      queryParams.set("apikey", "");
      const fullUrl2 = `${etherscanUrl}?${queryParams.toString()}`;
      const response2 = await fetch(fullUrl2, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });
      const result2 = await response2.json();
      if (result2.status === "1" || result2.status === 1) {
        console.log("✅ Verification submitted successfully!");
        console.log("Check status at: https://sepolia.etherscan.io/address/" + contractAddress);
      } else {
        console.error("❌ Verification failed:", result2.result || result2.message || JSON.stringify(result2));
        throw new Error(result2.result || result2.message || "Verification failed");
      }
    } else {
      console.error("❌ Verification failed:", resultMsg || JSON.stringify(result));
      throw new Error(resultMsg || "Verification failed");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
