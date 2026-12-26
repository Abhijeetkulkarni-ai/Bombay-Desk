import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 4000),

  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:3000",

  databaseUrl: process.env.DATABASE_URL ?? "",

  supabaseUrl: process.env.SUPABASE_URL ?? "",

  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",

  redisUrl: process.env.REDIS_URL ?? "",

  staffPinPepperV1: process.env.STAFF_PIN_PEPPER_V1 ?? "",

  staffPinPepperVersion: Number(process.env.STAFF_PIN_PEPPER_VERSION ?? 1),

  printAgentApiUrl: process.env.PRINT_AGENT_API_URL ?? "",

  staffAuthEmailDomain: (
    process.env.STAFF_AUTH_EMAIL_DOMAIN ?? "staff-auth.bombaydesk.com"
  )
    .trim()
    .toLowerCase(),

  staffActivationTtlMinutes: Number(
    process.env.STAFF_ACTIVATION_TTL_MINUTES ?? 30,
  ),
};
