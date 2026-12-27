import { useRef } from "react";
import { ScanLine } from "lucide-react";
import { receiptImageTypes } from "@keepitbalance/shared/receipts";
import { Button } from "@/shared/components/ui/button";

type ScanReceiptButtonProps = {
  disabled?: boolean;
  onFile: (file: File) => void;
  className?: string;
};

export function ScanReceiptButton({ disabled, onFile, className }: ScanReceiptButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  if (import.meta.env.PROD) return null;
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={className}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        <ScanLine aria-hidden />
        Scan Receipt
      </Button>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label="Receipt image"
        accept={receiptImageTypes.join(",")}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
