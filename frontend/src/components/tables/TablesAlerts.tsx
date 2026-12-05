import { Check, X } from "lucide-react";

type Props = {
  error: string | null;
  success: string | null;
  onDismissError: () => void;
  onDismissSuccess: () => void;
};

export function TablesAlerts({ error, success, onDismissError, onDismissSuccess }: Props) {
  return (
    <>
      {error && <div className="mt-5 flex items-start justify-between gap-4 border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
        <div className="flex items-start gap-3"><X size={17} className="mt-0.5" /><div><p className="font-semibold">Something went wrong</p><p className="mt-0.5 text-rose-600">{error}</p></div></div>
        <button type="button" onClick={onDismissError} aria-label="Dismiss error"><X size={16} /></button>
      </div>}
      {success && <div className="mt-5 flex items-center justify-between gap-4 border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-700">
        <div className="flex items-center gap-3"><Check size={16} /><span className="font-medium">{success}</span></div>
        <button type="button" onClick={onDismissSuccess} aria-label="Dismiss success"><X size={16} /></button>
      </div>}
    </>
  );
}
