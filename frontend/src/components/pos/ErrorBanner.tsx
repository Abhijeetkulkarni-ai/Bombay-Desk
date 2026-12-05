import { AlertCircle, X } from "lucide-react";

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 border border-[#efd5d1] bg-[#fff7f5] px-3.5 py-3 text-sm text-[#a34438]"
    >
      <AlertCircle
        size={17}
        className="mt-0.5 shrink-0 text-[#c45d50]"
      />

      <p className="min-w-0 flex-1 text-xs font-medium leading-5">
        {message}
      </p>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="flex h-7 w-7 shrink-0 items-center justify-center text-[#a66a62] transition-colors hover:bg-[#fce9e5] hover:text-[#963c32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c45d50]"
      >
        <X size={15} />
      </button>
    </div>
  );
}