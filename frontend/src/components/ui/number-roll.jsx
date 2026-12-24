// Adapted from Hairline UI `number-roll` (MIT License) to pure JSX + DineSync tokens.
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

import * as React from "react";
import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const SETS = 5;
const MIDDLE = 20;
const STRIP = Array.from({ length: SETS * 10 }, (_, i) => i % 10).join("\n");

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange) => {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  React.useSyncExternalStore(
    subscribeReduced,
    () => typeof window !== "undefined" && window.matchMedia?.(REDUCED_QUERY).matches,
    () => false
  );

function buildColumns(text) {
  const chars = [...text];
  const seen = new Map();
  let place = 0;
  const out = [];
  for (let i = chars.length - 1; i >= 0; i--) {
    const char = chars[i];
    if (/\d/.test(char)) {
      out.push({ key: `d${place++}`, char, digit: Number(char) });
    } else {
      const n = seen.get(char) ?? 0;
      seen.set(char, n + 1);
      out.push({ key: `s${char}${n}`, char, digit: null });
    }
  }
  return out.reverse();
}

const Digit = React.memo(function Digit({ digit, trend, duration, reduced, rollIn }) {
  const [start] = React.useState(() => MIDDLE + (rollIn ? 0 : digit));
  const posRef = React.useRef(start);
  const stripRef = React.useRef(null);

  const place = React.useCallback(
    (pos, animate) => {
      const strip = stripRef.current;
      if (!strip) return;
      strip.style.transition = animate ? `transform ${duration}ms ${EASE}` : "none";
      strip.style.transform = `translateY(${(-pos * 100) / (SETS * 10)}%)`;
    },
    [duration]
  );

  React.useLayoutEffect(() => {
    const current = posRef.current;
    const showing = ((current % 10) + 10) % 10;
    if (showing === digit) return;
    if (reduced) {
      posRef.current = MIDDLE + digit;
      place(posRef.current, false);
      return;
    }
    const up = trend > 0 || (trend === 0 && digit > showing);
    let target = up
      ? current + ((digit - showing + 10) % 10)
      : current - ((showing - digit + 10) % 10);

    if (target < 10 || target > SETS * 10 - 11) {
      const shift = Math.round((target - MIDDLE) / 10) * 10;
      const strip = stripRef.current;
      if (strip?.offsetHeight) {
        let visual = current;
        try {
          visual =
            -new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42 /
            (strip.offsetHeight / (SETS * 10));
        } catch {
          // Keep current visual offset fallback
        }
        strip.style.transition = "none";
        strip.style.transform = `translateY(${(-(visual - shift) * 100) / (SETS * 10)}%)`;
        void strip.offsetHeight;
      }
      target -= shift;
    }

    posRef.current = target;
    place(target, true);
  }, [digit, trend, reduced, place]);

  const settle = () => {
    posRef.current = MIDDLE + (((posRef.current % 10) + 10) % 10);
    place(posRef.current, false);
  };

  return (
    <span className="relative inline-block [clip-path:inset(0)]">
      <span className="invisible">{digit}</span>
      <span
        ref={stripRef}
        aria-hidden="true"
        onTransitionEnd={settle}
        className="absolute inset-x-0 top-0 block whitespace-pre text-center"
        style={{ transform: `translateY(${(-start * 100) / (SETS * 10)}%)` }}
      >
        {STRIP}
      </span>
    </span>
  );
});

function Place({ enter, children }) {
  const [entering] = React.useState(enter);
  return (
    <span
      className={cn(
        "inline-block",
        entering && "[clip-path:inset(0)] animate-[ui-col-in_400ms_cubic-bezier(0.16,1,0.3,1)_both]"
      )}
    >
      {children}
    </span>
  );
}

const NOTHING_NEW = new Set();

export function NumberRoll({
  value,
  format,
  locales = "en-IN",
  prefix = "",
  suffix = "",
  duration = 420,
  direction,
  className = "",
  ...props
}) {
  const reduced = useReducedMotion();
  const formatKey = format ? JSON.stringify(format) : "";
  const formatter = React.useMemo(
    () => new Intl.NumberFormat(locales, format),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locales, formatKey]
  );

  const write = (n) => (Number.isNaN(n) ? "–" : `${prefix}${formatter.format(n)}${suffix}`);
  const text = write(value);
  const cols = React.useMemo(() => buildColumns(text), [text]);

  const [last, setLast] = React.useState({
    text,
    cols,
    shown: value,
    moved: 0,
    entering: NOTHING_NEW,
    leaving: [],
  });

  let view = last;
  if (last.text !== text || !Object.is(last.shown, value)) {
    const before = new Set(last.cols.map((c) => c.key));
    const after = new Set(cols.map((c) => c.key));
    view = {
      text,
      cols,
      shown: value,
      moved: Math.sign(value - last.shown) || 0,
      entering: new Set(cols.filter((c) => !before.has(c.key)).map((c) => c.key)),
      leaving: reduced ? [] : last.cols.filter((c) => !after.has(c.key)),
    };
    setLast(view);
  }

  const trend = direction === "up" ? 1 : direction === "down" ? -1 : view.moved;

  React.useEffect(() => {
    if (!last.leaving.length) return undefined;
    const timer = window.setTimeout(() => {
      setLast((l) => ({ ...l, leaving: [] }));
    }, 360);
    return () => window.clearTimeout(timer);
  }, [last.leaving]);

  return (
    <span className={cn("inline-flex tabular-nums", className)} {...props}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline whitespace-pre">
        {view.leaving.map((c) => (
          <span
            key={`out-${c.key}`}
            className="inline-block [clip-path:inset(0)] animate-[ui-col-out_320ms_cubic-bezier(0.16,1,0.3,1)_forwards]"
          >
            {c.char}
          </span>
        ))}
        {cols.map((c) => {
          const isNew = view.entering.has(c.key);
          return (
            <Place key={c.key} enter={isNew && !reduced}>
              {c.digit === null ? (
                c.char
              ) : (
                <Digit
                  digit={c.digit}
                  trend={trend}
                  duration={duration}
                  reduced={reduced}
                  rollIn={isNew}
                />
              )}
            </Place>
          );
        })}
      </span>
    </span>
  );
}

export default NumberRoll;
