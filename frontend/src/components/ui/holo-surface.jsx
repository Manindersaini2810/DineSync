import React, { useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

/**
 * Polymorphic pointer-following spotlight surface for compact interactive tiles
 * and KDS tickets. Writes --x / --y (in px) on pointermove; stays centered and
 * static under prefers-reduced-motion.
 */
export function HoloSurface({
  as: Comp = "div",
  enabled = true,
  className = "",
  onPointerMove,
  ...props
}) {
  const nodeRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const handlePointerMove = (e) => {
    if (enabled && !reducedMotion && nodeRef.current) {
      const rect = nodeRef.current.getBoundingClientRect();
      nodeRef.current.style.setProperty("--x", `${(e.clientX - rect.left).toFixed(1)}px`);
      nodeRef.current.style.setProperty("--y", `${(e.clientY - rect.top).toFixed(1)}px`);
    }
    onPointerMove?.(e);
  };

  return (
    <Comp
      ref={nodeRef}
      onPointerMove={handlePointerMove}
      className={cn(enabled && "ds-spotlight", className)}
      {...props}
    />
  );
}

export default HoloSurface;
