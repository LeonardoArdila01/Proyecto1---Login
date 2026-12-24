"use client";

import { useEffect, useRef } from "react";
import type { ParticleKind, ParticleShape, SeasonTheme } from "@/lib/seasons";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  shape: ParticleShape;
  color: string;
  swayPhase: number;
  swaySpeed: number;
  isBurst: boolean;
  life?: number;
  maxLife?: number;
};

function pickKind(kinds: ParticleKind[]): { shape: ParticleShape; color: string } {
  const total = kinds.reduce((acc, k) => acc + k.weight, 0);
  let r = Math.random() * total;
  for (const k of kinds) {
    r -= k.weight;
    if (r <= 0) {
      const color = k.colors[Math.floor(Math.random() * k.colors.length)] ?? "#ffffff";
      return { shape: k.shape, color };
    }
  }
  const fallback = kinds[0];
  return {
    shape: fallback?.shape ?? "snow",
    color: fallback?.colors[0] ?? "#ffffff",
  };
}

function drawShape(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;

  const s = p.size;

  switch (p.shape) {
    case "snow": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "orb": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = s * 1.4;
      ctx.fill();
      break;
    }
    case "confetti": {
      ctx.fillRect(-s * 0.55, -s * 0.28, s * 1.1, s * 0.56);
      break;
    }
    case "heart": {
      const h = s * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.7);
      ctx.bezierCurveTo(-h * 1.3, -h * 0.2, -h * 0.7, -h * 1.15, 0, -h * 0.35);
      ctx.bezierCurveTo(h * 0.7, -h * 1.15, h * 1.3, -h * 0.2, 0, h * 0.7);
      ctx.fill();
      break;
    }
    case "petal": {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.55, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "leaf": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.75);
      ctx.quadraticCurveTo(s * 0.65, -s * 0.1, 0, s * 0.75);
      ctx.quadraticCurveTo(-s * 0.65, -s * 0.1, 0, -s * 0.75);
      ctx.fill();
      break;
    }
    case "sparkle": {
      const r = s * 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
      break;
    }
    case "star": {
      const spikes = 5;
      const outer = s * 0.68;
      const inner = s * 0.3;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
        else ctx.lineTo(Math.cos(angle) * rad, Math.sin(angle) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "bat": {
      const w = s * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.25);
      ctx.quadraticCurveTo(w * 0.5, -w * 0.75, w, -w * 0.1);
      ctx.quadraticCurveTo(w * 0.55, w * 0.1, w * 0.35, w * 0.35);
      ctx.lineTo(0, w * 0.15);
      ctx.lineTo(-w * 0.35, w * 0.35);
      ctx.quadraticCurveTo(-w * 0.55, w * 0.1, -w, -w * 0.1);
      ctx.quadraticCurveTo(-w * 0.5, -w * 0.75, 0, -w * 0.25);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function SeasonalParticles({
  theme,
  celebrateKey,
}: {
  theme: SeasonTheme;
  celebrateKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const themeRef = useRef(theme);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  // Explosión de celebración al iniciar sesión / crear cuenta con éxito
  useEffect(() => {
    if (celebrateKey === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const kinds = themeRef.current.celebration;

    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.8 + Math.random() * 6.5;
      const { shape, color } = pickKind(kinds);
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: 7 + Math.random() * 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        alpha: 0.95,
        shape,
        color,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.04,
        isBurst: true,
        life: 0,
        maxLife: 75 + Math.random() * 35,
      });
    }
  }, [celebrateKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnAmbient = (randomY: boolean): Particle => {
      const t = themeRef.current;
      const { shape, color } = pickKind(t.particles.kinds);
      const motion = t.particles.motion;
      const size =
        shape === "snow"
          ? 4 + Math.random() * 5.5
          : shape === "bat"
            ? 8 + Math.random() * 6
            : 6 + Math.random() * 6.5;

      let y = Math.random() * height;
      if (!randomY) {
        if (motion === "fall") y = -18;
        else if (motion === "rise") y = height + 18;
      }

      const vy =
        motion === "fall"
          ? 0.55 + Math.random() * 1.15
          : motion === "rise"
            ? -(0.45 + Math.random() * 0.95)
            : (Math.random() - 0.5) * 0.45;

      const vx =
        motion === "drift"
          ? (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.65)
          : (Math.random() - 0.5) * 0.35;

      return {
        x: Math.random() * width,
        y,
        vx,
        vy,
        size,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.03,
        alpha: 0.38 + Math.random() * 0.48,
        shape,
        color,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.015 + Math.random() * 0.025,
        isBurst: false,
      };
    };

    resize();
    const baseCount = Math.min(58, Math.max(24, Math.floor((width * height) / 28000)));
    const targetCount = Math.round(baseCount * theme.particles.density);
    particlesRef.current = Array.from({ length: targetCount }, () =>
      spawnAmbient(true),
    );

    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      const list = particlesRef.current;
      const mouse = mouseRef.current;
      const motion = themeRef.current.particles.motion;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];

        if (p.isBurst) {
          p.life = (p.life ?? 0) + 1;
          p.vy += 0.12;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vRot;
          p.alpha = Math.max(0, 1 - p.life / (p.maxLife ?? 80));
          drawShape(ctx, p);
          if (p.life >= (p.maxLife ?? 80)) {
            list.splice(i, 1);
          }
          continue;
        }

        p.swayPhase += p.swaySpeed;
        const sway = Math.sin(p.swayPhase) * 0.45;

        // Interacción suave con el cursor: las partículas se apartan ligeramente
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          const radius = 115;
          if (distSq > 1 && distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const force = ((radius - dist) / radius) * 1.45;
            p.x += (dx / dist) * force;
            p.y += (dy / dist) * force;
          }
        }

        p.x += p.vx + sway;
        p.y += p.vy;
        p.rotation += p.vRot;

        const outOfBounds =
          (motion === "fall" && p.y > height + 24) ||
          (motion === "rise" && p.y < -24) ||
          p.x < -30 ||
          p.x > width + 30;

        if (outOfBounds) {
          list[i] = spawnAmbient(false);
        }

        drawShape(ctx, p);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
