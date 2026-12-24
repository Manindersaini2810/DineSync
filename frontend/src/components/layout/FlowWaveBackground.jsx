import React, { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Persistent site-wide green Flow Wave background layer.
 * Mounted once above <Routes> so the WebGL scene stays alive across navigation
 * and mirrors parent scroll + cursor movement without stealing pointer events.
 */
export function FlowWaveBackground() {
  const frameRef = useRef(null);
  const { pathname } = useLocation();
  const isShowcase = pathname === "/showcase";

  useEffect(() => {
    if (isShowcase) return undefined;

    const send = (payload) => {
      const win = frameRef.current?.contentWindow;
      if (win) {
        win.postMessage({ type: "ds-wave-input", ...payload }, "*");
      }
    };

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      send({ scroll: progress });
    };

    const onMouseMove = (e) => {
      send({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -((e.clientY / window.innerHeight) * 2 - 1),
        active: true,
      });
    };

    const onMouseOut = () => {
      send({ active: false });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseout", onMouseOut);
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseout", onMouseOut);
    };
  }, [isShowcase]);

  // Showcase renders its own full-interaction /flow-wave.html instance
  if (isShowcase) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-midnight"
    >
      <iframe
        ref={frameRef}
        src="/flow-wave.html?bg=1"
        title=""
        tabIndex={-1}
        className="h-full w-full border-0 opacity-90"
      />
      <div className="ds-wave-scrim absolute inset-0" />
    </div>
  );
}

export default FlowWaveBackground;
