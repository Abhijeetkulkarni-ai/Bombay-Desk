import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 4000),

  frontendUrl:
    process.env.FRONTEND_URL ?? "http://localhost:3000",

  databaseUrl:
    process.env.DATABASE_URL ?? "",

  supabaseUrl:
    process.env.SUPABASE_URL ?? "",

  supabaseServiceRoleKey:
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",

  redisUrl:
  process.env.REDIS_URL ?? "",  

  // URL used by Android / Windows / macOS Print Agent
  printAgentApiUrl:
    process.env.PRINT_AGENT_API_URL ?? "",
};