// Hairline UI · segmented-control · MIT License (adapted to JS/JSX + Resend-style restraint)

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

export function SegmentedControl({
  options = [],
  value,
  onValueChange,
  label,
  tone = "subtle",
  size = "sm",
  className = "",
}) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef(null);
  const [mark, setMark] = useState(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const measure = () => {
      const el = value
        ? root.querySelector(`[data-segment="${CSS.escape(value)}"]`)
        : null;
      if (!el) {
        setMark(null);
        return;
      }
      const next = { x: el.offsetLeft, w: el.offsetWidth };
      setMark((prev) =>
        prev && prev.x === next.x && prev.w === next.w ? prev : next
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    root.querySelectorAll("[data-segment]").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [value, options]);

  useEffect(() => {
    if (!mark || ready) return undefined;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [mark, ready]);

  const onKeyDown = (e) => {
    if (!options.length) return;
    const index = options.findIndex((o) => o.value === value);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      next = index < 0 ? 0 : (index + 1) % options.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      next = index < 0 ? options.length - 1 : (index - 1 + options.length) % options.length;
    } else if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = options.length - 1;
    }
    if (next < 0) return;
    e.preventDefault();
    const v = options[next].value;
    onValueChange?.(v);
    rootRef.current?.querySelector(`[data-segment="${CSS.escape(v)}"]`)?.focus();
  };

  const isLime = tone === "lime";
  const isMd = size === "md";

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate inline-flex select-none items-center rounded-md border border-border bg-card p-0.5",
        isMd ? "h-9" : "h-8",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-[5px]",
          isLime
            ? "bg-lime"
            : "border border-border-strong bg-hover-surface"
        )}
        style={{
          transform: `translate3d(${mark?.x ?? 0}px, 0, 0)`,
          width: mark?.w ?? 0,
          opacity: mark ? 1 : 0,
          transition:
            ready && !reduced
              ? "transform 220ms var(--ease-throw), opacity 140ms ease"
              : "none",
        }}
      />

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            data-segment={opt.value}
            onClick={() => onValueChange?.(opt.value)}
            className={cn(
              "relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] transition-colors",
              isMd ? "h-7 px-3 text-xs" : "h-6 px-2.5 text-[11px]",
              active
                ? isLime
                  ? "font-semibold text-on-lime"
                  : "font-medium text-foreground"
                : "text-muted hover:text-foreground"
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
