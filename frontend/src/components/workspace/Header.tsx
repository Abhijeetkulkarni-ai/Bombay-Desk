"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  RefreshCw,
  Search,
} from "lucide-react";

type SearchResult = {
  title: string;
  description: string;
  href: string;
};

type DashboardTopbarProps = {
  userName: string;
  userEmail?: string;
  role?: string;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  searchResults: SearchResult[];
  onRefresh?: () => void;
  refreshing?: boolean;
};

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function ArrowIcon() {
  return <ArrowUpRight size={15} strokeWidth={1.8} />;
}

export default function DashboardTopbar({
  userName,
  userEmail,
  role,
  searchQuery,
  setSearchQuery,
  searchResults,
  onRefresh,
  refreshing,
}: DashboardTopbarProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();

        const input = document.getElementById(
          "dashboard-global-search",
        ) as HTMLInputElement | null;

        input?.focus();
      }

      if (event.key === "Escape") {
        setSearchQuery("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [setSearchQuery]);

  return (
    <header className="sticky top-0 z-40 flex h-[64px] w-full items-center justify-between gap-3 border-b border-[#e3e8e4] bg-white/95 px-4 backdrop-blur-xl sm:h-[72px] sm:gap-4 sm:px-7 lg:px-10 xl:px-12">
      {/* GLOBAL SEARCH */}
      <div className="relative min-w-0 flex-1">
        <div className="relative w-full max-w-[520px]">
          <Search
            size={16}
            strokeWidth={1.8}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9aa69f]"
          />

          <input
            id="dashboard-global-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search orders, tables, menu..."
            autoComplete="off"
            className="h-10 w-full rounded-xl border border-[#e4e9e5] bg-[#fafcfb] pl-10 pr-20 text-xs text-[#263a31] outline-none transition placeholder:text-[#a0aaa5] focus:border-[#aacdb8] focus:bg-white focus:ring-2 focus:ring-[#e7f0e9]"
          />

          <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-[#e5eae6] bg-white px-1.5 py-1 text-[9px] font-medium text-[#89958f] sm:flex">
            <span>⌘</span>
            <span>K</span>
          </span>
        </div>

        {/* SEARCH RESULTS */}
        {searchQuery.trim() && (
          <div className="absolute left-0 top-[48px] z-50 w-[calc(100vw-32px)] max-w-[520px] overflow-hidden rounded-2xl border border-[#e1e7e2] bg-white p-2 shadow-[0_18px_50px_rgba(30,58,45,0.14)]">
            {searchResults.length > 0 ? (
              <>
                <div className="px-3 pb-2 pt-1.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8a9690]">
                    Search results
                  </p>
                </div>

                <div className="max-h-[min(420px,60vh)] overflow-y-auto">
                  {searchResults.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSearchQuery("")}
                      className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-[#f5f8f5]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3df] text-[#315f43] transition group-hover:bg-[#e2eed9]">
                        <ArrowIcon />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#263a31]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[#89958f]">
                          {item.description}
                        </p>
                      </div>

                      <ArrowUpRight
                        size={13}
                        className="shrink-0 text-[#a1aaa5] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3df] text-[#315f43]">
                  <Search size={17} />
                </div>
                <p className="mt-3 text-xs font-bold text-[#263a31]">
                  No results found
                </p>
                <p className="mt-1 text-[10px] text-[#89958f]">
                  Try orders, tables, menu, kitchen or POS.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT ACTIONS */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[#e1e7e2] bg-white text-[#5c6b63] transition hover:bg-[#f6f9f6] disabled:cursor-not-allowed disabled:opacity-50 sm:flex"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        )}

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#e1e7e2] bg-white text-[#53645b] transition hover:bg-[#f6f9f6]"
        >
          <Bell size={16} />
          <span className="absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#7ca34c]" />
        </button>

        <div className="hidden h-8 w-px bg-[#e8ece9] sm:block" />

        {/* USER */}
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e5f0e8] text-xs font-bold uppercase text-[#236344]">
            {getInitials(userName)}
          </div>

          <div className="hidden min-w-0 lg:block">
            <p className="max-w-[150px] truncate text-xs font-bold text-[#263a31]">
              {userName}
            </p>
            <p className="max-w-[150px] truncate text-[9px] text-[#89958f]">
              {role || userEmail || "Administrator"}
            </p>
          </div>

          <ChevronDown
            size={14}
            className="hidden text-[#87938d] sm:block"
          />
        </div>
      </div>
    </header>
  );
}
