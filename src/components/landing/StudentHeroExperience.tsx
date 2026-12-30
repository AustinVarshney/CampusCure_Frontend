import { Canvas, useFrame } from "@react-three/fiber";
import { useTheme } from "next-themes";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import StudentDeskScene from "@/components/3d/StudentDeskScene";
import CampusSceneFallback from "@/components/landing/CampusSceneFallback";

const DESKTOP_TARGET: [number, number, number] = [-0.62, 0.36, 0.0];
const MOBILE_TARGET: [number, number, number] = [0.05, 0.32, 0.0];

const CameraRig = ({
  activeIndex,
  isMobile,
}: {
  activeIndex: number;
  isMobile: boolean;
}) => {
  const goalPos = useRef(new THREE.Vector3(1.15, 1.05, 4.15));
  const goalTarget = useRef(new THREE.Vector3(...DESKTOP_TARGET));
  const currTarget = useRef(new THREE.Vector3(...DESKTOP_TARGET));

  useFrame((state, delta) => {
    const base: [number, number, number] = isMobile
      ? [0.65, 1.0, 4.4]
      : [1.15 + (activeIndex % 2 === 0 ? -0.08 : 0.08), 1.02, 4.1];
    const target = isMobile ? MOBILE_TARGET : DESKTOP_TARGET;
    const t = state.clock.elapsedTime;

    goalPos.current.set(
      base[0] + state.pointer.x * 0.22 + Math.sin(t * 0.2) * 0.05,
      base[1] + state.pointer.y * 0.12,
      base[2],
    );
    goalTarget.current.set(...target);

    const alpha = Math.min(1, delta * 2.4);
    state.camera.position.lerp(goalPos.current, alpha);
    currTarget.current.lerp(goalTarget.current, alpha);
    state.camera.lookAt(currTarget.current);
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
    const c = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
};

interface StudentHeroCanvasProps {
  activeIndex: number;
  isPlaying: boolean;
}

const StudentHeroExperience = ({ activeIndex, isPlaying }: StudentHeroCanvasProps) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const [webglOk, setWebglOk] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setWebglOk(canUseWebGL());
    const mq = window.matchMedia("(max-width: 1023px)");
    setIsMobile(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, []);

  const bgColor = isDark ? "#0a1626" : "#f2f4f7";

  if (!webglOk) {
    return <CampusSceneFallback />;
  }

  return (
    <WebGLErrorBoundary fallback={<CampusSceneFallback />}>
      <div className="h-full w-full" style={{ background: bgColor }}>
        <Canvas
          shadows="percentage"
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          camera={{ position: isMobile ? [0.65, 1.0, 4.4] : [1.15, 1.02, 4.1], fov: 35 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={[bgColor]} />
          <fog attach="fog" args={[bgColor, 10, 22]} />

          <hemisphereLight
            args={[isDark ? "#93c5fd" : "#ffffff", isDark ? "#1e293b" : "#e5e7eb", isDark ? 0.72 : 1.05]}
          />
          <directionalLight
            position={[4, 7, 5]}
            intensity={isDark ? 1.1 : 1.45}
            color="#fffcf5"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
          />
          <directionalLight
            position={[-4, 3, -3]}
            intensity={isDark ? 0.45 : 0.35}
            color="#bae6fd"
          />

          <CameraRig activeIndex={activeIndex} isMobile={isMobile} />
          <StudentDeskScene isDark={isDark} isPlaying={isPlaying} activeStep={activeIndex} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};

export default StudentHeroExperience;
