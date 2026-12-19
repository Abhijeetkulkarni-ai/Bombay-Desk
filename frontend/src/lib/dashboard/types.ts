export type Shift = "Lunch" | "Dinner" | "All Day";

/** Shape returned by GET {API_URL}/dashboard?branch_id=… (LIVE) */
export type DashboardData = {
  success?: boolean;
  user?: { id: string; email?: string | null; name?: string | null };
  restaurant?: { id: string; name: string; type?: string | null };
  branch?: { id: string; name: string; city?: string | null } | null;
  role?: string | null;
  stats?: {
    sales?: number;
    orders?: number;
    averageOrder?: number;
    tableOccupancy?: number;
  };
  tables?: {
    total?: number;
    available?: number;
    occupied?: number;
    reserved?: number;
    cleaning?: number;
  };
};

export type ExceptionItem = {
  id: string;
  title: string;
  detail: string;
  state: "late" | "aging" | "offline";
  age: string;
  action: string;
};

export type Dish = {
  id: string;
  name: string;
  type: "veg" | "nonveg";
  units: number;
};

export type ShiftMetrics = {
  sales: number;
  orders: number;
  average: number;
  hourly: number[];
};

export type TenderLine = {
  name: string;
  amount: number;
  percent: number;
  detail: string;
  color: string;
};

export type ChannelLine = {
  name: string;
  orders: number;
  sla: string;
  share: number;
};

export type ZReport = {
  number: string;
  generatedAt: string; // ISO
  businessDate: string; // ISO date (yyyy-mm-dd)
  shift: Shift;
  restaurant: string;
  branch: string;
  counter: string;
  closedBy: string;
  sales: number;
  orders: number;
  averageBill: number;
  tender: TenderLine[];
  cgst: number;
  sgst: number;
  channels: ChannelLine[];
  drawerFloat: number;
  expectedDrawer: number;
  countedCash: number | null;
  variance: number | null;
  openExceptions: number;
  eightySixed: string[];
};
