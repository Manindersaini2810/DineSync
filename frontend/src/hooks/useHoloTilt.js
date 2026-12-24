import { useCallback, useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

// Fixed spring constants matching the raw-WebGL2 HoloCard engine (bounce = 0.55)
const STEP = 1 / 240;
const BOUNCE = 0.55;
const ZETA = 0.98 - BOUNCE * 0.72; // 0.584 (under-damped overshoot)
const OMEGA = 13 - BOUNCE * 3;     // 11.35

function resolveMaxTilt(rect, strength) {
  if (strength === "off") return 0;
  if (strength === "card") return 8;
  if (strength === "subtle") return 2.2;
  // Auto-scale by card footprint so compact dish/table cards tilt playfully
  // while wide data tables and Recharts sheets stay sharp and readable.
  const longest = Math.max(rect.width, rect.height);
  if (longest <= 240) return 9;
  if (longest <= 390) return 5.2;
  if (longest <= 560) return 3.2;
  return 1.8;
}

function integrate(spring, target) {
  const a = -2 * ZETA * OMEGA * spring.v - OMEGA * OMEGA * (spring.x - target);
  spring.v += a * STEP;
  spring.x += spring.v * STEP;
}

/**
 * Lightweight under-damped spring tilt + guilloche diffraction foil driver.
 * Mirrors HoloCard's pointer tracking, spring overshoot, click impulse, and
 * Fresnel glare using direct CSS custom properties (zero WebGL contexts, zero
 * React re-renders per frame).
 */
export function useHoloTilt({ strength = "auto", enabled = true } = {}) {
  const reducedMotion = usePrefersReducedMotion();
  const nodeRef = useRef(null);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const activeRef = useRef(false);

  const stateRef = useRef({
    yaw: { x: 0, v: 0 },
    pitch: { x: 0, v: 0 },
    glow: { x: 0, v: 0 },
    aimX: 0,
    aimY: 0,
    targetYaw: 0,
    targetPitch: 0,
    px: 50,
    py: 50,
    maxTilt: 3,
    over: false,
  });

  const applyStyles = useCallback((el, s) => {
    const yawDeg = s.yaw.x;
    const pitchDeg = -s.pitch.x;
    const active = Math.max(0, Math.min(1, s.glow.x));
    const speed = Math.min(1, (Math.hypot(s.yaw.v, s.pitch.v) / 28));
    const angle = 115 + yawDeg * 7 - pitchDeg * 5;

    el.style.setProperty("--holo-px", `${s.px.toFixed(2)}%`);
    el.style.setProperty("--holo-py", `${s.py.toFixed(2)}%`);
    el.style.setProperty("--holo-angle", `${angle.toFixed(1)}deg`);
    el.style.setProperty("--holo-active", active.toFixed(3));
    el.style.setProperty("--holo-spark", (active * (0.45 + speed * 0.55)).toFixed(3));

    if (active > 0.004 || Math.abs(yawDeg) > 0.02 || Math.abs(pitchDeg) > 0.02) {
      el.style.transform = `perspective(1100px) rotateX(${pitchDeg.toFixed(2)}deg) rotateY(${yawDeg.toFixed(2)}deg)`;
    } else {
      el.style.transform = "";
    }
  }, []);

  const tick = useCallback(
    (now) => {
      rafRef.current = 0;
      const el = nodeRef.current;
      if (!el) return;

      const s = stateRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastRef.current) / 1000));
      lastRef.current = now;

      const targetGlow = s.over ? 1 : 0;
      const steps = Math.min(40, Math.max(1, Math.round(dt / STEP)));
      for (let i = 0; i < steps; i++) {
        integrate(s.yaw, s.targetYaw);
        integrate(s.pitch, s.targetPitch);
        integrate(s.glow, targetGlow);
      }

      applyStyles(el, s);

      const settled =
        !s.over &&
        Math.abs(s.yaw.x) < 0.02 &&
        Math.abs(s.yaw.v) < 0.05 &&
        Math.abs(s.pitch.x) < 0.02 &&
        Math.abs(s.pitch.v) < 0.05 &&
        Math.abs(s.glow.x) < 0.004 &&
        Math.abs(s.glow.v) < 0.01;

      if (settled) {
        s.yaw.x = 0;
        s.yaw.v = 0;
        s.pitch.x = 0;
        s.pitch.v = 0;
        s.glow.x = 0;
        s.glow.v = 0;
        el.style.transform = "";
        el.style.setProperty("--holo-active", "0");
        el.style.setProperty("--holo-spark", "0");
        el.removeAttribute("data-holo-live");
        activeRef.current = false;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    },
    [applyStyles]
  );

  const wake = useCallback(() => {
    if (rafRef.current || !nodeRef.current) return;
    activeRef.current = true;
    nodeRef.current.setAttribute("data-holo-live", "true");
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const isDisabled = !enabled || reducedMotion || strength === "off";

  const onPointerMove = useCallback(
    (e) => {
      if (isDisabled || e.pointerType === "touch") return;
      const el = nodeRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const s = stateRef.current;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..1
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1); // -1..1 (y up)
      s.aimX = Math.max(-1.1, Math.min(1.1, nx));
      s.aimY = Math.max(-1.1, Math.min(1.1, ny));
      s.px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      s.py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      s.maxTilt = resolveMaxTilt(rect, strength);
      s.targetYaw = s.aimX * s.maxTilt;
      s.targetPitch = s.aimY * s.maxTilt;
      s.over = true;
      wake();
    },
    [isDisabled, strength, wake]
  );

  const onPointerDown = useCallback(
    (e) => {
      if (isDisabled || e.pointerType === "touch") return;
      // Only impulse-kick when pressing card body (ignore form inputs/buttons/menus)
      if (e.target.closest("button, a, input, select, textarea, [role='menuitem']")) return;
      const s = stateRef.current;
      const kick = Math.min(18, s.maxTilt * 2.2);
      s.yaw.v += s.aimX * kick;
      s.pitch.v -= s.aimY * kick;
      wake();
    },
    [isDisabled, wake]
  );

  const onPointerLeave = useCallback(() => {
    const s = stateRef.current;
    s.over = false;
    s.targetYaw = 0;
    s.targetPitch = 0;
    if (!isDisabled) wake();
  }, [isDisabled, wake]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      const el = nodeRef.current;
      if (el) {
        el.style.transform = "";
        el.removeAttribute("data-holo-live");
      }
    };
  }, []);

  return {
    holoRef: nodeRef,
    holoHandlers: isDisabled
      ? {}
      : {
          onPointerMove,
          onPointerDown,
          onPointerLeave,
        },
  };
}

export default useHoloTilt;
