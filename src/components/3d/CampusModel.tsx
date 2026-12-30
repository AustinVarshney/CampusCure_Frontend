import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createCampusTextures } from "@/components/3d/campusTextures";
import type { CampusHubId } from "@/components/3d/FloatingElements";

interface CampusModelProps {
  isDark: boolean;
  activeHub: CampusHubId | null;
  onSelectHub: (hub: CampusHubId | null) => void;
  onHoverHub: (hub: CampusHubId | null) => void;
}

const TREE_SPECS: { pos: [number, number, number]; scale: number; tint: string }[] = [
  { pos: [-1.45, 0, -2.05], scale: 1.05, tint: "#3f6343" },
  { pos: [1.55, 0, -2.15], scale: 1.0, tint: "#4e744e" },
  { pos: [-4.15, 0, 0.35], scale: 1.18, tint: "#3a5a3d" },
  { pos: [4.25, 0, 0.15], scale: 1.12, tint: "#486b47" },
  { pos: [-0.85, 0, 3.35], scale: 0.95, tint: "#446845" },
  { pos: [1.15, 0, 3.45], scale: 0.9, tint: "#51774f" },
  { pos: [-4.1, 0, -2.65], scale: 0.98, tint: "#3e5f41" },
  { pos: [4.05, 0, -2.65], scale: 0.95, tint: "#426544" },
  { pos: [0.35, 0, -4.35], scale: 1.12, tint: "#39563c" },
  { pos: [-2.1, 0, -4.15], scale: 0.96, tint: "#4a6f49" },
  { pos: [-5.6, 0, -1.4], scale: 1.15, tint: "#3d5e41" },
  { pos: [5.5, 0, -1.8], scale: 1.08, tint: "#456847" },
  { pos: [5.3, 0, 1.9], scale: 1.02, tint: "#3e5e40" },
  { pos: [-5.4, 0, 2.2], scale: 1.06, tint: "#4a6e4a" },
];

/** Background academic skyline silhouettes for authentic campus depth. */
const DISTANT_BUILDINGS: { pos: [number, number, number]; size: [number, number, number]; tone: "sand" | "cream" | "glass" }[] = [
  { pos: [-5.6, 0, -5.2], size: [2.8, 1.65, 1.6], tone: "sand" },
  { pos: [-2.1, 0, -6.4], size: [3.2, 2.05, 1.7], tone: "cream" },
  { pos: [2.2, 0, -6.1], size: [2.9, 1.85, 1.6], tone: "sand" },
  { pos: [5.8, 0, -5.1], size: [2.6, 2.2, 1.8], tone: "glass" },
  { pos: [6.8, 0, -1.4], size: [1.8, 1.55, 2.6], tone: "sand" },
  { pos: [-6.8, 0, -0.8], size: [1.7, 1.45, 2.4], tone: "cream" },
  { pos: [6.4, 0, 3.2], size: [2.1, 1.35, 1.8], tone: "cream" },
];

const BOLLARDS: [number, number, number][] = [
  [-1.35, 0, 1.15],
  [1.35, 0, 1.15],
  [-1.35, 0, -0.65],
  [1.35, 0, -0.65],
  [0, 0, 2.1],
  [0, 0, -1.55],
];

const WALKER_CONFIG = [
  { radiusX: 1.65, radiusZ: 1.35, speed: 0.2, phase: 0.3, coat: "#334155", pants: "#1e293b" },
  { radiusX: 1.82, radiusZ: 1.52, speed: -0.17, phase: 2.5, coat: "#8c6d53", pants: "#27272a" },
  { radiusX: 1.52, radiusZ: 1.4, speed: 0.18, phase: 4.4, coat: "#0f766e", pants: "#1f2937" },
  { radiusX: 2.15, radiusZ: 1.65, speed: -0.15, phase: 1.1, coat: "#1e3a5f", pants: "#0f172a" },
  { radiusX: 2.4, radiusZ: 1.85, speed: 0.13, phase: 3.3, coat: "#6b4f3a", pants: "#27272a" },
];

/** Builds a genuine extruded Bab-e-Syed style facade with real pointed archway openings. */
function createBabESyedGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.35, 0);
  shape.lineTo(1.35, 0);
  shape.lineTo(1.35, 1.15);
  // Subtle stepped central parapet
  shape.lineTo(0.7, 1.15);
  shape.lineTo(0.62, 1.52);
  shape.lineTo(-0.62, 1.52);
  shape.lineTo(-0.7, 1.15);
  shape.lineTo(-1.35, 1.15);
  shape.closePath();

  // Grand central cupped/pointed arch opening
  const centerArch = new THREE.Path();
  centerArch.moveTo(-0.34, 0);
  centerArch.lineTo(-0.34, 0.72);
  centerArch.quadraticCurveTo(-0.28, 1.06, 0, 1.18);
  centerArch.quadraticCurveTo(0.28, 1.06, 0.34, 0.72);
  centerArch.lineTo(0.34, 0);
  centerArch.closePath();
  shape.holes.push(centerArch);

  // Flanking lower symmetrical secondary arches
  [-0.92, 0.92].forEach((cx) => {
    const side = new THREE.Path();
    side.moveTo(cx - 0.19, 0);
    side.lineTo(cx - 0.19, 0.5);
    side.quadraticCurveTo(cx - 0.15, 0.72, cx, 0.8);
    side.quadraticCurveTo(cx + 0.15, 0.72, cx + 0.19, 0.5);
    side.lineTo(cx + 0.19, 0);
    side.closePath();
    shape.holes.push(side);
  });

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

const DeciduousTree = ({
  position,
  scale,
  tint,
}: {
  position: [number, number, number];
  scale: number;
  tint: string;
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.068, 0.6, 7]} />
      <meshStandardMaterial color="#59412e" roughness={0.92} />
    </mesh>
    <mesh position={[0, 0.78, 0]} castShadow>
      <icosahedronGeometry args={[0.3, 1]} />
      <meshStandardMaterial color={tint} roughness={0.88} />
    </mesh>
    <mesh position={[0.17, 0.68, 0.1]} castShadow>
      <icosahedronGeometry args={[0.21, 1]} />
      <meshStandardMaterial color={tint} roughness={0.88} />
    </mesh>
    <mesh position={[-0.16, 0.7, -0.09]} castShadow>
      <icosahedronGeometry args={[0.22, 1]} />
      <meshStandardMaterial color="#4e734c" roughness={0.88} />
    </mesh>
    <mesh position={[0.04, 0.92, -0.05]} castShadow>
      <icosahedronGeometry args={[0.19, 1]} />
      <meshStandardMaterial color="#5e855a" roughness={0.88} />
    </mesh>
  </group>
);

const Chhatri = ({
  position,
  scale = 1,
  domeColor,
  pillarColor,
}: {
  position: [number, number, number];
  scale?: number;
  domeColor: string;
  pillarColor: string;
}) => (
  <group position={position} scale={scale}>
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.11, 0.12, Math.sin(a) * 0.11]} castShadow>
          <cylinderGeometry args={[0.018, 0.02, 0.24, 6]} />
          <meshStandardMaterial color={pillarColor} roughness={0.7} />
        </mesh>
      );
    })}
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.16, 0.04, 12]} />
      <meshStandardMaterial color={pillarColor} roughness={0.68} />
    </mesh>
    <mesh position={[0, 0.27, 0]} castShadow>
      <sphereGeometry args={[0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      <meshStandardMaterial color={domeColor} roughness={0.48} />
    </mesh>
    <mesh position={[0, 0.44, 0]}>
      <coneGeometry args={[0.018, 0.09, 6]} />
      <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.25} />
    </mesh>
  </group>
);

const HumanFigure = ({
  coat,
  pants = "#1f2937",
  position = [0, 0, 0],
  rotationY = 0,
  seated = false,
  withBackpack = false,
}: {
  coat: string;
  pants?: string;
  position?: [number, number, number];
  rotationY?: number;
  seated?: boolean;
  withBackpack?: boolean;
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[-0.026, seated ? 0.068 : 0.085, seated ? 0.04 : 0]} rotation={[seated ? Math.PI / 2 : 0, 0, 0]} castShadow>
      <capsuleGeometry args={[0.018, 0.11, 3, 6]} />
      <meshStandardMaterial color={pants} roughness={0.85} />
    </mesh>
    <mesh position={[0.026, seated ? 0.068 : 0.085, seated ? 0.04 : 0]} rotation={[seated ? Math.PI / 2 : 0, 0, 0]} castShadow>
      <capsuleGeometry args={[0.018, 0.11, 3, 6]} />
      <meshStandardMaterial color={pants} roughness={0.85} />
    </mesh>
    <mesh position={[0, seated ? 0.16 : 0.21, 0]} castShadow>
      <capsuleGeometry args={[0.04, 0.11, 4, 8]} />
      <meshStandardMaterial color={coat} roughness={0.78} />
    </mesh>
    {withBackpack && (
      <mesh position={[0, 0.21, -0.048]} castShadow>
        <boxGeometry args={[0.064, 0.095, 0.034]} />
        <meshStandardMaterial color="#374151" roughness={0.8} />
      </mesh>
    )}
    <mesh position={[0, seated ? 0.27 : 0.318, 0]} castShadow>
      <sphereGeometry args={[0.035, 10, 10]} />
      <meshStandardMaterial color="#d8ab8c" roughness={0.7} />
    </mesh>
  </group>
);

const CampusModel = ({
  isDark,
  activeHub,
  onSelectHub,
  onHoverHub,
}: CampusModelProps) => {
  const textures = useMemo(() => createCampusTextures(), []);
  const babESyedGeom = useMemo(() => createBabESyedGeometry(), []);
  const walkerRefs = useRef<(THREE.Group | null)[]>([]);

  useEffect(() => {
    return () => {
      textures.dispose();
      babESyedGeom.dispose();
    };
  }, [textures, babESyedGeom]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    WALKER_CONFIG.forEach((w, idx) => {
      const g = walkerRefs.current[idx];
      if (!g) return;
      const a = t * w.speed + w.phase;
      const x = Math.cos(a) * w.radiusX;
      const z = Math.sin(a) * w.radiusZ + 0.25;
      const dx = -Math.sin(a) * w.radiusX * w.speed;
      const dz = Math.cos(a) * w.radiusZ * w.speed;
      g.position.set(x, Math.abs(Math.sin(t * 4.5 + idx)) * 0.01, z);
      g.rotation.y = Math.atan2(dx, dz);
    });
  });

  const archTex = isDark ? textures.archedFacadeDark : textures.archedFacadeLight;
  const glassTex = isDark ? textures.facadeGlassDark : textures.facadeGlassLight;
  const creamColor = isDark ? "#ded5c0" : "#f5efe2";
  const sandstoneColor = isDark ? "#8b4538" : "#a65443";
  const highlightTint = (id: CampusHubId, base: string) =>
    activeHub === id ? (isDark ? "#38bdf8" : "#0284c7") : base;

  const stopAndSelect = (id: CampusHubId) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectHub(activeHub === id ? null : id);
  };
  const stopAndHover = (id: CampusHubId) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverHub(id);
    document.body.style.cursor = "pointer";
  };
  const clearHover = () => {
    onHoverHub(null);
    document.body.style.cursor = "auto";
  };

  return (
    <group onPointerMissed={() => onSelectHub(null)}>
      {/* ── Expansive University Grounds & Horizon Plane ────────── */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[28, 0.44, 24]} />
        <meshStandardMaterial color={isDark ? "#121a24" : "#d8d1c4"} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.004, 0]} receiveShadow>
        <boxGeometry args={[27.5, 0.02, 23.5]} />
        <meshStandardMaterial map={textures.grass} roughness={0.96} color={isDark ? "#5d7355" : "#89a17e"} />
      </mesh>

      {/* Main avenue roads & radial sandstone walkways */}
      <mesh position={[0, 0.016, 4.1]} receiveShadow>
        <boxGeometry args={[24, 0.02, 1.35]} />
        <meshStandardMaterial color={isDark ? "#262e39" : "#b8b2a7"} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.02, 0.25]} receiveShadow>
        <cylinderGeometry args={[2.35, 2.42, 0.03, 48]} />
        <meshStandardMaterial map={textures.paving} roughness={0.8} color={isDark ? "#a99882" : "#eadfce"} />
      </mesh>
      <mesh position={[0, 0.018, 0.25]} receiveShadow>
        <boxGeometry args={[14, 0.02, 0.85]} />
        <meshStandardMaterial map={textures.paving} roughness={0.82} color={isDark ? "#9f8f7a" : "#e5d9c6"} />
      </mesh>
      <mesh position={[0, 0.018, 0.25]} receiveShadow>
        <boxGeometry args={[0.85, 0.02, 11.5]} />
        <meshStandardMaterial map={textures.paving} roughness={0.82} color={isDark ? "#9f8f7a" : "#e5d9c6"} />
      </mesh>

      {/* Central Courtyard Reflecting Pool */}
      <group position={[0, 0, 0.25]}>
        <mesh position={[0, 0.038, 0]} receiveShadow>
          <cylinderGeometry args={[0.98, 0.98, 0.016, 48]} />
          <meshStandardMaterial color={isDark ? "#0d324d" : "#2f7496"} metalness={0.8} roughness={0.12} />
        </mesh>
        <mesh position={[0, 0.062, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.1, 1.13, 0.045, 48, 1, true]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.74} color={creamColor} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 0.18, 16]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.68} color={creamColor} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={isDark ? 0.95 : 0.45} roughness={0.12} />
        </mesh>
      </group>

      {/* ── Distant Campus Skyline (Multi-layer depth) ──────────── */}
      {DISTANT_BUILDINGS.map((db, i) => (
        <mesh key={i} position={[db.pos[0], db.size[1] / 2, db.pos[2]]} castShadow receiveShadow>
          <boxGeometry args={db.size} />
          <meshStandardMaterial
            map={
              db.tone === "glass"
                ? glassTex
                : db.tone === "sand"
                  ? textures.redSandstone
                  : textures.creamPlaster
            }
            color={
              db.tone === "sand"
                ? isDark ? "#6b3830" : "#b57464"
                : db.tone === "cream"
                  ? isDark ? "#b8b0a0" : "#e9e0cf"
                  : "#ffffff"
            }
            roughness={0.78}
          />
        </mesh>
      ))}

      {/* ── 1. ADMINISTRATION HUB (Heritage Dome Complex) ───────── */}
      <group
        position={[0, 0, -2.55]}
        onClick={stopAndSelect("admin")}
        onPointerOver={stopAndHover("admin")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 0.24, 2.05]} />
          <meshStandardMaterial map={textures.redSandstone} roughness={0.78} color={sandstoneColor} />
        </mesh>
        <mesh position={[0, 0.86, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 1.24, 1.48]} />
          <meshStandardMaterial map={archTex} roughness={0.66} />
        </mesh>
        <mesh position={[0, 1.52, -0.05]} castShadow>
          <boxGeometry args={[3.66, 0.12, 1.62]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.65} color={highlightTint("admin", creamColor)} />
        </mesh>
        <mesh position={[0, 1.58, -0.08]} castShadow>
          <cylinderGeometry args={[0.66, 0.68, 0.36, 28]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.62} color={creamColor} />
        </mesh>
        <mesh position={[0, 1.78, -0.08]} castShadow>
          <sphereGeometry args={[0.66, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.45} color={creamColor} />
        </mesh>
        <mesh position={[0, 2.52, -0.08]}>
          <coneGeometry args={[0.045, 0.26, 8]} />
          <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
        </mesh>
        {[-1.12, 1.12].map((dx, i) => (
          <group key={i} position={[dx, 1.58, -0.08]}>
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.4, 0.2, 20]} />
              <meshStandardMaterial map={textures.creamPlaster} roughness={0.62} color={creamColor} />
            </mesh>
            <mesh position={[0, 0.22, 0]} castShadow>
              <sphereGeometry args={[0.38, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
              <meshStandardMaterial map={textures.creamPlaster} roughness={0.45} color={creamColor} />
            </mesh>
            <mesh position={[0, 0.66, 0]}>
              <coneGeometry args={[0.03, 0.16, 6]} />
              <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        ))}
        {[-1.85, 1.85].map((mx, i) => (
          <group key={i} position={[mx, 0.24, 0.65]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.13, 2.1, 12]} />
              <meshStandardMaterial map={textures.redSandstone} roughness={0.76} color={sandstoneColor} />
            </mesh>
            <Chhatri position={[0, 2.1, 0]} scale={0.75} domeColor={creamColor} pillarColor={creamColor} />
          </group>
        ))}
        <HumanFigure coat="#1e3a5f" position={[0.18, 0.24, 0.88]} rotationY={0} />
      </group>

      {/* ── 2. LEARNING HUB (Flat Front + Famous Curved Apsidal Rear) ── */}
      <group
        position={[-2.85, 0, -1.25]}
        onClick={stopAndSelect("learning")}
        onPointerOver={stopAndHover("learning")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[2.55, 0.16, 1.85]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.75} color={creamColor} />
        </mesh>
        {/* Flat symmetrical front hall */}
        <mesh position={[0, 0.72, 0.1]} castShadow receiveShadow>
          <boxGeometry args={[2.25, 1.12, 1.32]} />
          <meshStandardMaterial map={archTex} roughness={0.68} />
        </mesh>
        {/* Strachey Hall's signature curved semi-circular rear apse */}
        <mesh position={[0, 0.72, -0.56]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 1.12, 24, 1, false, Math.PI, Math.PI]} />
          <meshStandardMaterial map={archTex} roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[2.42, 0.11, 1.56]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.65} color={highlightTint("learning", creamColor)} />
        </mesh>
        <mesh position={[0, 1.62, 0.1]} castShadow>
          <boxGeometry args={[0.72, 0.56, 0.72]} />
          <meshStandardMaterial map={textures.redSandstone} roughness={0.72} color={sandstoneColor} />
        </mesh>
        <Chhatri position={[0, 1.9, 0.1]} scale={1.08} domeColor={creamColor} pillarColor={creamColor} />
        <Chhatri position={[-0.95, 1.38, 0.56]} scale={0.68} domeColor={creamColor} pillarColor={sandstoneColor} />
        <Chhatri position={[0.95, 1.38, 0.56]} scale={0.68} domeColor={creamColor} pillarColor={sandstoneColor} />
      </group>

      {/* ── 3. FACULTY HUB (Tall Arched Gate + Academic Wing) ───── */}
      <group
        position={[2.75, 0, -1.65]}
        onClick={stopAndSelect("faculty")}
        onPointerOver={stopAndHover("faculty")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[2.65, 0.16, 1.85]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.76} color={creamColor} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.32, 1.24, 1.48]} />
          <meshStandardMaterial map={archTex} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.72, 0.76]} castShadow>
          <boxGeometry args={[0.92, 1.12, 0.14]} />
          <meshStandardMaterial map={textures.redSandstone} roughness={0.72} color={sandstoneColor} />
        </mesh>
        {/* Clock face detail reminiscent of Victoria Gate vertical tower */}
        <mesh position={[0, 1.14, 0.84]}>
          <circleGeometry args={[0.14, 24]} />
          <meshStandardMaterial color="#f8f4e8" emissive={isDark ? "#fde68a" : "#000000"} emissiveIntensity={isDark ? 0.5 : 0} />
        </mesh>
        <mesh position={[0, 1.44, 0]} castShadow>
          <boxGeometry args={[2.46, 0.12, 1.62]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.65} color={highlightTint("faculty", creamColor)} />
        </mesh>
        {[-1.12, 1.12].map((tx, i) => (
          <group key={i} position={[tx, 0.16, 0.7]}>
            <mesh position={[0, 0.78, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.18, 1.56, 8]} />
              <meshStandardMaterial map={textures.redSandstone} roughness={0.74} color={sandstoneColor} />
            </mesh>
            <Chhatri position={[0, 1.56, 0]} scale={0.76} domeColor={creamColor} pillarColor={creamColor} />
          </group>
        ))}
        <HumanFigure coat="#312e81" position={[-0.25, 0.16, 0.94]} rotationY={0.2} />
      </group>

      {/* ── 4. STUDENT SERVICES (Authentic Extruded Bab-e-Syed Gateway) ── */}
      <group
        position={[-2.25, 0, 2.25]}
        onClick={stopAndSelect("services")}
        onPointerOver={stopAndHover("services")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[2.95, 0.1, 1.7]} />
          <meshStandardMaterial map={textures.paving} roughness={0.82} color={isDark ? "#b29c82" : "#e9dac2"} />
        </mesh>
        {/* Genuine extruded red-sandstone cupped arch portal */}
        <mesh geometry={babESyedGeom} position={[0, 0.86, -0.25]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.redSandstone} roughness={0.74} color={sandstoneColor} />
        </mesh>
        {/* White sandstone crowning trim */}
        <mesh position={[0, 1.64, -0.25]} castShadow>
          <boxGeometry args={[1.38, 0.09, 0.44]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.62} color={highlightTint("services", creamColor)} />
        </mesh>
        <Chhatri position={[-1.08, 1.48, -0.25]} scale={0.62} domeColor={creamColor} pillarColor={creamColor} />
        <Chhatri position={[1.08, 1.48, -0.25]} scale={0.62} domeColor={creamColor} pillarColor={creamColor} />
        {/* Collaboration table + students */}
        <mesh position={[0.45, 0.24, 0.42]} castShadow>
          <boxGeometry args={[0.5, 0.036, 0.3]} />
          <meshStandardMaterial map={textures.timber} roughness={0.75} />
        </mesh>
        <mesh position={[0.45, 0.29, 0.4]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.12, 0.08, 0.008]} />
          <meshStandardMaterial color="#cbd5e1" emissive="#38bdf8" emissiveIntensity={0.5} />
        </mesh>
        <HumanFigure coat="#0f766e" position={[0.45, 0.1, 0.62]} rotationY={Math.PI} seated />
        <HumanFigure coat="#475569" position={[-0.45, 0.1, 0.46]} rotationY={1.1} withBackpack />
      </group>

      {/* ── 5. RESEARCH CENTER (Modern Glass + Red Sandstone Fins) ─ */}
      <group
        position={[2.65, 0, 1.95]}
        onClick={stopAndSelect("research")}
        onPointerOver={stopAndHover("research")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[2.35, 0.12, 1.75]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.75} color={creamColor} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 1.48, 1.38]} />
          <meshStandardMaterial map={glassTex} roughness={0.16} metalness={0.52} />
        </mesh>
        {[-0.86, -0.43, 0, 0.43, 0.86].map((fx, i) => (
          <mesh key={i} position={[fx, 0.86, 0.72]} castShadow>
            <boxGeometry args={[0.075, 1.5, 0.14]} />
            <meshStandardMaterial map={textures.redSandstone} roughness={0.72} color={sandstoneColor} />
          </mesh>
        ))}
        <mesh position={[0, 1.65, 0]} castShadow>
          <boxGeometry args={[2.18, 0.1, 1.56]} />
          <meshStandardMaterial map={textures.creamPlaster} roughness={0.62} color={highlightTint("research", creamColor)} />
        </mesh>
        <mesh position={[0, 1.76, 0]} castShadow>
          <boxGeometry args={[1.25, 0.14, 0.82]} />
          <meshStandardMaterial color="#0f2f57" emissive="#22d3ee" emissiveIntensity={isDark ? 0.35 : 0.12} roughness={0.2} />
        </mesh>
      </group>

      {/* ── Benches, Warm Bollard Lamps, Trees & Human Activity ─── */}
      {[
        { pos: [-1.18, 0.08, 1.48] as [number, number, number], rot: 0.35 },
        { pos: [1.18, 0.08, -0.85] as [number, number, number], rot: -0.45 },
      ].map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rot, 0]} castShadow>
          <boxGeometry args={[0.44, 0.075, 0.14]} />
          <meshStandardMaterial map={textures.timber} roughness={0.8} />
        </mesh>
      ))}

      {BOLLARDS.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.22, 8]} />
            <meshStandardMaterial color={isDark ? "#334155" : "#475569"} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={isDark ? 1.4 : 0.35} />
          </mesh>
        </group>
      ))}

      {TREE_SPECS.map((tr, i) => (
        <DeciduousTree key={i} position={tr.pos} scale={tr.scale} tint={tr.tint} />
      ))}

      <HumanFigure coat="#2f4858" position={[-1.45, 0.03, 0.18]} rotationY={1.1} withBackpack />
      <HumanFigure coat="#8b5a42" position={[-1.2, 0.03, 0.3]} rotationY={-1.9} />

      {WALKER_CONFIG.map((w, i) => (
        <group
          key={i}
          ref={(el: THREE.Group | null) => {
            walkerRefs.current[i] = el;
          }}
        >
          <HumanFigure coat={w.coat} pants={w.pants} withBackpack={i !== 1} />
        </group>
      ))}
    </group>
  );
};

export default CampusModel;
