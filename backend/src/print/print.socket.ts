import type { FastifyInstance } from "fastify";
import type { RawData, WebSocket } from "ws";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

export type PrintPaper =
  | "A4"
  | "RECEIPT_80MM"
  | "RECEIPT_58MM";

export interface ConnectedPrinter {
  name: string;
  status?: string;
  isDefault?: boolean;
}

interface ConnectedAgent {
  id: string;
  socket: WebSocket;
  deviceId: string;
  restaurantId: string;
  branchId?: string | null;
  name: string;
  platform: string;
  printers: ConnectedPrinter[];
}

interface AgentRegisterPayload {
  credential?: string;
  agentId?: string;
  deviceId?: string;
  restaurantId?: string;
  branchId?: string | null;
  name?: string;
  platform?: string;
  printers?: ConnectedPrinter[];
}

interface SocketState {
  agentId: string | null;
  authenticated: boolean;
}

interface PosSocketState {
  userId: string | null;
  restaurantId: string | null;
  branchId: string | null;
  authenticated: boolean;
}

interface PrintTestBody {
  branchId?: string;
  printerName?: string;
  paper?: PrintPaper;
  widthMm?: number;
  heightMm?: number;
  copies?: number;
}

export interface PrintJobPayload {
  printerName: string;
  paper?: PrintPaper;
  widthMm?: number;
  heightMm?: number;
  copies?: number;
  landscape?: boolean;
  content: string;
}

const agents = new Map<string, ConnectedAgent>();

const posSocketsByBranch =
  new Map<string, Set<WebSocket>>();

/* ============================================================================
 * PAPER DEFAULTS
 * ========================================================================== */

function getPaperDefaults(paper: PrintPaper) {
  switch (paper) {
    case "RECEIPT_80MM":
      return {
        widthMm: 80,
        heightMm: 200,
      };

    case "RECEIPT_58MM":
      return {
        widthMm: 58,
        heightMm: 200,
      };

    case "A4":
    default:
      return {
        widthMm: undefined,
        heightMm: undefined,
      };
  }
}

/* ============================================================================
 * SUPABASE / AGENT AUTHENTICATION
 * ========================================================================== */

function getSupabase(): SupabaseClient {
  return createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

function hash(value: string) {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

function safeEqual(a: string, b: string) {
  const aBuffer = Buffer.from(a, "utf8");
  const bBuffer = Buffer.from(b, "utf8");

  if (aBuffer.length !== bBuffer.length) {
    return false;
  }

  return timingSafeEqual(aBuffer, bBuffer);
}

function normalize(value: unknown) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim();
}

function normalizeNullable(value: unknown) {
  const normalized = normalize(value);
  return normalized || null;
}

async function authenticateAgent(
  payload: AgentRegisterPayload,
) {
  const credential = normalize(payload.credential);
  const agentId = normalize(payload.agentId);
  const deviceId = normalize(payload.deviceId);
  const restaurantId = normalize(payload.restaurantId);
  const branchId = normalizeNullable(payload.branchId);

  if (!credential) {
    throw new Error("Agent credential is required.");
  }

  if (!agentId) {
    throw new Error("Agent ID is required.");
  }

  if (!deviceId) {
    throw new Error("Device ID is required.");
  }

  if (!restaurantId) {
    throw new Error("Restaurant ID is required.");
  }

  const supabase = getSupabase();

  const {
    data: agent,
    error,
  } = await supabase
    .from("print_agents")
    .select(
      `
        id,
        restaurant_id,
        branch_id,
        device_id,
        name,
        platform,
        is_active,
        credential_hash
      `,
    )
    .eq("id", agentId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to authenticate Print Agent: ${error.message}`,
    );
  }

  if (!agent) {
    throw new Error("Print Agent not found.");
  }

  if (!agent.is_active) {
    throw new Error("Print Agent is inactive.");
  }

  const storedHash = String(
    agent.credential_hash ?? "",
  );

  if (
    !storedHash ||
    !safeEqual(
      storedHash,
      hash(credential),
    )
  ) {
    throw new Error("Invalid Print Agent credential.");
  }

  if (
    normalize(agent.device_id) !== deviceId
  ) {
    throw new Error(
      "Print Agent device ID does not match.",
    );
  }

  if (
    normalize(agent.restaurant_id) !== restaurantId
  ) {
    throw new Error(
      "Print Agent restaurant does not match.",
    );
  }

  const storedBranchId =
    normalizeNullable(agent.branch_id);

  if (storedBranchId !== branchId) {
    throw new Error(
      "Print Agent branch does not match.",
    );
  }

  const { error: updateError } =
    await supabase
      .from("print_agents")
      .update({
        last_seen_at:
          new Date().toISOString(),
      })
      .eq("id", agent.id);

  if (updateError) {
    throw new Error(
      `Failed to update Print Agent status: ${updateError.message}`,
    );
  }

  return agent;
}

/* ============================================================================
 * POS WEBSOCKET AUTHENTICATION
 * ========================================================================== */

async function authenticatePosToken(token: string) {
  const normalizedToken = normalize(token);
  if (!normalizedToken) throw new Error("POS authentication token is required.");

  const supabase = getSupabase();
  const { data: { user }, error } = await supabase.auth.getUser(normalizedToken);

  if (error || !user) {
    throw new Error(error?.message ?? "Invalid or expired POS session.");
  }
  return user;
}

function normalizePosBranchId(value: unknown) {
  return String(value ?? "").normalize("NFKC").replace(/[\s\u200B-\u200D\uFEFF]/g, "").trim().toLowerCase();
}

function addPosSocket(branchId: string, socket: WebSocket) {
  const key = normalizePosBranchId(branchId);
  if (!key) return;
  let sockets = posSocketsByBranch.get(key);
  if (!sockets) { sockets = new Set<WebSocket>(); posSocketsByBranch.set(key, sockets); }
  sockets.add(socket);
  console.log(`[POS] Socket joined branch ${branchId}. Active sockets: ${sockets.size}`);
}

function removePosSocket(branchId: string | null, socket: WebSocket) {
  if (!branchId) return;
  const key = normalizePosBranchId(branchId);
  const sockets = posSocketsByBranch.get(key);
  if (!sockets) return;
  sockets.delete(socket);
  if (sockets.size === 0) posSocketsByBranch.delete(key);
  console.log(`[POS] Socket removed from branch ${branchId}. Active sockets: ${sockets.size}`);
}

export function broadcastPosEvent(branchId: string, message: unknown) {
  const sockets = posSocketsByBranch.get(normalizePosBranchId(branchId));
  if (!sockets?.size) return;
  const payload = JSON.stringify(message);
  for (const socket of sockets) {
    if (socket.readyState !== 1) continue;
    try { socket.send(payload); } catch (error) { console.error("[POS] Broadcast failed:", error); }
  }
}

/* ============================================================================
 * WEBSOCKET CONNECTION
 * ========================================================================== */

export function registerPrintSocket(
  app: FastifyInstance,
) {
  app.get(
    "/ws/print-agent",
    { websocket: true },
    (socket) => {
      const connectionId = randomUUID();

      const state: SocketState = {
        agentId: null,
        authenticated: false,
      };

      console.log(
        `[PRINT] Agent socket connected: ${connectionId}`,
      );

      const authenticationTimeout =
        setTimeout(() => {
          if (!state.authenticated) {
            console.warn(
              `[PRINT] Agent authentication timeout: ${connectionId}`,
            );

            try {
              socket.send(
                JSON.stringify({
                  type: "agent.auth_failed",
                  payload: {
                    message:
                      "Agent authentication timed out.",
                  },
                }),
              );
            } catch {
              // Ignore send errors.
            }

            socket.close(
              1008,
              "Authentication required",
            );
          }
        }, 10_000);

      socket.on("message", (raw) => {
        void handleAgentMessage(
          socket,
          state,
          raw,
        ).catch((error) => {
          console.error(
            "[PRINT] Agent message handling failed:",
            error,
          );
        });
      });

      socket.on("close", () => {
        clearTimeout(authenticationTimeout);

        const agentId = state.agentId;

        if (agentId) {
          const currentAgent =
            agents.get(agentId);

          if (
            currentAgent?.socket === socket
          ) {
            agents.delete(agentId);
          }

          console.log(
            `[PRINT] Agent disconnected: ${agentId}`,
          );
        } else {
          console.log(
            `[PRINT] Unauthenticated agent disconnected: ${connectionId}`,
          );
        }
      });

      socket.on("error", (error) => {
        console.error(
          `[PRINT] Agent socket error ${state.agentId ?? connectionId}:`,
          error,
        );
      });
    },
  );



  /* ==========================================================================
   * PRINT AGENT STATUS
   * ======================================================================== */

  app.get(
    "/api/v1/print/agents",
    async (_request, reply) => {
      return reply.send({
        success: true,
        agents: getAvailablePrintAgents(),
      });
    },
  );

  /* ==========================================================================
   * TEST PRINT
   * ======================================================================== */

  app.post(
    "/api/v1/print/test",
    async (request, reply) => {
      const body =
        (request.body as PrintTestBody) ?? {};

      if (!body.branchId) {
        return reply.code(400).send({
          success: false,
          message: "branchId is required.",
        });
      }

      const printerTarget = findAgentAndPrinter(
        body.branchId,
        body.printerName,
      );

      if (!printerTarget) {
        return reply.code(503).send({
          success: false,
          message: body.printerName
            ? `No available Print Agent/printer found for "${body.printerName}" in this branch.`
            : "No available Print Agent or printer found for this branch.",
        });
      }

      const { agent: resolvedAgent, printerName } = printerTarget;

      const paper =
        body.paper || "A4";

      const defaults =
        getPaperDefaults(paper);

      const widthMm =
        body.widthMm ??
        defaults.widthMm;

      const heightMm =
        body.heightMm ??
        defaults.heightMm;

      const copies = Math.max(
        1,
        Math.min(
          body.copies ?? 1,
          20,
        ),
      );

      const connectedAgents =
        getConnectedAgents();

      if (connectedAgents.length === 0) {
        return reply.code(503).send({
          success: false,
          message:
            "No Print Agent is connected.",
        });
      }

      const jobId =
        randomUUID();

      try {
        sendPrintMessage(
          resolvedAgent.id,
          {
            type: "print.test",
            jobId,
            payload: {
              printerName,
              paper,
              widthMm,
              heightMm,
              copies,
            },
          },
        );

        return reply.send({
          success: true,
          jobId,
          printerName,
          paper,
          widthMm,
          heightMm,
          copies,
          agentId: resolvedAgent.id,
          agentName: resolvedAgent.name,
          message:
            "Print test sent to Print Agent.",
        });
      } catch (error) {
        return reply.code(500).send({
          success: false,
          message:
            "Failed to send print test.",
          error: String(error),
        });
      }
    },
  );

    /* ==========================================================================
   * KOT PRINT
   * ======================================================================== */

  app.post(
    "/api/v1/print/kot",
    async (request, reply) => {
      try {
        const body = (request.body as {
          printerName?: string;
          branchId?: string;
          orderId?: string;
          orderNumber?: string;
          table_number?: string | null;
          restaurantName?: string | null;
          orderType?: string | null;
          createdAt?: string;
          notes?: string | null;
          copies?: number;
          items?: Array<{
            name: string;
            quantity: number;
            note?: string | null;
          }>;
        }) ?? {};

        if (!body.branchId) {
          return reply.code(400).send({
            success: false,
            message: "branchId is required.",
          });
        }

        const printerTarget = findAgentAndPrinter(
          body.branchId,
          body.printerName,
        );

        if (!printerTarget) {
          return reply.code(503).send({
            success: false,
            message: body.printerName
              ? `No available Print Agent/printer found for "${body.printerName}" in this branch.`
              : "No available Print Agent or printer found for this branch.",
          });
        }

        const { agent: resolvedAgent, printerName } = printerTarget;

        if (
          !body.orderId &&
          !body.orderNumber
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "orderId or orderNumber is required.",
          });
        }

        if (
          !Array.isArray(body.items) ||
          body.items.length === 0
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "At least one KOT item is required.",
          });
        }

        const copies = Math.max(
          1,
          Math.min(
            Number(body.copies ?? 1),
            20,
          ),
        );

        const typeMap: Record<
          string,
          string
        > = {
          dine_in: "DINE-IN",
          takeaway: "TAKEAWAY",
          delivery: "DELIVERY",
        };

        const lines: string[] = [];

        lines.push(
          "KITCHEN ORDER TICKET",
        );

        lines.push(
          "--------------------------------",
        );

        if (body.orderNumber) {
          lines.push(
            `KOT: #${body.orderNumber}`,
          );
        }

        if (body.orderType) {
          lines.push(
            `TYPE: ${
              typeMap[
                body.orderType
              ] ??
              body.orderType.toUpperCase()
            }`,
          );
        }

        if (body.table_number) {
          lines.push(
            `TABLE: ${body.table_number}`,
          );
        }

        if (body.createdAt) {
          lines.push(
            `TIME: ${new Date(
              body.createdAt,
            ).toLocaleString("en-IN")}`,
          );
        }

        lines.push(
          "--------------------------------",
        );

        for (const item of body.items) {
          const quantity =
            Number(item.quantity) || 0;

          lines.push(
            `${quantity}x ${item.name}`,
          );

          if (item.note) {
            lines.push(
              `   NOTE: ${item.note}`,
            );
          }
        }

        if (body.notes) {
          lines.push(
            "--------------------------------",
          );

          lines.push(
            "ORDER NOTE:",
          );

          lines.push(
            body.notes,
          );
        }

        lines.push(
          "--------------------------------",
        );

        lines.push(
          "KITCHEN COPY",
        );

        const content =
          lines.join("\n");

        const jobId =
          randomUUID();

        sendPrintMessage(
          resolvedAgent.id,
          {
            type: "print.job",
            jobId,
            payload: {
              printerName,

              paper:
                "RECEIPT_80MM",

              widthMm: 80,

              heightMm: 200,

              copies,

              content,
            },
          },
        );

        request.log.info(
          {
            jobId,
            printerName,
            agentId: resolvedAgent.id,
            orderId: body.orderId,
            orderNumber:
              body.orderNumber,
          },
          "KOT print job sent.",
        );

        return reply.send({
          success: true,
          jobId,
          printerName,
          agentId: resolvedAgent.id,
          agentName: resolvedAgent.name,
          paper: "RECEIPT_80MM",
          widthMm: 80,
          heightMm: 200,
          copies,
          message:
            "KOT sent to Print Agent.",
        });
      } catch (error) {
        request.log.error(
          error,
          "KOT print failed.",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Failed to send KOT to Print Agent.",
          error: String(error),
        });
      }
    },
  );

app.post(
  "/api/v1/print/bill",
  async (request, reply) => {
    try {
      const body =
        (request.body as BillPrintBody) ?? {};

        if (!body.branchId) {
          return reply.code(400).send({
            success: false,
            message: "branchId is required.",
          });
        }

        const printerTarget = findAgentAndPrinter(
          body.branchId,
          body.printerName,
        );

        if (!printerTarget) {
          return reply.code(503).send({
            success: false,
            message: body.printerName
              ? `No available Print Agent/printer found for "${body.printerName}" in this branch.`
              : "No available Print Agent or printer found for this branch.",
          });
        }

        const { agent: resolvedAgent, printerName } = printerTarget;

      if (
        !Array.isArray(body.items) ||
        body.items.length === 0
      ) {
        return reply.code(400).send({
          success: false,
          message: "At least one bill item is required.",
        });
      }

      if (
        !body.restaurantName &&
        !body.brandName
      ) {
        return reply.code(400).send({
          success: false,
          message:
            "restaurantName or brandName is required for bill printing.",
        });
      }

      const copies = Math.max(
        1,
        Math.min(
          Number(body.copies ?? 1),
          20,
        ),
      );

      const content =
        buildDynamicBillContent(body);

      const jobId =
        randomUUID();

      sendPrintMessage(
        resolvedAgent.id,
        {
          type: "print.job",
          jobId,
          payload: {
            printerName,
            paper: "RECEIPT_80MM",
            widthMm: 80,
            heightMm: 200,
            copies,
            content,
          },
        },
      );

      request.log.info(
        {
          jobId,
          printerName,
          agentId: resolvedAgent.id,
          branchId: body.branchId,
          billNumber: body.billNumber,
        },
        "Customer bill print job sent.",
      );

      return reply.send({
        success: true,
        jobId,
        printerName,
        agentId: resolvedAgent.id,
        agentName: resolvedAgent.name,
        paper: "RECEIPT_80MM",
        widthMm: 80,
        heightMm: 200,
        copies,
        message:
          "Bill sent to thermal Print Agent.",
      });
    } catch (error) {
      request.log.error(
        error,
        "Customer bill print failed.",
      );

      return reply.code(500).send({
        success: false,
        message:
          "Failed to send bill to Print Agent.",
        error: String(error),
      });
    }
  },
);
}

/* ============================================================================
 * CUSTOMER BILL PRINT
 * ========================================================================== */

interface BillPrintItem {
  name: string;
  quantity: number;
  unitPrice?: number;
  total?: number;
  note?: string | null;
  orderNumber?: string | null;
}

interface BillPrintBody {
  printerName?: string;
  branchId?: string;

  // Restaurant branding / bill header
  restaurantName?: string | null;
  brandName?: string | null;
  address?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  fssai?: string | null;

  // Bill metadata
  orderType?: string | null;
  tableNumber?: string | null;
  sessionId?: string | null;
  orderNumbers?: string[] | null;
  createdAt?: string | null;
  billNumber?: string | null;

  // Amounts
  subtotal?: number;
  tax?: number;
  discount?: number;
  deliveryCharge?: number;
  total?: number;
  paidAmount?: number;
  balanceAmount?: number;
  paymentMethod?: string | null;

  copies?: number;
  items?: BillPrintItem[];

  // Optional footer / branding controls
  footerText?: string | null;
  showGstin?: boolean;
  showFssai?: boolean;
  showPhone?: boolean;
  showAddress?: boolean;
}

function money(value: unknown) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
}

function cleanPrintText(value: unknown) {
  return String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function centerText(value: string, width = 32) {
  const text = cleanPrintText(value);
  if (text.length >= width) return text.slice(0, width);
  const left = Math.floor((width - text.length) / 2);
  return `${" ".repeat(left)}${text}`;
}

function divider(width = 32) {
  return "-".repeat(width);
}

function billItemLine(
  quantity: number,
  name: string,
  total: number,
  width = 32,
) {
  const qty = `${quantity}x`;
  const amount = money(total);
  const leftWidth = Math.max(10, width - amount.length - 1);
  const label = `${qty} ${cleanPrintText(name)}`.slice(0, leftWidth);
  return `${label.padEnd(leftWidth)} ${amount}`;
}

function buildDynamicBillContent(body: BillPrintBody) {
  const width = 32;
  const lines: string[] = [];

  const restaurantName =
    cleanPrintText(body.restaurantName) ||
    cleanPrintText(body.brandName) ||
    "RESTAURANT";

  const brandName = cleanPrintText(body.brandName);
  const addressParts = [
    body.address,
    body.addressLine1,
    body.addressLine2,
    [body.city, body.state, body.pincode]
      .filter(Boolean)
      .join(", "),
  ]
    .map(cleanPrintText)
    .filter(Boolean);

  // Restaurant-specific header. Nothing is hard-coded here.
  lines.push(centerText(restaurantName, width));

  if (brandName && brandName.toLowerCase() !== restaurantName.toLowerCase()) {
    lines.push(centerText(brandName, width));
  }

  if (body.showAddress !== false) {
    for (const address of addressParts.slice(0, 3)) {
      lines.push(centerText(address, width));
    }
  }

  if (body.showPhone !== false && body.phone) {
    lines.push(centerText(`Ph: ${cleanPrintText(body.phone)}`, width));
  }

  if (body.email) {
    lines.push(centerText(cleanPrintText(body.email), width));
  }

  if (body.showGstin !== false && body.gstin) {
    lines.push(centerText(`GSTIN: ${cleanPrintText(body.gstin)}`, width));
  }

  if (body.showFssai !== false && body.fssai) {
    lines.push(centerText(`FSSAI: ${cleanPrintText(body.fssai)}`, width));
  }

  lines.push(divider(width));
  lines.push(centerText("CUSTOMER BILL", width));
  lines.push(divider(width));

  if (body.billNumber) {
    lines.push(`BILL: #${cleanPrintText(body.billNumber)}`);
  }

  if (body.orderType) {
    const typeMap: Record<string, string> = {
      dine_in: "DINE-IN",
      takeaway: "TAKEAWAY",
      delivery: "DELIVERY",
    };
    lines.push(
      `TYPE: ${typeMap[body.orderType] ?? cleanPrintText(body.orderType).toUpperCase()}`,
    );
  }

  if (body.tableNumber) {
    lines.push(`TABLE: ${cleanPrintText(body.tableNumber)}`);
  }

  if (body.orderNumbers?.length) {
    lines.push(`ORDER: ${body.orderNumbers.map(cleanPrintText).join(", ")}`);
  }

  if (body.createdAt) {
    const date = new Date(body.createdAt);
    if (!Number.isNaN(date.getTime())) {
      lines.push(`TIME: ${date.toLocaleString("en-IN")}`);
    }
  }

  lines.push(divider(width));

  const items = Array.isArray(body.items) ? body.items : [];

  for (const item of items) {
    const quantity = Number(item.quantity) || 0;
    const total =
      Number.isFinite(Number(item.total))
        ? Number(item.total)
        : quantity * (Number(item.unitPrice) || 0);

    lines.push(
      billItemLine(
        quantity,
        item.name,
        total,
        width,
      ),
    );

    if (item.note) {
      lines.push(`  NOTE: ${cleanPrintText(item.note)}`);
    }
  }

  lines.push(divider(width));

  const addAmount = (label: string, value: unknown) => {
    const amount = money(value);
    const left = `${label}:`;
    const spaces = Math.max(1, width - left.length - amount.length);
    lines.push(`${left}${" ".repeat(spaces)}${amount}`);
  };

  addAmount("Subtotal", body.subtotal);

  if (Number(body.discount ?? 0) !== 0) {
    addAmount("Discount", body.discount);
  }

  if (Number(body.deliveryCharge ?? 0) !== 0) {
    addAmount("Delivery", body.deliveryCharge);
  }

  if (Number(body.tax ?? 0) !== 0) {
    addAmount("Tax", body.tax);
  }

  lines.push(divider(width));
  addAmount("TOTAL", body.total);
  lines.push(divider(width));

  if (body.paymentMethod) {
    lines.push(`PAYMENT: ${cleanPrintText(body.paymentMethod).toUpperCase()}`);
  }

  if (body.paidAmount !== undefined) {
    addAmount("Paid", body.paidAmount);
  }

  if (body.balanceAmount !== undefined) {
    addAmount("Balance", body.balanceAmount);
  }

  lines.push("");
  lines.push(
    centerText(
      cleanPrintText(body.footerText) || "Thank you for visiting!",
      width,
    ),
  );

  return lines.join("\n");
}


/* ============================================================================
 * HANDLE POS WEBSOCKET MESSAGES
 * ========================================================================== */

async function handlePosMessage(socket: WebSocket, state: PosSocketState, rawMessage: RawData) {
  let message: any;
  try { message = JSON.parse(rawMessage.toString()); }
  catch { socket.send(JSON.stringify({ type: "connection.error", payload: { code: "INVALID_JSON", message: "Invalid JSON message." } })); return; }

  if (!message || typeof message !== "object") return;

  if (!state.authenticated) {
    socket.send(JSON.stringify({ type: "connection.error", payload: { code: "AUTH_REQUIRED", message: "Authenticate before sending POS messages." } }));
    socket.close(1008, "Authentication required");
    return;
  }

  switch (message.type) {
    case "pos.connect": {
      const payload = message.payload ?? {};
      const branchId = normalize(payload.branchId);
      const restaurantId = normalizeNullable(payload.restaurantId);
      if (!branchId) {
        socket.send(JSON.stringify({ type: "connection.error", payload: { code: "BRANCH_REQUIRED", message: "branchId is required." } }));
        return;
      }
      if (state.branchId && state.branchId !== branchId) removePosSocket(state.branchId, socket);
      state.branchId = branchId;
      state.restaurantId = restaurantId;
      addPosSocket(branchId, socket);
      console.log("[POS] Client subscribed:", { userId: state.userId, restaurantId, branchId });
      socket.send(JSON.stringify({ type: "pos.connected", payload: { userId: state.userId, branchId, restaurantId } }));
      socket.send(JSON.stringify({ type: "dashboard.sync", payload: { branchId, timestamp: new Date().toISOString() } }));
      return;
    }
    case "ping":
      socket.send(JSON.stringify({ type: "pong", payload: { timestamp: new Date().toISOString() } }));
      return;
    case "heartbeat":
      socket.send(JSON.stringify({ type: "heartbeat_ack", payload: { timestamp: new Date().toISOString() } }));
      return;
    case "dashboard.sync":
      socket.send(JSON.stringify({ type: "dashboard.sync", payload: { branchId: state.branchId, timestamp: new Date().toISOString() } }));
      return;
    case "orders.sync":
      socket.send(JSON.stringify({ type: "orders.sync", payload: { branchId: state.branchId, timestamp: new Date().toISOString() } }));
      return;
    case "tables.sync":
      socket.send(JSON.stringify({ type: "tables.sync", payload: { branchId: state.branchId, timestamp: new Date().toISOString() } }));
      return;
    default:
      console.log(`[POS] Unknown message type: ${String(message.type)}`);
  }
}

/* ============================================================================
 * HANDLE PRINT AGENT MESSAGES
 * ========================================================================== */

async function handleAgentMessage(
  socket: WebSocket,
  state: SocketState,
  rawMessage: RawData,
) {
  let message: any;

  try {
    message = JSON.parse(
      rawMessage.toString(),
    );
  } catch (error) {
    console.error(
      "[PRINT] Invalid agent message:",
      error,
    );

    try {
      socket.send(
        JSON.stringify({
          type: "agent.error",
          payload: {
            message: "Invalid JSON message.",
          },
        }),
      );
    } catch {
      // Ignore send errors.
    }

    return;
  }

  if (
    !message ||
    typeof message !== "object"
  ) {
    return;
  }

  if (message.type === "agent.register") {
    if (state.authenticated) {
      socket.send(
        JSON.stringify({
          type: "agent.error",
          payload: {
            message:
              "Print Agent is already authenticated.",
          },
        }),
      );

      return;
    }

    const payload =
      (message.payload ?? {}) as AgentRegisterPayload;

    try {
      const agent =
        await authenticateAgent(payload);

      const persistentAgentId =
        String(agent.id);

      const existing =
        agents.get(persistentAgentId);

      if (
        existing &&
        existing.socket !== socket
      ) {
        try {
          existing.socket.close(
            1000,
            "Agent connected from another session",
          );
        } catch {
          // Ignore close errors.
        }
      }

      const printers =
        Array.isArray(payload.printers)
          ? payload.printers
          : [];

      agents.set(persistentAgentId, {
        id: persistentAgentId,
        socket,
        deviceId: String(
          agent.device_id,
        ),
        restaurantId: String(
          agent.restaurant_id,
        ),
        branchId:
          agent.branch_id
            ? String(agent.branch_id)
            : null,
        name:
          normalize(payload.name) ||
          String(
            agent.name ??
              "Bombay Desk Print Agent",
          ),
        platform:
          normalize(payload.platform) ||
          String(
            agent.platform ??
              "unknown",
          ),
        printers,
      });

      state.agentId =
        persistentAgentId;
      state.authenticated = true;

      console.log(
        `[PRINT] Agent authenticated: ${persistentAgentId}`,
      );

      console.log(
        `[PRINT] Agent name: ${
          normalize(payload.name) ||
          String(
            agent.name ??
              "Bombay Desk Print Agent",
          )
        }`,
      );

      console.log(
        `[PRINT] Restaurant: ${agent.restaurant_id}`,
      );

      console.log(
        `[PRINT] Branch: ${agent.branch_id ?? "none"}`,
      );

      socket.send(
        JSON.stringify({
          type: "agent.registered",
          payload: {
            agentId: persistentAgentId,
            deviceId: agent.device_id,
            restaurantId:
              agent.restaurant_id,
            branchId:
              agent.branch_id,
            name:
              normalize(payload.name) ||
              agent.name ||
              "Bombay Desk Print Agent",
            platform:
              normalize(payload.platform) ||
              agent.platform ||
              "unknown",
          },
        }),
      );
    } catch (error) {
      const messageText =
        error instanceof Error
          ? error.message
          : String(error);

      console.warn(
        `[PRINT] Agent authentication failed: ${messageText}`,
      );

      try {
        socket.send(
          JSON.stringify({
            type: "agent.auth_failed",
            payload: {
              message: messageText,
            },
          }),
        );
      } catch {
        // Ignore send errors.
      }

      socket.close(
        1008,
        "Print Agent authentication failed",
      );
    }

    return;
  }

  if (
    !state.authenticated ||
    !state.agentId
  ) {
    try {
      socket.send(
        JSON.stringify({
          type: "agent.auth_required",
          payload: {
            message:
              "Authenticate the Print Agent before sending messages.",
          },
        }),
      );
    } catch {
      // Ignore send errors.
    }

    socket.close(
      1008,
      "Authentication required",
    );

    return;
  }

  const agent =
    agents.get(state.agentId);

  if (
    !agent ||
    agent.socket !== socket
  ) {
    socket.close(
      1008,
      "Invalid Print Agent session",
    );

    return;
  }

  switch (message.type) {
    case "agent.heartbeat": {
      const supabase =
        getSupabase();

      const { error } =
        await supabase
          .from("print_agents")
          .update({
            last_seen_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            agent.id,
          );

      if (error) {
        console.error(
          `[PRINT] Failed to update heartbeat for ${agent.id}:`,
          error.message,
        );
      }

      socket.send(
        JSON.stringify({
          type: "agent.heartbeat_ack",
          payload: {
            agentId: agent.id,
            timestamp:
              new Date().toISOString(),
          },
        }),
      );

      break;
    }

    case "printer.list.result": {
      const printers =
        Array.isArray(
          message.payload?.printers,
        )
          ? message.payload.printers
          : [];

      agent.printers =
        printers;

      console.log(
        `[PRINT] Printer list from ${agent.id}:`,
        printers,
      );

      break;
    }

    case "print.result": {
      console.log(
        `[PRINT] Print result from ${agent.id}:`,
        message.payload,
      );

      break;
    }

    default: {
      console.log(
        `[PRINT] Unknown authenticated agent message: ${message.type}`,
      );
    }
  }
}

/* ============================================================================
 * GET CONNECTED AGENTS
 * ========================================================================== */

export function getConnectedAgents() {
  return Array.from(
    agents.values(),
  ).map(
    ({
      socket,
      ...agent
    }) => agent,
  );
}

/* ============================================================================
 * GET AVAILABLE PRINT AGENTS
 * ========================================================================== */

export function getAvailablePrintAgents() {
  return Array.from(
    agents.values(),
  ).map((agent) => ({
    id: agent.id,
    deviceId: agent.deviceId,
    name: agent.name,
    platform: agent.platform,
    restaurantId:
      agent.restaurantId,
    branchId:
      agent.branchId,
    connected: agent.socket.readyState === 1,
    printerCount: agent.printers.length,
    printers: agent.printers,
  }));
}

/* ============================================================================
 * FIND AGENT FOR PRINTER
 * ========================================================================== */

function isPrinterUsable(printer: ConnectedPrinter) {
  const status = String(printer.status ?? "")
    .trim()
    .toLowerCase();

  // Windows Print Agent commonly reports "0" for a usable printer.
  if (
    status === "" ||
    status === "0" ||
    status === "online" ||
    status === "ready" ||
    status === "idle"
  ) {
    return true;
  }

  // Explicitly reject obvious unavailable states.
  if (
    status === "offline" ||
    status === "error" ||
    status === "unknown" ||
    status === "paused"
  ) {
    return false;
  }

  // Keep unknown statuses usable rather than breaking printing
  // just because a printer driver reports a new status value.
  return true;
}

/**
 * Resolve both the branch Print Agent and physical printer.
 *
 * Priority:
 * 1. Explicit printerName, but only inside the requested branch.
 * 2. Branch default printer.
 * 3. First usable printer on the branch.
 *
 * POS/Kitchen can therefore omit printerName completely.
 */
function normalizeBranchId(value: unknown) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\s\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLowerCase();
}

export function findAgentAndPrinter(
  branchId: string,
  requestedPrinterName?: string | null,
) {
  const normalizedBranchId = normalizeBranchId(branchId);

  if (!normalizedBranchId) {
    console.log("[PRINT RESOLVER] Missing branchId");
    return undefined;
  }

  const allAgents = Array.from(agents.values());

  const branchAgents = allAgents.filter(
    (agent) =>
      normalizeBranchId(agent.branchId) === normalizedBranchId &&
      agent.socket.readyState === 1,
  );

  console.log("[PRINT RESOLVER] Branch lookup:", {
    requestedBranchId: branchId,
    normalizedRequestedBranchId: normalizedBranchId,
    allRegisteredAgents: allAgents.map((agent) => ({
      id: agent.id,
      branchId: agent.branchId,
      normalizedBranchId: normalizeBranchId(agent.branchId),
      connected: agent.socket.readyState === 1,
      printerCount: agent.printers.length,
    })),
    matchingAgents: branchAgents.map((agent) => ({
      id: agent.id,
      branchId: agent.branchId,
      connected: agent.socket.readyState === 1,
      printerCount: agent.printers.length,
    })),
  });

  if (branchAgents.length === 0) {
    console.log(
      "[PRINT RESOLVER] No connected Print Agent for branch:",
      branchId,
    );
    return undefined;
  }

  if (requestedPrinterName?.trim()) {
    const requested = requestedPrinterName.trim();

    for (const agent of branchAgents) {
      const printer = agent.printers.find(
        (item) =>
          item.name === requested &&
          isPrinterUsable(item),
      );

      if (printer) {
        console.log(
          "[PRINT RESOLVER] Explicit printer selected:",
          printer.name,
        );

        return {
          agent,
          printerName: printer.name,
          printer,
        };
      }
    }

    return undefined;
  }

  for (const agent of branchAgents) {
    const printer = agent.printers.find(
      (item) =>
        item.isDefault === true &&
        isPrinterUsable(item),
    );

    if (printer) {
      console.log(
        "[PRINT RESOLVER] Default printer selected:",
        printer.name,
      );

      return {
        agent,
        printerName: printer.name,
        printer,
      };
    }
  }

  for (const agent of branchAgents) {
    const printer = agent.printers.find(
      (item) =>
        String(item.name ?? "").trim().length > 0 &&
        isPrinterUsable(item),
    );

    if (printer) {
      console.log(
        "[PRINT RESOLVER] First usable printer selected:",
        printer.name,
        "status:",
        printer.status,
      );

      return {
        agent,
        printerName: printer.name,
        printer,
      };
    }
  }

  return undefined;
}

/**
 * Exact branch + printer lookup kept for compatibility.
 */

export function findAgentForBranchPrinter(
  branchId: string,
  printerName: string,
) {
  return findAgentAndPrinter(
    branchId,
    printerName,
  )?.agent;
}

/* ============================================================================
 * FIND AGENT FOR RESTAURANT
 * ========================================================================== */

export function findAgentForRestaurant(
  restaurantId: string,
) {
  for (const agent of agents.values()) {
    if (
      agent.restaurantId ===
      restaurantId
    ) {
      return agent;
    }
  }

  /*
   * Development fallback.
   */
  if (restaurantId === "development") {
    return (
      Array.from(
        agents.values(),
      )[0] ??
      undefined
    );
  }

  return undefined;
}

/* ============================================================================
 * SEND MESSAGE TO AGENT
 * ========================================================================== */

export function sendPrintMessage(
  agentId: string,
  message: unknown,
) {
  const agent = agents.get(agentId);

  if (!agent) {
    throw new Error(
      "Print Agent is not connected.",
    );
  }

  if (agent.socket.readyState !== 1) {
    throw new Error(
      "Print Agent socket is not open.",
    );
  }

  try {
    agent.socket.send(JSON.stringify(message));
  } catch (error) {
    throw new Error(
      `Failed to send print message to Print Agent: ${String(error)}`,
    );
  }
}

/* ============================================================================
 * SEND NORMAL PRINT JOB
 * ========================================================================== */

export function sendPrintJob(
  agentId: string,
  job: PrintJobPayload,
) {
  if (!job.printerName) {
    throw new Error(
      "printerName is required.",
    );
  }

  if (!job.content) {
    throw new Error(
      "Print content is required.",
    );
  }

  const paper =
    job.paper ?? "A4";

  const defaults =
    getPaperDefaults(paper);

  const widthMm =
    job.widthMm ??
    defaults.widthMm;

  const heightMm =
    job.heightMm ??
    defaults.heightMm;

  const copies = Math.max(
    1,
    Math.min(
      job.copies ?? 1,
      20,
    ),
  );

  sendPrintMessage(
    agentId,
    {
      type: "print.job",
      jobId: randomUUID(),

      payload: {
        ...job,

        paper,
        widthMm,
        heightMm,
        copies,
      },
    },
  );
}
