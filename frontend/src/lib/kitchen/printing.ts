import { kitchenFetch } from "./api";
import type { KOTPayload } from "./types";

export async function sendKOTToPrintAgent(
  kot: KOTPayload,
  branchId: string,
  settings: { kot_copies: number },
) {
  const copies = Math.min(3, Math.max(1, Number(settings.kot_copies) || 1));
  const data = await kitchenFetch<{ success: true; jobId?: string; job_id?: string; status?: string }>(
    "/print/kot",
    {
      method: "POST",
      body: JSON.stringify({
        branchId,
        orderId: kot.order_id,
        orderNumber: kot.order_number,
        table_number: kot.table_id ?? null,
        restaurantName: kot.restaurant_name ?? "RESTOPOS",
        orderType: kot.order_type ?? "dine_in",
        createdAt: kot.created_at,
        notes: kot.notes ?? null,
        copies,
        items: kot.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          note: item.note ?? null,
        })),
      }),
    },
  );
  return data;
}
