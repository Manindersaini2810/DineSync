import React, { Suspense, lazy, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CurtainHeading } from "@/components/ui/curtain-heading";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SpotlightCard } from "@/components/ui/spotlight-card";

const HoloCardView = lazy(() => import("@/components/ui/holo-card-view"));

const SCENE_OPTIONS = [
  { value: "foil", label: "Foil card" },
  { value: "spotlight", label: "Spotlight" },
  { value: "wave", label: "Flow wave" },
];

/**
 * DineSync Live Showcase — switches cleanly between the verbatim 1:1 raw-WebGL2
 * Totality holographic foil card and the Three.js r0.143.0 Flow Wave scene
 * so only one heavy WebGL context runs at a time.
 */
export function Showcase() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramScene = searchParams.get("scene");
  const initialMode =
    paramScene === "wave" || paramScene === "spotlight" ? paramScene : "foil";
  const [mode, setMode] = useState(initialMode);

  const handleModeChange = (next) => {
    setMode(next);
    setSearchParams(next === "foil" ? {} : { scene: next }, { replace: true });
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-midnight text-foreground">
      {mode === "wave" ? (
        <iframe
          src="/flow-wave.html"
          title="DineSync Flow Wave interactive scene"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : mode === "spotlight" ? (
        <div className="flex h-full w-full items-center justify-center px-6">
          <SpotlightCard className="w-full max-w-sm" />
        </div>
      ) : (
        <div className="absolute inset-0 h-full w-full">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                Loading holographic card...
              </div>
            }
          >
            <HoloCardView />
          </Suspense>
        </div>
      )}

      {/* Minimal floating top bar */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <Button asChild variant="secondary" size="sm">
            <Link to="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </Link>
          </Button>
          <div className="hidden sm:flex items-center gap-2">
            <img src="/logo.svg" alt="DineSync" className="h-6 w-6 rounded-md" />
            <span className="font-display text-lg text-foreground">DineSync</span>
          </div>
        </div>

        <div className="pointer-events-auto">
          <SegmentedControl
            label="Showcase scene"
            options={SCENE_OPTIONS}
            value={mode}
            onValueChange={handleModeChange}
            tone="lime"
          />
        </div>

        {mode === "wave" ? (
          <Button asChild variant="secondary" size="sm" className="pointer-events-auto">
            <a href="/flow-wave.html" target="_blank" rel="noreferrer">
              Standalone
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        ) : (
          <div className="hidden sm:block text-[11px] text-muted">
            {mode === "spotlight"
              ? "Move cursor across card"
              : "Move cursor to tilt · drag to flip"}
          </div>
        )}
      </header>

      {/* Editorial headline only over Flow Wave so the Foil Card stays uncluttered */}
      {mode === "wave" && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-10 flex flex-col items-center px-6 text-center sm:top-28">
          <CurtainHeading
            tag="h1"
            center
            className="font-display text-4xl sm:text-6xl font-normal leading-[1.06] tracking-[-0.025em] text-foreground"
          >
            Service in motion
          </CurtainHeading>
          <CurtainHeading
            tag="h2"
            center
            className="mt-3 max-w-xl font-sans text-sm sm:text-base font-normal text-muted"
          >
            Fake order protection and offline-safe cloud sync for modern dining rooms.
          </CurtainHeading>
        </div>
      )}
    </div>
  );
}

export default Showcase;
