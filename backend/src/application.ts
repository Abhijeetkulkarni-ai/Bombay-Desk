import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";

import { env } from "./config/env.js";

import { healthRoutes } from "./routes/health.js";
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
import { shiftsRoutes } from "./routes/shifts.js";
import { profileRoutes } from "./routes/profile.js";
import { printAgentPairingRoutes } from "./routes/print-agent-pairing.js";
import { staffRoutes } from "./routes/staff.js";
import { staffDeviceRequestGuard } from "./routes/realtime/staff-device-request-auth.js";
export function buildApp() {
  const app = Fastify({
    logger: true,
  });

  app.register(cors, {
    origin: env.frontendUrl,
    credentials: true,
  });

  // Keep plugin registration before WebSocket-dependent routes.
  app.register(websocket);
  app.addHook("preHandler", staffDeviceRequestGuard);
  app.get("/api/v1", async () => ({
    success: true,
    name: "Bombay Desk API",
    version: "1.0.0",
    status: "running",
  }));

  app.register(healthRoutes, { prefix: "/api/v1" });
  app.register(authRoutes, { prefix: "/api/v1" });
  app.register(onboardingRoutes, { prefix: "/api/v1" });
  app.register(dashboardRoutes, { prefix: "/api/v1" });
  app.register(settingsRoutes, { prefix: "/api/v1" });
  app.register(posRoutes, { prefix: "/api/v1" });
  app.register(tablesRouter, { prefix: "/api/v1" });
  app.register(menuRoutes, { prefix: "/api/v1" });
  app.register(kitchenRoutes, { prefix: "/api/v1" });
  app.register(ordersRoutes, { prefix: "/api/v1" });
  app.register(reportsRoutes, { prefix: "/api/v1" });
  app.register(shiftsRoutes, { prefix: "/api/v1" });
  app.register(profileRoutes, { prefix: "/api/v1" });
  app.register(staffRoutes, { prefix: "/api/v1" });
  app.register(printAgentPairingRoutes, {
    prefix: "/api/v1",
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);

    const statusCode =
      error &&
      typeof error === "object" &&
      "statusCode" in error &&
      typeof error.statusCode === "number"
        ? error.statusCode
        : 500;

    const message =
      statusCode < 500 && error instanceof Error
        ? error.message
        : "Internal server error";

    return reply.status(statusCode).send({
      success: false,
      error: { message },
    });
  });

  return app;
}
