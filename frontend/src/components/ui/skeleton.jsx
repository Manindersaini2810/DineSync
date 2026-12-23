import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn("animate-pulse rounded-[6px] bg-[#202023]", className)}
      {...props}
    />
  );
}

export { Skeleton };
