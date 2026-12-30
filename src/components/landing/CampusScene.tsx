import {
  BarChartOutlined,
  BookOutlined,
  CustomerServiceOutlined,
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
    subtitle: "AI-assisted learning & verified doubts",
    icon: <BookOutlined />,
    accent: "text-cyan-500 bg-cyan-500/15",
    camPos: [-4.6, 3.2, 2.8],
    target: [-2.2, 0.75, -0.6],
  },
  {
    id: "faculty",
    title: "Faculty Hub",
    subtitle: "Teaching, AI drafts & academic review",
    icon: <TeamOutlined />,
    accent: "text-violet-500 bg-violet-500/15",
    camPos: [4.8, 3.3, 2.4],
    target: [2.1, 0.85, -1.0],
  },
  {
    id: "services",
    title: "Student Services",
    subtitle: "Complaints, tracking & support",
    icon: <CustomerServiceOutlined />,
    accent: "text-emerald-500 bg-emerald-500/15",
    camPos: [-4.2, 2.8, 5.2],
    target: [-1.6, 0.55, 1.9],
  },
  {
    id: "admin",
    title: "Administration Hub",
    subtitle: "Campus operations & analytics",
    icon: <BarChartOutlined />,
    accent: "text-blue-500 bg-blue-500/15",
    camPos: [4.6, 3.4, 5.0],
    target: [1.7, 1.0, 1.6],
  },
];

const DEFAULT_CAM_DESKTOP: [number, number, number] = [6.4, 4.9, 6.8];
const DEFAULT_CAM_MOBILE: [number, number, number] = [7.4, 5.6, 7.8];
const DEFAULT_TARGET: [number, number, number] = [0, 0.55, 0.15];

const CameraRig = ({
  compact,
  activeHub,
}: {
  compact: boolean;
  activeHub: CampusHubId | null;
}) => {
  const currentTarget = useRef(new THREE.Vector3(...DEFAULT_TARGET));
  const goalPos = useRef(new THREE.Vector3(...DEFAULT_CAM_DESKTOP));
  const goalTarget = useRef(new THREE.Vector3(...DEFAULT_TARGET));

  useFrame((state, delta) => {
    const selected = HUBS.find((h) => h.id === activeHub);
    if (selected) {
      goalPos.current.set(...selected.camPos);
      goalTarget.current.set(...selected.target);
    } else {
      const base = compact ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP;
      const t = state.clock.elapsedTime;
      goalPos.current.set(
        base[0] + state.pointer.x * 0.65 + Math.sin(t * 0.18) * 0.25,
        base[1] + state.pointer.y * 0.35 + Math.cos(t * 0.15) * 0.12,
        base[2],
      );
      goalTarget.current.set(...DEFAULT_TARGET);
    }

    const alpha = Math.min(1, delta * 2.8);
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

  const skyBg = isDark ? "#0b192c" : "#e8eff6";

  return (
    <WebGLErrorBoundary fallback={<CampusSceneFallback />}>
      <div
        className="relative h-full w-full overflow-hidden rounded-3xl border border-border/80 shadow-[0_24px_80px_rgba(7,24,43,0.22)]"
        style={{ background: skyBg }}
      >
        <Canvas
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{
            position: isMobile ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP,
            fov: 35,
          }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={[skyBg]} />
          <fog attach="fog" args={[skyBg, 14, 28]} />

          {/* Balanced architectural daylight / blue-hour dusk lighting */}
          <hemisphereLight
            args={[isDark ? "#93c5fd" : "#e0f2fe", isDark ? "#1e293b" : "#d6d3d1", isDark ? 0.65 : 0.95]}
          />
          <directionalLight
            position={[9, 13, 8]}
            intensity={isDark ? 1.15 : 1.75}
            color={isDark ? "#dbeafe" : "#fff7ed"}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
            shadow-bias={-0.0004}
          />
          <directionalLight
            position={[-7, 6, -6]}
            intensity={isDark ? 0.45 : 0.4}
            color={isDark ? "#38bdf8" : "#bfdbfe"}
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

        {/* Glassmorphism Contextual Building Info Panel */}
        <AnimatePresence>
          {activeMeta && (
            <motion.div
              key={activeMeta.id}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute left-4 top-4 flex items-center gap-3 rounded-2xl border border-white/25 bg-card/85 px-3.5 py-2.5 shadow-lg backdrop-blur-md"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base ${activeMeta.accent}`}
              >
                {activeMeta.icon}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight text-foreground">
                  {activeMeta.title}
                </p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  {activeMeta.subtitle}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Interactive Building Selector Pills */}
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-1.5">
          {HUBS.map((hub) => {
            const isSelected = selectedHub === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedHub(isSelected ? null : hub.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-white/20 bg-card/80 text-foreground hover:border-primary/40"
                }`}
              >
                {hub.icon}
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
