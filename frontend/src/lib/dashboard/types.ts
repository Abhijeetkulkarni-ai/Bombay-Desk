
export type Shift = "Lunch" | "Dinner" | "All Day";

export type DashboardData = {
  success?: boolean;
  user?: {
    id: string;
    email?: string | null;
    name?: string | null;
  };
  restaurant?: {
    id: string;
    name: string;
    type?: string | null;
    currency?: string | null;
    timezone?: string | null;
  };
  branch?: {
    id: string;
    name: string;
    city?: string | null;
  } | null;
  membership?: {
    id: string;
    role: string;
    isActive: boolean;
  };
  role?: string | null;

  stats?: {
    sales?: number;
    orders?: number;
    averageOrder?: number;
    tableOccupancy?: number;
  };

  financials?: {
    collectedSales?: number;
    paymentCount?: number;
    averageCollectedPayment?: number;
    payments?: {
      method: string;
      amount: number;
      count: number;
    }[];
    channels?: {
      type: string;
      orders: number;
    }[];
    hourlySales?: {
      hour: number;
      amount: number;
      payments: number;
    }[];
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
  id: string;
  number: string;
  generatedAt: string;
  businessDate: string;
  shift: Shift;

  restaurant: string;
  branch: string;
  closedBy: string;
  currency: string;
  timezone: string;

  sales: number;
  paymentCount: number;
  orders: number;
  orderValue: number;
  averageBill: number;

  tender: {
    name: string;
    method: string;
    amount: number;
    count: number;
    percent: number;
  }[];

  channels: {
    type: string;
    name: string;
    orders: number;
    share: number;
  }[];

  tax: {
    cgst: number | null;
    sgst: number | null;
    note: string;
  };

  cashDrawer: {
    openingFloat: number | null;
    expectedCash: number | null;
    countedCash: number | null;
    variance: number | null;
    note: string;
  };
};
