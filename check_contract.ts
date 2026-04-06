import { contract } from "./packages/shared/src/contract/index";

const adminKeys = Object.keys((contract as any).admin);
console.log("Admin contract keys:", adminKeys);
if (adminKeys.includes("getDashboardStats")) {
  console.log("getDashboardStats FOUND");
} else {
  console.log("getDashboardStats NOT FOUND");
}
