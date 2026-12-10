"use client";

import { useCallback, useEffect, useRef } from "react";

interface PropParticle {
  bx: number;
  by: number;
  bz: number;
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  radius: number;
}

const PALETTE = {
  teal: "#0B5D5D",
  ink: "#111827",
  stone: "#6B7280",
  terracotta: "#B85635",
} as const;

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildBurjKhalifaPoints(): PropParticle[] {
  const rand = createSeededRandom(20260828);
  const particles: PropParticle[] = [];

  const pushPoint = (
    bx: number,
    by: number,
    bz: number,
    color: string,
    radius = 1.45
  ) => {
    particles.push({
      bx,
      by,
      bz,
      ox: 0,
      oy: 0,
      oz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      color,
      radius,
    });
  };

  // Concentric Downtown lake plaza & podium rings around base (y = -1.16)
  const plazaRings = [
    { r: 0.92, count: 56, color: PALETTE.stone },
    { r: 0.68, count: 44, color: PALETTE.teal },
  ];
  for (const ring of plazaRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2;
      pushPoint(
        Math.cos(a) * ring.r,
        -1.16,
        Math.sin(a) * ring.r,
        ring.color,
        1.15
      );
    }
  }

  // Burj Khalifa Y-shaped tripartite geometry: 3 wings separated by 120 degrees
  // with 18 progressive spiral setback tiers climbing from -1.14 to +0.86, then central spire to +1.36.
  const wingAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const tiers = 18;
  const baseY = -1.14;
  const shaftTopY = 0.86;

  // Individual wing setback cutoffs mirror the iconic spiraling Burj Khalifa profile
  const wingHeights = [0.56, 0.72, 0.86];

  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const y0 = baseY + frac * (shaftTopY - baseY);
    const y1 =
      t === tiers - 1
        ? shaftTopY
        : baseY + ((t + 0.92) / (tiers - 1)) * (shaftTopY - baseY);

    // Core hexagonal shaft tapers smoothly with height
    const coreRadius = Math.max(0.055, 0.19 * (1 - frac * 0.76));
    const coreCorners = 6;
    for (let c = 0; c < coreCorners; c++) {
      const a = (c / coreCorners) * Math.PI * 2 + Math.PI / 6;
      const cx = Math.cos(a) * coreRadius;
      const cz = Math.sin(a) * coreRadius;
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const y = y0 + (s / steps) * (y1 - y0);
        pushPoint(cx, y, cz, t % 3 === 0 ? PALETTE.ink : PALETTE.teal, 1.35);
      }
    }

    // Horizontal observation/mechanical deck accent band at key tiers
    const isMechanicalBand = t === 4 || t === 9 || t === 14;

    // 3 sculpted semicircular-nosed Y-wings tapering out at different elevations
    for (let w = 0; w < 3; w++) {
      const angle = wingAngles[w];
      const ux = Math.cos(angle);
      const uz = Math.sin(angle);
      const px = -uz;
      const pz = ux;

      const wingMaxY = wingHeights[w];
      const wingProgress = (y0 - baseY) / (wingMaxY - baseY);
      if (wingProgress > 1.02) continue;

      // Sub-lobe step inward along each wing length
      const wingLength = Math.max(0.11, 0.62 * Math.pow(1 - Math.min(0.95, wingProgress), 0.78));
      const wingHalfWidth = Math.max(0.036, 0.135 * (1 - wingProgress * 0.62));

      // Vertical spine rib + parallel flank mullions along each wing
      const radialStations = Math.max(2, Math.round(wingLength * 9));
      for (let r = 1; r <= radialStations; r++) {
        const dist = coreRadius * 0.75 + (r / radialStations) * (wingLength - coreRadius * 0.5);
        const taperW = wingHalfWidth * (1 - (r / (radialStations + 1)) * 0.35);

        // Two vertical strips along each flank of the wing
        for (const side of [-1, 1]) {
          const wx = ux * dist + px * taperW * side;
          const wz = uz * dist + pz * taperW * side;
          for (let s = 0; s < 3; s++) {
            const y = y0 + (s / 3) * (y1 - y0);
            const isSetbackAccent = isMechanicalBand && s === 0 && r === radialStations;
            const color = isSetbackAccent
              ? PALETTE.terracotta
              : r === radialStations
                ? PALETTE.ink
                : s === 0
                  ? PALETTE.teal
                  : PALETTE.stone;
            pushPoint(wx, y, wz, color, isSetbackAccent ? 1.9 : 1.3);
          }
        }

        // Rounded nose spine of each wing
        if (r === radialStations) {
          for (let s = 0; s < 4; s++) {
            const y = y0 + (s / 4) * (y1 - y0);
            pushPoint(
              ux * (dist + taperW * 0.45),
              y,
              uz * (dist + taperW * 0.45),
              s === 0 ? PALETTE.terracotta : PALETTE.teal,
              s === 0 ? 1.8 : 1.5
            );
          }
        }
      }

      // Crisp horizontal setback cap outline where each terrace steps back
      if (t % 2 === 1) {
        const capPoints = 7;
        for (let k = 0; k <= capPoints; k++) {
          const d = coreRadius + (k / capPoints) * (wingLength - coreRadius);
          const halfW = wingHalfWidth * (1 - (k / (capPoints + 1)) * 0.4);
          pushPoint(ux * d + px * halfW, y1, uz * d + pz * halfW, PALETTE.ink, 1.35);
          pushPoint(ux * d - px * halfW, y1, uz * d - pz * halfW, PALETTE.ink, 1.35);
        }
      }
    }
  }

  // Upper tiered lantern & telescopic pinnacle spire (y = 0.86 to 1.36)
  for (let i = 0; i <= 42; i++) {
    const f = i / 42;
    const y = 0.86 + f * 0.5;
    const r = Math.max(0.008, 0.055 * (1 - f * 0.86));
    const count = f > 0.72 ? 2 : 4;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + f * 1.4;
      pushPoint(
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
        f > 0.9 ? PALETTE.terracotta : f > 0.45 ? PALETTE.ink : PALETTE.teal,
        f > 0.94 ? 2.1 : 1.35
      );
    }
  }

  // Interior glass-mullion glitter points for clean 3D silhouette density up to ~1,750 particles
  while (particles.length < 1750) {
    const y = -1.1 + rand() * 1.9;
    const progress = (y - baseY) / (shaftTopY - baseY);
    const wing = Math.floor(rand() * 3);
    const angle = wingAngles[wing];
    const maxLen = Math.max(0.06, 0.55 * Math.pow(1 - Math.min(0.95, progress), 0.85));
    const d = rand() * maxLen;
    const lateral = (rand() - 0.5) * 0.14 * (1 - progress * 0.6);
    const ux = Math.cos(angle);
    const uz = Math.sin(angle);
    const bx = ux * d - uz * lateral;
    const bz = uz * d + ux * lateral;
    const pick = rand();
    const color =
      pick < 0.5
        ? PALETTE.teal
        : pick < 0.8
          ? PALETTE.ink
          : pick < 0.93
            ? PALETTE.stone
            : PALETTE.terracotta;
    pushPoint(bx, y, bz, color, 1.1 + rand() * 0.55);
  }

  return particles;
}

export function HeroPropScatter() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<PropParticle[]>(buildBurjKhalifaPoints());
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const triggerScatterBurst = useCallback(() => {
    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const mag = Math.hypot(p.bx, p.by, p.bz) || 0.35;
      const strength = 0.22 + (i % 7) * 0.025;
      p.vx += (p.bx / mag) * strength + ((i % 5) - 2) * 0.018;
      p.vy += (p.by / mag) * strength + ((i % 3) - 1) * 0.018;
      p.vz += (p.bz / mag) * strength;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = canvas.clientWidth || 480;
    let height = canvas.clientHeight || 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      if (!canvas) return;
      width = Math.max(1, canvas.clientWidth || 480);
      height = Math.max(1, canvas.clientHeight || 360);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    syncSize();
    const resizeObserver =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => syncSize())
        : null;
    resizeObserver?.observe(canvas);

    let yaw = -0.5;
    const pitch = 0.16;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    let rafId = 0;

    const renderFrame = () => {
      if (!reducedMotion) {
        yaw += 0.0032;
      }

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const scale = Math.min(width, height) * 0.37;
      const camZ = 4.9;
      const cx = width * 0.5;
      const cy = height * 0.54;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      const pointer = pointerRef.current;
      const projected: { sx: number; sy: number; depth: number; r: number; color: string }[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Damped spring back to Burj Khalifa silhouette
        p.vx += -p.ox * 0.085;
        p.vy += -p.oy * 0.085;
        p.vz += -p.oz * 0.085;
        p.vx *= 0.84;
        p.vy *= 0.84;
        p.vz *= 0.84;
        p.ox += p.vx;
        p.oy += p.vy;
        p.oz += p.vz;

        const px = p.bx + p.ox;
        const py = p.by + p.oy;
        const pz = p.bz + p.oz;

        // Rotate around Y then X
        const rx = px * cosY - pz * sinY;
        const rz1 = px * sinY + pz * cosY;
        const ry = py * cosP - rz1 * sinP;
        const rz = py * sinP + rz1 * cosP;

        const perspective = camZ / Math.max(1.2, camZ - rz);
        const sx = cx + rx * scale * perspective;
        const sy = cy - ry * scale * perspective;

        if (pointer.active) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const dist = Math.hypot(dx, dy);
          const scatterRadius = 80;
          if (dist < scatterRadius && dist > 0.5) {
            const force = (1 - dist / scatterRadius) * 0.085;
            p.vx += (dx / dist) * force;
            p.vy -= (dy / dist) * force;
            p.vz += (i % 2 === 0 ? 1 : -1) * force * 0.6;
          }
        }

        projected.push({
          sx,
          sy,
          depth: rz,
          r: p.radius * perspective,
          color: p.color,
        });
      }

      projected.sort((a, b) => a.depth - b.depth);

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const alpha = Math.max(0.45, Math.min(1, 0.74 + pt.depth * 0.25));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, Math.max(0.75, pt.r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <div className="relative h-full w-full select-none overflow-hidden rounded-2xl border border-[#E6E4DF] bg-[#F7F7F5] shadow-corporate-card">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Interactive 3D Burj Khalifa particle sculpture"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            active: true,
          };
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
        }}
        onClick={triggerScatterBurst}
        className="block h-full w-full cursor-pointer"
      />

      <button
        type="button"
        onClick={triggerScatterBurst}
        className="btn-tactile absolute right-4 top-4 rounded-full border border-[#E6E4DF] bg-white/95 px-3 py-1 text-xs font-semibold text-[#111827] backdrop-blur-sm hover:border-[#0B5D5D] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
      >
        Scatter
      </button>
    </div>
  );
}
