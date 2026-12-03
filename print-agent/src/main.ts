import { connectPrintServer } from "./print-server";

console.log("=================================");
console.log("   BOMBAY DESK PRINT AGENT");
console.log("=================================");

console.log("Platform:", process.platform);
console.log("Starting print agent...");

connectPrintServer();

process.on("SIGINT", () => {
  console.log("\nStopping Print Agent...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\nStopping Print Agent...");
  process.exit(0);
});