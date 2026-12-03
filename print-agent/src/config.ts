export const config = {
  apiUrl: process.env.RESTOPOS_API_URL || "http://localhost:4000",

  websocketUrl:
    process.env.RESTOPOS_PRINT_WS_URL ||
    "ws://localhost:4000/ws/print-agent",

  agentName:
    process.env.RESTOPOS_AGENT_NAME ||
    "Bombay Desk Print Agent",

  reconnectDelay: 3000,
};