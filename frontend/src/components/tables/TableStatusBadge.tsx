
import {
  getStatusClasses,
  getStatusLabel,
} from "@/lib/tables/utils";

export function TableStatusBadge({
  status,
}: {
  status: string;
}) {
  const styles = getStatusClasses(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
      />

      {getStatusLabel(status)}
    </span>
  );
}
