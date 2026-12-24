/**
 * Holo Card — the card as real geometry.
 * Units: the card's long edge is 1. Pure maths — no GL, no DOM.
 */

export const VERTEX_STRIDE = 8;

const CORNER_STEPS = 14;
const EDGE_STEPS = 6;

const line = (out, ax, ay, bx, by, skipFirst = false) => {
  const steps = EDGE_STEPS;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dy / len;
  const ny = -dx / len;
  for (let i = skipFirst ? 1 : 0; i < steps; i++) {
    const t = i / steps;
    out.push({ x: ax + dx * t, y: ay + dy * t, nx, ny });
  }
};

const corner = (out, cx, cy, r, from) => {
  for (let i = 0; i < CORNER_STEPS; i++) {
    const a = from + (i / CORNER_STEPS) * (Math.PI / 2);
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    out.push({ x: cx + nx * r, y: cy + ny * r, nx, ny });
  }
};

const bite = (out, cx, cy, r, from) => {
  const steps = CORNER_STEPS * 2;
  for (let i = 0; i <= steps; i++) {
    const a = from - (i / steps) * Math.PI;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    out.push({
      x: cx + dx * r,
      y: cy + dy * r,
      nx: -dx,
      ny: -dy,
      bite: { cx, cy, r, side: Math.sign(cy) },
    });
  }
};

const outerContour = (s) => {
  const hw = s.width / 2;
  const hh = s.height / 2;
  const r = Math.min(s.radius, hw, hh);
  const out = [];
  const n = s.notch;
  if (n) {
    line(out, -hw + r, -hh, n.x - n.radius, -hh);
    bite(out, n.x, -hh, n.radius, Math.PI);
    line(out, n.x + n.radius, -hh, hw - r, -hh, true);
  } else {
    line(out, -hw + r, -hh, hw - r, -hh);
  }
  corner(out, hw - r, -hh + r, r, -Math.PI / 2);
  line(out, hw, -hh + r, hw, hh - r);
  corner(out, hw - r, hh - r, r, 0);
  if (n) {
    line(out, hw - r, hh, n.x + n.radius, hh);
    bite(out, n.x, hh, n.radius, 0);
    line(out, n.x - n.radius, hh, -hw + r, hh, true);
  } else {
    line(out, hw - r, hh, -hw + r, hh);
  }
  corner(out, -hw + r, hh - r, r, Math.PI / 2);
  line(out, -hw, hh - r, -hw, -hh + r);
  corner(out, -hw + r, -hh + r, r, Math.PI);
  return out;
};

const slotContour = (slot) => {
  const hw = slot.width / 2;
  const r = slot.height / 2;
  const out = [];
  const steps = CORNER_STEPS;
  const arc = (cx, from) => {
    for (let i = 0; i <= steps; i++) {
      const a = from - (i / steps) * Math.PI;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      out.push({ x: cx + dx * r, y: slot.y + dy * r, nx: -dx, ny: -dy });
    }
  };
  arc(hw - r, Math.PI / 2);
  arc(-hw + r, -Math.PI / 2);
  return out;
};

const insetPoint = (p, by) => {
  const x = p.x - p.nx * by;
  const y = p.y - p.ny * by;
  if (!p.bite || by <= 0) return { x, y };
  const { cx, cy, r, side } = p.bite;
  const edgeY = cy - side * by;
  if (side > 0 ? y < edgeY : y > edgeY) return { x, y };
  const reach = Math.sqrt(Math.max(0, (r + by) ** 2 - by * by));
  return { x: cx + Math.sign(p.x - cx) * reach, y: edgeY };
};

const inset = (points, by) =>
  points.map((p) => ({ ...insetPoint(p, by), nx: p.nx, ny: p.ny }));

const cross = (a, b, c) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const triangulate = (poly) => {
  const order = poly.map((_, i) => i);
  const out = [];
  let guard = poly.length * poly.length;
  const eps = 1e-12;
  while (order.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < order.length; i++) {
      const ia = order[(i + order.length - 1) % order.length];
      const ib = order[i];
      const ic = order[(i + 1) % order.length];
      const a = poly[ia];
      const b = poly[ib];
      const c = poly[ic];
      const turn = cross(a, b, c);
      if (Math.abs(turn) <= eps && (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) >= 0) {
        order.splice(i, 1);
        clipped = true;
        break;
      }
      if (turn <= eps) continue;
      let blocked = false;
      for (const k of order) {
        if (k === ia || k === ib || k === ic) continue;
        const p = poly[k];
        const samePos = (q) => Math.abs(p.x - q.x) < 1e-7 && Math.abs(p.y - q.y) < 1e-7;
        if (samePos(a) || samePos(b) || samePos(c)) continue;
        if (cross(a, b, p) > eps && cross(b, c, p) > eps && cross(c, a, p) > eps) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      out.push(ia, ib, ic);
      order.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (order.length === 3) out.push(order[0], order[1], order[2]);
  return out;
};

const keyhole = (outer, hole) => {
  let top = 0;
  hole.forEach((p, i) => {
    if (p.y > hole[top].y) top = i;
  });
  let near = 0;
  let best = Infinity;
  outer.forEach((p, i) => {
    if (p.y < hole[top].y) return;
    const d = Math.hypot(p.x - hole[top].x, p.y - hole[top].y);
    if (d < best) {
      best = d;
      near = i;
    }
  });
  const rotated = [...hole.slice(top), ...hole.slice(0, top)];
  return [
    ...outer.slice(0, near + 1),
    ...rotated,
    rotated[0],
    outer[near],
    ...outer.slice(near + 1),
  ];
};

const BEVEL = 0.9;
const BEVEL_RINGS = [
  { inset: 1, depth: 0, out: 0 },
  { inset: 0.62, depth: 0.1, out: 0.42 },
  { inset: 0.26, depth: 0.42, out: 0.8 },
  { inset: 0, depth: 1, out: 1 },
];

export const buildCardMesh = (shape) => {
  const halfT = shape.thickness / 2;
  const bevel = Math.min(shape.thickness * BEVEL, halfT * 0.92, shape.radius * 0.8);
  const outer = outerContour(shape);
  const hole = shape.slot ? slotContour(shape.slot) : null;
  const contours = hole ? [outer, hole] : [outer];

  const vertices = [];
  const faceIdx = { front: [], back: [], edge: [] };
  let count = 0;
  const push = (x, y, z, nx, ny, nz, u, v) => {
    vertices.push(x, y, z, nx, ny, nz, u, v);
    return count++;
  };
  const uFront = (x) => x / shape.width + 0.5;
  const uBack = (x) => 0.5 - x / shape.width;
  const vOf = (y) => y / shape.height + 0.5;

  const faceOuter = inset(outer, bevel);
  const facePoly = hole ? keyhole(faceOuter, inset(hole, bevel)) : faceOuter;
  const tris = triangulate(facePoly);
  const frontBase = count;
  for (const p of facePoly) push(p.x, p.y, halfT, 0, 0, 1, uFront(p.x), vOf(p.y));
  for (const i of tris) faceIdx.front.push(frontBase + i);
  const backBase = count;
  for (const p of facePoly) push(p.x, p.y, -halfT, 0, 0, -1, uBack(p.x), vOf(p.y));
  for (let i = 0; i < tris.length; i += 3) {
    faceIdx.back.push(backBase + tris[i], backBase + tris[i + 2], backBase + tris[i + 1]);
  }

  const strip = (a, b, n, target, flip) => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const q = [a + i, a + j, b + j, b + i];
      if (flip) target.push(q[0], q[2], q[1], q[0], q[3], q[2]);
      else target.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  };

  for (const contour of contours) {
    const n = contour.length;
    const isHole = contour === hole;
    const frontRings = [];
    const backRings = [];
    for (const ring of BEVEL_RINGS) {
      const base = count;
      frontRings.push(base);
      for (const p of contour) {
        const { x, y } = insetPoint(p, bevel * ring.inset);
        const len = Math.hypot(ring.out, 1 - ring.out) || 1;
        push(
          x,
          y,
          halfT - bevel * ring.depth,
          (p.nx * ring.out) / len,
          (p.ny * ring.out) / len,
          (1 - ring.out) / len,
          uFront(x),
          vOf(y)
        );
      }
    }
    for (const ring of BEVEL_RINGS) {
      const base = count;
      backRings.push(base);
      for (const p of contour) {
        const { x, y } = insetPoint(p, bevel * ring.inset);
        const len = Math.hypot(ring.out, 1 - ring.out) || 1;
        push(
          x,
          y,
          -halfT + bevel * ring.depth,
          (p.nx * ring.out) / len,
          (p.ny * ring.out) / len,
          -(1 - ring.out) / len,
          uBack(x),
          vOf(y)
        );
      }
    }
    for (let r = 0; r < BEVEL_RINGS.length - 1; r++) {
      strip(frontRings[r], frontRings[r + 1], n, faceIdx.front, isHole);
      strip(backRings[r], backRings[r + 1], n, faceIdx.back, !isHole);
    }
    const wallTop = count;
    for (const p of contour) push(p.x, p.y, halfT - bevel, p.nx, p.ny, 0, 0, 1);
    const wallBottom = count;
    for (const p of contour) push(p.x, p.y, -halfT + bevel, p.nx, p.ny, 0, 0, 0);
    strip(wallBottom, wallTop, n, faceIdx.edge, isHole);
  }

  const indices = new Uint32Array(faceIdx.front.length + faceIdx.back.length + faceIdx.edge.length);
  indices.set(faceIdx.front, 0);
  indices.set(faceIdx.back, faceIdx.front.length);
  indices.set(faceIdx.edge, faceIdx.front.length + faceIdx.back.length);
  return {
    vertices: new Float32Array(vertices),
    indices,
    ranges: {
      front: { first: 0, count: faceIdx.front.length },
      back: { first: faceIdx.front.length, count: faceIdx.back.length },
      edge: { first: faceIdx.front.length + faceIdx.back.length, count: faceIdx.edge.length },
    },
  };
};
