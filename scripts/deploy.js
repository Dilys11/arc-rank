const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const ArcRank = await hre.ethers.getContractFactory("ArcRank");
  const contract = await ArcRank.deploy();
  await contract.waitForDeployment();

  const addr = await contract.getAddress();
  console.log("ArcRank deployed to:", addr);
  console.log("Explorer:", `https://testnet.arcscan.app/address/${addr}`);
  console.log("\nAdd to frontend/.env.local:");
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${addr}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
