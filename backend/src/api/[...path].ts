
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { buildApp } from "../app.js";

const app = buildApp();

let readyPromise: Promise<unknown> | undefined;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  try {
    readyPromise ??= Promise.resolve(app.ready());

    await readyPromise;

    app.server.emit("request", req, res);
  } catch (error) {
    app.log.error(error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: {
          message: "Internal server error",
        },
      });
    }
  }
}
