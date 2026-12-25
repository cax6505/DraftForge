import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-line bg-sunken text-ink",
        secondary: "border-line bg-surface text-soft",
        outline: "border-line text-soft bg-transparent",
        primary: "border-gold bg-gold-tint text-gold-ink",
        destructive: "border-red-500/30 bg-red-500/10 text-red-400",
        success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
        warning: "border-amber-500/30 bg-amber-500/10 text-amber-400",
        marquee: "border-amber-500/40 bg-amber-500/15 text-amber-300 font-semibold",
        blue: "border-gold bg-gold-tint text-gold-ink",
        bat: "border-gold bg-gold-tint text-gold-ink",
        bowl: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
        ar: "border-purple-500/30 bg-purple-500/10 text-purple-400",
        wk: "border-orange-500/30 bg-orange-500/10 text-orange-400",
        overseas: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 font-semibold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  dotColor?: string;
}

function Badge({ className, variant, dot, dotColor = "bg-current", children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span className={cn("mr-1.5 flex h-1.5 w-1.5 rounded-full", dotColor)} />
      )}
      {children}
    </div>
  )
}

export { Badge, badgeVariants }
