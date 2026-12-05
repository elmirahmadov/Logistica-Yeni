import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.SQL_PORT || 5432);

const databaseDir = path.join(appRoot, ".pgdata");
const postgres = new EmbeddedPostgres({
  databaseDir,
  user: process.env.SQL_USER || "logis",
  password: process.env.SQL_PASSWORD || "logis",
  port,
  persistent: true,
  initdbFlags: ["--locale=C", "--encoding=UTF8"],
});

const clusterReady = fs.existsSync(path.join(databaseDir, "PG_VERSION"));
if (!clusterReady) {
  await postgres.initialise();
}
await postgres.start();
if (!clusterReady) {
  try {
    await postgres.createDatabase(process.env.SQL_DB_NAME || "logis");
  } catch (error) {
    const message = String(error);
    if (!message.includes("already exists")) throw error;
  }
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: appRoot,
      stdio: "inherit",
      shell: true,
      env: process.env,
    });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`))));
  });
}

await run("npx", ["drizzle-kit", "push", "--force", "--config", "src/db/drizzle.config.ts"]);

const server = spawn("npx", ["tsx", "server.ts"], {
  cwd: appRoot,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

async function stop() {
  server.kill();
  await postgres.stop();
  process.exit(0);
}

process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());
