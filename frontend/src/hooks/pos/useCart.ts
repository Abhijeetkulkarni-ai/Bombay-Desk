"use client";
import { useCallback, useMemo, useState } from "react";
import type { CartItem, POSMenuItem } from "@/lib/pos/types";

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState(0);

  const add = useCallback((item: POSMenuItem) => {
    setItems((cur) =>
      cur.some((x) => x.id === item.id)
        ? cur.map((x) => (x.id === item.id ? { ...x, quantity: x.quantity + 1 } : x))
        : [...cur, { id: item.id, name: item.name, price: Number(item.price), tax: Number(item.tax_rate ?? 0), quantity: 1 }],
    );
  }, []);

  const change = useCallback((id: string, delta: number) => {
    setItems((cur) =>
      cur.map((x) => (x.id === id ? { ...x, quantity: x.quantity + delta } : x)).filter((x) => x.quantity > 0),
    );
  }, []);

  const reset = useCallback(() => {
    setItems([]);
    setNotes("");
    setDiscount(0);
  }, []);

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax = items.reduce((s, i) => s + i.price * i.quantity * (i.tax / 100), 0);
    const count = items.reduce((s, i) => s + i.quantity, 0);
    return { subtotal, tax, count, total: Math.max(0, subtotal + tax - Math.max(0, discount)) };
  }, [items, discount]);

  return { items, notes, setNotes, discount, setDiscount, add, change, reset, ...totals };
}
