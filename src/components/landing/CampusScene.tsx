import {
  BarChartOutlined,
  BookOutlined,
  CustomerServiceOutlined,
  ExperimentOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Canvas, useFrame } from "@react-three/fiber";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import CampusModel from "@/components/3d/CampusModel";
import FloatingElements, { type CampusHubId } from "@/components/3d/FloatingElements";
import CampusSceneFallback from "@/components/landing/CampusSceneFallback";

interface HubMeta {
  id: CampusHubId;
  title: string;
  subtitle: string;
  icon: ReactNode;
  accent: string;
  camPos: [number, number, number];
  target: [number, number, number];
}

const HUBS: HubMeta[] = [
  {
    id: "learning",
    title: "Learning Hub",
    subtitle: "AI-powered learning, personalized assistance & verified doubts",
    icon: <BookOutlined />,
    accent: "text-cyan-500 bg-cyan-500/15",
    camPos: [-5.4, 3.6, 3.2],
    target: [-2.4, 0.9, -1.1],
  },
  {
    id: "faculty",
    title: "Faculty Hub",
    subtitle: "Academic management, teaching support & AI drafts",
    icon: <TeamOutlined />,
    accent: "text-violet-500 bg-violet-500/15",
    camPos: [5.5, 3.7, 2.8],
    target: [2.4, 1.0, -1.4],
  },
  {
    id: "services",
    title: "Student Services",
    subtitle: "Complaints, support requests & smart routing",
    icon: <CustomerServiceOutlined />,
    accent: "text-emerald-500 bg-emerald-500/15",
    camPos: [-4.8, 3.1, 6.2],
    target: [-2.0, 0.75, 2.0],
  },
  {
    id: "admin",
    title: "Administration Hub",
    subtitle: "Campus operations, SLA oversight & analytics",
    icon: <BarChartOutlined />,
    accent: "text-blue-500 bg-blue-500/15",
    camPos: [1.8, 4.4, 4.8],
    target: [0.0, 1.1, -2.2],
  },
  {
    id: "research",
    title: "Research Center",
    subtitle: "Knowledge discovery & intelligent research assistance",
    icon: <ExperimentOutlined />,
    accent: "text-teal-500 bg-teal-500/15",
    camPos: [5.6, 3.5, 5.8],
    target: [2.3, 0.9, 1.8],
  },
];

// Slightly elevated architectural perspective showcasing the entire campus
// while keeping clean sky & gradient scrim behind the left-aligned hero copy.
const DEFAULT_CAM_DESKTOP: [number, number, number] = [6.9, 5.9, 9.6];
const DEFAULT_CAM_MOBILE: [number, number, number] = [8.2, 6.8, 10.6];
const DEFAULT_TARGET_DESKTOP: [number, number, number] = [-1.6, 0.72, -0.55];
const DEFAULT_TARGET_MOBILE: [number, number, number] = [0, 0.72, -0.45];

const CameraRig = ({
  compact,
  activeHub,
}: {
  compact: boolean;
  activeHub: CampusHubId | null;
}) => {
  const currentTarget = useRef(
    new THREE.Vector3(...(compact ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP)),
  );
  const goalPos = useRef(
    new THREE.Vector3(...(compact ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP)),
  );
  const goalTarget = useRef(
    new THREE.Vector3(...(compact ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP)),
  );

  useFrame((state, delta) => {
    const selected = HUBS.find((h) => h.id === activeHub);
    if (selected) {
      goalPos.current.set(...selected.camPos);
      goalTarget.current.set(...selected.target);
    } else {
      const base = compact ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP;
      const baseTarget = compact ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP;
      const t = state.clock.elapsedTime;
      goalPos.current.set(
        base[0] + state.pointer.x * 0.75 + Math.sin(t * 0.16) * 0.28,
        base[1] + state.pointer.y * 0.38 + Math.cos(t * 0.14) * 0.12,
        base[2],
      );
      goalTarget.current.set(...baseTarget);
    }

    const alpha = Math.min(1, delta * 2.4);
    state.camera.position.lerp(goalPos.current, alpha);
    currentTarget.current.lerp(goalTarget.current, alpha);
    state.camera.lookAt(currentTarget.current);
  });

  return null;
};

class WebGLErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const canUseWebGL = () => {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
};

const CampusScene = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const [webglOk, setWebglOk] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [selectedHub, setSelectedHub] = useState<CampusHubId | null>(null);
  const [hoveredHub, setHoveredHub] = useState<CampusHubId | null>(null);

  const activeHub = hoveredHub ?? selectedHub;
  const activeMeta = HUBS.find((h) => h.id === activeHub) ?? null;

  useEffect(() => {
    setWebglOk(canUseWebGL());
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglOk) {
    return <CampusSceneFallback />;
  }

  const skyBg = isDark ? "#081426" : "#dfe8f2";

  return (
    <WebGLErrorBoundary fallback={<CampusSceneFallback />}>
      <div className="relative h-full w-full" style={{ background: skyBg }}>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{
            position: isMobile ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP,
            fov: 38,
          }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={[skyBg]} />
          <fog attach="fog" args={[skyBg, 15, 30]} />

          <hemisphereLight
            args={[
              isDark ? "#93c5fd" : "#e0f2fe",
              isDark ? "#231e1c" : "#d6caba",
              isDark ? 0.65 : 0.92,
            ]}
          />
          <directionalLight
            position={[10, 14, 9]}
            intensity={isDark ? 1.15 : 1.72}
            color={isDark ? "#dbeafe" : "#fff4e0"}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-8}
            shadow-camera-right={8}
            shadow-camera-top={8}
            shadow-camera-bottom={-8}
            shadow-bias={-0.0004}
          />
          <directionalLight
            position={[-8, 6, -6]}
            intensity={isDark ? 0.42 : 0.38}
            color={isDark ? "#22d3ee" : "#bfdbfe"}
          />

          <CameraRig compact={isMobile} activeHub={selectedHub} />
          <CampusModel
            isDark={isDark}
            activeHub={activeHub}
            onSelectHub={setSelectedHub}
            onHoverHub={setHoveredHub}
          />
          <FloatingElements activeHub={activeHub} compact={isMobile} />
        </Canvas>

        {/* Contextual Glassmorphism Building Info Card (high contrast, inside hero bounds) */}
        <AnimatePresence>
          {activeMeta && (
            <motion.div
              key={activeMeta.id}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute right-4 top-24 z-20 flex max-w-xs items-center gap-3.5 rounded-2xl border border-border/80 bg-card/92 px-4 py-3 shadow-[var(--shadow-xl)] backdrop-blur-md sm:right-6"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base ${activeMeta.accent}`}
              >
                {activeMeta.icon}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight text-foreground">
                  {activeMeta.title}
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-muted-foreground">
                  {activeMeta.subtitle}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Campus Location Selector Pills (consistent alignment & contrast) */}
        <div className="absolute bottom-5 right-4 z-20 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 sm:right-6">
          {HUBS.map((hub) => {
            const isSelected = selectedHub === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedHub(isSelected ? null : hub.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold shadow-sm backdrop-blur-md transition-colors cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-md"
                    : "border-border/80 bg-card/90 text-foreground hover:border-primary/50 hover:bg-card"
                }`}
              >
                <span className="inline-flex text-xs">{hub.icon}</span>
                <span className="hidden sm:inline">{hub.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </WebGLErrorBoundary>
  );
};

export default CampusScene;
