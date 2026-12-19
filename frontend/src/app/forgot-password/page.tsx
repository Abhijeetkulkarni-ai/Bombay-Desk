"use client";

import {
    AlertCircle,
    ArrowLeft,
    Check,
    Eye,
    EyeOff,
    KeyRound,
    LoaderCircle,
    LockKeyhole,
    Mail,
    ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent } from "react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
import { createClient } from "@/lib/supabase/client";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const LOGIN_ROUTE = "/login";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "email" | "otp" | "password" | "done";

function passwordStrength(pw: string) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
    const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
    return { score, label: pw ? labels[score] : "" };
}

function maskEmail(email: string) {
    const [name, domain] = email.split("@");
    if (!domain) return email;
    const shown = name.slice(0, Math.min(2, name.length));
    return `${shown}${"•".repeat(Math.max(2, name.length - shown.length))}@${domain}`;
}

export default function ForgotPasswordPage() {
    const [step, setStep] = useState<Step>("email");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [cooldown, setCooldown] = useState(0);

    const boxes = useRef<Array<HTMLInputElement | null>>([]);

    /* Resend countdown */
    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    /* Redirect shortly after success */
    useEffect(() => {
        if (step !== "done") return;
        const t = setTimeout(() => {
            window.location.href = LOGIN_ROUTE;
        }, 2500);
        return () => clearTimeout(t);
    }, [step]);

    const code = otp.join("");

    /* ------------------------------ Step 1: send ----------------------------- */
    async function sendCode() {
        if (busy) return;
        const value = email.trim().toLowerCase();
        if (!EMAIL_RE.test(value)) return setError("Enter a valid email address.");

        try {
            setBusy(true);
            setError("");
            // Supabase does not reveal whether the email exists; we don't either.
            const { error: err } = await createClient().auth.resetPasswordForEmail(value);
            if (err) throw err;

            setEmail(value);
            setOtp(Array(OTP_LENGTH).fill(""));
            setCooldown(RESEND_SECONDS);
            setStep("otp");
            setTimeout(() => boxes.current[0]?.focus(), 50);
        } catch (e) {
            setError(friendly(e, "We couldn't send the code. Please try again."));
        } finally {
            setBusy(false);
        }
    }

    async function resend() {
        if (cooldown > 0 || busy) return;
        try {
            setBusy(true);
            setError("");
            const { error: err } = await createClient().auth.resetPasswordForEmail(email);
            if (err) throw err;
            setOtp(Array(OTP_LENGTH).fill(""));
            setCooldown(RESEND_SECONDS);
            boxes.current[0]?.focus();
        } catch (e) {
            setError(friendly(e, "Couldn't resend the code."));
        } finally {
            setBusy(false);
        }
    }

    /* ----------------------------- Step 2: verify ---------------------------- */
    async function verify(token = code) {
        if (busy || token.length !== OTP_LENGTH) return;
        try {
            setBusy(true);
            setError("");
            const { error: err } = await createClient().auth.verifyOtp({
                email,
                token,
                type: "recovery",
            });
            if (err) throw err;
            setStep("password");
        } catch (e) {
            setOtp(Array(OTP_LENGTH).fill(""));
            setError(friendly(e, "That code is invalid or has expired."));
            setTimeout(() => boxes.current[0]?.focus(), 50);
        } finally {
            setBusy(false);
        }
    }

    function setDigit(i: number, raw: string) {
        const digits = raw.replace(/\D/g, "");
        if (!digits) return;
        const next = [...otp];
        // Handles typing one digit, or autofill / multi-digit input
        digits
            .slice(0, OTP_LENGTH - i)
            .split("")
            .forEach((d, k) => (next[i + k] = d));
        setOtp(next);
        setError("");
        const last = Math.min(i + digits.length, OTP_LENGTH - 1);
        boxes.current[last]?.focus();
        if (next.every(Boolean)) void verify(next.join(""));
    }

    function onKeyDown(i: number, e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Backspace") {
            e.preventDefault();
            const next = [...otp];
            if (next[i]) next[i] = "";
            else if (i > 0) {
                next[i - 1] = "";
                boxes.current[i - 1]?.focus();
            }
            setOtp(next);
        } else if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
        else if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) boxes.current[i + 1]?.focus();
    }

    function onPaste(e: ClipboardEvent<HTMLInputElement>) {
        e.preventDefault();
        setDigit(0, e.clipboardData.getData("text"));
    }

    /* ------------------------- Step 3: set new password ---------------------- */
    const strength = passwordStrength(password);
    const longEnough = password.length >= 8;
    const mismatch = confirm.length > 0 && password !== confirm;
    const barColor = ["var(--err)", "var(--err)", "var(--warn,#d59c19)", "var(--ok)", "var(--ok)"];

    async function savePassword() {
        if (busy) return;
        if (!longEnough) return setError("Password must contain at least 8 characters.");
        if (password !== confirm) return setError("Your passwords do not match.");

        try {
            setBusy(true);
            setError("");
            const supabase = createClient();
            const { error: err } = await supabase.auth.updateUser({ password });
            if (err) throw err;
            // End the temporary recovery session so the user signs in fresh.
            await supabase.auth.signOut({ scope: "local" });
            setStep("done");
        } catch (e) {
            setError(friendly(e, "Unable to update your password."));
        } finally {
            setBusy(false);
        }
    }

    async function startOver() {
        // If they already verified, drop the recovery session.
        if (step === "password") await createClient().auth.signOut({ scope: "local" });
        setStep("email");
        setOtp(Array(OTP_LENGTH).fill(""));
        setPassword("");
        setConfirm("");
        setError("");
    }

    const stepIndex = { email: 0, otp: 1, password: 2, done: 3 }[step];

    return (
        <main
            className="grid min-h-[100dvh] w-full overflow-x-hidden bg-[var(--bg)] text-[var(--ink)] lg:h-[100dvh] lg:min-h-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
            style={{
                ["--ok" as string]: "var(--success,#2aa36b)",
                ["--err" as string]: "var(--danger,#d6453d)",
            }}
        >
            <SidePanel step={step} />

            <div className="flex min-h-[100dvh] items-center justify-center overflow-y-auto p-4 sm:p-6 lg:min-h-0 lg:p-8">
                <div className="w-full max-w-md">
                    {/* Logo (the side panel carries it on large screens) */}
                    <div className="mb-8 flex justify-center lg:hidden">
                        <BombayDeskLogo />
                    </div>

                    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
                        {/* Progress */}
                        {step !== "done" && (
                            <div className="grid grid-cols-3 gap-1.5 px-6 pt-6" aria-hidden>
                                {[0, 1, 2].map((i) => (
                                    <span
                                        key={i}
                                        className="h-1 rounded-full transition-colors"
                                        style={{ background: i <= stepIndex ? "var(--accent)" : "var(--surface-raised)" }}
                                    />
                                ))}
                            </div>
                        )}

                        <div className="p-6 sm:p-8">
                            {/* ------------------------------ Email ------------------------------ */}
                            {step === "email" && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        void sendCode();
                                    }}
                                    className="space-y-5"
                                >
                                    <Header
                                        icon={<KeyRound size={22} />}
                                        title="Forgot your password?"
                                        text="Enter your account email and we'll send you a 6-digit code."
                                    />

                                    <div>
                                        <label htmlFor="fp-email" className="app-label">
                                            Email address
                                        </label>
                                        <div className="relative mt-2">
                                            <Mail
                                                size={16}
                                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 app-muted"
                                            />
                                            <input
                                                id="fp-email"
                                                type="email"
                                                inputMode="email"
                                                autoComplete="email"
                                                autoFocus
                                                value={email}
                                                onChange={(e) => {
                                                    setEmail(e.target.value);
                                                    setError("");
                                                }}
                                                placeholder="you@restaurant.com"
                                                disabled={busy}
                                                aria-invalid={Boolean(error)}
                                                className="app-control w-full min-w-0 !pl-10"
                                            />
                                        </div>
                                    </div>

                                    <ErrorLine message={error} />

                                    <button
                                        type="submit"
                                        disabled={busy || !email.trim()}
                                        className="app-button app-button-primary w-full justify-center disabled:opacity-60"
                                    >
                                        {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Mail size={16} />}
                                        {busy ? "Sending code…" : "Send code"}
                                    </button>

                                    <BackToLogin />
                                </form>
                            )}

                            {/* ------------------------------- OTP ------------------------------- */}
                            {step === "otp" && (
                                <div className="space-y-5">
                                    <Header
                                        icon={<ShieldCheck size={22} />}
                                        title="Check your email"
                                        text={`We sent a ${OTP_LENGTH}-digit code to ${maskEmail(email)}. It expires soon, so enter it now.`}
                                    />

                                    <div
                                        className="flex justify-between gap-2"
                                        role="group"
                                        aria-label="One-time code"
                                    >
                                        {otp.map((digit, i) => (
                                            <input
                                                key={i}
                                                ref={(el) => {
                                                    boxes.current[i] = el;
                                                }}
                                                value={digit}
                                                onChange={(e) => setDigit(i, e.target.value)}
                                                onKeyDown={(e) => onKeyDown(i, e)}
                                                onPaste={onPaste}
                                                onFocus={(e) => e.target.select()}
                                                inputMode="numeric"
                                                autoComplete={i === 0 ? "one-time-code" : "off"}
                                                maxLength={OTP_LENGTH}
                                                disabled={busy}
                                                aria-label={`Digit ${i + 1}`}
                                                aria-invalid={Boolean(error)}
                                                className="app-control h-12 w-full min-w-0 !px-0 text-center font-mono text-lg font-bold"
                                                style={error ? { borderColor: "var(--err)" } : undefined}
                                            />
                                        ))}
                                    </div>

                                    <ErrorLine message={error} />

                                    <button
                                        type="button"
                                        onClick={() => void verify()}
                                        disabled={busy || code.length !== OTP_LENGTH}
                                        className="app-button app-button-primary w-full justify-center disabled:opacity-60"
                                    >
                                        {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                                        {busy ? "Verifying…" : "Verify code"}
                                    </button>

                                    <div className="flex items-center justify-between text-xs">
                                        <button
                                            type="button"
                                            onClick={() => void startOver()}
                                            className="inline-flex items-center gap-1.5 app-muted hover:text-[var(--ink)]"
                                        >
                                            <ArrowLeft size={14} /> Change email
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void resend()}
                                            disabled={cooldown > 0 || busy}
                                            className="font-semibold text-[var(--accent)] disabled:text-[var(--muted)]"
                                        >
                                            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ---------------------------- New password -------------------------- */}
                            {step === "password" && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        void savePassword();
                                    }}
                                    className="space-y-5"
                                >
                                    <Header
                                        icon={<LockKeyhole size={22} />}
                                        title="Set a new password"
                                        text="Code verified. Choose a strong password you don't use elsewhere."
                                    />

                                    <div>
                                        <label htmlFor="fp-new" className="app-label">
                                            New password
                                        </label>
                                        <div className="relative mt-2">
                                            <input
                                                id="fp-new"
                                                type={showPw ? "text" : "password"}
                                                autoComplete="new-password"
                                                autoFocus
                                                value={password}
                                                onChange={(e) => {
                                                    setPassword(e.target.value);
                                                    setError("");
                                                }}
                                                placeholder="Enter your new password"
                                                disabled={busy}
                                                className="app-control w-full min-w-0 !pr-11"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPw((v) => !v)}
                                                aria-label={showPw ? "Hide password" : "Show password"}
                                                className="absolute inset-y-0 right-3 flex items-center app-muted"
                                            >
                                                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                                            </button>
                                        </div>

                                        <div className="mt-3" aria-live="polite">
                                            <div className="grid grid-cols-4 gap-1.5">
                                                {[1, 2, 3, 4].map((i) => (
                                                    <span
                                                        key={i}
                                                        className="h-1.5 rounded-full bg-[var(--surface-raised)]"
                                                        style={
                                                            password && strength.score >= i
                                                                ? { background: barColor[strength.score] }
                                                                : undefined
                                                        }
                                                    />
                                                ))}
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-xs">
                                                <span className={longEnough ? "text-[var(--ok)]" : "app-muted"}>
                                                    {longEnough ? "✓ " : ""}At least 8 characters
                                                </span>
                                                {strength.label && (
                                                    <span className="font-semibold text-[var(--ink-secondary)]">
                                                        {strength.label}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="fp-confirm" className="app-label">
                                            Confirm new password
                                        </label>
                                        <div className="relative mt-2">
                                            <input
                                                id="fp-confirm"
                                                type={showConfirm ? "text" : "password"}
                                                autoComplete="new-password"
                                                value={confirm}
                                                onChange={(e) => {
                                                    setConfirm(e.target.value);
                                                    setError("");
                                                }}
                                                placeholder="Confirm your new password"
                                                disabled={busy}
                                                aria-invalid={mismatch}
                                                className="app-control w-full min-w-0 !pr-11"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirm((v) => !v)}
                                                aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"}
                                                className="absolute inset-y-0 right-3 flex items-center app-muted"
                                            >
                                                {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                                            </button>
                                        </div>
                                        {mismatch && (
                                            <p className="mt-2 text-xs text-[var(--err)]">Passwords don&apos;t match yet.</p>
                                        )}
                                        {confirm.length > 0 && !mismatch && (
                                            <p className="mt-2 text-xs text-[var(--ok)]">✓ Passwords match</p>
                                        )}
                                    </div>

                                    <ErrorLine message={error} />

                                    <button
                                        type="submit"
                                        disabled={busy || !password || !confirm}
                                        className="app-button app-button-primary w-full justify-center disabled:opacity-60"
                                    >
                                        {busy ? (
                                            <LoaderCircle size={16} className="animate-spin" />
                                        ) : (
                                            <LockKeyhole size={16} />
                                        )}
                                        {busy ? "Updating…" : "Update password"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => void startOver()}
                                        disabled={busy}
                                        className="mx-auto flex items-center gap-1.5 text-xs app-muted hover:text-[var(--ink)]"
                                    >
                                        <ArrowLeft size={14} /> Start over
                                    </button>
                                </form>
                            )}

                            {/* -------------------------------- Done ------------------------------ */}
                            {step === "done" && (
                                <div className="space-y-5 py-4 text-center" role="status">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--ok)] text-[var(--ok)]">
                                        <Check size={26} />
                                    </div>
                                    <div>
                                        <h1 className="text-xl font-bold tracking-tight">Password updated</h1>
                                        <p className="mt-2 text-sm app-muted">
                                            You can now sign in with your new password. Redirecting you to login…
                                        </p>
                                    </div>
                                    <Link href={LOGIN_ROUTE} className="app-button app-button-primary inline-flex justify-center">
                                        Go to login
                                    </Link>
                                </div>
                            )}
                        </div>
                    </section>

                    <p className="mt-6 text-center text-[11px] app-muted">
                        Need help? Contact your restaurant manager or Bombay Desk support.
                    </p>
                </div>
            </div>
        </main>
    );
}


/* -------------------------------------------------------------------------- */
/* Side panel: brand + illustration (hidden below lg)                          */
/* -------------------------------------------------------------------------- */

function SidePanel({ step }: { step: Step }) {
    const items = [
        { key: "email", label: "Confirm your email", n: 0 },
        { key: "otp", label: "Enter the 6-digit code", n: 1 },
        { key: "password", label: "Choose a new password", n: 2 },
    ] as const;
    const current = { email: 0, otp: 1, password: 2, done: 3 }[step];

    return (
        <aside
            className="relative hidden overflow-hidden border-r border-[var(--border)] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14"
            style={{
                background:
                    "linear-gradient(160deg, var(--accent-soft) 0%, var(--surface) 55%, var(--surface-raised) 100%)",
            }}
        >
            {/* Soft grid + glow */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[0.35]"
                style={{
                    backgroundImage:
                        "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
                    backgroundSize: "44px 44px",
                    maskImage: "radial-gradient(ellipse at 50% 45%, #000 25%, transparent 75%)",
                    WebkitMaskImage: "radial-gradient(ellipse at 50% 45%, #000 25%, transparent 75%)",
                }}
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl"
                style={{ background: "var(--accent)", opacity: 0.12 }}
            />

            <div className="relative z-10">
                <BombayDeskLogo />
            </div>

            {/* Illustration */}
            <div className="relative z-10 mx-auto my-10 w-full max-w-md">
                <svg
                    viewBox="0 0 420 340"
                    role="img"
                    aria-label="A shield with a lock, protecting a one-time code"
                    className="h-auto w-full"
                >
                    {/* back card */}
                    <rect x="40" y="70" width="300" height="190" rx="22" fill="var(--surface)" stroke="var(--border-strong)" />
                    <rect x="64" y="96" width="90" height="10" rx="5" fill="var(--surface-raised)" />
                    <rect x="64" y="116" width="150" height="8" rx="4" fill="var(--surface-raised)" />

                    {/* OTP boxes */}
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <g key={i}>
                            <rect
                                x={64 + i * 44}
                                y="160"
                                width="36"
                                height="46"
                                rx="9"
                                fill="var(--surface-raised)"
                                stroke={i < 4 ? "var(--accent)" : "var(--border-strong)"}
                            />
                            {i < 4 && <circle cx={64 + i * 44 + 18} cy="183" r="4.5" fill="var(--accent)" />}
                        </g>
                    ))}
                    <rect x="64" y="226" width="112" height="14" rx="7" fill="var(--accent)" opacity="0.9" />

                    {/* shield */}
                    <g transform="translate(262 28)">
                        <path
                            d="M70 4 L130 26 V84 C130 124 104 150 70 164 C36 150 10 124 10 84 V26 Z"
                            fill="var(--accent)"
                        />
                        <path
                            d="M70 4 L130 26 V84 C130 124 104 150 70 164 Z"
                            fill="#000"
                            opacity="0.12"
                        />
                        <rect x="48" y="74" width="44" height="36" rx="8" fill="var(--accent-foreground, #fff)" />
                        <path
                            d="M56 74 V64 a14 14 0 0 1 28 0 V74"
                            fill="none"
                            stroke="var(--accent-foreground, #fff)"
                            strokeWidth="6"
                            strokeLinecap="round"
                        />
                        <circle cx="70" cy="91" r="5" fill="var(--accent)" />
                    </g>

                    {/* floating chips */}
                    <g>
                        <rect x="20" y="22" width="132" height="34" rx="17" fill="var(--surface)" stroke="var(--border-strong)" />
                        <circle cx="40" cy="39" r="8" fill="var(--ok)" />
                        <path d="M36 39 l3 3 5-6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="56" y="34" width="80" height="9" rx="4.5" fill="var(--surface-raised)" />
                    </g>
                    <g>
                        <rect x="228" y="270" width="150" height="34" rx="17" fill="var(--surface)" stroke="var(--border-strong)" />
                        <circle cx="248" cy="287" r="8" fill="var(--accent)" />
                        <rect x="264" y="282" width="96" height="9" rx="4.5" fill="var(--surface-raised)" />
                    </g>
                </svg>
            </div>

            <div className="relative z-10 max-w-md">
                <h2 className="text-2xl font-bold tracking-tight xl:text-3xl">
                    Get back to your restaurant, securely.
                </h2>
                <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                    We verify it&apos;s you with a one-time code sent to your email, so nobody else can change
                    your password.
                </p>

                <ol className="mt-6 space-y-3">
                    {items.map((it) => {
                        const done = current > it.n;
                        const active = current === it.n;
                        return (
                            <li key={it.key} className="flex items-center gap-3 text-sm">
                                <span
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors"
                                    style={{
                                        borderColor: done || active ? "var(--accent)" : "var(--border-strong)",
                                        background: done ? "var(--accent)" : "transparent",
                                        color: done
                                            ? "var(--accent-foreground, #fff)"
                                            : active
                                                ? "var(--accent)"
                                                : "var(--muted)",
                                    }}
                                >
                                    {done ? <Check size={14} /> : it.n + 1}
                                </span>
                                <span className={active ? "font-semibold" : done ? "" : "app-muted"}>{it.label}</span>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </aside>
    );
}

/* -------------------------------------------------------------------------- */

function Header({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
    return (
        <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)]">
                {icon}
            </div>
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">{text}</p>
        </div>
    );
}

function ErrorLine({ message }: { message: string }) {
    if (!message) return null;
    return (
        <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[var(--err)] px-3 py-2 text-xs text-[var(--err)]"
        >
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>{message}</span>
        </p>
    );
}

function BackToLogin() {
    return (
        <Link
            href={LOGIN_ROUTE}
            className="mx-auto flex w-fit items-center gap-1.5 text-xs app-muted hover:text-[var(--ink)]"
        >
            <ArrowLeft size={14} /> Back to login
        </Link>
    );
}

/** Turn raw auth errors into short, safe messages. */
function friendly(err: unknown, fallback: string) {
    const msg = err instanceof Error ? err.message : "";
    if (/rate limit|too many|security purposes/i.test(msg))
        return "Too many attempts. Please wait a minute and try again.";
    if (/expired|invalid/i.test(msg)) return "That code is invalid or has expired.";
    return fallback;
}