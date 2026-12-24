import React, { useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

/**
 * Standalone pointer-following spotlight card.
 * Defaults to the exact Plan / Studio / RM 49 / month / Unlimited projects and exports content.
 */
export function SpotlightCard({
  label = "Plan",
  title = "Studio",
  price = "RM 49 / month",
  note = "Unlimited projects and exports",
  className = "",
}) {
  const cardRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const handlePointerMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty("--x", `${(e.clientX - rect.left).toFixed(1)}px`);
    cardRef.current.style.setProperty("--y", `${(e.clientY - rect.top).toFixed(1)}px`);
  };

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className={cn("ds-spotlight flex flex-col gap-3 p-6 text-foreground", className)}
    >
      <div className="relative z-10 flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">{label}</span>
        <h3 className="font-display text-3xl font-normal leading-tight text-foreground">
          {title}
        </h3>
      </div>
      <p className="relative z-10 font-mono text-base font-semibold text-lime tabular-nums">
        {price}
      </p>
      <p className="relative z-10 text-xs text-muted">{note}</p>
    </article>
  );
}

export default SpotlightCard;
