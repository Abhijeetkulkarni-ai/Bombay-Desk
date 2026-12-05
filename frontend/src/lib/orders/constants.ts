import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock3,
  PackageCheck,
  Utensils,
  XCircle,
} from "lucide-react";
import type { OrderStatus, StatusStyle } from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

export const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const statusConfig: Record<OrderStatus, StatusStyle> = {
  pending: {
    label: "Pending",
    bg: "bg-[#fff8e9]",
    text: "text-[#9a690d]",
    dot: "bg-[#d69b22]",
    icon: Clock3,
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-[#edf6ff]",
    text: "text-[#3476aa]",
    dot: "bg-[#4a91ca]",
    icon: Bell,
  },
  preparing: {
    label: "Preparing",
    bg: "bg-[#fff6e8]",
    text: "text-[#9a690d]",
    dot: "bg-[#d69b22]",
    icon: ChefHat,
  },
  ready: {
    label: "Ready",
    bg: "bg-[#eef8f2]",
    text: "text-[#28764e]",
    dot: "bg-[#2b9b65]",
    icon: PackageCheck,
  },
  served: {
    label: "Served",
    bg: "bg-[#f1effa]",
    text: "text-[#695a9a]",
    dot: "bg-[#8171b4]",
    icon: Utensils,
  },
  completed: {
    label: "Completed",
    bg: "bg-[#edf7f1]",
    text: "text-[#26734c]",
    dot: "bg-[#309a65]",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-[#fff0ed]",
    text: "text-[#b85d48]",
    dot: "bg-[#d66e56]",
    icon: XCircle,
  },
};
