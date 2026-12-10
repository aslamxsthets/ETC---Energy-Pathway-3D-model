import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export interface LabelEntry {
  id: string;
  content: ReactNode;
  center: boolean;
}

/**
 * Lightweight external store bridging 3D anchor coordinates inside React Three Fiber
 * to a single native React 19 DOM overlay layer—eliminating nested createRoot() calls
 * (and React 19 synchronous unmount race warnings caused by drei's <Html>).
 */
export class SceneLabelStore {
  private entries = new Map<string, LabelEntry>();
  private domNodes = new Map<string, HTMLDivElement>();
  private listeners = new Set<() => void>();
  private snapshot: LabelEntry[] = [];
  private emitScheduled = false;

  private emit() {
    this.snapshot = Array.from(this.entries.values());
    if (this.emitScheduled) return;
    this.emitScheduled = true;
    queueMicrotask(() => {
      this.emitScheduled = false;
      this.listeners.forEach((fn) => fn());
    });
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): LabelEntry[] => {
    return this.snapshot;
  };

  upsert(entry: LabelEntry) {
    this.entries.set(entry.id, entry);
    this.emit();
  }

  remove(id: string) {
    if (this.entries.delete(id)) {
      this.domNodes.delete(id);
      this.emit();
    }
  }

  setDomNode(id: string, node: HTMLDivElement | null) {
    if (node) {
      this.domNodes.set(id, node);
    } else {
      this.domNodes.delete(id);
    }
  }

  getDomNode(id: string): HTMLDivElement | undefined {
    return this.domNodes.get(id);
  }
}

export const SceneLabelContext = createContext<SceneLabelStore | null>(null);

interface SceneLabelProps {
  position?: [number, number, number];
  center?: boolean;
  children: ReactNode;
}

const _projected = new THREE.Vector3();

/**
 * 3D-anchored label inside the R3F scene graph. Inherits parent Group transforms
 * and projects cleanly into the sibling DOM overlay at 60fps with zero React re-renders.
 */
export function SceneLabel({ position = [0, 0, 0], center = true, children }: SceneLabelProps) {
  const store = useContext(SceneLabelContext);
  const id = useId();
  const anchorRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!store) return;
    store.upsert({ id, content: children, center });
  }, [store, id, children, center]);

  useEffect(() => {
    if (!store) return;
    return () => {
      store.remove(id);
    };
  }, [store, id]);

  useFrame(({ camera, size }) => {
    if (!store || !anchorRef.current) return;
    const domEl = store.getDomNode(id);
    if (!domEl) return;

    anchorRef.current.getWorldPosition(_projected);
    _projected.project(camera);

    const isBehind = _projected.z > 1 || _projected.z < -1;
    const x = (_projected.x * 0.5 + 0.5) * size.width;
    const y = (-_projected.y * 0.5 + 0.5) * size.height;
    const isOffscreen = x < -140 || x > size.width + 140 || y < -80 || y > size.height + 80;

    if (isBehind || isOffscreen) {
      if (domEl.style.opacity !== '0') {
        domEl.style.opacity = '0';
        domEl.style.visibility = 'hidden';
      }
      return;
    }

    domEl.style.transform = center
      ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
      : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

    if (domEl.style.opacity !== '1') {
      domEl.style.opacity = '1';
      domEl.style.visibility = 'visible';
    }
  });

  return <group ref={anchorRef} position={position} />;
}

/**
 * Single DOM overlay rendered as a sibling of <Canvas> inside the main React 19 root.
 */
export function SceneLabelOverlay({ store }: { store: SceneLabelStore }) {
  const entries = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  return (
    <div
      aria-hidden="false"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
    >
      {entries.map((entry) => (
        <div
          key={entry.id}
          ref={(el) => store.setDomNode(entry.id, el)}
          className="origin-center max-sm:scale-[0.86]"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            opacity: 0,
            visibility: 'hidden',
            willChange: 'transform',
          }}
        >
          {entry.content}
        </div>
      ))}
    </div>
  );
}
