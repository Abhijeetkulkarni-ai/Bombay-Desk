import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";

import { env } from "./config/env.js";
import { healthRoutes } from "./routes/health.js";

export function buildApp() {
  const app = Fastify({
    logger: true,
  });

  // CORS
  app.register(cors, {
    origin: env.frontendUrl,
    credentials: true,
  });

  // IMPORTANT:
  // WebSocket plugin must be registered before any route
  // that uses { websocket: true }.
  app.register(websocket);

  app.get("/api/v1", async () => {
    return {
      success: true,
      name: "Bombay Desk API",
      version: "1.0.0",
      status: "running",
    };
  });

  app.register(healthRoutes, {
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
      error: {
        message,
      },
    });
  });


  return app;
}