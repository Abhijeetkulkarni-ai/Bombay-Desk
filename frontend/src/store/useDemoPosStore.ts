
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DemoView = "waiter" | "counter" | "kitchen";
export type TableStatus = "empty" | "occupied" | "bill_requested";
export type ItemStatus = "pending" | "ready" | "served";

export type MenuItem = {
  id: string;
  name: string;
  code: string;
  category: string;
  price: number;
  veg: boolean;
  bestseller: boolean;
};

export type CartItem = {
  id: string;
  menuId: string;
  name: string;
  price: number;
  qty: number;
  veg: boolean;
  modifiers: string[];
  notes: string;
};

export type SentItem = CartItem & {
  tableId: string;
  status: ItemStatus;
  kotRound: number;
  sentAt: number;
};

export type DemoTable = {
  id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  startedAt: number | null;
  discountPercent: number;
};

type DemoStore = {
  view: DemoView;
  activeTableId: string;
  tables: DemoTable[];
  menu: MenuItem[];
  cart: Record<string, CartItem[]>;
  sentItems: SentItem[];
  sales: number;
  invoices: number;
  addItem: (item: MenuItem) => void;
  updateQty: (tableId: string, itemId: string, qty: number) => void;
  toggleModifier: (tableId: string, itemId: string, modifier: string) => void;
  sendKOT: () => void;
  markReady: (itemId: string) => void;
  markServed: (itemId: string) => void;
  requestBill: (tableId: string) => void;
  setDiscount: (tableId: string, percent: number) => void;
  voidItem: (itemId: string) => void;
  settle: (tableId: string) => void;
  setView: (view: DemoView) => void;
  setActiveTable: (tableId: string) => void;
  resetDemo: () => void;
};

const seedMenu: MenuItem[] = [
  { id: "bc", name: "Butter Chicken", code: "bc", category: "Bestsellers", price: 420, veg: false, bestseller: true },
  { id: "pt", name: "Paneer Tikka", code: "pt", category: "Bestsellers", price: 310, veg: true, bestseller: true },
  { id: "dm", name: "Dal Makhani", code: "dm", category: "Bestsellers", price: 290, veg: true, bestseller: true },
  { id: "gn", name: "Garlic Naan", code: "gn", category: "Bestsellers", price: 75, veg: true, bestseller: true },
  { id: "mc", name: "Masala Chai", code: "mc", category: "Beverages", price: 60, veg: true, bestseller: true },
  { id: "vb", name: "Veg Biryani", code: "vb", category: "Bestsellers", price: 280, veg: true, bestseller: true },
  { id: "cb", name: "Chicken Biryani", code: "cb", category: "Bestsellers", price: 340, veg: false, bestseller: true },
  { id: "cc", name: "Cold Coffee", code: "cc", category: "Beverages", price: 150, veg: true, bestseller: false },
  { id: "cmt", name: "Chicken Malai Tikka", code: "cmt", category: "Starters", price: 360, veg: false, bestseller: false },
  { id: "samosa", name: "Punjabi Samosa", code: "ps", category: "Starters", price: 90, veg: true, bestseller: false },
  { id: "ptm", name: "Paneer Tikka Masala", code: "ptm", category: "Mains", price: 340, veg: true, bestseller: false },
  { id: "roti", name: "Tandoori Roti", code: "tr", category: "Breads", price: 40, veg: true, bestseller: false },
  { id: "lassi", name: "Sweet Lassi", code: "sl", category: "Beverages", price: 110, veg: true, bestseller: false },
  { id: "ccs", name: "Gulab Jamun", code: "gj", category: "Desserts", price: 110, veg: true, bestseller: false },
  { id: "brownie", name: "Chocolate Brownie", code: "br", category: "Desserts", price: 160, veg: true, bestseller: false },
];

const initialTime = Date.now();

const seedTables: DemoTable[] = Array.from({ length: 8 }, (_, index) => {
  const number = index + 1;
  return {
    id: `table-${number}`,
    number,
    capacity: number === 1 || number === 5 ? 2 : number === 8 ? 6 : 4,
    status: number === 2 ? "occupied" : number === 4 ? "bill_requested" : "empty",
    startedAt: number === 2 || number === 4 ? initialTime - (number === 2 ? 18 : 24) * 60000 : null,
    discountPercent: 0,
  };
});

const seedSentItems: SentItem[] = [
  {
    id: "seed-1", menuId: "bc", name: "Butter Chicken", price: 420,
    qty: 2, veg: false, modifiers: ["Less Spicy"], notes: "",
    tableId: "table-2", status: "pending", kotRound: 1, sentAt: initialTime - 12 * 60000,
  },
  {
    id: "seed-2", menuId: "gn", name: "Garlic Naan", price: 75,
    qty: 4, veg: true, modifiers: [], notes: "",
    tableId: "table-2", status: "ready", kotRound: 1, sentAt: initialTime - 12 * 60000,
  },
  {
    id: "seed-3", menuId: "cb", name: "Chicken Biryani", price: 340,
    qty: 2, veg: false, modifiers: [], notes: "",
    tableId: "table-4", status: "ready", kotRound: 1, sentAt: initialTime - 20 * 60000,
  },
  {
    id: "seed-4", menuId: "mc", name: "Masala Chai", price: 60,
    qty: 2, veg: true, modifiers: [], notes: "",
    tableId: "table-4", status: "served", kotRound: 1, sentAt: initialTime - 20 * 60000,
  },
];

const freshState = () => ({
  view: "waiter" as DemoView,
  activeTableId: "table-1",
  tables: seedTables.map((table) => ({ ...table })),
  menu: seedMenu.map((item) => ({ ...item })),
  cart: {} as Record<string, CartItem[]>,
  sentItems: seedSentItems.map((item) => ({ ...item })),
  sales: 0,
  invoices: 0,
});

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const useDemoPosStore = create<DemoStore>()(
  persist(
    (set, get) => ({
      ...freshState(),

      setView: (view) => set({ view }),

      setActiveTable: (activeTableId) => set({ activeTableId }),

      addItem: (item) => {
        const tableId = get().activeTableId;
        const current = get().cart[tableId] ?? [];
        const existing = current.find(
          (cartItem) => cartItem.menuId === item.id && cartItem.modifiers.length === 0
        );

        const next = existing
          ? current.map((cartItem) =>
              cartItem.id === existing.id
                ? { ...cartItem, qty: cartItem.qty + 1 }
                : cartItem
            )
          : [
              ...current,
              {
                id: makeId(),
                menuId: item.id,
                name: item.name,
                price: item.price,
                qty: 1,
                veg: item.veg,
                modifiers: [],
                notes: "",
              },
            ];

        set((state) => ({
          cart: { ...state.cart, [tableId]: next },
        }));
      },

      updateQty: (tableId, itemId, qty) => {
        set((state) => {
          const current = state.cart[tableId] ?? [];
          const next = qty <= 0
            ? current.filter((item) => item.id !== itemId)
            : current.map((item) => item.id === itemId ? { ...item, qty } : item);
          return { cart: { ...state.cart, [tableId]: next } };
        });
      },

      toggleModifier: (tableId, itemId, modifier) => {
        set((state) => ({
          cart: {
            ...state.cart,
            [tableId]: (state.cart[tableId] ?? []).map((item) => {
              if (item.id !== itemId) return item;
              const exists = item.modifiers.includes(modifier);
              return {
                ...item,
                modifiers: exists
                  ? item.modifiers.filter((value) => value !== modifier)
                  : [...item.modifiers, modifier],
              };
            }),
          },
        }));
      },

      sendKOT: () => {
        const { activeTableId, cart, sentItems } = get();
        const items = cart[activeTableId] ?? [];
        if (!items.length) return;

        const existingRounds = sentItems
          .filter((item) => item.tableId === activeTableId)
          .map((item) => item.kotRound);
        const round = Math.max(0, ...existingRounds) + 1;
        const timestamp = Date.now();

        const newItems: SentItem[] = items.map((item) => ({
          ...item,
          id: makeId(),
          tableId: activeTableId,
          status: "pending",
          kotRound: round,
          sentAt: timestamp,
        }));

        set((state) => ({
          cart: { ...state.cart, [activeTableId]: [] },
          sentItems: [...state.sentItems, ...newItems],
          tables: state.tables.map((table) =>
            table.id === activeTableId
              ? {
                  ...table,
                  status: "occupied",
                  startedAt: table.startedAt ?? timestamp,
                }
              : table
          ),
        }));
      },

      markReady: (itemId) =>
        set((state) => ({
          sentItems: state.sentItems.map((item) =>
            item.id === itemId ? { ...item, status: "ready" } : item
          ),
        })),

      markServed: (itemId) =>
        set((state) => ({
          sentItems: state.sentItems.map((item) =>
            item.id === itemId ? { ...item, status: "served" } : item
          ),
        })),

      requestBill: (tableId) =>
        set((state) => ({
          tables: state.tables.map((table) =>
            table.id === tableId && table.status !== "empty"
              ? { ...table, status: "bill_requested" }
              : table
          ),
        })),

      setDiscount: (tableId, percent) =>
        set((state) => ({
          tables: state.tables.map((table) =>
            table.id === tableId
              ? { ...table, discountPercent: Math.min(30, Math.max(0, percent)) }
              : table
          ),
        })),

      voidItem: (itemId) =>
        set((state) => ({
          sentItems: state.sentItems.filter((item) => item.id !== itemId),
        })),

      settle: (tableId) => {
        const state = get();
        const table = state.tables.find((item) => item.id === tableId);
        if (!table) return;

        const total = state.sentItems
          .filter((item) => item.tableId === tableId)
          .reduce((sum, item) => sum + item.price * item.qty, 0);

        const discounted = total * (1 - table.discountPercent / 100);

        set((current) => ({
          sales: current.sales + Math.round(discounted),
          invoices: current.invoices + 1,
          sentItems: current.sentItems.filter((item) => item.tableId !== tableId),
          cart: { ...current.cart, [tableId]: [] },
          tables: current.tables.map((item) =>
            item.id === tableId
              ? { ...item, status: "empty", startedAt: null, discountPercent: 0 }
              : item
          ),
          activeTableId: tableId,
        }));
      },

      resetDemo: () => set(freshState()),
    }),
    {
      name: "bombay-desk-demo-v1",
      version: 1,
      partialize: (state) => ({
        view: state.view,
        activeTableId: state.activeTableId,
        tables: state.tables,
        menu: state.menu,
        cart: state.cart,
        sentItems: state.sentItems,
        sales: state.sales,
        invoices: state.invoices,
      }),
    }
  )
);
