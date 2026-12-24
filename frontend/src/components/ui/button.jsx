import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45",
  {
    variants: {
      variant: {
        // Official DineSync lime green primary button with black text
        default: "bg-lime text-on-lime font-semibold hover:bg-lime-hover",
        secondary: "bg-raised text-foreground border border-border hover:border-border-strong hover:bg-hover-surface",
        outline: "border border-border bg-transparent text-foreground hover:bg-raised",
        ghost: "bg-transparent text-muted hover:text-foreground hover:bg-raised",
        danger: "border border-danger/40 bg-danger-soft text-danger hover:border-danger/70",
        destructive: "bg-danger text-foreground font-semibold hover:bg-danger-hover",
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
