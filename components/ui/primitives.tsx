import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format-price";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("panel", className)} {...props} />;
}

export function Stat({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return <div className={className}><dt className="text-[13px] text-faint">{label}</dt><dd className="figure mt-1 text-2xl">{value}</dd></div>;
}

const TONE = { neutral: "bg-sunken text-soft", gold: "bg-gold-tint text-gold-ink", success: "bg-pitch-tint text-pitch", danger: "bg-signal-tint text-signal" };
export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: keyof typeof TONE; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-sm px-2 text-[13px] font-semibold whitespace-nowrap [&_svg]:size-3.5", TONE[tone], className)}>{children}</span>;
}

export function PriceTag({ amountCr, className }: { amountCr: number | null | undefined; className?: string }) {
  return <span className={cn("figure whitespace-nowrap", className)}>{formatPrice(amountCr)}</span>;
}

export function EmptyState({ title, detail, action, className }: { title: string; detail?: ReactNode; action?: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}><h2 className="headline text-3xl">{title}</h2>{detail && <p className="mt-2 max-w-md text-soft">{detail}</p>}{action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-shimmer rounded-md bg-sunken", className)} />;
}

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-10 pb-8">
      <div><h1 className="headline text-5xl sm:text-6xl">{title}</h1>{description && <p className="mt-3 max-w-2xl text-soft">{description}</p>}</div>
      {action}
    </header>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn("hidden rounded-[5px] border border-current/30 px-1.5 font-mono text-[11px] leading-5 font-medium opacity-75 lg:inline-block", className)}>{children}</kbd>;
}

/** Proportion filled, such as purse spent or squad places used. */
export function Meter({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const part = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className={cn("h-1.5 overflow-hidden rounded-full bg-sunken", className)}><div className="h-full origin-left rounded-full bg-team transition-transform duration-300 ease-standard" style={{ transform: `scaleX(${part})` }} /></div>;
}
