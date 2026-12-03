export type PrintJobType =
  | "KOT"
  | "BILL"
  | "RECEIPT"
  | "TEST";

export interface PrintJob {
  id: string;
  restaurantId: string;
  printerId?: string;
  type: PrintJobType;
  content: string;
  createdAt: string;
}

export interface PrintAgent {
  id: string;
  restaurantId: string;
  name: string;
  platform: string;
  printers: PrinterInfo[];
  connectedAt: string;
}

export interface PrinterInfo {
  name: string;
  status?: string;
  isDefault?: boolean;
}