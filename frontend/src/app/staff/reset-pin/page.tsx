
"use client";

import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Moon, ShieldCheck, Sun } from "lucide-react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
import { redeemStaffPinReset } from "@/lib/api/staff";

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  function apply(next: "light" | "dark") {
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  useEffect(() => {
    let saved: string | null = null;

    try {
      saved = localStorage.getItem("theme");
    } catch {}

    apply(
      (saved ?? document.documentElement.dataset.theme) === "light"
        ? "light"
        : "dark",
    );
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    apply(next);

    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      className="app-icon-button auth-theme"
      onClick={toggle}
      aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

const onlyPin = (value: string) =>
  value.replace(/\D/g, "").slice(0, 6);

const isRepeated = (pin: string) => /^(\d)\1{5}$/.test(pin);

const isSequence = (pin: string) =>
  "0123456789".includes(pin) ||
  "9876543210".includes(pin);

function ResetPinForm() {
  const codeFromLink = useSearchParams().get("code") ?? "";

  const [resetCode, setResetCode] = useState(codeFromLink);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setResetCode(codeFromLink);
  }, [codeFromLink]);

  const complete = pin.length === 6;
  const repeated = complete && isRepeated(pin);
  const sequential = complete && isSequence(pin);
  const mismatch =
    confirmPin.length === 6 && pin !== confirmPin;

  const valid =
    complete &&
    !repeated &&
    !sequential &&
    confirmPin.length === 6 &&
    pin === confirmPin;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const code = resetCode.trim();

    if (!/^[A-Za-z0-9_-]{43}$/.test(code)) {
      setMessage("Enter the complete PIN reset code from your manager.");
      return;
    }

    if (!valid || submitting) {
      setMessage("Please complete all PIN requirements.");
      return;
    }

    try {
      setSubmitting(true);

      await redeemStaffPinReset({
        resetCode: code,
        pin,
      });

      setSuccess(true);
      setMessage("Your staff PIN has been reset successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "PIN reset failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
          <ShieldCheck size={21} />
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
            ACCOUNT RECOVERY
          </p>
          <p className="text-sm font-medium text-[var(--ink)]">
            Staff PIN security
          </p>
        </div>
      </div>

      <h1 className="auth-title">
        {success ? "You're back in control." : "Reset your staff PIN."}
      </h1>

      <p className="auth-subtitle">
        {success
          ? "Your new PIN is ready. Sign in to access your staff workspace."
          : "Enter the one-time reset code provided by your restaurant manager and create a new secure PIN."}
      </p>

      {success ? (
        <div className="app-card auth-card">
          <p className="auth-alert" data-tone="ok">
            <span aria-hidden="true">✓</span>
            {message}
          </p>

          <Link
            href="/staff/login"
            className="app-button app-button-primary app-button-lg !rounded-xl"
          >
            Return to staff login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="app-card auth-card">
          <div className="app-field">
            <label className="app-label" htmlFor="staffResetCode">
              One-time PIN reset code
            </label>

            <input
              id="staffResetCode"
              className="app-control"
              value={resetCode}
              onChange={(event) => setResetCode(event.target.value)}
              placeholder="Paste your reset code"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </div>

          <div className="app-field">
            <label className="app-label" htmlFor="newStaffPin">
              New six-digit PIN
            </label>

            <input
              id="newStaffPin"
              className="app-control"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              value={pin}
              onChange={(event) => setPin(onlyPin(event.target.value))}
              placeholder="Enter new PIN"
              required
            />
          </div>

          <div className="app-field">
            <label className="app-label" htmlFor="confirmStaffPin">
              Confirm new PIN
            </label>

            <input
              id="confirmStaffPin"
              className="app-control"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              value={confirmPin}
              onChange={(event) =>
                setConfirmPin(onlyPin(event.target.value))
              }
              placeholder="Re-enter new PIN"
              required
            />
          </div>

          <button
            type="button"
            className="auth-link"
            onClick={() => setShowPin((value) => !value)}
          >
            {showPin ? "Hide PIN" : "Show PIN"}
          </button>

          {pin.length > 0 && (
            <ul className="auth-rules">
              <li data-ok={complete}>
                <span className="auth-box">{complete ? "✓" : ""}</span>
                Exactly six digits
              </li>
              <li data-ok={complete && !repeated} data-bad={repeated}>
                <span className="auth-box">
                  {repeated ? "✕" : complete ? "✓" : ""}
                </span>
                Avoid repeated digits like 111111
              </li>
              <li data-ok={complete && !sequential} data-bad={sequential}>
                <span className="auth-box">
                  {sequential ? "✕" : complete ? "✓" : ""}
                </span>
                Avoid sequences like 123456
              </li>
              <li
                data-ok={confirmPin.length === 6 && pin === confirmPin}
                data-bad={mismatch}
              >
                <span className="auth-box">
                  {mismatch ? "✕" : confirmPin.length === 6 && pin === confirmPin ? "✓" : ""}
                </span>
                Both PIN entries match
              </li>
            </ul>
          )}

          {message && (
            <p role="alert" className="auth-alert" data-tone="err">
              <span aria-hidden="true">!</span>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={!valid || submitting}
            className="app-button app-button-primary app-button-lg !rounded-xl"
          >
            {submitting ? "Resetting PIN..." : "Reset staff PIN"}
          </button>
        </form>
      )}

      <p className="auth-note">
        Remember your PIN?{" "}
        <Link href="/staff/login" className="text-[var(--accent)]">
          Staff login
        </Link>
      </p>
    </>
  );
}

export default function StaffResetPinPage() {
  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <div className="auth-photo" />

        <BombayDeskLogo showSubtitle={false} />

        <div className="auth-caption">
          <h2>Your team makes the experience.</h2>
          <p>
            One restaurant. One team. Everything working together.
          </p>
        </div>
      </aside>

      <section className="auth-main">
        <ThemeToggle />

        <div className="auth-column">
          <Suspense
            fallback={
              <p className="auth-subtitle">Preparing PIN recovery...</p>
            }
          >
            <ResetPinForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
