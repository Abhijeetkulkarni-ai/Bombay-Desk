export type KitchenStatus = "new" | "preparing" | "ready" | "served";
export type KitchenPriority = "Normal" | "High" | "Urgent";

export type KitchenItem = {
  id: number;
  name: string;
  quantity: number;
  note?: string;
  done: boolean;
};

export type KitchenOrder = {
  id: string;
  backendId: string;
  table: string;
  type: "Dine-in" | "Takeaway" | "Delivery";
  customer: string;
  status: KitchenStatus;
  priority: KitchenPriority;
  startedAt?: number;
  createdAt: string;
  elapsed: number;
  server?: string;
  guests?: number;
  items: KitchenItem[];
};

export type ApiOrder = {
  id: string;
  order_number: string | number;
  table_id?: string | null;
  order_type: "dine_in" | "takeaway" | "delivery";
  status: "pending" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "cancelled";
  customer_id?: string | null;
  customer_name?: string | null;
  notes?: string | null;
  created_at: string;
  confirmed_at?: string | null;
  preparing_at?: string | null;
  ready_at?: string | null;
  served_at?: string | null;
  order_items?: Array<{
    id: string;
    item_name: string;
    quantity: number;
    notes?: string | null;
  }>;
};

export type KOTPrintSettings = {
  branch_id: string;
  auto_print_kot: boolean;
  manual_print_kot: boolean;
  kot_copies: number;
  print_preview: boolean;
};

export type KOTPayload = {
  order_id: string;
  order_number: string | number;
  restaurant_name?: string | null;
  branch_id?: string | null;
  table_id?: string | null;
  order_type?: string | null;
  customer_id?: string | null;
  created_at: string;
  notes?: string | null;
  items: Array<{ id: string; name: string; quantity: number; note?: string | null }>;
};
