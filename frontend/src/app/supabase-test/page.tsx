"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

export default function SupabaseTestPage() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function checkSupabase() {
      const supabase = createClient();

      const { data, error } =
        await supabase.auth.getSession();

      if (error) {
        setStatus(`Error: ${error.message}`);
        return;
      }

      setStatus(
        data.session
          ? "Supabase connected — user is signed in."
          : "Supabase connected — no user signed in.",
      );
    }

    checkSupabase();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f5ee] p-6">
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6c8275]">
          Bombay Desk
        </p>

        <h1 className="mt-3 font-serif text-3xl font-semibold">
          Supabase Connection
        </h1>

        <div className="mt-6 rounded-xl bg-[#063b2c] p-4 text-sm text-white">
          {status}
        </div>
      </div>
    </main>
  );
}