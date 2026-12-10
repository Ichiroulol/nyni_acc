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

function buildDubaiPropPoints(): PropParticle[] {
  const rand = createSeededRandom(20261210);
  const particles: PropParticle[] = [];

  const pushPoint = (
    bx: number,
    by: number,
    bz: number,
    color: string,
    radius = 1.6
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

  const addBoxEdges = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    stepsPerEdge: number,
    edgeColor: string
  ) => {
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    const corners = [
      [-hw, -hh, -hd],
      [hw, -hh, -hd],
      [hw, -hh, hd],
      [-hw, -hh, hd],
      [-hw, hh, -hd],
      [hw, hh, -hd],
      [hw, hh, hd],
      [-hw, hh, hd],
    ];
    const edges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (const [a, b] of edges) {
      const p1 = corners[a];
      const p2 = corners[b];
      for (let i = 0; i <= stepsPerEdge; i++) {
        const t = i / stepsPerEdge;
        pushPoint(
          cx + p1[0] + (p2[0] - p1[0]) * t,
          cy + p1[1] + (p2[1] - p1[1]) * t,
          cz + p1[2] + (p2[2] - p1[2]) * t,
          edgeColor,
          1.7
        );
      }
    }
  };

  // Base architectural podium plinth
  addBoxEdges(0, -0.92, 0, 1.85, 0.28, 1.45, 16, PALETTE.stone);
  for (let gx = -0.82; gx <= 0.82; gx += 0.205) {
    for (let gz = -0.64; gz <= 0.64; gz += 0.21) {
      pushPoint(gx, -1.06, gz, PALETTE.stone, 1.2);
    }
  }

  // Main stepped Dubai residential tower tiers
  addBoxEdges(0, -0.22, 0, 1.22, 1.12, 0.96, 16, PALETTE.teal);
  addBoxEdges(0, 0.56, 0, 0.94, 0.48, 0.78, 14, PALETTE.ink);
  addBoxEdges(0, 0.94, 0, 0.64, 0.28, 0.56, 12, PALETTE.teal);

  // Facade floor plates & terracotta window-bay accents
  const tiers = [
    { yMin: -0.74, yMax: 0.3, hw: 0.58, hd: 0.45, floors: 7 },
    { yMin: 0.36, yMax: 0.78, hw: 0.44, hd: 0.36, floors: 4 },
  ];

  for (const tier of tiers) {
    for (let f = 0; f < tier.floors; f++) {
      const y = tier.yMin + (f / Math.max(1, tier.floors - 1)) * (tier.yMax - tier.yMin);
      for (let i = -3; i <= 3; i++) {
        const x = (i / 3) * tier.hw;
        const accent = rand() < 0.14;
        const color = accent ? PALETTE.terracotta : f % 2 === 0 ? PALETTE.teal : PALETTE.ink;
        pushPoint(x, y, tier.hd, color, accent ? 2.0 : 1.45);
        pushPoint(x, y, -tier.hd, color, accent ? 2.0 : 1.45);
      }
      for (let j = -2; j <= 2; j++) {
        const z = (j / 2) * tier.hd;
        const accent = rand() < 0.14;
        const color = accent ? PALETTE.terracotta : PALETTE.stone;
        pushPoint(tier.hw, y, z, color, accent ? 1.9 : 1.4);
        pushPoint(-tier.hw, y, z, color, accent ? 1.9 : 1.4);
      }
    }
  }

  // Subtle PropSearch entrance archway on front podium face
  for (let i = 0; i <= 20; i++) {
    const theta = (i / 20) * Math.PI;
    const ax = Math.cos(theta) * 0.28;
    const ay = -0.78 + Math.sin(theta) * 0.32;
    pushPoint(ax, ay, 0.49, PALETTE.terracotta, 1.9);
  }

  // Interior volumetric particles for sculptural 3D weight
  while (particles.length < 950) {
    const y = -0.75 + rand() * 1.55;
    const narrow = y > 0.32 ? 0.4 : 0.54;
    const x = (rand() * 2 - 1) * narrow;
    const z = (rand() * 2 - 1) * (narrow * 0.8);
    const pick = rand();
    const color =
      pick < 0.52 ? PALETTE.teal : pick < 0.82 ? PALETTE.ink : pick < 0.92 ? PALETTE.stone : PALETTE.terracotta;
    pushPoint(x, y, z, color, 1.2 + rand() * 0.7);
  }

  return particles;
}

export function HeroPropScatter() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<PropParticle[]>(buildDubaiPropPoints());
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
      p.vx += (p.bx / mag) * strength + ((i % 5) - 2) * 0.02;
      p.vy += (p.by / mag) * strength + ((i % 3) - 1) * 0.02;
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

    let yaw = -0.55;
    const pitch = 0.28;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    let rafId = 0;

    const renderFrame = () => {
      if (!reducedMotion) {
        yaw += 0.0035;
      }

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const scale = Math.min(width, height) * 0.36;
      const camZ = 4.6;
      const cx = width * 0.5;
      const cy = height * 0.46;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      const pointer = pointerRef.current;
      const projected: { sx: number; sy: number; depth: number; r: number; color: string }[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Damped spring back to architectural rest shape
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
          const scatterRadius = 78;
          if (dist < scatterRadius && dist > 0.5) {
            const force = (1 - dist / scatterRadius) * 0.085;
            p.vx += (dx / dist) * force;
            p.vy -= (dy / dist) * force;
            p.vz += ((i % 2 === 0 ? 1 : -1) * force) * 0.6;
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
        const alpha = Math.max(0.42, Math.min(1, 0.72 + pt.depth * 0.25));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, Math.max(0.8, pt.r), 0, Math.PI * 2);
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
        aria-label="Interactive 3D Dubai property particle sculpture"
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

      <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl border border-[#E6E4DF] bg-white/95 px-4 py-3 backdrop-blur-sm shadow-corporate-card">
        <p className="text-xs font-semibold text-[#111827]">
          JLT Cluster D · Verified Dubai Property
        </p>
        <p className="mt-1 tabular-nums font-mono text-xs text-[#4B5563]">
          Move cursor or tap to scatter · AED 5,200/mo true cost
        </p>
      </div>
    </div>
  );
}
