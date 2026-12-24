/**
 * Holo Card — live spring physics, pointer tracking, gyro, and loop (verbatim JS port).
 */

import { foilIndex, sameSilhouette, shapeOf } from "@/data/holo-card-presets";
import { HoloRenderer } from "./renderer";

const srgbToLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const hexLinear = (hex) => [
  srgbToLinear(parseInt(hex.slice(1, 3), 16) / 255),
  srgbToLinear(parseInt(hex.slice(3, 5), 16) / 255),
  srgbToLinear(parseInt(hex.slice(5, 7), 16) / 255),
];

export const knobsOf = (s) => ({
  foilGain: s.foilGain,
  foilScale: s.foilScale,
  hue: s.hue,
  chroma: s.chroma,
  sparkle: s.sparkle,
  artFoil: s.artFoil,
  frameFoil: s.frameFoil,
  glare: s.glare,
  softness: s.softness,
  ambient: s.ambient,
  bloom: s.bloom,
  relief: s.relief,
  glow: s.glow,
});

export const colorsOf = (s) => ({
  foilTint: hexLinear(s.foilTint),
  light: hexLinear(s.lightColor),
  edge: hexLinear(s.edge),
  background: hexLinear(s.background),
  glow: hexLinear(s.glowColor),
});

const MAX_DPR = 2;
const MAX_PIXELS = 4.2e6;
const STEP = 1 / 240;
const FLIP_DRAG = 1.1;
const CARD_BOW = 0.3;
const DRAG_SLOP = 5;

const lerpColor = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const easeInOut = (t) => t * t * (3 - 2 * t);

const rotateHue = (c, a) => {
  const k = 0.57735;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dot = (c[0] + c[1] + c[2]) * k * (1 - cos);
  return [
    Math.max(0, c[0] * cos + (k * c[2] - k * c[1]) * sin + k * dot),
    Math.max(0, c[1] * cos + (k * c[0] - k * c[2]) * sin + k * dot),
    Math.max(0, c[2] * cos + (k * c[1] - k * c[0]) * sin + k * dot),
  ];
};

export class HoloCard {
  constructor(container, canvas, settings, isStatic = false, reducedMotion) {
    this.container = container;
    this.canvas = canvas;
    this.settings = settings;
    this.isStatic = isStatic;
    this.template = settings.template;
    this.shape = shapeOf(settings.template, settings.radius, settings.thickness);
    this.knobs = knobsOf(settings);
    this.colors = colorsOf(settings);
    this.foilA = foilIndex(settings.foil);
    this.foilB = this.foilA;
    this.foilMix = 1;
    this.foilFadeFrom = 0;
    this.sheetMix = 1;
    this.sheetFade = null;
    this.fade = null;
    this.pending = null;
    this.neverPrinted = true;

    this.yaw = { x: 0, v: 0 };
    this.pitch = { x: 0, v: 0 };
    this.flip = { x: 0, v: 0 };
    this.pop = { x: 1, v: 0 };
    this.flipTarget = 0;
    this.motion = 0;
    this.idleClock = 0;

    this.pointer = { x: 0, y: 0, over: false, lastMove: -1e9 };
    this.aim = { x: 0.15, y: 0.4 };
    this.drag = null;
    this.gyro = null;
    this.gyroAsked = false;
    this.gyroAim = { x: 0, y: 0 };
    this.held = null;

    this.raf = 0;
    this.last = performance.now();
    this.lastDrawn = 0;
    this.visible = true;
    this.disposed = false;
    this.camera = 3;
    this.cameraTarget = 3;
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.adaptive = 1;
    this.frameTimes = 0;
    this.frameCount = 0;

    this.reducedMotion =
      reducedMotion ?? window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    this.renderer = new HoloRenderer(canvas);
    if (this.renderer.software) this.adaptive = 0.5;
    this.renderer.setShape(this.shape);
    this.shapeKey = this.keyOf(settings);

    container.addEventListener("pointermove", this.onMove);
    container.addEventListener("pointerdown", this.onDown);
    container.addEventListener("pointerup", this.onUp);
    container.addEventListener("pointercancel", this.onUp);
    container.addEventListener("pointerleave", this.onLeave);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    if (!this.reducedMotion) window.addEventListener("deviceorientation", this.onOrientation);

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(container);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.wake();
    });
    this.intersectionObserver.observe(container);

    this.resize();
    this.camera = this.cameraTarget;
    this.wake();
  }

  setSettings(settings) {
    this.settings = settings;
    const nextFoil = foilIndex(settings.foil);
    if (nextFoil !== this.foilB) {
      this.foilA = this.foilMix >= 0.5 ? this.foilB : this.foilA;
      this.foilB = nextFoil;
      this.foilMix = 0;
      this.foilFadeFrom = performance.now();
    }
    const key = this.keyOf(settings);
    if (key !== this.shapeKey && !this.pending && settings.template === this.template) {
      this.shape = shapeOf(settings.template, settings.radius, settings.thickness);
      this.shapeKey = key;
      this.renderer.setShape(this.shape);
      this.updateCamera();
    }
    this.wake();
  }

  fadeLook(seconds) {
    this.fade = {
      start: performance.now(),
      dur: Math.max(1, seconds * 1000),
      knobs: { ...this.knobs },
      colors: { ...this.colors },
    };
    this.wake();
  }

  setSheets(sheets, opts) {
    const next = opts.settings.template;
    const shape = shapeOf(next, opts.settings.radius, opts.settings.thickness);
    const spin = !sameSilhouette(this.template, next);
    if (spin && !this.reducedMotion && !this.isStatic && !this.neverPrinted) {
      if (this.pending) {
        this.pending = { ...this.pending, sheets, shape, template: next };
      } else {
        this.pending = { sheets, shape, template: next, at: this.flipTarget + Math.PI / 2 };
        this.flipTarget += Math.PI * 2;
        this.flip.v += 7;
      }
      this.wake();
      return;
    }
    this.pending = null;
    this.printNow(sheets, shape, next, this.neverPrinted ? 0 : opts.fade);
    this.neverPrinted = false;
    this.wake();
  }

  printNow(sheets, shape, template, fade) {
    this.template = template;
    this.shape = shape;
    this.shapeKey = this.keyOf(this.settings);
    this.renderer.setShape(shape);
    if (fade > 0) {
      this.renderer.setSheets(sheets);
      this.sheetMix = 0;
      this.sheetFade = { start: performance.now(), dur: fade * 1000 };
    } else {
      this.renderer.setSheetsNoFade(sheets);
      this.sheetMix = 1;
      this.sheetFade = null;
    }
    this.updateCamera();
  }

  flipOver() {
    this.flipTarget += Math.PI;
    this.wake();
  }

  holdPose(pose) {
    this.held = pose;
    this.wake();
  }

  get software() {
    return this.renderer.software;
  }

  capture(width, height, target, transparent) {
    const renderer = this.renderer;
    renderer.finishNow();
    const prev = { w: this.canvas.width, h: this.canvas.height };
    renderer.resize(width, height);
    const cam = renderer.fitDistance(this.shape, width / height);
    renderer.draw(this.frameState(transparent), cam);
    target.drawImage(this.canvas, 0, 0, target.canvas.width, target.canvas.height);
    renderer.resize(prev.w, prev.h);
    this.renderNow();
  }

  renderNow() {
    this.renderer.draw(this.frameState(false), this.camera);
  }

  dispose() {
    this.disposed = true;
    this.visible = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    const c = this.container;
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointercancel", this.onUp);
    c.removeEventListener("pointerleave", this.onLeave);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    window.removeEventListener("deviceorientation", this.onOrientation);
    this.renderer.dispose();
  }

  keyOf(s) {
    return `${s.template}:${s.radius}:${s.thickness}`;
  }

  wake() {
    if (this.disposed || this.raf || !this.visible) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  resize = () => {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      MAX_DPR,
      Math.sqrt(MAX_PIXELS / (this.width * this.height))
    );
    this.dpr = Math.max(0.75, dpr * this.adaptive);
    this.renderer.resize(this.width * this.dpr, this.height * this.dpr);
    this.updateCamera();
    if (this.camera === 3) this.camera = this.cameraTarget;
    this.renderNow();
    this.wake();
  };

  updateCamera() {
    this.cameraTarget = this.renderer.fitDistance(this.shape, this.width / this.height);
  }

  cardRelative(clientX, clientY) {
    const rect = this.container.getBoundingClientRect();
    const px = clientX - rect.left - rect.width / 2;
    const py = -(clientY - rect.top - rect.height / 2);
    const pxPerUnit = (4.33 * (rect.height / 2)) / this.camera;
    return {
      x: px / ((this.shape.width / 2) * pxPerUnit),
      y: py / ((this.shape.height / 2) * pxPerUnit),
    };
  }

  onMove = (e) => {
    const p = this.cardRelative(e.clientX, e.clientY);
    this.pointer.x = p.x;
    this.pointer.y = p.y;
    this.pointer.over = true;
    this.pointer.lastMove = performance.now();
    if (this.drag && e.pointerId === this.drag.id) {
      const dx = e.clientX - this.drag.startX;
      if (Math.abs(dx) > DRAG_SLOP) this.drag.moved = true;
      if (this.drag.moved) {
        const rect = this.container.getBoundingClientRect();
        const pxPerUnit = (4.33 * (rect.height / 2)) / this.camera;
        const cardPx = this.shape.width * pxPerUnit;
        this.flipTarget = this.drag.startFlip + (dx / (cardPx * FLIP_DRAG)) * Math.PI;
      }
    }
    this.wake();
  };

  onDown = (e) => {
    this.askGyro();
    const p = this.cardRelative(e.clientX, e.clientY);
    if (Math.abs(p.x) > 1.06 || Math.abs(p.y) > 1.06) return;
    this.drag = { id: e.pointerId, startX: e.clientX, startFlip: this.flipTarget, moved: false };
    this.container.setPointerCapture?.(e.pointerId);
    this.pop.v -= 0.9;
    this.wake();
  };

  onUp = (e) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    this.container.releasePointerCapture?.(e.pointerId);
    if (d.moved) {
      const throwAhead = this.flipTarget + this.flip.v * 0.09;
      this.flipTarget = Math.round(throwAhead / Math.PI) * Math.PI;
    } else {
      this.yaw.v += this.pointer.x * 3.2;
      this.pitch.v -= this.pointer.y * 3.2;
    }
    this.wake();
  };

  onLeave = () => {
    if (this.drag) return;
    this.pointer.over = false;
    this.pointer.lastMove = performance.now();
    this.wake();
  };

  askGyro() {
    if (this.gyroAsked || this.reducedMotion || !this.settings.gyro) return;
    this.gyroAsked = true;
    const request = window.DeviceOrientationEvent?.requestPermission;
    if (request) void request().catch(() => "denied");
  }

  onOrientation = (e) => {
    if (e.beta === null || e.gamma === null || !this.settings.gyro) return;
    if (!this.gyro) this.gyro = { x: 0, y: 0, baseBeta: e.beta, baseGamma: e.gamma };
    const base = this.gyro.baseBeta ?? e.beta;
    this.gyroAim.x = Math.max(-1, Math.min(1, (e.gamma - this.gyro.baseGamma) / 24));
    this.gyroAim.y = Math.max(-1, Math.min(1, -(e.beta - base) / 24));
    this.gyro.x = this.gyroAim.x;
    this.gyro.y = this.gyroAim.y;
    this.wake();
  };

  onLost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  onRestored = () => {
    this.renderer.setup();
    this.wake();
  };

  integrate(s, target, omega, zeta) {
    const a = -2 * zeta * omega * s.v - omega * omega * (s.x - target);
    s.v += a * STEP;
    s.x += s.v * STEP;
  }

  stepPhysics(dt) {
    const s = this.settings;
    const maxTilt = (s.tilt * Math.PI) / 180;
    const untouched = !this.pointer.over && !this.drag;
    const quietFor = performance.now() - this.pointer.lastMove;

    let aimX = 0;
    let aimY = 0;
    const live = !this.reducedMotion && !this.isStatic;
    if (this.held) {
      aimX = this.held.yaw / (maxTilt || 1);
      aimY = this.held.pitch / (maxTilt || 1);
    } else if (!untouched) {
      aimX = Math.max(-1.25, Math.min(1.25, this.pointer.x));
      aimY = Math.max(-1.25, Math.min(1.25, this.pointer.y));
    } else if (this.gyro && s.gyro) {
      aimX = this.gyroAim.x;
      aimY = this.gyroAim.y;
    } else if (live && s.sway > 0 && quietFor > 500) {
      this.idleClock += dt;
      const t = this.idleClock;
      const fade = Math.min(1, (quietFor - 500) / 1400);
      aimX = Math.sin(t * 0.62) * 0.8 * s.sway * fade;
      aimY = Math.sin(t * 0.94 + 1.1) * 0.7 * s.sway * fade;
    }

    const aimEase = 1 - Math.exp(-dt * 9);
    this.aim.x += (aimX - this.aim.x) * aimEase;
    this.aim.y += (aimY - this.aim.y) * aimEase;

    const bounce = live ? s.bounce : 0;
    const zeta = 0.98 - bounce * 0.72;
    const omega = 13 - bounce * 3;
    const steps = Math.min(40, Math.round(dt / STEP));
    const targetYaw = aimX * maxTilt;
    const targetPitch = aimY * maxTilt;
    const popTarget = this.pointer.over || this.drag ? 1.035 : 1;
    const dragging = this.drag?.moved ?? false;
    for (let i = 0; i < steps; i++) {
      this.integrate(this.yaw, targetYaw, omega, zeta);
      this.integrate(this.pitch, targetPitch, omega, zeta);
      this.integrate(this.flip, this.flipTarget, dragging ? 22 : 8.5, dragging ? 0.9 : Math.max(0.5, zeta));
      this.integrate(this.pop, popTarget, 16, 0.5 + (1 - bounce) * 0.4);
    }

    const speed = Math.hypot(this.yaw.v, this.pitch.v) + Math.abs(this.flip.v) * 0.4;
    const moved = Math.min(1, speed * 0.5);
    this.motion += (moved - this.motion) * (1 - Math.exp(-dt * (moved > this.motion ? 14 : 3)));

    if (this.pending && this.flip.x >= this.pending.at) {
      const p = this.pending;
      this.pending = null;
      this.printNow(p.sheets, p.shape, p.template, 0);
    }
  }

  stepLook(now, dt) {
    const target = knobsOf(this.settings);
    const colors = colorsOf(this.settings);
    if (this.fade) {
      const t = Math.min(1, (now - this.fade.start) / this.fade.dur);
      const k = easeInOut(t);
      for (const key of Object.keys(target)) {
        this.knobs[key] = this.fade.knobs[key] + (target[key] - this.fade.knobs[key]) * k;
      }
      this.colors = {
        foilTint: lerpColor(this.fade.colors.foilTint, colors.foilTint, k),
        light: lerpColor(this.fade.colors.light, colors.light, k),
        edge: lerpColor(this.fade.colors.edge, colors.edge, k),
        background: lerpColor(this.fade.colors.background, colors.background, k),
        glow: lerpColor(this.fade.colors.glow, colors.glow, k),
      };
      if (t >= 1) this.fade = null;
    } else {
      const e = 1 - Math.exp(-dt * 16);
      for (const key of Object.keys(target)) {
        this.knobs[key] += (target[key] - this.knobs[key]) * e;
      }
      this.colors = {
        foilTint: lerpColor(this.colors.foilTint, colors.foilTint, e),
        light: lerpColor(this.colors.light, colors.light, e),
        edge: lerpColor(this.colors.edge, colors.edge, e),
        background: lerpColor(this.colors.background, colors.background, e),
        glow: lerpColor(this.colors.glow, colors.glow, e),
      };
    }
    if (this.foilMix < 1) {
      const t = Math.min(1, (now - this.foilFadeFrom) / 700);
      this.foilMix = easeInOut(t);
      if (t >= 1) {
        this.foilMix = 1;
        this.foilA = this.foilB;
      }
    }
    if (this.sheetFade) {
      const t = Math.min(1, (now - this.sheetFade.start) / this.sheetFade.dur);
      this.sheetMix = t;
      if (t >= 1) this.sheetFade = null;
    }
    this.camera += (this.cameraTarget - this.camera) * (1 - Math.exp(-dt * 6));
  }

  frameState(transparent) {
    const yaw = this.yaw.x + this.flip.x;
    const pitch = -this.pitch.x;
    const nx = Math.tan(this.yaw.x);
    const ny = Math.tan(this.pitch.x);
    const dist = Math.max(0.5, this.camera);
    const glareX = this.aim.x * (this.shape.width / 2);
    const glareY = this.aim.y * (this.shape.height / 2);
    const keyX = 2 * nx + glareX * (1 / dist + 2 * CARD_BOW);
    const keyY = 2 * ny + glareY * (1 / dist + 2 * CARD_BOW);

    const faceAngle = (this.yaw.x + this.pitch.x * 0.7) * 0.8;
    const glow = rotateHue(this.colors.glow, faceAngle * Math.min(1, this.knobs.chroma));
    const colors = { ...this.colors, glow };
    return {
      yaw,
      pitch,
      roll: 0,
      scale: this.pop.x,
      keyX,
      keyY,
      motion: this.motion,
      foilA: this.foilA,
      foilB: this.foilB,
      foilMix: this.foilMix,
      sheetMix: this.sheetMix,
      knobs: this.knobs,
      colors,
      transparent,
    };
  }

  watchFrameRate(dt) {
    if (this.adaptive <= 0.5) return;
    this.frameTimes += dt;
    this.frameCount++;
    if (this.frameCount < 45) return;
    const mean = this.frameTimes / this.frameCount;
    this.frameTimes = 0;
    this.frameCount = 0;
    if (mean > 1 / 34) {
      this.adaptive = Math.max(0.5, this.adaptive * 0.8);
      this.resize();
    }
  }

  settled() {
    const quiet =
      Math.abs(this.yaw.v) < 0.002 &&
      Math.abs(this.pitch.v) < 0.002 &&
      Math.abs(this.flip.v) < 0.002 &&
      Math.abs(this.flip.x - this.flipTarget) < 0.0005 &&
      Math.abs(this.pop.v) < 0.002 &&
      this.motion < 0.002;
    const faded = !this.fade && this.foilMix >= 1 && !this.sheetFade && !this.pending;
    const swayless = this.reducedMotion || this.isStatic || this.settings.sway <= 0;
    return quiet && faded && swayless && Math.abs(this.camera - this.cameraTarget) < 0.001;
  }

  tick = (now) => {
    this.raf = 0;
    if (this.disposed || !this.visible || this.renderer.contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    this.stepPhysics(dt);
    this.stepLook(now, dt);
    const drawn = this.renderer.drawPaced(this.frameState(false), this.camera);
    if (drawn) {
      this.watchFrameRate(this.lastDrawn ? Math.min(0.25, (now - this.lastDrawn) / 1000) : dt);
      this.lastDrawn = now;
    }
    if (!drawn || !this.settled()) this.raf = requestAnimationFrame(this.tick);
  };
}
