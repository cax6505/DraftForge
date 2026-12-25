import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Also used for links: `<Link className={buttonVariants({ variant: "secondary" })}>`. */
const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none transition-[background-color,border-color,transform,box-shadow] duration-100 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-gold text-on-gold hover:bg-gold-hover shadow-rest",
        secondary: "border border-line-strong bg-surface text-ink hover:border-faint hover:bg-sunken",
        ghost: "text-soft hover:bg-sunken hover:text-ink",
        danger: "border border-signal/40 bg-signal-tint text-signal hover:border-signal",
        stage: "border border-white/25 bg-white/10 text-white hover:bg-white/20",
      },
      size: { sm: "h-9 px-3 text-[13px]", md: "h-11 px-4 text-sm", lg: "h-13 px-6 text-base", icon: "size-11", "icon-sm": "size-9" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { loading?: boolean };

function Button({ className, variant, size, loading = false, disabled, children, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {/* The label keeps its space while loading, so the button never changes width. */}
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
      {loading && <LoaderCircle aria-label="Loading" className="absolute animate-spin" />}
    </button>
  );
}

export { Button, buttonVariants };
