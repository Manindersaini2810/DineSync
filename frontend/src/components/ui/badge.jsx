import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-[#303034] bg-[#202023] text-white",
        muted: "border-[#303034] bg-[#171719] text-[#A1A1AA]",
        lime: "border-[#C6F432]/40 bg-[#C6F432]/10 text-[#C6F432]",
        warning: "border-[#303034] bg-[#202023] text-[#F59E0B]",
        danger: "border-[#303034] bg-[#202023] text-[#EF4444]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
