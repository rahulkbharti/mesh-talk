import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createLogger } from "./logger.ts";

const config = loadConfig();
const logger = createLogger(config.logLevel);
const app = createApp(config, logger);

process.on("unhandledRejection", (reason) => {
  logger.error("unhandled_rejection", { error: String(reason) });
});
process.on("uncaughtException", (err) => {
  logger.error("uncaught_exception", { error: err.stack ?? String(err) });
  process.exit(1);
});

const port = await app.listen(config.port);
logger.info("server_started", {
  port,
  env: config.nodeEnv,
  corsOrigins: config.corsOrigins,
  interestWaitMs: config.interestWaitMs,
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("shutting_down", { signal });
  const force = setTimeout(() => {
    logger.warn("forced_exit");
    process.exit(1);
  }, 10_000);
  force.unref();
  await app.close();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
