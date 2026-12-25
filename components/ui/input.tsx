import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("field", className)} {...props} />;
}

function Field({ label, hint, error, children, className }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold">{label}{hint && <span className="text-[13px] font-normal text-faint">{hint}</span>}</span>
      {children}
      {error && <span role="alert" className="mt-1.5 block text-[13px] text-signal">{error}</span>}
    </label>
  );
}

export { Field, Input };
