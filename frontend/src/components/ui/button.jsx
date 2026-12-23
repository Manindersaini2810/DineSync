import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0C] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default: "bg-[#C6F432] text-[#0B0B0C] font-semibold hover:bg-[#b8e529]",
        secondary: "bg-[#202023] text-white border border-[#303034] hover:border-[#46464C]",
        outline: "border border-[#303034] bg-transparent text-white hover:bg-[#202023]",
        ghost: "bg-transparent text-[#A1A1AA] hover:text-white hover:bg-[#202023]",
        danger: "border border-[#303034] bg-[#202023] text-[#EF4444] hover:bg-[#EF4444]/10 hover:border-[#EF4444]/40",
        destructive: "bg-[#EF4444] text-white font-semibold hover:bg-[#dc2626]",
      },
      size: {
        default: "h-8 px-3",
        sm: "h-7 px-2.5 text-[11px]",
        lg: "h-9 px-4 text-sm",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
