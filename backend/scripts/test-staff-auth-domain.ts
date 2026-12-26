import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { env } from "../src/config/env.js";

async function main() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error("Missing Supabase backend configuration.");
  }

  const domain = env.staffAuthEmailDomain;

  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    throw new Error("STAFF_AUTH_EMAIL_DOMAIN is not a valid domain.");
  }

  const supabase = createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  const email =
    `domain-test.${randomBytes(16).toString("hex")}@${domain}`;

  const password = randomBytes(48).toString("base64url");
  let userId: string | null = null;
  let failed = false;

  try {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        account_type: "temporary_domain_test",
      },
    });

    if (data.user) {
      userId = data.user.id;
    }

    if (error) {
      throw new Error(`Supabase rejected the test identity: ${error.message}`);
    }

    if (!userId) {
      throw new Error("Supabase did not return a created user.");
    }

    console.log("SUCCESS: Supabase accepted the configured staff email domain.");
  } catch (error) {
    failed = true;
    console.error(
      error instanceof Error ? error.message : "Domain test failed."
    );
  } finally {
    if (userId) {
      const { error } = await supabase.auth.admin.deleteUser(userId);

      if (error) {
        failed = true;
        console.error("CLEANUP FAILED. Manually delete this Auth user in Supabase:");
        console.error(userId);
        console.error(error.message);
      } else {
        console.log("CLEANUP SUCCESS: Temporary Auth user deleted.");
      }
    }
  }

  if (failed) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Unexpected test error.");
  process.exitCode = 1;
});
