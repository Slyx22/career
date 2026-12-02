"use client";

import { useEffect, useRef } from "react";

/**
 * "Converging Paths" — the hero's generative star map.
 *
 * Every particle is a career path: it wanders a slowly turning noise field,
 * the way a job search drifts, while a soft gravity well pulls it towards
 * one bright star, Sirius. Close to the star the paths warm from violet to
 * gold and are absorbed, then begin again at the edge. The trails build up
 * into faint luminous currents that always lead to the same point.
 *
 * Seeded, so it draws the same map every visit. Pauses off screen and in
 * background tabs; with reduced motion it draws one settled frame.
 */

const SEED = 1802; // Sirius, brightest star: any fixed seed would do.

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise on a seeded lattice.
function makeNoise(rand: () => number) {
  const size = 256;
  const perm = new Uint8Array(size * 2);
  const vals = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    perm[i] = i;
    vals[i] = rand();
  }
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < size; i++) perm[i + size] = perm[i];
  const at = (x: number, y: number) => vals[perm[(perm[x & 255] + y) & 511] & 255];
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// Brand colours: jacaranda, night blue, brass. Paths warm as they near the star.
const FAR = [139, 123, 240];
const MID = [90, 160, 230];
const NEAR = [240, 194, 122];
function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

type P = { x: number; y: number; px: number; py: number; life: number; speed: number };

export function StarField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const starRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rand = mulberry32(SEED);
    const noise = makeNoise(rand);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, star = { x: 0, y: 0 }, particles: P[] = [];
    let frame = 0, raf = 0, visible = true, t = 0;

    const spawn = (p?: P): P => {
      // Begin at a random edge, far from the star.
      const side = Math.floor(rand() * 4);
      const x = side === 0 ? 0 : side === 1 ? w : rand() * w;
      const y = side === 2 ? 0 : side === 3 ? h : rand() * h;
      const q = p ?? ({} as P);
      q.x = q.px = x;
      q.y = q.py = y;
      q.life = 0;
      q.speed = 0.6 + rand() * 0.9;
      return q;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = w < 768;
      star = narrow ? { x: w * 0.8, y: h * 0.16 } : { x: w * 0.74, y: h * 0.42 };
      if (starRef.current) {
        starRef.current.style.left = `${star.x}px`;
        starRef.current.style.top = `${star.y}px`;
      }
      const count = narrow ? 140 : Math.min(320, Math.round((w * h) / 4200));
      particles = Array.from({ length: count }, () => {
        const p = spawn();
        // Start scattered across the sky, not only at the edges.
        p.x = p.px = rand() * w;
        p.y = p.py = rand() * h;
        return p;
      });
      ctx.clearRect(0, 0, w, h);
    };

    const step = () => {
      t += 0.0016;
      // Fade old trails without painting over the page behind the canvas.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.045)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1;

      const maxD = Math.hypot(w, h);
      for (const p of particles) {
        const dx = star.x - p.x, dy = star.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        // The wandering: a turning noise field.
        const a = noise(p.x * 0.0028, p.y * 0.0028 + t * 6) * Math.PI * 4;
        // The pull: stronger as the path gets closer.
        const pull = 0.35 + 0.9 * (1 - d / maxD) ** 2;
        const vx = Math.cos(a) * (1 - pull * 0.6) + (dx / d) * pull;
        const vy = Math.sin(a) * (1 - pull * 0.6) + (dy / d) * pull;
        p.px = p.x;
        p.py = p.y;
        p.x += vx * p.speed;
        p.y += vy * p.speed;
        p.life++;

        const near = Math.max(0, 1 - d / (maxD * 0.55));
        const c = near < 0.5 ? mix(FAR, MID, near * 2) : mix(MID, NEAR, (near - 0.5) * 2);
        ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.1 + near * 0.28})`;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        if (d < 6 || p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20 || p.life > 2200) spawn(p);
      }

      ctx.globalCompositeOperation = "source-over";
      frame++;
    };

    const loop = () => {
      if (visible && !document.hidden) step();
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduce) {
      for (let i = 0; i < 260; i++) step();
    } else {
      raf = requestAnimationFrame(loop);
    }

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    let rt: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        resize();
        if (reduce) for (let i = 0; i < 260; i++) step();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className={className} aria-hidden="true">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      {/* The star itself: a DOM glow, so it never builds up on the canvas. */}
      <span ref={starRef} className="sirius-star" />
    </div>
  );
}
