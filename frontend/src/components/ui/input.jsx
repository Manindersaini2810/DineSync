import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef(({ className, type = "text", ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-8 w-full rounded-md border border-[#303034] bg-[#0B0B0C] px-3 py-1 text-xs text-white placeholder:text-[#71717A] transition-colors focus-visible:outline-none focus-visible:border-[#C6F432] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
