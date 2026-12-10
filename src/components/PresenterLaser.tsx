import { useEffect, useRef } from 'react';

interface PresenterLaserProps {
  active: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

/**
 * Lecture-hall Presenter Laser Pointer overlay for Presentation Mode.
 * Renders a crisp high-visibility crimson laser dot, smooth fading 60fps SVG laser trail,
 * and a spotlight focus ring when clicking/holding to highlight 3D complexes during a talk.
 */
export function PresenterLaser({ active }: PresenterLaserProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailPathRef = useRef<SVGPathElement>(null);
  const glowPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    document.body.dataset.laserActive = active ? 'true' : 'false';
    return () => {
      document.body.dataset.laserActive = 'false';
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    let posX = window.innerWidth * 0.5;
    let posY = window.innerHeight * 0.5;
    let visible = false;
    let pressed = false;
    const points: TrailPoint[] = [];

    const onMove = (e: PointerEvent) => {
      posX = e.clientX;
      posY = e.clientY;
      visible = true;
      const now = performance.now();
      const last = points[points.length - 1];
      if (!last || Math.hypot(posX - last.x, posY - last.y) > 3) {
        points.push({ x: posX, y: posY, t: now });
        if (points.length > 28) points.shift();
      }
    };

    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };
    const onLeave = () => {
      visible = false;
      pressed = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let rafId = 0;
    const tick = (now: number) => {
      // Prune faded trail points (> 280ms old) for crisp responsive pointer gesturing
      while (points.length > 0 && now - points[0].t > 280) {
        points.shift();
      }

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${posX}px, ${posY}px, 0) translate(-50%, -50%) scale(${
          pressed ? 1.35 : 1
        })`;
      }

      if (ringRef.current) {
        ringRef.current.style.opacity = visible && pressed ? '1' : '0';
        ringRef.current.style.transform = `translate3d(${posX}px, ${posY}px, 0) translate(-50%, -50%) scale(${
          pressed ? 1 : 0.65
        })`;
      }

      let d = '';
      if (points.length >= 2) {
        d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
        for (let i = 1; i < points.length - 1; i++) {
          const mx = (points[i].x + points[i + 1].x) * 0.5;
          const my = (points[i].y + points[i + 1].y) * 0.5;
          d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
        }
        const last = points[points.length - 1];
        d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      }
      if (trailPathRef.current) trailPathRef.current.setAttribute('d', d);
      if (glowPathRef.current) glowPathRef.current.setAttribute('d', d);

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[95]" aria-hidden="true">
      {/* Smooth fading laser gesture trail */}
      <svg className="absolute inset-0 w-full h-full overflow-visible">
        <path
          ref={glowPathRef}
          d=""
          fill="none"
          stroke="#FF2442"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.22"
        />
        <path
          ref={trailPathRef}
          d=""
          fill="none"
          stroke="#FF4D67"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.82"
        />
      </svg>

      {/* Press-and-hold spotlight emphasis ring */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 w-16 h-16 rounded-full border-2 border-[#FF2442] transition-opacity duration-150 will-change-transform"
        style={{
          opacity: 0,
          boxShadow: '0 0 18px rgba(255, 36, 66, 0.45), inset 0 0 12px rgba(255, 36, 66, 0.18)',
        }}
      />

      {/* Crisp bright laser core dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 w-3.5 h-3.5 rounded-full will-change-transform"
        style={{
          opacity: 0,
          background: 'radial-gradient(circle, #FFFFFF 0%, #FF4D67 45%, #E11D48 100%)',
          boxShadow: '0 0 10px 3px rgba(255, 36, 66, 0.72), 0 0 22px 6px rgba(255, 36, 66, 0.32)',
        }}
      />
    </div>
  );
}
