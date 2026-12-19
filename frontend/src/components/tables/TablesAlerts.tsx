
import { Check, X } from "lucide-react";

type Props = {
  error: string | null;
  success: string | null;
  onDismissError: () => void;
  onDismissSuccess: () => void;
};

export function TablesAlerts({
  error,
  success,
  onDismissError,
  onDismissSuccess,
}: Props) {
  return (
    <>
      {error && (
        <div className="app-error mt-5 flex items-start justify-between gap-4 px-4 py-3.5 text-sm">
          <div className="flex items-start gap-3">
            <X size={17} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="app-icon-button shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="app-success mt-5 flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
          <div className="flex items-center gap-3">
            <Check size={16} className="shrink-0" />
            <span className="font-medium">{success}</span>
          </div>

          <button
            type="button"
            onClick={onDismissSuccess}
            aria-label="Dismiss success"
            className="app-icon-button shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
