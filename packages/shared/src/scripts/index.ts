import { run as runClearDb } from "./clear-db";
import { run as runSeed } from "./seed";

/**
 * Log coloré
 */
function logInfo(message: string) {
  console.info("\x1b[36m%s\x1b[0m", message);
}

function logWarn(message: string) {
  console.warn("\x1b[33m%s\x1b[0m", message);
}

function logError(message: string) {
  console.error("\x1b[31m%s\x1b[0m", message);
}

type Command = "clear" | "seed" | "full";

/**
 * Parse CLI arguments
 */
function getCommands(): Command[] {
  const args = process.argv.slice(2);
  const commands: Command[] = [];

  if (args.includes("--full")) {
    commands.push("full");
  } else {
    if (args.includes("--clear")) commands.push("clear");
    if (args.includes("--seed")) commands.push("seed");
  }

  if (commands.length === 0) {
    throw new Error(
      "No valid command provided. Use --clear, --seed, or --full"
    );
  }

  return commands;
}

async function root() {
  const commands = getCommands();

  for (const command of commands) {
    logInfo(`Running command: ${command}`);

    switch (command) {
      case "clear":
        await runClearDb();
        logInfo("Database cleared successfully.");
        break;

      case "seed":
        await runSeed();
        break;

      case "full":
        await runClearDb();
        logInfo(
          "Database cleared. Make sure migrations are applied before seeding."
        );
        await runSeed();
        break;

      default:
        logError(`Unknown command: ${command}`);
        process.exit(1);
    }
  }

  logInfo("All commands executed successfully.");
}

root().catch((error) => {
  logError("Command failed:");
  logError(error instanceof Error ? error.message : String(error));
  process.exit(1);
});