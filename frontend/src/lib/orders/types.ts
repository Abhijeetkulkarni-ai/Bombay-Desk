import type { LucideIcon } from "lucide-react";

export type OrderStatus =
  | "pending" | "confirmed" | "preparing" | "ready"
  | "served" | "completed" | "cancelled";
export type OrderType = "Dine-in" | "Takeaway" | "Delivery";

export type ApiOrderItem = {
  id: string;
  order_id: string;
  menu_item_id?: string | null;
  item_name: string;
  quantity: number;
  unit_price: number | string;
  tax_rate?: number | string | null;
  tax_amount?: number | string | null;
  discount?: number | string | null;
  total: number | string;
  notes?: string | null;
  created_at?: string | null;
};

export type ApiOrder = {
  id: string;
  order_number: number | string;
  order_type: "dine_in" | "takeaway" | "delivery";
  status: OrderStatus;
  table_id?: string | null;
  session_id?: string | null;
  subtotal: number | string;
  discount: number | string;
  tax: number | string;
  delivery_charge: number | string;
  total: number | string;
  notes?: string | null;
  created_at: string;
  updated_at?: string | null;
  branch_id?: string | null;
  order_items?: ApiOrderItem[] | null;
};

export type PosTable = {
  id: string;
  branch_id?: string | null;
  table_number?: number | string | null;
  number?: number | string | null;
  name?: string | null;
  status?: string | null;
};

export type POSMenuItem = {
  id: string;
  category_id: string;
  name: string;
  description?: string | null;
  price: number;
  tax_rate?: number | null;
  is_available?: boolean;
  is_popular?: boolean;
};

export type POSCategory = {
  id: string;
  name: string;
  description?: string | null;
  sort_order?: number;
};

export type POSData = {
  success?: boolean;
  tables?: PosTable[];
  menu?: { categories: POSCategory[]; items: POSMenuItem[] };
};

export type WaiterCartItem = {
  id: string;
  name: string;
  price: number;
  tax: number;
  quantity: number;
  notes?: string;
};

export type Order = {
  id: string;
  orderNumber: number | string;
  table?: string;
  tableId?: string;
  sessionId?: string;
  customer: string;
  type: OrderType;
  status: OrderStatus;
  amount: number;
  items: number;
  guests?: number;
  time: string;
  elapsed: string;
  server: string;
  createdAt: string;
  orderItems: ApiOrderItem[];
  notes?: string | null;
};

export type StatusStyle = {
  label: string;
  bg: string;
  text: string;
  dot: string;
  icon: LucideIcon;
};
