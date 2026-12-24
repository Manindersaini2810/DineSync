import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CurtainHeading } from "@/components/ui/curtain-heading";
import { Button } from "@/components/ui/button";

/**
 * DineSync Live Showcase — hosts the exact verbatim Three.js r0.143.0 Flow Wave scene
 * in an interactive full-viewport frame so scroll dive, cursor parting, and bloom render natively.
 */
export function Showcase() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-midnight text-foreground">
      {/* Live verbatim Flow Wave WebGL scene (Three.js r0.143.0 + postprocessing) */}
      <iframe
        src="/flow-wave.html"
        title="DineSync Flow Wave interactive scene"
        className="absolute inset-0 h-full w-full border-0"
      />

      {/* Minimal floating top bar */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex h-16 items-center justify-between px-4 sm:px-6">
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

        <Button asChild variant="secondary" size="sm" className="pointer-events-auto">
          <a href="/flow-wave.html" target="_blank" rel="noreferrer">
            Standalone
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </header>

      {/* Centered editorial headline with Curtain Up spring motion (pointer-events-none so canvas & scroll stay live) */}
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
    </div>
  );
}

export default Showcase;
