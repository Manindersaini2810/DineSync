import React, { createContext, useContext } from "react";
import TextEngine from "spring-text-engine";
import { cn } from "@/lib/utils";

/**
 * Shared context incremented whenever the user moves onto a new Card,
 * causing Pop Scale text inside that card to replay cleanly via spring-text-engine.
 */
export const CardMotionContext = createContext(0);

/**
 * "Pop Scale" spring-driven letter overshoot wrapper using spring-text-engine@0.1.5.
 * Exact props: mode="once", letterOut={{ opacity: 0, scale: 0 }},
 * letterIn={{ opacity: 1, scale: 1 }}, letterConfig={{ tension: 320, friction: 14 }},
 * letterStagger={25}.
 */
export function PopText({
  tag = "span",
  children,
  center = false,
  className = "",
  replayKey = 0,
}) {
  const cardTick = useContext(CardMotionContext);
  const text = typeof children === "string" ? children : String(children ?? "");

  return (
    <TextEngine
      key={`${text}-${cardTick}-${replayKey}`}
      tag={tag}
      mode="once"
      letterOut={{ opacity: 0, scale: 0 }}
      letterIn={{ opacity: 1, scale: 1 }}
      letterConfig={{ tension: 320, friction: 14 }}
      letterStagger={25}
      className={cn(center && "justify-center", className)}
    >
      {text}
    </TextEngine>
  );
}

// Keep CurtainHeading export name for drop-in compatibility across existing imports.
export const CurtainHeading = PopText;

export default PopText;
