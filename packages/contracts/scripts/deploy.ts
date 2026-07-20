import { ethers, upgrades } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying AgroTrust with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  const AgroTrust = await ethers.getContractFactory("AgroTrust");
  const agrotrust = await upgrades.deployProxy(AgroTrust, [deployer.address], {
    initializer: "initialize",
    kind: "uups",
  });

  await agrotrust.waitForDeployment();
  const address = await agrotrust.getAddress();

  console.log("AgroTrust deployed to:", address);
  console.log("Admin:", deployer.address);

  // Verify roles
  const DEFAULT_ADMIN_ROLE = await agrotrust.DEFAULT_ADMIN_ROLE();
  const AUDITOR_ROLE = await agrotrust.AUDITOR_ROLE();

  console.log("\nRoles assigned:");
  console.log("- DEFAULT_ADMIN_ROLE:", await agrotrust.hasRole(DEFAULT_ADMIN_ROLE, deployer.address));
  console.log("- AUDITOR_ROLE:", await agrotrust.hasRole(AUDITOR_ROLE, deployer.address));

  // Save deployment info
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    contractAddress: address,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  console.log("\nDeployment info:", JSON.stringify(deploymentInfo, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
