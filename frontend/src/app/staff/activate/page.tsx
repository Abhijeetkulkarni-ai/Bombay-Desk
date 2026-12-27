
"use client";

import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, Moon, Sun, Users } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
import { activateCashierPin } from "@/lib/api/staff";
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
        } catch { }

        const current = saved ?? document.documentElement.dataset.theme;
        apply(current === "light" ? "light" : "dark");
    }, []);

    function toggle() {
        const next = theme === "dark" ? "light" : "dark";
        apply(next);

        try {
            localStorage.setItem("theme", next);
        } catch { }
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

function PinBoxes({
    id,
    value,
    show,
    tone,
    onChange,
}: {
    id: string;
    value: string;
    show: boolean;
    tone?: "ok" | "err";
    onChange: (value: string) => void;
}) {
    return (
        <div className="pin-boxes" data-tone={tone}>
            <input
                id={id}
                type={show ? "text" : "password"}
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={value}
                onChange={(event) => onChange(onlyPin(event.target.value))}
                onSelect={(event) => {
                    const input = event.currentTarget;
                    input.setSelectionRange(
                        input.value.length,
                        input.value.length,
                    );
                }}
            />

            {Array.from({ length: 6 }, (_, index) => (
                <span
                    key={index}
                    aria-hidden="true"
                    data-active={index === Math.min(value.length, 5)}
                >
                    {value[index] && (
                        <b>{show ? value[index] : "•"}</b>
                    )}
                </span>
            ))}
        </div>
    );
}

const isRepeated = (pin: string) => /^(\d)\1{5}$/.test(pin);

const isSequence = (pin: string) =>
    "0123456789".includes(pin) ||
    "9876543210".includes(pin);

const LOGIN_PATH = "/staff/login";

function CashierActivateForm() {
    const router = useRouter();
    const codeFromLink = useSearchParams().get("code") ?? "";
    const [submitting, setSubmitting] = useState(false);
    const [activationCode, setActivationCode] = useState(codeFromLink);
    const [pin, setPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [showPin, setShowPin] = useState(false);
    const [step, setStep] = useState<"code" | "pin">("code");
    const [message, setMessage] = useState("");
    const [messageTone, setMessageTone] = useState<"err" | "warn" | "ok">("warn");

    useEffect(() => {
        setActivationCode(codeFromLink);
    }, [codeFromLink]);

    useEffect(() => {
        setMessage("");
    }, [pin, confirmPin, activationCode]);

    const complete = pin.length === 6;
    const repeated = complete && isRepeated(pin);
    const sequential = complete && isSequence(pin);
    const mismatch =
        confirmPin.length === 6 && pin !== confirmPin;

    const rules = [
        {
            label: "Exactly 6 digits",
            ok: complete,
        },
        {
            label: "Avoid repeated digits, like 111111",
            ok: complete && !repeated,
        },
        {
            label: "Avoid sequences, like 123456",
            ok: complete && !sequential,
        },
        {
            label: "Both PIN entries match",
            ok: complete && confirmPin.length === 6 && pin === confirmPin,
        },
    ];

    const valid =
        complete &&
        !repeated &&
        !sequential &&
        confirmPin.length === 6 &&
        pin === confirmPin;

    const weak = repeated || sequential;

    function handleContinue(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage("");

        if (!/^[A-Za-z0-9_-]{43}$/.test(activationCode.trim())) {
            setMessage("Enter the complete staff activation code from your invitation.");
            setMessageTone("err");
            return;
        }

        setActivationCode(activationCode.trim());
        setStep("pin");
    }

    async function handleFinish(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage("");

        if (!valid || submitting) {
            setMessage("Please complete all PIN requirements before continuing.");
            setMessageTone("err");
            return;
        }

        try {
            setSubmitting(true);

            await activateCashierPin({
                activationCode: activationCode.trim(),
                pin,
            });

            setMessage("Your staff PIN is active. You can now sign in.");
            setMessageTone("ok");

            router.replace(LOGIN_PATH);
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "PIN activation failed. Please try again.",
            );
            setMessageTone("err");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                    <Users size={21} />
                </div>

                <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
                        JOIN YOUR RESTAURANT TEAM
                    </p>
                    <p className="text-sm text-left font-medium  text-[var(--ink)]">
                        Staff account setup
                    </p>
                </div>
            </div>

            <div className="mb-6 flex items-center gap-2">
                <span
                    className={`h-1.5 flex-1 rounded-full ${step === "code" ? "bg-[var(--accent)]" : "bg-[var(--ok)]"
                        }`}
                />
                <span
                    className={`h-1.5 flex-1 rounded-full ${step === "pin" ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                        }`}
                />
            </div>

            <h1 className="auth-title">
                {step === "code"
                    ? "Welcome to the team."
                    : "Create your staff PIN."}
            </h1>

            <p className="auth-subtitle">
                {step === "code"
                    ? "Use the invitation code from your restaurant manager to set up your staff access."
                    : "Set a secure six-digit PIN. You'll use it to access your assigned staff workspace."}
            </p>

            {step === "code" ? (
                <form onSubmit={handleContinue} className="app-card auth-card">
                    <div className="app-field">
                        <label className="app-label" htmlFor="staffActivationCode">
                            Staff invitation code
                        </label>

                        <input
                            id="staffActivationCode"
                            className="app-control"
                            value={activationCode}
                            onChange={(event) =>
                                setActivationCode(event.target.value)
                            }
                            placeholder="Paste your invitation code"
                            autoComplete="off"
                            spellCheck={false}
                            required
                        />
                    </div>

                    {message && (
                        <p
                            role="alert"
                            className="auth-alert"
                            data-tone={messageTone}
                        >
                            <span aria-hidden="true">!</span>
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="app-button app-button-primary app-button-lg !font-medium !tracking-wide !rounded-xl !shadow-[0_4px_12px_rgba(0,0,0,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:!shadow-[0_7px_18px_rgba(0,0,0,0.18)] active:translate-y-0"
                    >
                        Continue
                    </button>
                </form>
            ) : (
                <form onSubmit={handleFinish} className="app-card auth-card">
                    <div className="app-field">
                        <label className="app-label" htmlFor="staffPin">
                            Create six-digit PIN
                        </label>

                        <PinBoxes
                            id="staffPin"
                            value={pin}
                            show={showPin}
                            tone={weak ? "err" : complete ? "ok" : undefined}
                            onChange={setPin}
                        />
                    </div>

                    <div className="app-field">
                        <label className="app-label" htmlFor="confirmStaffPin">
                            Confirm your PIN
                        </label>

                        <PinBoxes
                            id="confirmStaffPin"
                            value={confirmPin}
                            show={showPin}
                            tone={mismatch ? "err" : valid ? "ok" : undefined}
                            onChange={setConfirmPin}
                        />
                    </div>

                    <button
                        type="button"
                        className="auth-link"
                        onClick={() => setShowPin((value) => !value)}
                    >
                        {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                        {showPin ? "Hide PIN" : "Show PIN"}
                    </button>

                    {pin.length > 0 && (
                        <ul className="auth-rules">
                            {rules.map((rule) => {
                                const bad =
                                    rule.label === "Both PIN entries match"
                                        ? mismatch
                                        : complete && !rule.ok;

                                return (
                                    <li
                                        key={rule.label}
                                        data-ok={rule.ok}
                                        data-bad={bad}
                                    >
                                        <span
                                            className="auth-box"
                                            aria-hidden="true"
                                        >
                                            {rule.ok ? "✓" : bad ? "✕" : ""}
                                        </span>
                                        {rule.label}
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {message && (
                        <p
                            role="status"
                            className="auth-alert"
                            data-tone={messageTone}
                        >
                            <span aria-hidden="true">
                                {messageTone === "ok" ? "✓" : "!"}
                            </span>
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={!valid || submitting}
                        className="app-button app-button-primary app-button-lg !font-medium !tracking-wide !rounded-xl !shadow-[0_4px_12px_rgba(0,0,0,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:!shadow-[0_7px_18px_rgba(0,0,0,0.18)] active:translate-y-0"
                    >
                        Complete staff setup
                    </button>

                    <button
                        type="button"
                        className="app-button app-button-sm"
                        onClick={() => {
                            setStep("code");
                            setMessage("");
                        }}
                    >
                        Change invitation code
                    </button>
                </form>
            )}

            <p className="auth-note">
                Already activated your account?{" "}
                <button
                    type="button"
                    className="inline-flex justify-start text-left px-0 py-2 text-sm font-medium tracking-wide text-[var(--accent)] transition-all duration-200 hover:-translate-y-0.5 hover:font-bold hover:text-lg hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] active:translate-y-0"
                    onClick={() => router.push(LOGIN_PATH)}
                >
                    Staff login
                </button>
            </p>

            <p className="auth-note">
                Need a new invitation code? Ask your restaurant manager.
            </p>
        </>
    );
}

export default function CashierActivatePage() {
    return (
        <main className="auth-page">
            <aside className="auth-aside">
                <div className="auth-photo" />

                <BombayDeskLogo
                    showSubtitle={false} />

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
                            <p className="auth-subtitle">
                                Preparing staff activation...
                            </p>
                        }
                    >
                        <CashierActivateForm />
                    </Suspense>
                </div>
            </section>
        </main>
    );
}
