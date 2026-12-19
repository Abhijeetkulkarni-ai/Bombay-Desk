import { buildApp } from "./app.js";

import { env } from "./config/env.js";

import { authRoutes } from "./routes/auth.js";
import { dashboardRoutes } from "./routes/dashboard.js";
import { onboardingRoutes } from "./routes/onboarding.js";
import { settingsRoutes } from "./routes/settings.js";
import { posRoutes } from "./routes/pos.js";
import tablesRouter from "./routes/tables.js";
import { menuRoutes } from "./routes/menu.js";
import { kitchenRoutes } from "./routes/kitchen.js";
import { ordersRoutes } from "./routes/orders.js";
import { reportsRoutes } from "./routes/reports.js";
import { profileRoutes } from "./routes/profile.js";
import { printAgentPairingRoutes } from "./routes/print-agent-pairing.js";
import { registerPrintSocket } from "./print/print.socket.js";

const app = buildApp();

async function start() {
  try {
    // Register API routes before starting the server

    await app.register(authRoutes, {
      prefix: "/api/v1",
    });

    await app.register(onboardingRoutes, {
      prefix: "/api/v1",
    });

    await app.register(dashboardRoutes, {
      prefix: "/api/v1",
    });

    await app.register(settingsRoutes, {
      prefix: "/api/v1",
    });

    await app.register(posRoutes, {
      prefix: "/api/v1",
    });

    await app.register(tablesRouter, {
      prefix: "/api/v1",
    });

    await app.register(menuRoutes, {
      prefix: "/api/v1",
    });

    await app.register(kitchenRoutes, {
      prefix: "/api/v1",
    });

    await app.register(ordersRoutes, {
      prefix: "/api/v1",
    });

    await app.register(reportsRoutes, {
      prefix: "/api/v1",
    });
    await app.register(profileRoutes, {
      prefix: "/api/v1",
    });
    // ============================================================
    // PRINT AGENT PAIRING
    // ============================================================

    await app.register(printAgentPairingRoutes, {
      prefix: "/api/v1",
    });

    // ============================================================
    // PRINT AGENT WEBSOCKET
    // ============================================================

    await registerPrintSocket(app);

    await app.listen({
      port: env.port,
      host: "0.0.0.0",
    });

    console.log(
      `\n🚀 Bombay Desk API running on http://localhost:${env.port}\n`,
    );
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();
