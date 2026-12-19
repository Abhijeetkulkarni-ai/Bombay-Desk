
"use client";

import { useEffect } from "react";

export default function ThemeInitializer() {
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("bombay-desk-theme");
      const theme = savedTheme === "light" ? "light" : "dark";

      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    } catch {
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    }
  }, []);

  return null;
}
