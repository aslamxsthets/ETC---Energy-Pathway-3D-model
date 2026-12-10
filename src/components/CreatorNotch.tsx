import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';

const PORTFOLIO_URL = 'https://aslamxsthets.github.io/Portfolio-SA/';
const CONTACT_URL = 'https://aslamxsthets.github.io/E-Business-Card/';
const PROFILE_IMAGE_URL =
  'https://www.pfpgeeks.com/static/images/deadpool-pfp/webp/deadpool-pfp-16.webp';

type RocketPhase = 'idle' | 'flying' | 'crashed';

/**
 * Profile avatar image with graceful fallback if the external image cannot load.
 */
function ProfileAvatar({ sizeClass = 'w-full h-full' }: { sizeClass?: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`${sizeClass} bg-gradient-to-br from-[#163554] to-[#126E78] flex items-center justify-center text-white text-xs font-bold`}
      >
        AJ
      </div>
    );
  }

  return (
    <img
      src={PROFILE_IMAGE_URL}
      alt="Aslam Javeed"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} object-cover object-center block select-none`}
      draggable={false}
    />
  );
}

/**
 * Faceted paper-fold Mini Origami Rocket SVG (nose pointing toward +X).
 */
function OrigamiRocketSvg({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 32" className={className} aria-hidden="true">
      {/* Warm paper thruster flame */}
      <path d="M1 16 L12 11.8 L9.5 16 L12 20.2 Z" fill="#F59E0B" opacity="0.94" />
      <path d="M5 16 L12 13.6 L10.5 16 L12 18.4 Z" fill="#FEF3C7" />
      {/* Top origami fin */}
      <polygon
        points="12,12 20,3.5 25,12"
        fill="#20A69A"
        stroke="#0F243C"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Bottom origami fin */}
      <polygon
        points="12,20 20,28.5 25,20"
        fill="#1D70C4"
        stroke="#0F243C"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Upper bright paper fold */}
      <polygon
        points="11,12 42,16 13,16"
        fill="#FFFFFF"
        stroke="#0F243C"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Lower shaded paper fold */}
      <polygon
        points="13,16 42,16 11,20"
        fill="#CFE6F7"
        stroke="#0F243C"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Center origami crease */}
      <line x1="13" y1="16" x2="40" y2="16" stroke="#2878C8" strokeWidth="0.95" />
      {/* Cockpit diamond fold */}
      <polygon points="24,14.2 28,16 24,17.8 21.5,16" fill="#139C8F" />
    </svg>
  );
}

const SMOKE_PUFFS = [
  { id: 0, dx: -16, dy: -22, size: 14, delay: '0ms', dur: '1750ms' },
  { id: 1, dx: -5, dy: -32, size: 18, delay: '140ms', dur: '1950ms' },
  { id: 2, dx: 10, dy: -26, size: 15, delay: '260ms', dur: '1850ms' },
  { id: 3, dx: -11, dy: -38, size: 20, delay: '440ms', dur: '2100ms' },
  { id: 4, dx: 5, dy: -42, size: 21, delay: '640ms', dur: '2200ms' },
  { id: 5, dx: -3, dy: -34, size: 17, delay: '880ms', dur: '2050ms' },
  { id: 6, dx: 12, dy: -29, size: 15, delay: '1120ms', dur: '1900ms' },
];

const DUST_PARTICLES = [
  { id: 0, x: 10, dx: -18, dy: 84, size: 5.5, rot: -110, delay: '0ms', dur: '1250ms', tone: '#CBDCEB' },
  { id: 1, x: 18, dx: -8, dy: 96, size: 4, rot: 95, delay: '40ms', dur: '1380ms', tone: '#8AA9C7' },
  { id: 2, x: 24, dx: 4, dy: 112, size: 6, rot: 140, delay: '70ms', dur: '1500ms', tone: '#1D3C5E' },
  { id: 3, x: 28, dx: 14, dy: 92, size: 3.5, rot: -80, delay: '110ms', dur: '1320ms', tone: '#B4CAE0' },
  { id: 4, x: 34, dx: 20, dy: 78, size: 4.5, rot: 120, delay: '90ms', dur: '1280ms', tone: '#254E75' },
  { id: 5, x: 14, dx: -14, dy: 104, size: 3, rot: -65, delay: '160ms', dur: '1450ms', tone: '#DCEBF6' },
  { id: 6, x: 22, dx: -3, dy: 122, size: 4.5, rot: 165, delay: '220ms', dur: '1600ms', tone: '#94B2CE' },
  { id: 7, x: 30, dx: 9, dy: 108, size: 3.5, rot: -130, delay: '280ms', dur: '1540ms', tone: '#CBDCEB' },
  { id: 8, x: 16, dx: -9, dy: 88, size: 5, rot: 75, delay: '360ms', dur: '1420ms', tone: '#1B3A5B' },
  { id: 9, x: 26, dx: 6, dy: 98, size: 3, rot: -95, delay: '440ms', dur: '1520ms', tone: '#D7E6F4' },
  { id: 10, x: 20, dx: -5, dy: 116, size: 4, rot: 110, delay: '540ms', dur: '1650ms', tone: '#8AA9C7' },
  { id: 11, x: 32, dx: 12, dy: 86, size: 3.5, rot: -70, delay: '620ms', dur: '1480ms', tone: '#B4CAE0' },
  { id: 12, x: 23, dx: 1, dy: 102, size: 2.8, rot: 45, delay: '740ms', dur: '1580ms', tone: '#E2EEF8' },
];

/**
 * Shortest-angle interpolation in radians so the rocket nose turns smoothly with zero flip.
 */
function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

/**
 * Builds a silky smooth SVG quadratic-spline path from recent rocket tail coordinates.
 */
function buildSmoothTrailPath(points: Array<{ x: number; y: number }>): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function CreatorNotch() {
  const [popupOpen, setPopupOpen] = useState(false);
  const [phase, setPhase] = useState<RocketPhase>('idle');
  const [crashCount, setCrashCount] = useState(0);

  const notchRef = useRef<HTMLDivElement>(null);
  const rocketNodeRef = useRef<HTMLDivElement>(null);
  const trailPathRef = useRef<SVGPathElement>(null);
  const trailGlowPathRef = useRef<SVGPathElement>(null);
  const launchRippleRef = useRef<HTMLSpanElement>(null);

  // Track live pointer position + velocity so the origami rocket launches naturally from the cursor
  const cursorRef = useRef<{ x: number; y: number; vx: number; vy: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 480,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 320,
    vx: 1,
    vy: -0.4,
  });

  const closeTimeoutRef = useRef<number | null>(null);
  const phaseTimersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const updateCursor = (e: PointerEvent) => {
      const dx = e.clientX - cursorRef.current.x;
      const dy = e.clientY - cursorRef.current.y;
      cursorRef.current.x = e.clientX;
      cursorRef.current.y = e.clientY;
      if (Math.hypot(dx, dy) > 1.5) {
        cursorRef.current.vx = cursorRef.current.vx * 0.65 + dx * 0.35;
        cursorRef.current.vy = cursorRef.current.vy * 0.65 + dy * 0.35;
      }
    };
    window.addEventListener('pointermove', updateCursor, { passive: true });
    window.addEventListener('pointerdown', updateCursor, { passive: true });
    return () => {
      window.removeEventListener('pointermove', updateCursor);
      window.removeEventListener('pointerdown', updateCursor);
    };
  }, []);

  // Dismiss creator popup when tapping outside on touch screens
  useEffect(() => {
    if (!popupOpen) return;
    const onOutsidePointerDown = (e: PointerEvent) => {
      if (notchRef.current && !notchRef.current.contains(e.target as Node)) {
        setPopupOpen(false);
      }
    };
    window.addEventListener('pointerdown', onOutsidePointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onOutsidePointerDown);
    };
  }, [popupOpen]);

  const clearPhaseTimers = useCallback(() => {
    phaseTimersRef.current.forEach((id) => window.clearTimeout(id));
    phaseTimersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const schedulePhase = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    phaseTimersRef.current.push(id);
  }, []);

  const launchRocketFromCursor = useCallback(() => {
    clearPhaseTimers();
    const notchRect = notchRef.current?.getBoundingClientRect();
    if (!notchRect) return;

    const targetX0 = notchRect.left + notchRect.width * 0.5;
    const targetY0 = notchRect.top + notchRect.height * 0.56;

    // Launch directly from the user's current cursor position
    let startX = cursorRef.current.x;
    let startY = cursorRef.current.y;

    // If cursor is practically resting on the notch itself, give it a graceful sweeping loop around!
    const initDist = Math.hypot(targetX0 - startX, targetY0 - startY);
    const isNearNotch = initDist < 110;

    // Normalized launch vector from cursor toward target
    const dirX = isNearNotch ? -0.85 : (targetX0 - startX) / (initDist || 1);
    const dirY = isNearNotch ? 0.52 : (targetY0 - startY) / (initDist || 1);

    // Sweeping aerodynamic control points for a clean, continuous S-to-arc paper rocket flow
    const effectiveDist = isNearNotch ? 300 : initDist;
    const perpX = -dirY;
    const perpY = dirX;
    // Choose arc bend so the rocket always swoops visibly through the open viewport (never clipped above top edge)
    const testMidY = (startY + targetY0) * 0.5 + perpY * effectiveDist * 0.28;
    const bendSign = testMidY < 90 ? (perpY > 0 ? 1 : -1) : perpY >= 0 ? 1 : -1;
    const arcHeight = Math.min(180, Math.max(68, effectiveDist * 0.26));

    const clampX = (val: number) => Math.min(window.innerWidth - 24, Math.max(24, val));
    const clampY = (val: number) => Math.min(window.innerHeight - 36, Math.max(44, val));

    const ctrl1X = clampX(
      isNearNotch
        ? startX - Math.min(180, window.innerWidth * 0.38)
        : startX + (targetX0 - startX) * 0.28 + perpX * arcHeight * bendSign,
    );
    const ctrl1Y = clampY(
      isNearNotch
        ? startY + 145
        : startY + (targetY0 - startY) * 0.28 + perpY * arcHeight * bendSign,
    );

    const ctrl2X = clampX(
      isNearNotch
        ? targetX0 - Math.min(150, window.innerWidth * 0.32)
        : startX + (targetX0 - startX) * 0.72 + perpX * arcHeight * 0.22 * bendSign,
    );
    const ctrl2Y = clampY(
      isNearNotch
        ? targetY0 + 115
        : Math.max(targetY0 + 42, targetY0 + Math.min(95, effectiveDist * 0.16)),
    );

    // Smooth flight duration scaled proportionally to distance
    const duration = Math.min(1380, Math.max(820, 680 + effectiveDist * 0.52));

    setPhase('flying');

    // Start 60fps imperative animation on the next frame once the flying DOM overlay mounts
    rafRef.current = window.requestAnimationFrame(() => {
      const startTime = performance.now();
      const trailPoints: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
      let prevX = startX;
      let prevY = startY;
      let currentAngle = Math.atan2(ctrl1Y - startY, ctrl1X - startX);

      const tick = (now: number) => {
        const rawT = Math.min(1, Math.max(0, (now - startTime) / duration));

        // Continuously track the exact live notch center in case layout/resize shifts
        const liveRect = notchRef.current?.getBoundingClientRect();
        const endX = liveRect ? liveRect.left + liveRect.width * 0.5 : targetX0;
        const endY = liveRect ? liveRect.top + liveRect.height * 0.56 : targetY0;

        // C2-continuous smooth aerodynamic speed profile (gentle launch -> smooth glide -> crisp terminal dive)
        // Guarantees u(0)=0, u(1)=1, strictly monotonic, zero discontinuities!
        const smoothStep = rawT * rawT * (3 - 2 * rawT);
        const accelDive = rawT * rawT;
        const u = smoothStep * 0.65 + accelDive * 0.35;
        const omu = 1 - u;

        // Exact Cubic Bezier evaluation
        const x =
          omu * omu * omu * startX +
          3 * omu * omu * u * ctrl1X +
          3 * omu * u * u * ctrl2X +
          u * u * u * endX;
        const y =
          omu * omu * omu * startY +
          3 * omu * omu * u * ctrl1Y +
          3 * omu * u * u * ctrl2Y +
          u * u * u * endY;

        // Smooth velocity-aligned heading (follows exact instantaneous curve direction)
        const moveDx = x - prevX;
        const moveDy = y - prevY;
        if (Math.hypot(moveDx, moveDy) > 0.25) {
          const targetAngle = Math.atan2(moveDy, moveDx);
          currentAngle = lerpAngle(currentAngle, targetAngle, 0.38);
        }
        prevX = x;
        prevY = y;

        // Add subtle aerodynamic banking scale & place tail of trail directly behind rocket thruster
        const scale = 0.88 + Math.sin(rawT * Math.PI) * 0.26;
        const tailOffset = 14 * scale;
        const tailX = x - Math.cos(currentAngle) * tailOffset;
        const tailY = y - Math.sin(currentAngle) * tailOffset;

        const lastPt = trailPoints[trailPoints.length - 1];
        if (!lastPt || Math.hypot(tailX - lastPt.x, tailY - lastPt.y) > 4) {
          trailPoints.push({ x: tailX, y: tailY });
          if (trailPoints.length > 26) trailPoints.shift();
        }

        // Direct GPU-accelerated DOM transform updates (zero React re-render jitter!)
        if (rocketNodeRef.current) {
          const deg = (currentAngle * 180) / Math.PI;
          rocketNodeRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(
            2,
          )}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        }

        const pathD = buildSmoothTrailPath(trailPoints);
        if (trailPathRef.current) {
          trailPathRef.current.setAttribute('d', pathD);
        }
        if (trailGlowPathRef.current) {
          trailGlowPathRef.current.setAttribute('d', pathD);
        }

        // Launch ripple expanding right at the cursor origin
        if (launchRippleRef.current) {
          const lp = Math.min(1, rawT * 3.2);
          const sz = 12 + lp * 36;
          launchRippleRef.current.style.left = `${startX}px`;
          launchRippleRef.current.style.top = `${startY}px`;
          launchRippleRef.current.style.width = `${sz}px`;
          launchRippleRef.current.style.height = `${sz}px`;
          launchRippleRef.current.style.opacity = `${Math.max(0, (1 - lp) * 0.85)}`;
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          // Impact! Half-break notch, rain dust, billow smoke, and pop "Hey, find who I am"
          setPhase('crashed');
          setCrashCount((c) => c + 1);
          schedulePhase(() => {
            setPhase('idle');
          }, 3800);
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    });
  }, [clearPhaseTimers, schedulePhase]);

  // First launch shortly after load, then strictly every 10 seconds
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      launchRocketFromCursor();
    }, 4500);

    const intervalId = window.setInterval(() => {
      launchRocketFromCursor();
    }, 10000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      clearPhaseTimers();
    };
  }, [clearPhaseTimers, launchRocketFromCursor]);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setPopupOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setPopupOpen(false);
    }, 180);
  };

  const isCrashed = phase === 'crashed';

  return (
    <>
      {/* ====================================================================
          PERSISTENT TOP-RIGHT PROFILE PICTURE NOTCH (Avatar Only — No Name/Badge)
      ==================================================================== */}
      <div
        ref={notchRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="fixed top-0 right-2.5 sm:right-4 z-50 flex flex-col items-end"
      >
        <div
          key={`notch-shell-${crashCount}`}
          className={`relative ${isCrashed ? 'animate-notch-crash' : ''}`}
        >
          {/* Main clickable avatar-only notch — on touch first tap opens credit card, second tap or desktop click opens GitHub */}
          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            onFocus={handleMouseEnter}
            onBlur={handleMouseLeave}
            onClick={(e) => {
              const isTouch =
                typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
              if (isTouch && !popupOpen) {
                e.preventDefault();
                setPopupOpen(true);
              }
            }}
            aria-label="It was created by Aslam Javeed - Check my POrtfolio"
            className="group relative block bg-[#0F243C] hover:bg-[#163456] px-2 sm:px-2.5 pt-1 sm:pt-1.5 pb-1.5 sm:pb-2 rounded-b-2xl border-x border-b border-[#254E75] shadow-md transition-colors cursor-pointer overflow-visible"
          >
            {/* Half-Broken Detached Lower-Left Notch Piece */}
            {isCrashed && (
              <div
                key={`broken-half-${crashCount}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-b-2xl bg-[#0B1C30] border-l border-b border-[#2F6290] animate-notch-half-break"
                style={{
                  clipPath: 'polygon(0 38%, 54% 48%, 42% 100%, 0 100%)',
                }}
              />
            )}

            {/* User Profile Picture */}
            <div
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full p-[1.5px] bg-gradient-to-br from-[#20A69A] via-[#38BDF8] to-[#2878C8] transition-transform duration-300 ${
                isCrashed ? 'rotate-[-7deg] translate-y-[1px]' : 'group-hover:scale-105'
              }`}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#0F243C]">
                <ProfileAvatar />
              </div>

              {/* Jagged Half-Break Fracture Crack Overlay */}
              {isCrashed && (
                <svg
                  key={`crack-${crashCount}`}
                  viewBox="0 0 44 44"
                  className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] animate-crack-appear"
                  aria-hidden="true"
                >
                  <path
                    d="M4 22 L15 24 L20 19 L25 27 L21 35 L18 42"
                    fill="none"
                    stroke="#071321"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 22 L15 24 L20 19 L25 27 L21 35 L18 42"
                    fill="none"
                    stroke="#BAE6FD"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                  <path
                    d="M20 19 L28 15 M25 27 L34 29"
                    fill="none"
                    stroke="#071321"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {/* Crash Impact Starburst */}
              {isCrashed && (
                <div
                  key={`burst-${crashCount}`}
                  className="pointer-events-none absolute -inset-3 flex items-center justify-center animate-crash-burst"
                >
                  <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
                    <polygon
                      points="30,3 34,18 48,10 40,24 56,28 41,34 49,48 34,41 30,56 26,41 11,48 19,34 4,28 20,24 12,10 26,18"
                      fill="#F59E0B"
                      fillOpacity="0.9"
                      stroke="#FEF3C7"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              )}

              {/* Crinkled Mini Origami Rocket Tail momentarily poked into the cracked notch */}
              {isCrashed && (
                <div
                  key={`stuck-${crashCount}`}
                  className="pointer-events-none absolute -left-5 top-2.5 animate-rocket-poke"
                >
                  <OrigamiRocketSvg className="w-7 h-7 -rotate-[22deg]" />
                </div>
              )}
            </div>
          </a>

          {/* Billowing Smoke Puffs rising from the cracked notch */}
          {isCrashed && (
            <div
              key={`smoke-${crashCount}`}
              className="pointer-events-none absolute left-4 top-5 z-10"
              aria-hidden="true"
            >
              {SMOKE_PUFFS.map((puff) => (
                <span
                  key={puff.id}
                  className="smoke-puff"
                  style={
                    {
                      width: `${puff.size}px`,
                      height: `${puff.size}px`,
                      animationDelay: puff.delay,
                      animationDuration: puff.dur,
                      '--smoke-dx': `${puff.dx}px`,
                      '--smoke-dy': `${puff.dy}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* Falling Crumbled Dust & Micro-Shards cascading down from the half-broken notch */}
          {isCrashed && (
            <div
              key={`dust-${crashCount}`}
              className="pointer-events-none absolute left-0 top-9 w-14 h-28 z-10 overflow-visible"
              aria-hidden="true"
            >
              {DUST_PARTICLES.map((d) => (
                <span
                  key={d.id}
                  className="dust-particle"
                  style={
                    {
                      left: `${d.x}px`,
                      width: `${d.size}px`,
                      height: `${d.size}px`,
                      backgroundColor: d.tone,
                      animationDelay: d.delay,
                      animationDuration: d.dur,
                      '--dust-dx': `${d.dx}px`,
                      '--dust-dy': `${d.dy}px`,
                      '--dust-rot': `${d.rot}deg`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Post-Crash Pop-Up emerging right from the crash ("Hey, find who I am") */}
        {isCrashed && !popupOpen && (
          <button
            key={`crash-popup-${crashCount}`}
            type="button"
            onClick={() => setPopupOpen(true)}
            className="mt-2.5 flex items-center gap-2 bg-[#0F243C] text-white border border-[#20A69A] rounded-xl px-3.5 py-2 shadow-lg cursor-pointer animate-crash-popup hover:bg-[#163456] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5CE1D4] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-tight whitespace-nowrap">
              Hey, find who I am
            </span>
          </button>
        )}

        {/* Interactive Creator Credit Pop-Up Card ("It was created by Aslam Javeed") */}
        {popupOpen && (
          <div
            role="dialog"
            aria-label="Creator credit"
            className="mt-2.5 w-[256px] bg-[#F8FBFF] border border-[#BFD6EA] rounded-xl p-3.5 shadow-lg animate-popup-enter"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-br from-[#20A69A] to-[#2878C8] shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0F243C]">
                  <ProfileAvatar />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0F243C] leading-snug">
                  It was created by Aslam Javeed
                </p>
                <p className="text-[11px] text-[#4A6580] mt-0.5">@aslamxsthets</p>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-[#0F243C] hover:bg-[#1D70C4] rounded-lg transition-colors cursor-pointer"
              >
                <span>Visit Portfolio</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <div className="pt-2 border-t border-[#D6E5F3]">
                <a
                  href={CONTACT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#0F243C] bg-[#EAF3FB] hover:bg-[#D8E9F8] border border-[#BFD6EA] rounded-lg transition-colors cursor-pointer"
                >
                  <span>To Contact</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          BUTTERY 60FPS CURSOR-LAUNCHED MINI ORIGAMI ROCKET + CONTINUOUS SVG WAKE
      ==================================================================== */}
      {phase === 'flying' && (
        <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
          {/* Brief launch energy ring right at the cursor origin */}
          <span
            ref={launchRippleRef}
            className="absolute rounded-full border-2 border-[#20A69A]"
            style={{
              opacity: 0,
              transform: 'translate(-50%, -50%)',
            }}
          />

          {/* Continuous silky curved SVG slipstream wake trail */}
          <svg className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id="origamiWakeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#20A69A" stopOpacity="0.12" />
                <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            {/* Soft outer slipstream glow */}
            <path
              ref={trailGlowPathRef}
              d=""
              fill="none"
              stroke="#38BDF8"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.22"
            />
            {/* Crisp inner flowing ribbon trail */}
            <path
              ref={trailPathRef}
              d=""
              fill="none"
              stroke="url(#origamiWakeGrad)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6 4"
            />
          </svg>

          {/* GPU-Accelerated Faceted Mini Origami Rocket */}
          <div
            ref={rocketNodeRef}
            className="fixed left-0 top-0 will-change-transform"
            style={{
              transform: 'translate3d(-120px, -120px, 0)',
            }}
          >
            <OrigamiRocketSvg className="w-10 h-10 drop-shadow-sm" />
          </div>
        </div>
      )}
    </>
  );
}
