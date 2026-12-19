export type OrderType = "dine_in" | "takeaway" | "delivery";
export type PaymentMethod = "cash" | "card" | "upi" | "other";
export type PanelView = "order" | "bill";
export type SocketStatus = "connecting" | "connected" | "disconnected";

export type POSTable = {
  id: string;
  branch_id: string;
  table_number: string;
  capacity: number;
  status: string;
  section?: string | null;
};

export type POSCategory = {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order?: number;
  is_active?: boolean;
};

export type POSMenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description?: string | null;
  price: number;
  tax_rate?: number | null;
  image_url?: string | null;
  is_available?: boolean;
};

export type POSData = {
  success?: boolean;

  restaurant: {
    id: string;
    name: string;
    currency?: string;
  };

  branch: {
    id: string;
    restaurant_id: string;
    name: string;
    code: string;
    is_active: boolean;

    // Branch address details
    address?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | number | null;
    phone?: string | null;
  };

  tables: POSTable[];

  menu: {
    categories: POSCategory[];
    items: POSMenuItem[];
  };
};

export type CartItem = {
  id: string;
  name: string;
  price: number;
  tax: number;
  quantity: number;
  notes?: string;
};

export type OrderLine = {
  id?: string;
  order_id?: string;
  order_number?: number | string;
  item_name: string;
  quantity: number;
  unit_price: number;
  total?: number;
  notes?: string | null;
};

export type ActiveOrder = {
  id: string;
  branch_id?: string | null;
  order_type?: OrderType | string | null;
  order_number: number | string;
  status: string;
  table_id?: string | null;
  session_id?: string | null;
  subtotal?: number;
  discount?: number;
  tax?: number;
  total?: number;
  payment_status?: "unpaid" | "partial" | "paid" | string | null;
  paid_amount?: number;
  remaining_amount?: number;
  payment_method?: PaymentMethod | string | null;
  notes?: string | null;
  items?: OrderLine[];
  order_items?: OrderLine[];
};

export type TableSession = {
  id: string;
  restaurant_id: string;
  branch_id: string;
  table_id: string;
  status: "open" | "closed" | string;
  customer_name?: string | null;
  customer_phone?: string | null;
};

export type BillTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  delivery_charge: number;
  total: number;
};

export type SessionBill = BillTotals & {
  session: TableSession;
  orders: ActiveOrder[];
  items: OrderLine[];
};

export type OrderBill = BillTotals & {
  orders: ActiveOrder[];
  payment_status?: string | null;
  paid_amount?: number;
  remaining_amount?: number;
  payment_method?: PaymentMethod | string | null;
};
