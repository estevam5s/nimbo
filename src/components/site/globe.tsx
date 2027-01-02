"use client";
import { useEffect, useRef } from "react";

/**
 * Globo de pontos girando devagar (canvas puro). Os "nós" são decorativos: representam contas,
 * não pontos reais de rede. Respeita prefers-reduced-motion e pausa fora da tela.
 */
export function DotGlobe({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // pontos numa esfera (espiral de Fibonacci), com uma "massa de terra" feita de ruído simples
    const N = 2600, pts: [number, number, number][] = [];
    const land = (la: number, lo: number) => {
      const v = Math.sin(la * 3.1 + 1.3) * Math.cos(lo * 2.3) + Math.sin(lo * 4.7 + la * 1.9) * 0.55 + Math.cos(la * 7.3 - lo * 1.1) * 0.3;
      return v > 0.28;
    };
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      const x = Math.cos(th) * r, z = Math.sin(th) * r;
      if (land(Math.asin(y), Math.atan2(z, x))) pts.push([x, y, z]);
    }
    const nodes = [[0.42, 0.55], [-0.2, 0.62], [0.9, 0.3], [1.6, 0.45], [2.3, 0.2], [-0.9, -0.35], [2.9, -0.5], [-1.6, 0.1]]
      .map(([lo, la]) => [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)] as [number, number, number]);
    let rot = 0.6, raf = 0, visible = true, w = 0, h = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const R = Math.min(w * 0.46, h * 0.92), cx = w / 2, cy = h * 0.98;
      const cs = Math.cos(rot), sn = Math.sin(rot), tilt = -0.42, ct = Math.cos(tilt), st = Math.sin(tilt);
      const proj = ([x, y, z]: [number, number, number]) => {
        const x1 = x * cs - z * sn, z1 = x * sn + z * cs;
        const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        return [cx + x1 * R, cy - y2 * R, z2] as const;
      };
      // contorno e meridianos
      ctx.strokeStyle = "rgba(240,227,222,.07)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      for (let m = 0; m < 6; m++) {
        ctx.beginPath();
        for (let t = 0; t <= 60; t++) {
          const la = -Math.PI / 2 + (t / 60) * Math.PI, lo = (m / 6) * Math.PI;
          const [px, py, pz] = proj([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]);
          if (pz < 0) { ctx.moveTo(px, py); continue; } if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      for (const p of pts) {
        const [px, py, pz] = proj(p);
        if (pz < 0 || py > h) continue;
        ctx.fillStyle = `rgba(255,94,31,${0.25 + pz * 0.6})`;
        ctx.fillRect(px - 1.1, py - 1.1, 2.2, 2.2);
      }
      for (const n of nodes) {
        const [px, py, pz] = proj(n);
        if (pz < 0.15 || py > h - 10) continue;
        const r = 13 + pz * 9;
        ctx.fillStyle = "#ff5e1f"; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#151414"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(px, py - r * 0.12, r * 0.42, Math.PI, 0); ctx.stroke(); // auréola
        ctx.fillStyle = "#151414"; ctx.beginPath(); ctx.arc(px, py - r * 0.12, r * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - r * 0.45, py + r * 0.38); ctx.lineTo(px + r * 0.45, py + r * 0.38); ctx.stroke();
      }
    };
    const loop = () => { rot += 0.0016; draw(); if (visible) raf = requestAnimationFrame(loop); };
    size(); draw();
    const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible && !reduce) raf = requestAnimationFrame(loop); });
    io.observe(cv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden />;
}
