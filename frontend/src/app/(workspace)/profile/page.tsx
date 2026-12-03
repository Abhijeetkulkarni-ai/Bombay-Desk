"use client";

import {
  Bell,
  Camera,
  Check,
  ChevronRight,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState } from "react";

export default function ProfilePage() {
  const [firstName, setFirstName] = useState("John");
  const [lastName, setLastName] = useState("Doe");
  const [email, setEmail] = useState("john@thegreentable.in");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [jobTitle, setJobTitle] = useState("Restaurant Owner");

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);

    window.setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="p-5 sm:p-8">
        {/* Header */}
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6d786f]">
            <UserRound size={14} />
            Account
            <ChevronRight size={13} />
            Profile
          </div>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                My Profile
              </h1>

              <p className="mt-2 text-sm leading-6 text-[#758178]">
                Manage your personal information and account preferences.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#17231d] px-5 text-sm font-semibold text-white transition hover:bg-[#246b45]"
            >
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saved ? "Saved" : "Save Changes"}
            </button>
          </div>
        </div>

        {saved && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#cfe1d4] bg-[#edf7ef] px-4 py-3 text-sm font-medium text-[#246b45]">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#246b45] text-white">
              <Check size={15} />
            </div>

            Your profile has been updated successfully.
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Main */}
          <div className="space-y-6">
            {/* Personal information */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <div className="border-b border-[#e8ece8] px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
                    <UserRound size={18} />
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      Personal information
                    </h2>

                    <p className="mt-0.5 text-xs text-[#7d897f]">
                      Your personal account details.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-7">
                {/* Avatar */}
                <div className="mb-7 flex items-center gap-5">
                  <div className="relative">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#063b2c] text-xl font-bold text-[#dff18e]">
                      JD
                    </div>

                    <button
                      type="button"
                      className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-lg border-2 border-white bg-[#246b45] text-white shadow-sm"
                      aria-label="Change profile photo"
                    >
                      <Camera size={14} />
                    </button>
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Profile photo
                    </p>

                    <p className="mt-1 text-xs text-[#89938b]">
                      JPG, PNG or WEBP. Maximum 5MB.
                    </p>

                    <button
                      type="button"
                      className="mt-2 text-xs font-semibold text-[#246b45]"
                    >
                      Change photo
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <Field
                    label="First Name"
                    value={firstName}
                    onChange={setFirstName}
                  />

                  <Field
                    label="Last Name"
                    value={lastName}
                    onChange={setLastName}
                  />

                  <Field
                    label="Email Address"
                    value={email}
                    onChange={setEmail}
                    icon={<Mail size={15} />}
                  />

                  <Field
                    label="Phone Number"
                    value={phone}
                    onChange={setPhone}
                    icon={<Phone size={15} />}
                  />

                  <Field
                    label="Job Title"
                    value={jobTitle}
                    onChange={setJobTitle}
                  />

                  <Field
                    label="Location"
                    value="Pune, Maharashtra"
                    onChange={() => {}}
                    icon={<MapPin size={15} />}
                  />
                </div>
              </div>
            </section>

            {/* Notifications */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <div className="border-b border-[#e8ece8] px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
                    <Bell size={18} />
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      Notifications
                    </h2>

                    <p className="mt-0.5 text-xs text-[#7d897f]">
                      Choose what you want to hear about.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 p-5 sm:p-7">
                <ToggleRow
                  title="Email notifications"
                  description="Receive important account and restaurant updates."
                  checked={emailNotifications}
                  onChange={setEmailNotifications}
                />

                <ToggleRow
                  title="Order alerts"
                  description="Receive alerts when important order events occur."
                  checked={orderAlerts}
                  onChange={setOrderAlerts}
                />
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Account summary */}
            <section className="overflow-hidden rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <div className="bg-[#063b2c] p-6 text-white">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#dff18e] text-lg font-bold text-[#063b2c]">
                  JD
                </div>

                <h2 className="mt-4 text-xl font-semibold">
                  {firstName} {lastName}
                </h2>

                <p className="mt-1 text-sm text-white/50">
                  {jobTitle}
                </p>
              </div>

              <div className="space-y-4 p-5">
                <InfoRow
                  icon={<Mail size={15} />}
                  label="Email"
                  value={email}
                />

                <InfoRow
                  icon={<Phone size={15} />}
                  label="Phone"
                  value={phone}
                />

                <InfoRow
                  icon={<MapPin size={15} />}
                  label="Location"
                  value="Pune, Maharashtra"
                />
              </div>
            </section>

            {/* Security */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white p-5 shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
                  <ShieldCheck size={17} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold">
                    Account security
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-[#89938b]">
                    Keep your account protected with strong authentication.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-[#e1e7e1] px-3 py-3 text-left transition hover:bg-[#f7f9f7]"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    <KeyRound size={15} />
                    Change Password
                  </span>

                  <ChevronRight size={15} className="text-[#89938b]" />
                </button>

                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-[#e1e7e1] px-3 py-3 text-left transition hover:bg-[#f7f9f7]"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    <Lock size={15} />
                    Two-factor Authentication
                  </span>

                  <ChevronRight size={15} className="text-[#89938b]" />
                </button>
              </div>
            </section>

            {/* Workspace */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white p-5 shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8b968e]">
                Current workspace
              </p>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8fb55a] text-[#063b2c]">
                  <UserRound size={17} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    The Green Table
                  </p>

                  <p className="mt-0.5 text-xs text-[#89938b]">
                    Main Branch
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="mt-4 w-full rounded-xl border border-[#dfe5df] py-2.5 text-xs font-semibold text-[#246b45] hover:bg-[#f5f8f5]"
              >
                Switch Workspace
              </button>
            </section>
          </div>
        </div>

        {/* Mobile / bottom save */}
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-[#e0e6df] bg-white px-5 py-4">
          <div>
            <p className="text-sm font-semibold">
              Profile changes
            </p>

            <p className="mt-0.5 text-xs text-[#89938b]">
              Save your changes before leaving.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#246b45] px-4 text-sm font-semibold text-white hover:bg-[#1d5939]"
          >
            <Save size={15} />
            Save
          </button>
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#27332c]">
        {label}
      </span>

      <div className="relative">
        {icon && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89958d]">
            {icon}
          </span>
        )}

        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-11 w-full rounded-xl border border-[#dfe6df] bg-white text-sm text-[#17231d] outline-none transition focus:border-[#246b45] focus:ring-4 focus:ring-[#246b45]/10 ${
            icon ? "pl-10 pr-3.5" : "px-3.5"
          }`}
        />
      </div>
    </label>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-4">
      <div>
        <p className="text-sm font-semibold text-[#27332c]">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-[#7d897f]">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-[#246b45]" : "bg-[#d8dfd9]"
        }`}
        aria-pressed={checked}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-[#246b45]">{icon}</div>

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#9aa39b]">
          {label}
        </p>

        <p className="mt-1 truncate text-xs font-medium text-[#37433b]">
          {value}
        </p>
      </div>
    </div>
  );
}