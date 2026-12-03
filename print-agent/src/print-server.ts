import WebSocket from "ws";

import { config } from "./config";
import {
  getPrinters,
  printText,
} from "./printer";

let socket: WebSocket | null = null;

let reconnectTimer: NodeJS.Timeout | null = null;

let isConnecting = false;

export function connectPrintServer() {
  if (isConnecting) {
    return;
  }

  if (socket?.readyState === WebSocket.OPEN) {
    return;
  }

  isConnecting = true;

  console.log("Connecting to:", config.websocketUrl);

  socket = new WebSocket(config.websocketUrl);

  socket.on("open", async () => {
    isConnecting = false;

    console.log("✓ Connected to RestoPOS Print Server");

    try {
      await registerAgent();
    } catch (error) {
      console.error(
        "[PRINT] Failed to register agent:",
        error
      );
    }
  });

  socket.on("message", async (message) => {
    try {
      const data = JSON.parse(message.toString());

      await handleMessage(data);
    } catch (error) {
      console.error(
        "[PRINT] Message handling error:",
        error
      );
    }
  });

  socket.on("close", () => {
    isConnecting = false;

    console.log("Print server disconnected");

    scheduleReconnect();
  });

  socket.on("error", (error) => {
    isConnecting = false;

    console.error(
      "[PRINT] WebSocket error:",
      error.message
    );
  });
}

/**
 * Register this print agent with the backend.
 */
async function registerAgent() {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    return;
  }

  const printers = await getPrinters();

  socket.send(
    JSON.stringify({
      type: "agent.register",

      payload: {
        name: config.agentName,

        platform: process.platform,

        printers,
      },
    })
  );

  console.log(
    "Registered printers:",
    printers
  );
}

/**
 * Handle messages coming from the RestoPOS backend.
 */
async function handleMessage(message: any) {
  console.log(
    "[PRINT] Message received:",
    message.type
  );

  switch (message.type) {
    /**
     * Backend confirms that the agent
     * has been successfully registered.
     */
    case "agent.registered":
      handleAgentRegistered(message);
      break;

    /**
     * Backend asks the agent for the
     * current printer list.
     */
    case "printer.list":
      await sendPrinterList();
      break;

    /**
     * Backend requests a test print.
     */
    case "print.test":
      await handleTestPrint(message);
      break;

    /**
     * Backend sends a real print job.
     */
    case "print.job":
      await handlePrintJob(message);
      break;

    default:
      console.log(
        "[PRINT] Unknown message type:",
        message.type
      );
  }
}

/**
 * Agent registration confirmation.
 */
function handleAgentRegistered(message: any) {
  console.log(
    "✓ Print Agent registered successfully"
  );

  if (message.payload?.agentId) {
    console.log(
      "Agent ID:",
      message.payload.agentId
    );
  }
}

/**
 * Send current printers to backend.
 */
async function sendPrinterList() {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.warn(
      "[PRINT] Cannot send printer list. Socket is not connected."
    );

    return;
  }

  try {
    const printers = await getPrinters();

    socket.send(
      JSON.stringify({
        type: "printer.list.result",

        payload: {
          printers,
        },
      })
    );

    console.log(
      "[PRINT] Printer list sent:",
      printers
    );
  } catch (error) {
    console.error(
      "[PRINT] Failed to get printers:",
      error
    );
  }
}

/**
 * Handle test print request.
 *
 * Actual physical printing will be connected here next.
 */
async function handleTestPrint(message: any) {
  const printerName =
    message.payload?.printerName;

  if (!printerName) {
    throw new Error(
      "No printer name provided"
    );
  }

  const content = `
================================
          RESTOPOS
        TEST PRINT
================================

Printer:
${printerName}

--------------------------------
Print Agent: CONNECTED
Printer: ONLINE
Physical Print: SUCCESS

Time:
${new Date().toLocaleString()}

================================


`;


  try {
    const result = await printText(
      printerName,
      content
    );

    console.log(
      "✓ Physical print submitted:",
      result
    );

    socket?.send(
      JSON.stringify({
        type: "print.result",

        payload: {
          jobId: message.jobId,
          success: true,
          printerName,
          message:
            "Physical print submitted",
          result,
        },
      })
    );
  } catch (error) {
    console.error(
      "✗ Physical print failed:",
      error
    );

    socket?.send(
      JSON.stringify({
        type: "print.result",

        payload: {
          jobId: message.jobId,
          success: false,
          printerName,
          message: "Physical print failed",
          error: String(error),
        },
      })
    );
  }
}
/**
 * Handle real print jobs.
 */
async function handlePrintJob(message: any) {
  console.log(
    "[PRINT] Print job received:",
    message
  );

  try {
    /*
     * TODO:
     *
     * Physical printer implementation
     * will be added here.
     */

    socket?.send(
      JSON.stringify({
        type: "print.result",

        payload: {
          jobId: message.jobId,

          success: true,

          message:
            "Print job received by Print Agent",
        },
      })
    );

    console.log(
      "[PRINT] Print job acknowledged:",
      message.jobId
    );
  } catch (error) {
    console.error(
      "[PRINT] Print job failed:",
      error
    );

    socket?.send(
      JSON.stringify({
        type: "print.result",

        payload: {
          jobId: message.jobId,

          success: false,

          message: "Print job failed",

          error: String(error),
        },
      })
    );
  }
}

/**
 * Reconnect after connection loss.
 */
function scheduleReconnect() {
  if (reconnectTimer) {
    return;
  }

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;

    connectPrintServer();
  }, config.reconnectDelay);
}