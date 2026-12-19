
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import POSSocketProvider from "@/components/providers/POSSocketProvider";
import { createClient } from "@/lib/supabase/client";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";

export default function WorkspaceShell({
  children,
}: {
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [userName, setUserName] = useState("Admin");
  const [userEmail, setUserEmail] = useState<string | undefined>();
  const [role, setRole] = useState("Administrator");
  const [searchQuery, setSearchQuery] = useState("");

  const pathname = usePathname();
  const isSettings = pathname.startsWith("/settings");

  useEffect(() => {
    const loadUser = async () => {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const metadata = session.user.user_metadata;

      const name =
        metadata?.first_name ||
        metadata?.firstName ||
        metadata?.name ||
        session.user.email?.split("@")[0] ||
        "Admin";

      setUserName(name);
      setUserEmail(session.user.email ?? undefined);

      if (metadata?.role) {
        setRole(metadata.role);
      }
    };

    void loadUser();
  }, []);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return [];

    const items = [
      { title: "POS", description: "Create a new order", href: "/pos" },
      { title: "Tables", description: "Manage restaurant tables", href: "/tables" },
      { title: "Orders", description: "View restaurant orders", href: "/orders" },
      { title: "Kitchen", description: "Manage kitchen orders and KOT", href: "/kitchen" },
      { title: "Menu", description: "Manage menu items and categories", href: "/menu" },
      { title: "Inventory", description: "Manage restaurant stock", href: "/inventory" },
      { title: "Customers", description: "Manage restaurant customers", href: "/customers" },
      { title: "Reports", description: "View sales and business reports", href: "/reports" },
      { title: "Settings", description: "Restaurant and account settings", href: "/settings" },
    ];

    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query),
    );
  }, [searchQuery]);

  const sidebarOffset = sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[270px]";

  return (
    <div className="app-workspace min-h-dvh w-full min-w-0 overflow-x-clip">
      {!isSettings && (
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={sidebarCollapsed}
          onCollapsedChange={setSidebarCollapsed}
        />
      )}

      <div
        className={`min-h-dvh min-w-0 w-full transition-[padding] duration-200 ease-in-out ${
          isSettings ? "" : sidebarOffset
        }`}
      >
        <main className="app-main min-h-dvh min-w-0 w-full">
          <POSSocketProvider>
            <div className="w-full min-w-0">
              {children}
            </div>
          </POSSocketProvider>
        </main>
      </div>
    </div>
  );
}
