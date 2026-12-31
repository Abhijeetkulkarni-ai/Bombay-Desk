
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Delete,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import BombayDeskLogo from "@/components/brand/bombay-desk-logoi";
import {
  bindStaffDeviceSession,
  loginStaff,
  redeemStaffDevicePairing,
} from "@/lib/api/staff";
import { createClient } from "@/lib/supabase/client";

const STAFF_ID_KEY = "bombay-desk-staff-id";
const DEVICE_TOKEN_KEY = "bombay-desk-device-token";

const ROLE_DESTINATIONS: Record<string, string> = {
  manager: "/dashboard",
  cashier: "/pos",
  kitchen: "/kitchen",
  waiter: "/orders",
  inventory: "/inventory",
};

export default function StaffLoginPage() {
  const router = useRouter();

  const [step, setStep] = useState<"staff-id" | "pin" | "pair">("staff-id");
  const [staffId, setStaffId] = useState("");
  const [remember, setRemember] = useState(false);
  const [pin, setPin] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [pendingPin, setPendingPin] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STAFF_ID_KEY);

      if (saved) {
        setStaffId(saved);
        setRemember(true);
      }
    } catch {}
  }, []);

  function continueToPin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const id = staffId.trim();

    if (!id) {
      setMessage("Please enter your Staff ID.");
      return;
    }

    try {
      if (remember) {
        localStorage.setItem(STAFF_ID_KEY, id);
      } else {
        localStorage.removeItem(STAFF_ID_KEY);
      }
    } catch {}

    setStaffId(id);
    setPin("");
    setStep("pin");
  }

  function enterDigit(value: string) {
    if (submitting) return;

    setMessage("");
    setPin((current) =>
      current.length < 6 ? current + value : current
    );
  }

  function goBack() {
    if (submitting) return;

    setStep("staff-id");
    setPin("");
    setMessage("");
  }

  async function unlock() {
    if (pin.length !== 6 || submitting) return;

    setSubmitting(true);
    setMessage("");

    try {
      let deviceToken: string | undefined;

      try {
        deviceToken =
          localStorage.getItem(DEVICE_TOKEN_KEY) ?? undefined;
      } catch {}

      let result;

      try {
        result = await loginStaff({
          staffId: staffId.trim(),
          pin,
          deviceToken,
        });
      } catch (error) {
        const apiError = error as Error & { code?: string };

        if (apiError.code === "DEVICE_PAIRING_REQUIRED") {
          setPendingPin(pin);
          setPairingCode("");
          setStep("pair");
          setMessage(
            "This restaurant requires a paired device. Enter the pairing code provided by your restaurant owner."
          );
          return;
        }

        throw error;
      }

      const supabase = createClient();

      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: result.tokenHash,
        type: "magiclink",
      });

      if (error || !data.session) {
        throw new Error(
          "Your PIN was verified, but your session could not be created. Please try again."
        );
      }

      if (result.pairingRequired) {
        if (!deviceToken) {
          await supabase.auth.signOut();
          throw new Error("A paired device token is required.");
        }

        await bindStaffDeviceSession(
          data.session.access_token,
          deviceToken,
        );
      }

      const destination = ROLE_DESTINATIONS[result.staff.role];

      if (!destination) {
        await supabase.auth.signOut();
        throw new Error(
          "Your staff role does not have a configured workspace."
        );
      }

      router.replace(destination);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again."
      );

      setPin("");
    } finally {
      setSubmitting(false);
    }
  }

  async function pairDevice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setMessage("");

    try {
      if (!/^[A-Za-z0-9_-]{40,50}$/.test(pairingCode.trim())) {
        throw new Error("Please enter a valid pairing code.");
      }

      const result = await redeemStaffDevicePairing(
        pairingCode.trim()
      );

      const deviceToken = result.credentials?.deviceToken;

      if (!deviceToken) {
        throw new Error("The pairing response did not contain a device token.");
      }

      try {
        localStorage.setItem(DEVICE_TOKEN_KEY, deviceToken);
      } catch {
        throw new Error("Unable to save this device's pairing credentials.");
      }

      setPin(pendingPin);
      setPairingCode("");
      setStep("pin");

      // Retry login immediately using the newly registered device.
      setSubmitting(false);

      const loginResult = await loginStaff({
        staffId: staffId.trim(),
        pin: pendingPin,
        deviceToken,
      });

      const supabase = createClient();

      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: loginResult.tokenHash,
        type: "magiclink",
      });

      if (error || !data.session) {
        throw new Error(
          "Device paired, but staff session creation failed. Please unlock again."
        );
      }

      if (loginResult.pairingRequired) {
        await bindStaffDeviceSession(
          data.session.access_token,
          deviceToken,
        );
      }

      const destination = ROLE_DESTINATIONS[loginResult.staff.role];

      if (!destination) {
        await supabase.auth.signOut();
        throw new Error("Your staff role does not have a configured workspace.");
      }

      router.replace(destination);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to pair this device."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg)] px-4 py-10 text-[var(--ink)]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(8,15,11,.76),rgba(8,15,11,.82)),url('/images/staff-login-bg.jpg')",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-black/10" />

      <section className="relative z-10 w-full max-w-[440px]">
        <header className="mb-10 text-center">
          <BombayDeskLogo showSubtitle={false} />
        </header>

        {step === "staff-id" && (
          <div className="rounded-2xl border border-white/15 bg-black/30 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Welcome to your shift
              </h1>
              <p className="mt-3 text-sm leading-6 text-white/65">
                Enter your Staff ID to access your restaurant workspace.
              </p>
            </div>

            <form onSubmit={continueToPin}>
              <label htmlFor="staffId" className="mb-2 block text-sm font-semibold text-white/85">
                Staff ID
              </label>

              <input
                id="staffId"
                type="text"
                autoComplete="username"
                autoFocus
                required
                value={staffId}
                onChange={(event) => setStaffId(event.target.value)}
                placeholder="Enter your Staff ID"
                className="h-14 w-full rounded-xl border border-white/25 bg-white/10 px-4 text-base text-white outline-none placeholder:text-white/40 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              />

              <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-white/75">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Remember my Staff ID
              </label>

              {message && (
                <p role="alert" className="mt-4 text-sm text-red-300">{message}</p>
              )}

              <button type="submit" className="mt-7 flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:opacity-90">
                Continue
              </button>
            </form>
          </div>
        )}

        {step === "pin" && (
          <div className="text-center">
            <div className="mb-7">
              <div className="mx-auto mb-4 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-[var(--accent)] bg-white/10 text-2xl font-bold text-white backdrop-blur-md">
                {staffId.slice(0, 1).toUpperCase()}
              </div>

              <p className="font-semibold text-white">{staffId}</p>

              <button type="button" onClick={goBack} disabled={submitting} className="mt-2 inline-flex items-center gap-1 text-xs text-white/60 hover:text-white disabled:opacity-40">
                <ArrowLeft size={13} />
                Change Staff ID
              </button>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white">Enter your PIN</h1>
            <p className="mt-2 text-sm text-white/60">Enter your six-digit PIN to continue.</p>

            <div className="my-8 flex justify-center gap-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={index}
                  className={`h-3.5 w-3.5 rounded-full border transition ${
                    pin.length > index
                      ? "border-[var(--accent)] bg-[var(--accent)]"
                      : "border-white/60 bg-white/10"
                  }`}
                />
              ))}
            </div>

            <div className="mx-auto grid max-w-[410px] grid-cols-3 gap-3 sm:gap-4">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "DEL"].map((key) => (
                <button
                  key={key}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    if (key === "C") {
                      setPin("");
                      setMessage("");
                    } else if (key === "DEL") {
                      setPin((value) => value.slice(0, -1));
                      setMessage("");
                    } else {
                      enterDigit(key);
                    }
                  }}
                  className="flex h-[68px] items-center justify-center rounded-full border border-white/25 bg-white/[0.09] text-2xl font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-[76px]"
                >
                  {key === "DEL" ? <Delete size={23} /> : key}
                </button>
              ))}
            </div>

            {message && (
              <p role="alert" className="mt-5 text-sm text-red-300">{message}</p>
            )}

            <button
              type="button"
              onClick={unlock}
              disabled={pin.length !== 6 || submitting}
              className="mt-8 flex min-h-[52px] w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Unlocking..." : "Unlock"}
            </button>

            <Link href="/staff/reset-pin" className="mt-5 inline-block text-sm font-medium text-white/70 underline underline-offset-4 transition hover:text-white">
              Forgot your PIN?
            </Link>
          </div>
        )}

        {step === "pair" && (
          <div className="rounded-2xl border border-white/15 bg-black/30 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--accent)] bg-white/10 text-white">
                <Smartphone size={27} />
              </div>

              <h1 className="text-2xl font-bold text-white">Pair this device</h1>
              <p className="mt-3 text-sm leading-6 text-white/65">
                Enter the one-time pairing code generated by your restaurant owner.
              </p>
            </div>

            <form onSubmit={pairDevice}>
              <label htmlFor="pairingCode" className="mb-2 block text-sm font-semibold text-white/85">
                Device pairing code
              </label>

              <input
                id="pairingCode"
                type="text"
                autoFocus
                required
                value={pairingCode}
                onChange={(event) => setPairingCode(event.target.value.trim())}
                placeholder="Paste pairing code"
                autoComplete="off"
                className="h-14 w-full rounded-xl border border-white/25 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              />

              {message && (
                <p role="alert" className="mt-4 text-sm text-red-300">{message}</p>
              )}

              <button
                type="submit"
                disabled={submitting || pairingCode.trim().length < 40}
                className="mt-7 flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:opacity-90 disabled:opacity-40"
              >
                {submitting ? "Pairing device..." : "Pair and continue"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setStep("pin");
                setPairingCode("");
                setMessage("");
              }}
              disabled={submitting}
              className="mt-5 w-full text-center text-sm text-white/60 hover:text-white"
            >
              Back to PIN
            </button>
          </div>
        )}

        <footer className="mt-12 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-white/65">
            <ShieldCheck size={15} />
            Secure restaurant staff access
          </div>

          <p className="mt-4 text-xs text-white/40">Powered by Bombay Desk</p>

          <Link href="/login" className="mt-4 inline-block text-xs text-white/60 underline underline-offset-4 hover:text-white">
            Restaurant owner login
          </Link>
        </footer>
      </section>
    </main>
  );
}
