import type { FastifyInstance } from "fastify";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async () => {
    return {
      success: true,
      service: "bombay-desk-api",
      status: "healthy",
      timestamp: new Date().toISOString(),
    };
  });
}
