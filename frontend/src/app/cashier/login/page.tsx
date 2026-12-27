
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";

import { loginCashier } from "@/lib/api/staff";
import { createClient } from "@/lib/supabase/client";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

export default function CashierLoginPage() {
  const router = useRouter();

  const [cashierId, setCashierId] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = next;
    setTheme(next);

    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanCashierId = cashierId.trim().toLowerCase();

    if (!cleanCashierId || !/^\d{6}$/.test(pin)) {
      setError("Enter your Cashier ID and six-digit PIN.");
      return;
    }

    setLoading(true);

    try {
      // Validate the cashier ID and PIN on the backend.
      const result = await loginCashier({
        cashierId: cleanCashierId,
        pin,
      });

      if (!result.tokenHash || !result.cashier?.userId ||
          !result.cashier?.branchId || !result.cashier?.restaurantId) {
        throw new Error("Invalid login response. Please contact your manager.");
      }

      // Set the assigned branch before Supabase emits the login event.
      localStorage.setItem("active_branch_id", result.cashier.branchId);
      localStorage.setItem(
        "active_restaurant_id",
        result.cashier.restaurantId,
      );

      // Establish the normal Supabase application session.
      const supabase = createClient();

      const { data, error: verifyError } =
        await supabase.auth.verifyOtp({
          token_hash: result.tokenHash,
          type: "magiclink",
        });

      if (verifyError) {
        localStorage.removeItem("active_branch_id");
        localStorage.removeItem("active_restaurant_id");
        throw verifyError;
      }

      if (!data.session) {
        localStorage.removeItem("active_branch_id");
        localStorage.removeItem("active_restaurant_id");
        throw new Error("Login did not create a session. Please try again.");
      }

      router.replace("/pos");
      router.refresh();
    } catch (err) {
      console.error("Cashier login failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Check your Cashier ID and PIN.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <div className="auth-photo" />
        <Link href="/" className="relative z-10 w-fit">
          <BombayDeskLogo />
        </Link>

        <div className="auth-caption">
          <h2>Good service starts at the counter.</h2>
          <p>Your branch. Your POS. One six-digit PIN.</p>
        </div>
      </aside>

      <section className="auth-main">
        <button
          type="button"
          className="app-icon-button auth-theme"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
        >
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div className="auth-column">
          <h1 className="auth-title">Welcome to your counter.</h1>

          <p className="auth-subtitle">
            Sign in with the Cashier ID and PIN provided by your manager.
          </p>

          <form onSubmit={handleSubmit} className="app-card auth-card">
            <div className="app-field">
              <label className="app-label" htmlFor="cashierId">
                Cashier ID
              </label>

              <input
                id="cashierId"
                className="app-control"
                type="email"
                placeholder="Enter your Cashier ID"
                autoComplete="username"
                value={cashierId}
                onChange={(event) => setCashierId(event.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="app-field">
              <label className="app-label" htmlFor="cashierPin">
                Six-digit PIN
              </label>

              <div className="relative">
                <input
                  id="cashierPin"
                  className="app-control w-full pr-12"
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  autoComplete="current-password"
                  placeholder="Enter your PIN"
                  maxLength={6}
                  value={pin}
                  onChange={(event) =>
                    setPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  onClick={() => setShowPin((value) => !value)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                >
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <p className="mt-2 text-xs text-[var(--muted)]">
                Your PIN must contain exactly six digits.
              </p>
            </div>

            {error && (
              <p role="alert" className="auth-alert" data-tone="err">
                <span aria-hidden="true">✕</span>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !cashierId.trim() || pin.length !== 6}
              className="app-button app-button-primary app-button-lg w-full"
            >
              {loading && (
                <span className="auth-spinner" aria-hidden="true" />
              )}
              {loading ? "Signing in..." : "Sign in to POS"}
            </button>
          </form>

          <p className="auth-note">
            Haven't activated your account?{" "}
            <Link
              href="/cashier/activate"
              className="auth-link inline-flex"
            >
              Activate your account
            </Link>
          </p>

          <p className="auth-note">
            Restaurant owner?{" "}
            <Link href="/login" className="auth-link inline-flex">
              Owner login
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
