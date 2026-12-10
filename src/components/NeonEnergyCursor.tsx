import { useEffect, useRef } from 'react';

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

interface EnergySpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  hue: string;
}

interface ClickBurst {
  x: number;
  y: number;
  radius: number;
  life: number;
}

/**
 * High-FPS Neon Energy custom pointer overlay.
 * Renders an electric cyan/blue plasma core, rotating segmented energy reticle,
 * velocity-reactive luminous trail, micro-sparks, and click shockwave bursts.
 * Automatically disabled on touch-only devices and respects prefers-reduced-motion.
 */
export function NeonEnergyCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isTouchOnly = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchOnly) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    document.documentElement.classList.add('neon-cursor-active');

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = {
      x: -200,
      y: -200,
      smoothX: -200,
      smoothY: -200,
      visible: false,
      down: false,
      hoveringInteractive: false,
      ringRadius: 15,
      angle: 0,
    };

    const trail: TrailPoint[] = [];
    const sparks: EnergySpark[] = [];
    const bursts: ClickBurst[] = [];

    const checkInteractive = (target: EventTarget | null): boolean => {
      if (document.body.dataset.hover3d === 'true') return true;
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'button, a, input, select, textarea, [role="button"], label, .cursor-pointer',
        ),
      );
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      const speed = Math.hypot(dx, dy);

      if (!pointer.visible) {
        pointer.smoothX = e.clientX;
        pointer.smoothY = e.clientY;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.visible = true;
      pointer.hoveringInteractive = checkInteractive(e.target);

      if (!prefersReducedMotion) {
        trail.push({ x: e.clientX, y: e.clientY, life: 1 });
        if (trail.length > 22) trail.shift();

        // Emit subtle energy micro-sparks on swift cursor motion
        if (speed > 7 && sparks.length < 36) {
          const count = speed > 24 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            const angle = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.4;
            const mag = 0.6 + Math.random() * 1.8;
            sparks.push({
              x: e.clientX + (Math.random() - 0.5) * 6,
              y: e.clientY + (Math.random() - 0.5) * 6,
              vx: Math.cos(angle) * mag,
              vy: Math.sin(angle) * mag,
              life: 1,
              size: 1.4 + Math.random() * 1.8,
              hue: Math.random() > 0.45 ? '#00E5FF' : '#2878C8',
            });
          }
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.down = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!prefersReducedMotion) {
        bursts.push({ x: e.clientX, y: e.clientY, radius: 7, life: 1 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.random() * 0.25;
          const mag = 1.6 + Math.random() * 2.1;
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(a) * mag,
            vy: Math.sin(a) * mag,
            life: 1,
            size: 1.8 + Math.random() * 1.4,
            hue: i % 2 === 0 ? '#00F0FF' : '#20A69A',
          });
        }
      }
    };

    const onPointerUp = () => {
      pointer.down = false;
    };

    const onPointerLeave = () => {
      pointer.visible = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (pointer.visible && document.body.dataset.laserActive !== 'true') {
        // Keep hover detection synced with 3D canvas hover state
        if (document.body.dataset.hover3d === 'true') {
          pointer.hoveringInteractive = true;
        }

        const lerpAlpha = 1 - Math.exp(-26 * dt);
        pointer.smoothX += (pointer.x - pointer.smoothX) * lerpAlpha;
        pointer.smoothY += (pointer.y - pointer.smoothY) * lerpAlpha;

        const targetRadius = pointer.down
          ? 11
          : pointer.hoveringInteractive
            ? 21
            : 14.5;
        pointer.ringRadius += (targetRadius - pointer.ringRadius) * (1 - Math.exp(-18 * dt));
        pointer.angle += dt * (pointer.hoveringInteractive ? 3.2 : 1.7);

        // 1. Luminous Neon Energy Trail Ribbon
        if (!prefersReducedMotion && trail.length > 1) {
          for (let i = trail.length - 1; i >= 0; i--) {
            trail[i].life -= dt * 4.2;
            if (trail[i].life <= 0) trail.splice(i, 1);
          }

          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const frac = i / trail.length;
            const alpha = Math.max(0, p1.life * frac * 0.55);

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(0, 212, 255, ${alpha})`;
            ctx.lineWidth = 1.2 + frac * 3.8;
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
            ctx.lineWidth = 0.6 + frac * 1.4;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        // 2. Drifting Plasma Micro-Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.94;
          s.vy *= 0.94;
          s.life -= dt * 2.5;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life * 0.9);
          ctx.fillStyle = s.hue;
          ctx.shadowColor = '#00E5FF';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3. Click Energy Shockwave Bursts
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.radius += dt * 115;
          b.life -= dt * 2.6;
          if (b.life <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(0, 218, 255, ${b.life * 0.75})`;
          ctx.lineWidth = 2.2 * b.life;
          ctx.shadowColor = '#00E5FF';
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
        }

        // 4. Outer Rotating Neon Energy Halo (centered on smooth lag ring)
        const rx = pointer.smoothX;
        const ry = pointer.smoothY;
        const r = pointer.ringRadius;

        ctx.save();
        ctx.translate(rx, ry);

        // Soft electric aura glow
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
        aura.addColorStop(0, 'rgba(0, 238, 255, 0.28)');
        aura.addColorStop(0.55, 'rgba(40, 120, 200, 0.14)');
        aura.addColorStop(1, 'rgba(40, 120, 200, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Subtle dark contrast track for razor legibility on warm-white background
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(20, 38, 61, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Rotating dual neon energy arcs
        ctx.rotate(pointer.angle);
        ctx.shadowColor = '#00E5FF';
        ctx.shadowBlur = 10;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 0.65);
        ctx.strokeStyle = '#00E5FF';
        ctx.lineWidth = pointer.hoveringInteractive ? 2.4 : 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, Math.PI * 1.65);
        ctx.strokeStyle = '#20A69A';
        ctx.lineWidth = pointer.hoveringInteractive ? 2.4 : 2.0;
        ctx.stroke();

        ctx.restore();

        // 5. Pinpoint Plasma Core directly at exact OS cursor coordinates (zero latency!)
        ctx.save();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = '#0F2B46';
        ctx.fill();

        ctx.shadowColor = '#00F0FF';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#00F0FF';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('neon-cursor-active');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
    />
  );
}
