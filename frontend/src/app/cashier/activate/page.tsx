"use client";

import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { activateCashierPin } from "@/lib/api/staff";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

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
    const current = saved ?? document.documentElement.dataset.theme;
    apply(current === "light" ? "light" : "dark");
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

const onlyPin = (value: string) => value.replace(/\D/g, "").slice(0, 6);

function PinBoxes({ id, value, show, tone, onChange }: {
  id: string;
  value: string;
  show: boolean;
  tone?: "ok" | "err";
  onChange: (value: string) => void;
}) {
  return (
    <div className="pin-boxes" data-tone={tone}>
      {/* One real input over six boxes, so paste and backspace work normally */}
      <input
        id={id}
        type={show ? "text" : "password"}
        inputMode="numeric"
        autoComplete="new-password"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(onlyPin(e.target.value))}
        onSelect={(e) => {
          const el = e.currentTarget;
          el.setSelectionRange(el.value.length, el.value.length);
        }}
      />
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          data-active={i === Math.min(value.length, 5)}
        >
          {value[i] && <b>{show ? value[i] : "•"}</b>}
        </span>
      ))}
    </div>
  );
}

const isRepeated = (pin: string) => /^(\d)\1{5}$/.test(pin);
const isSequence = (pin: string) =>
  "0123456789".includes(pin) || "9876543210".includes(pin);

// Change this if your cashier login has its own route
const LOGIN_PATH = "/cashier/login";

function SuccessScreen() {
  const router = useRouter();
  const [seconds, setSeconds] = useState(4);

  useEffect(() => {
    if (seconds === 0) {
      router.replace(LOGIN_PATH);
      return;
    }
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, router]);

  return (
    <div className="auth-success">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          aria-hidden="true"
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 8) * 120}ms`,
            background: ["var(--accent)", "var(--ok)", "var(--ink)"][i % 3],
          }}
        />
      ))}
      <div role="status">
        <svg className="auth-check" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-15" />
        </svg>
        <h1 className="auth-title">You’re on the team!</h1>
        <p className="auth-subtitle">Your PIN is set. The counter is all yours.</p>
      </div>
      <p className="auth-note">Taking you to login in {seconds}s</p>
      <div className="auth-progress" />
      <button
        type="button"
        className="app-button app-button-primary app-button-lg"
        onClick={() => router.replace(LOGIN_PATH)}
      >
        Go to login now
      </button>
    </div>
  );
}

function CashierActivateForm() {
  const codeFromLink = useSearchParams().get("code") ?? "";

  const [activationCode, setActivationCode] = useState(codeFromLink);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"code" | "pin">("code");

  useEffect(() => {
    setActivationCode(codeFromLink);
  }, [codeFromLink]);

  const complete = pin.length === 6;
  const rules = [
    { label: "Exactly 6 digits", ok: complete },
    { label: "Not one repeated digit, like 111111", ok: complete && !isRepeated(pin) },
    { label: "Not a sequence, like 123456", ok: complete && !isSequence(pin) },
    { label: "Both PINs match", ok: complete && pin === confirmPin },
  ];
  const valid = rules.every((rule) => rule.ok);

  const weak = complete && (isRepeated(pin) || isSequence(pin));
  const mismatch = confirmPin.length === 6 && pin !== confirmPin;

  const status =
    error ? { tone: "err", text: error }
    : weak ? { tone: "err", text: "Weak PIN. Avoid repeated or sequential digits." }
    : mismatch ? { tone: "err", text: "The PINs do not match." }
    : !complete ? { tone: "warn", text: `Enter your new PIN (${pin.length}/6)` }
    : confirmPin.length < 6 ? { tone: "warn", text: `Repeat your PIN (${confirmPin.length}/6)` }
    : { tone: "ok", text: "PIN looks good. Ready to activate." };

  useEffect(() => {
    setError("");
  }, [pin, confirmPin, activationCode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!/^[A-Za-z0-9_-]{43}$/.test(activationCode)) {
      return setError("Enter the full activation code from your invite.");
    }
    if (step === "code") {
      setStep("pin");
      return;
    }
    if (!valid) {
      return setError("Complete all the PIN checks before activating.");
    }

    setLoading(true);
    try {
      await activateCashierPin({ activationCode, pin });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to activate your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (success) return <SuccessScreen />;

  return (
    <>
      <h1 className="auth-title">
        {step === "code" ? "Activate your account" : "Create your PIN"}
      </h1>
      <p className="auth-subtitle">
        {step === "code"
          ? "Enter the activation code from your invite."
          : "Choose six digits to activate your cashier account."}
      </p>

      <form onSubmit={handleSubmit} className="app-card auth-card">
        {step === "code" ? (
          <>
            <div className="app-field">
              <label className="app-label" htmlFor="code">Activation code</label>
              <input
                id="code"
                className="app-control"
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value.trim())}
                autoComplete="off"
                required
              />
            </div>

            {error && (
              <p role="alert" className="auth-alert" data-tone="err">
                <span aria-hidden="true">✕</span>
                {error}
              </p>
            )}

            <button type="submit" className="app-button app-button-primary app-button-lg">
              Continue
            </button>
          </>
        ) : (
          <>
        <div className="app-field">
          <label className="app-label" htmlFor="pin">Six-digit PIN</label>
          <PinBoxes id="pin" value={pin} show={showPin} tone={weak ? "err" : complete ? "ok" : undefined} onChange={setPin} />
        </div>

        <div className="app-field">
          <label className="app-label" htmlFor="confirm">Repeat PIN</label>
          <PinBoxes id="confirm" value={confirmPin} show={showPin} tone={mismatch ? "err" : valid ? "ok" : undefined} onChange={setConfirmPin} />
        </div>

        <button
          type="button"
          className="auth-link"
          onClick={() => setShowPin(!showPin)}
        >
          {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
          {showPin ? "Hide PIN" : "Show PIN"}
        </button>

        {pin.length > 0 && (
          <ul className="auth-rules">
            {rules.map((rule, i) => {
              const bad = i === 3 ? mismatch : complete && !rule.ok;
              return (
                <li key={rule.label} data-ok={rule.ok} data-bad={bad}>
                  <span className="auth-box" aria-hidden="true" key={`${rule.ok}-${bad}`}>
                    {rule.ok ? "✓" : bad ? "✕" : ""}
                  </span>
                  {rule.label}
                </li>
              );
            })}
          </ul>
        )}

        {(complete || error) && (
        <p role="status" className="auth-alert" data-tone={status.tone} key={status.tone}>
          <span aria-hidden="true">
            {status.tone === "ok" ? "✓" : status.tone === "err" ? "✕" : "!"}
          </span>
          {status.text}
        </p>
        )}

        <button
          type="submit"
          disabled={loading || !valid}
          className="app-button app-button-primary app-button-lg"
        >
          {loading && <span className="auth-spinner" aria-hidden="true" />}
          {loading ? "Activating account..." : "Activate account"}
        </button>

        <button
          type="button"
          className="app-button app-button-sm"
          disabled={loading}
          onClick={() => setStep("code")}
        >
          Change activation code
        </button>
          </>
        )}
      </form>

      <p className="auth-note">Code not working? Ask your manager for a new one.</p>
    </>
  );
}

export default function CashierActivatePage() {
  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <div className="auth-photo" />
        <BombayDeskLogo />
        <div className="auth-caption">
          <h2>Good service starts at the counter.</h2>
          <p>Your branch. Your POS. One six-digit PIN.</p>
        </div>
      </aside>

      <section className="auth-main">
        <ThemeToggle />
        <div className="auth-column">
          <Suspense fallback={<p className="auth-subtitle">Loading...</p>}>
            <CashierActivateForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}