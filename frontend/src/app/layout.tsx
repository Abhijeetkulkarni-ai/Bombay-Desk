import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BranchProvider } from "./contexts/BranchContext";
import "./globals.css";
import { AuthProvider } from "./contexts/AuthContext";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Bombay Desk | Restaurant POS & Management Platform",
    template: "%s | Bombay Desk",
  },
  description:
    "Bombay Desk is a modern restaurant POS and management platform for billing, tables, orders, kitchen, menu, inventory, staff and reports.",
  applicationName: "Bombay Desk",
  keywords: [
    "restaurant POS",
    "restaurant management",
    "POS software",
    "restaurant billing",
    "restaurant inventory",
    "kitchen management",
    "Bombay Desk",
  ],
  authors: [{ name: "Bombay Desk" }],
  creator: "Bombay Desk",
  publisher: "Bombay Desk",
  metadataBase: new URL("https://bombaydesk.com"),
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f7f8f5] font-sans text-[#17211d]">
        <AuthProvider>
          <BranchProvider>
            {children}
          </BranchProvider>
        </AuthProvider>
      </body>
    </html>
  );
}