"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpDown,
  ChevronDown,
  Edit3,
  History,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  X,
} from "lucide-react";

type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

type InventoryItem = {
  id: number;
  name: string;
  category: "Ingredients" | "Packaging" | "Other Supplies";
  sku: string;
  unit: string;
  stock: number;
  minimum: number;
  cost: number;
  supplier: string;
};

const initialItems: InventoryItem[] = [
  {
    id: 1,
    name: "Paneer",
    category: "Ingredients",
    sku: "ING-PAN-001",
    unit: "kg",
    stock: 18,
    minimum: 8,
    cost: 320,
    supplier: "Fresh Dairy Co.",
  },
  {
    id: 2,
    name: "Chicken Breast",
    category: "Ingredients",
    sku: "ING-CHK-002",
    unit: "kg",
    stock: 7,
    minimum: 10,
    cost: 280,
    supplier: "Prime Foods",
  },
  {
    id: 3,
    name: "Tomatoes",
    category: "Ingredients",
    sku: "ING-TOM-003",
    unit: "kg",
    stock: 24,
    minimum: 10,
    cost: 65,
    supplier: "Green Basket",
  },
  {
    id: 4,
    name: "Mozzarella Cheese",
    category: "Ingredients",
    sku: "ING-MOZ-004",
    unit: "kg",
    stock: 5,
    minimum: 8,
    cost: 480,
    supplier: "Fresh Dairy Co.",
  },
  {
    id: 5,
    name: "Basmati Rice",
    category: "Ingredients",
    sku: "ING-RIC-005",
    unit: "kg",
    stock: 42,
    minimum: 15,
    cost: 110,
    supplier: "Grain House",
  },
  {
    id: 6,
    name: "Cooking Oil",
    category: "Ingredients",
    sku: "ING-OIL-006",
    unit: "L",
    stock: 3,
    minimum: 10,
    cost: 145,
    supplier: "Prime Foods",
  },
  {
    id: 7,
    name: "Paper Food Box",
    category: "Packaging",
    sku: "PKG-BOX-007",
    unit: "pcs",
    stock: 320,
    minimum: 100,
    cost: 8,
    supplier: "PackRight",
  },
  {
    id: 8,
    name: "Takeaway Cups",
    category: "Packaging",
    sku: "PKG-CUP-008",
    unit: "pcs",
    stock: 74,
    minimum: 100,
    cost: 6,
    supplier: "PackRight",
  },
  {
    id: 9,
    name: "Paper Napkins",
    category: "Other Supplies",
    sku: "SUP-NAP-009",
    unit: "packs",
    stock: 28,
    minimum: 10,
    cost: 42,
    supplier: "CleanServe",
  },
  {
    id: 10,
    name: "Cleaning Liquid",
    category: "Other Supplies",
    sku: "SUP-CLN-010",
    unit: "L",
    stock: 12,
    minimum: 5,
    cost: 180,
    supplier: "CleanServe",
  },
];

const categories = ["All Items", "Ingredients", "Packaging", "Other Supplies"];

function getStatus(item: InventoryItem): StockStatus {
  if (item.stock <= 0) return "Out of Stock";
  if (item.stock <= item.minimum) return "Low Stock";
  return "In Stock";
}

export default function InventoryPage() {
  const [items, setItems] = useState(initialItems);
  const [category, setCategory] = useState("All Items");
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [stockItem, setStockItem] = useState<InventoryItem | null>(null);

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();

    return items.filter((item) => {
      const matchesCategory =
        category === "All Items" || item.category === category;

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.supplier.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [items, category, search]);

  const totalValue = items.reduce(
    (sum, item) => sum + item.stock * item.cost,
    0,
  );

  const lowStock = items.filter(
    (item) => getStatus(item) === "Low Stock",
  ).length;

  const outOfStock = items.filter(
    (item) => getStatus(item) === "Out of Stock",
  ).length;

  const deleteItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const saveItem = (item: InventoryItem) => {
    setItems((current) => {
      const exists = current.some((existing) => existing.id === item.id);

      if (exists) {
        return current.map((existing) =>
          existing.id === item.id ? item : existing,
        );
      }

      return [...current, item];
    });

    setShowAddModal(false);
    setEditingItem(null);
  };

  const adjustStock = (id: number, amount: number) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, stock: Math.max(0, item.stock + amount) }
          : item,
      ),
    );

    setStockItem(null);
  };

  return (
    <main className="min-h-screen bg-[#f6f8f6] text-[#17231d]">
      <div className="mx-auto max-w-[1600px] p-5 md:p-7">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#718078]">
              <Package size={14} />
              Stock Control
            </div>

            <h1 className="text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
              Inventory Management
            </h1>

            <p className="mt-1 text-sm text-[#718078]">
              Track ingredients, packaging, stock levels and inventory value.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="flex h-11 items-center gap-2 rounded-xl border border-[#dce3df] bg-white px-4 text-sm font-semibold shadow-sm transition hover:border-[#b8c7bf]">
              <ArrowDownToLine size={17} />
              Export
            </button>

            <button
              onClick={() => {
                setEditingItem(null);
                setShowAddModal(true);
              }}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#123d2b] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0d3021]"
            >
              <Plus size={18} />
              Add Stock Item
            </button>
          </div>
        </header>

        {/* Overview */}
        <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <InventoryStat
            label="Total Items"
            value={items.length.toString()}
            detail="Tracked inventory items"
            icon={<Package size={18} />}
          />

          <InventoryStat
            label="Low Stock"
            value={lowStock.toString()}
            detail="Items need attention"
            icon={<TrendingDown size={18} />}
            alert={lowStock > 0}
          />

          <InventoryStat
            label="Out of Stock"
            value={outOfStock.toString()}
            detail="Currently unavailable"
            icon={<AlertTriangle size={18} />}
            alert={outOfStock > 0}
          />

          <InventoryStat
            label="Stock Value"
            value={`₹${totalValue.toLocaleString("en-IN")}`}
            detail="Current inventory value"
            icon={<ArrowUpDown size={18} />}
          />
        </section>

        {/* Main */}
        <section className="rounded-2xl border border-[#e1e7e3] bg-white shadow-[0_8px_30px_rgba(25,45,35,0.04)]">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-[#edf0ee] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative min-w-0 flex-1 lg:max-w-xl">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b9891]"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search inventory, SKU or supplier..."
                className="h-10 w-full rounded-xl border border-[#e2e8e4] bg-[#f8faf8] pl-10 pr-4 text-sm outline-none transition focus:border-[#86a496] focus:ring-2 focus:ring-[#dcebe2]"
              />
            </div>

            <button className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e2e8e4] px-4 text-sm font-semibold text-[#53625b]">
              Main Branch
              <ChevronDown size={15} />
            </button>
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 overflow-x-auto border-b border-[#edf0ee] px-4 pt-3">
            {categories.map((itemCategory) => (
              <button
                key={itemCategory}
                onClick={() => setCategory(itemCategory)}
                className={`whitespace-nowrap rounded-t-xl border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                  category === itemCategory
                    ? "border-[#123d2b] text-[#123d2b]"
                    : "border-transparent text-[#7c8982] hover:text-[#3f5148]"
                }`}
              >
                {itemCategory}
              </button>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-[#edf0ee] text-left">
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Item
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    SKU
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Stock
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Minimum
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Cost / Unit
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
                    Supplier
                  </th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item) => (
                  <InventoryRow
                    key={item.id}
                    item={item}
                    onEdit={() => {
                      setEditingItem(item);
                      setShowAddModal(true);
                    }}
                    onDelete={() => deleteItem(item.id)}
                    onAdjust={() => setStockItem(item)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-[#edf0ee] md:hidden">
            {filteredItems.map((item) => (
              <InventoryMobileCard
                key={item.id}
                item={item}
                onEdit={() => {
                  setEditingItem(item);
                  setShowAddModal(true);
                }}
                onDelete={() => deleteItem(item.id)}
                onAdjust={() => setStockItem(item)}
              />
            ))}
          </div>

          {filteredItems.length === 0 && (
            <div className="px-6 py-16 text-center">
              <Package className="mx-auto mb-3 text-[#819088]" size={30} />
              <h3 className="font-semibold">No inventory items found</h3>
              <p className="mt-1 text-sm text-[#7c8982]">
                Try another search or category.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-[#edf0ee] px-5 py-4 text-xs text-[#87938d] sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing {filteredItems.length} of {items.length} inventory items
            </span>
            <span>Last synced just now</span>
          </div>
        </section>
      </div>

      {showAddModal && (
        <InventoryModal
          item={editingItem}
          onClose={() => {
            setShowAddModal(false);
            setEditingItem(null);
          }}
          onSave={saveItem}
        />
      )}

      {stockItem && (
        <StockAdjustmentModal
          item={stockItem}
          onClose={() => setStockItem(null)}
          onAdjust={adjustStock}
        />
      )}
    </main>
  );
}

function InventoryStat({
  label,
  value,
  detail,
  icon,
  alert = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#e1e7e3] bg-white p-4 shadow-[0_8px_30px_rgba(25,45,35,0.04)]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#85918b]">
          {label}
        </p>

        <span
          className={`rounded-lg p-2 ${
            alert ? "bg-[#fff4ed] text-[#a65c38]" : "bg-[#eef6f1] text-[#397054]"
          }`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#89958e]">{detail}</p>
    </div>
  );
}

function InventoryRow({
  item,
  onEdit,
  onDelete,
  onAdjust,
}: {
  item: InventoryItem;
  onEdit: () => void;
  onDelete: () => void;
  onAdjust: () => void;
}) {
  const [open, setOpen] = useState(false);
  const status = getStatus(item);

  return (
    <tr className="border-b border-[#f0f2f1] transition hover:bg-[#fbfcfb]">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef5f0] text-[#397054]">
            <Package size={18} />
          </div>

          <div>
            <p className="text-sm font-semibold">{item.name}</p>
            <p className="mt-0.5 text-[11px] text-[#89958e]">
              {item.category}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4 text-xs font-medium text-[#68756e]">
        {item.sku}
      </td>

      <td className="px-4 py-4">
        <span className="text-sm font-semibold">
          {item.stock} {item.unit}
        </span>
      </td>

      <td className="px-4 py-4 text-sm text-[#68756e]">
        {item.minimum} {item.unit}
      </td>

      <td className="px-4 py-4 text-sm font-semibold">
        ₹{item.cost.toLocaleString("en-IN")}
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={status} />
      </td>

      <td className="px-4 py-4 text-xs text-[#68756e]">{item.supplier}</td>

      <td className="relative px-5 py-4 text-right">
        <button
          onClick={() => setOpen((value) => !value)}
          className="rounded-lg p-2 text-[#68756e] hover:bg-[#f1f5f2]"
        >
          <MoreHorizontal size={17} />
        </button>

        {open && (
          <ActionMenu
            onEdit={() => {
              setOpen(false);
              onEdit();
            }}
            onAdjust={() => {
              setOpen(false);
              onAdjust();
            }}
            onDelete={() => {
              setOpen(false);
              onDelete();
            }}
          />
        )}
      </td>
    </tr>
  );
}

function InventoryMobileCard({
  item,
  onEdit,
  onDelete,
  onAdjust,
}: {
  item: InventoryItem;
  onEdit: () => void;
  onDelete: () => void;
  onAdjust: () => void;
}) {
  const status = getStatus(item);

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef5f0] text-[#397054]">
            <Package size={18} />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{item.name}</p>
            <p className="mt-0.5 text-[11px] text-[#89958e]">
              {item.sku} · {item.category}
            </p>
          </div>
        </div>

        <StatusBadge status={status} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[#f7f9f7] p-3">
        <Info label="Stock" value={`${item.stock} ${item.unit}`} />
        <Info label="Minimum" value={`${item.minimum} ${item.unit}`} />
        <Info label="Cost" value={`₹${item.cost}`} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-[#7c8982]">{item.supplier}</p>

        <div className="flex gap-1">
          <button
            onClick={onAdjust}
            className="rounded-lg p-2 text-[#53675c] hover:bg-[#eef5f0]"
          >
            <History size={16} />
          </button>

          <button
            onClick={onEdit}
            className="rounded-lg p-2 text-[#53675c] hover:bg-[#eef5f0]"
          >
            <Edit3 size={16} />
          </button>

          <button
            onClick={onDelete}
            className="rounded-lg p-2 text-[#a34e40] hover:bg-[#fff2f0]"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#8a9690]">
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-[#536159]">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: StockStatus }) {
  const config = {
    "In Stock": "bg-[#edf6f0] text-[#347050]",
    "Low Stock": "bg-[#fff5e9] text-[#a16232]",
    "Out of Stock": "bg-[#fff0ee] text-[#a34e40]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold ${config[status]}`}
    >
      {status}
    </span>
  );
}

function ActionMenu({
  onEdit,
  onAdjust,
  onDelete,
}: {
  onEdit: () => void;
  onAdjust: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="absolute right-4 top-12 z-20 w-36 overflow-hidden rounded-xl border border-[#e0e6e2] bg-white p-1 text-left shadow-xl">
      <button
        onClick={onAdjust}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:bg-[#f3f6f4]"
      >
        <History size={14} />
        Adjust Stock
      </button>

      <button
        onClick={onEdit}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:bg-[#f3f6f4]"
      >
        <Edit3 size={14} />
        Edit
      </button>

      <button
        onClick={onDelete}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#a34e40] hover:bg-[#fff4f2]"
      >
        <Trash2 size={14} />
        Delete
      </button>
    </div>
  );
}

function InventoryModal({
  item,
  onClose,
  onSave,
}: {
  item: InventoryItem | null;
  onClose: () => void;
  onSave: (item: InventoryItem) => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<InventoryItem["category"]>(
    item?.category ?? "Ingredients",
  );
  const [sku, setSku] = useState(item?.sku ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "kg");
  const [stock, setStock] = useState(String(item?.stock ?? ""));
  const [minimum, setMinimum] = useState(String(item?.minimum ?? ""));
  const [cost, setCost] = useState(String(item?.cost ?? ""));
  const [supplier, setSupplier] = useState(item?.supplier ?? "");

  const save = () => {
    if (!name.trim() || !sku.trim() || !unit || !cost) return;

    onSave({
      id: item?.id ?? Date.now(),
      name: name.trim(),
      category,
      sku: sku.trim(),
      unit,
      stock: Number(stock) || 0,
      minimum: Number(minimum) || 0,
      cost: Number(cost) || 0,
      supplier: supplier.trim() || "Not assigned",
    });
  };

  return (
    <ModalShell
      title={item ? "Edit Inventory Item" : "Add Inventory Item"}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Mozzarella Cheese"
              className={inputClass}
            />
          </Field>

          <Field label="Category">
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as InventoryItem["category"])
              }
              className={inputClass}
            >
              <option>Ingredients</option>
              <option>Packaging</option>
              <option>Other Supplies</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="SKU">
            <input
              value={sku}
              onChange={(event) => setSku(event.target.value)}
              placeholder="ING-XXX-001"
              className={inputClass}
            />
          </Field>

          <Field label="Unit">
            <select
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              className={inputClass}
            >
              <option>kg</option>
              <option>g</option>
              <option>L</option>
              <option>ml</option>
              <option>pcs</option>
              <option>packs</option>
              <option>boxes</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current stock">
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Minimum stock">
            <input
              type="number"
              min="0"
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Cost / unit">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#849089]">
                ₹
              </span>
              <input
                type="number"
                min="0"
                value={cost}
                onChange={(event) => setCost(event.target.value)}
                className={`${inputClass} pl-8`}
              />
            </div>
          </Field>
        </div>

        <Field label="Supplier">
          <input
            value={supplier}
            onChange={(event) => setSupplier(event.target.value)}
            placeholder="e.g. Fresh Dairy Co."
            className={inputClass}
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-[#edf0ee] pt-4">
          <button
            onClick={onClose}
            className="h-10 rounded-xl border border-[#dce4df] px-4 text-sm font-semibold"
          >
            Cancel
          </button>

          <button
            onClick={save}
            className="h-10 rounded-xl bg-[#123d2b] px-5 text-sm font-semibold text-white transition hover:bg-[#0d3021]"
          >
            {item ? "Save Changes" : "Create Item"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function StockAdjustmentModal({
  item,
  onClose,
  onAdjust,
}: {
  item: InventoryItem;
  onClose: () => void;
  onAdjust: (id: number, amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"add" | "remove">("add");

  const submit = () => {
    const value = Number(amount);
    if (!value || value <= 0) return;

    onAdjust(item.id, mode === "add" ? value : -value);
  };

  return (
    <ModalShell title="Adjust Stock" onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-xl bg-[#f4f8f5] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#849089]">
            Current stock
          </p>

          <div className="mt-2 flex items-end justify-between">
            <p className="text-2xl font-semibold">
              {item.stock} {item.unit}
            </p>

            <StatusBadge status={getStatus(item)} />
          </div>

          <p className="mt-1 text-xs text-[#849089]">{item.name}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f3f6f4] p-1">
          <button
            onClick={() => setMode("add")}
            className={`h-10 rounded-lg text-sm font-semibold ${
              mode === "add"
                ? "bg-white text-[#24553f] shadow-sm"
                : "text-[#77847d]"
            }`}
          >
            Add Stock
          </button>

          <button
            onClick={() => setMode("remove")}
            className={`h-10 rounded-lg text-sm font-semibold ${
              mode === "remove"
                ? "bg-white text-[#a04d3d] shadow-sm"
                : "text-[#77847d]"
            }`}
          >
            Remove Stock
          </button>
        </div>

        <Field label={`Quantity (${item.unit})`}>
          <input
            autoFocus
            type="number"
            min="0"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="Enter quantity"
            className={inputClass}
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-[#edf0ee] pt-4">
          <button
            onClick={onClose}
            className="h-10 rounded-xl border border-[#dce4df] px-4 text-sm font-semibold"
          >
            Cancel
          </button>

          <button
            onClick={submit}
            className={`h-10 rounded-xl px-5 text-sm font-semibold text-white ${
              mode === "add"
                ? "bg-[#123d2b] hover:bg-[#0d3021]"
                : "bg-[#9a4c3d] hover:bg-[#813e32]"
            }`}
          >
            Confirm Adjustment
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251b]/45 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/50 bg-white p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-[-0.03em]">
            {title}
          </h2>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-[#718078] hover:bg-[#f2f5f3]"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-[#65736c]">
        {label}
      </span>

      {children}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-[#dce4df] bg-white px-3 text-sm outline-none focus:border-[#789a89] focus:ring-2 focus:ring-[#deebe3]";