import * as React from "react";
import { CardMotionContext, PopText } from "@/components/ui/curtain-heading";
import { cn } from "@/lib/utils";

const Card = React.forwardRef(({ className, onPointerEnter, ...props }, ref) => {
  const [replayTick, setReplayTick] = React.useState(0);
  const lastTriggerRef = React.useRef(0);

  const handlePointerEnter = (e) => {
    const now = performance.now();
    if (now - lastTriggerRef.current > 650) {
      lastTriggerRef.current = now;
      setReplayTick((t) => t + 1);
    }
    onPointerEnter?.(e);
  };

  return (
    <CardMotionContext.Provider value={replayTick}>
      <div
        ref={ref}
        onPointerEnter={handlePointerEnter}
        className={cn("ds-sheet", className)}
        {...props}
      />
    </CardMotionContext.Provider>
  );
});
Card.displayName = "Card";

const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1 px-5 py-4", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef(({ className, children, ...props }, ref) => {
  if (typeof children === "string") {
    return (
      <PopText
        tag="h3"
        className={cn(
          "font-display text-lg font-normal leading-tight tracking-[-0.015em] text-foreground",
          className
        )}
      >
        {children}
      </PopText>
    );
  }
  return (
    <h3
      ref={ref}
      className={cn(
        "font-display text-lg font-normal leading-tight tracking-[-0.015em] text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
});
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef(({ className, children, ...props }, ref) => {
  if (typeof children === "string") {
    return (
      <PopText tag="p" className={cn("text-xs text-muted", className)}>
        {children}
      </PopText>
    );
  }
  return (
    <p ref={ref} className={cn("text-xs text-muted", className)} {...props}>
      {children}
    </p>
  );
});
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("px-5 pb-5 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center px-5 pb-5 pt-0", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
