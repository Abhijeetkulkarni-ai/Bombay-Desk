
import { buildApp } from "./application.js";
import { env } from "./config/env.js";
import { registerPrintSocket } from "./print/print.socket.js";

const app = buildApp();

async function start() {
  try {
    await registerPrintSocket(app);

    await app.listen({
      port: env.port,
      host: "0.0.0.0",
    });

    app.log.info(
      `Bombay Desk API running on port ${env.port}`,
    );
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();
