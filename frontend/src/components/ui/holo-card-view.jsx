import React, { useEffect, useRef } from "react";
import { HoloCard } from "@/lib/holo-card/engine";
import { composeCard, prepareFonts } from "@/lib/holo-card/compose";
import { shapeOf } from "@/data/holo-card-presets";

// Exact default Totality holographic foil settings & text (verbatim from specification).
export const DEFAULT_HOLO_SETTINGS = {
  template: "fullart",
  art: "sigil",
  foil: "guilloche",
  foilGain: 1,
  foilScale: 1.45,
  hue: 96,
  chroma: 1.1,
  sparkle: 0.2,
  artFoil: 1,
  frameFoil: 1,
  foilTint: "#ffffff",
  glare: 0.85,
  softness: 0.5,
  ambient: 0.9,
  bloom: 0.7,
  lightColor: "#ffffff",
  tilt: 16,
  bounce: 0.55,
  sway: 0.6,
  gyro: true,
  stock: "#07110f",
  ink: "#dcfff1",
  edge: "#123d33",
  finish: "foil",
  radius: 0.064,
  thickness: 0.016,
  relief: 1,
  artZoom: 1.43,
  artX: 0.52,
  artY: 0,
  background: "#07070c",
  glowColor: "#3dffb0",
  glow: 0.8,
};

export const DEFAULT_HOLO_TEXT = {
  eyebrow: "One night only",
  title: "Totality",
  subtitle: "Four minutes without a sun.",
  number: "IV/XII",
};

/**
 * Interactive raw-WebGL2 holographic foil card filling its parent container.
 */
export function HoloCardView({
  settings = DEFAULT_HOLO_SETTINGS,
  text = DEFAULT_HOLO_TEXT,
  className = "",
}) {
  const stageRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    let cancelled = false;
    let card = null;
    let canvas = null;

    document.body.style.setProperty("--font-general", '"General Sans"');

    void (async () => {
      await prepareFonts();
      if (cancelled) return;
      canvas = document.createElement("canvas");
      canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
      stage.appendChild(canvas);
      try {
        card = new HoloCard(stage, canvas, settings);
      } catch {
        canvas.remove();
        canvas = null;
        stage.textContent = "This card needs WebGL2.";
        return;
      }
      const shape = shapeOf(settings.template, settings.radius, settings.thickness);
      const sheets = composeCard({ settings, text, upload: null }, shape);
      card.setSheets(sheets, { settings, fade: 0 });
    })().catch((err) => console.error("Holo card:", err));

    return () => {
      cancelled = true;
      card?.dispose();
      canvas?.remove();
    };
  }, [settings, text]);

  return (
    <div
      ref={stageRef}
      className={`holo-stage relative h-full w-full ${className}`}
    />
  );
}

export default HoloCardView;
