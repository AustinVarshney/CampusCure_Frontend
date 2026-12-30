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
  { pos: [-1.15, 0, -2.15], scale: 1.05, tint: "#4a6b4e" },
  { pos: [0.85, 0, -2.25], scale: 0.92, tint: "#5b7d55" },
  { pos: [-3.55, 0, 0.95], scale: 1.15, tint: "#3f5f47" },
  { pos: [3.65, 0, 0.35], scale: 1.0, tint: "#52754f" },
  { pos: [-0.35, 0, 2.75], scale: 0.95, tint: "#4b6f50" },
  { pos: [0.55, 0, 2.85], scale: 0.82, tint: "#5d8058" },
  { pos: [-3.25, 0, -2.1], scale: 0.88, tint: "#4c6e50" },
  { pos: [3.45, 0, -2.05], scale: 0.9, tint: "#456549" },
];

const BOLLARDS: [number, number, number][] = [
  [-1.35, 0, 0.95],
  [1.35, 0, 0.95],
  [-1.35, 0, -0.75],
  [1.35, 0, -0.75],
  [0, 0, 1.55],
  [0, 0, -1.25],
];

const WALKER_CONFIG = [
  { radiusX: 1.55, radiusZ: 1.25, speed: 0.22, phase: 0.2, coat: "#334155", pants: "#1e293b" },
  { radiusX: 1.72, radiusZ: 1.42, speed: -0.18, phase: 2.4, coat: "#8c6d53", pants: "#27272a" },
  { radiusX: 1.48, radiusZ: 1.32, speed: 0.2, phase: 4.5, coat: "#3f556e", pants: "#1f2937" },
];

/** Realistic multi-layered deciduous tree (never a primitive cone). */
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
    {/* Tapered trunk */}
    <mesh position={[0, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.065, 0.56, 7]} />
      <meshStandardMaterial color="#5c4632" roughness={0.92} />
    </mesh>
    {/* Subtle secondary branches */}
    <mesh position={[0.06, 0.48, 0.04]} rotation={[0.3, 0, -0.5]}>
      <cylinderGeometry args={[0.015, 0.025, 0.26, 5]} />
      <meshStandardMaterial color="#5c4632" roughness={0.92} />
    </mesh>
    {/* Clustered organic canopy */}
    <mesh position={[0, 0.72, 0]} castShadow>
      <icosahedronGeometry args={[0.28, 1]} />
      <meshStandardMaterial color={tint} roughness={0.86} />
    </mesh>
    <mesh position={[0.16, 0.64, 0.1]} castShadow>
      <icosahedronGeometry args={[0.2, 1]} />
      <meshStandardMaterial color={tint} roughness={0.88} />
    </mesh>
    <mesh position={[-0.14, 0.66, -0.1]} castShadow>
      <icosahedronGeometry args={[0.22, 1]} />
      <meshStandardMaterial color="#587a53" roughness={0.88} />
    </mesh>
    <mesh position={[0.04, 0.86, -0.06]} castShadow>
      <icosahedronGeometry args={[0.18, 1]} />
      <meshStandardMaterial color="#67895f" roughness={0.88} />
    </mesh>
  </group>
);

/** Appropriately scaled human figure with believable proportions (~0.32m maquette scale). */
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
    {/* Legs */}
    <mesh position={[-0.028, seated ? 0.07 : 0.085, seated ? 0.04 : 0]} rotation={[seated ? Math.PI / 2 : 0, 0, 0]} castShadow>
      <capsuleGeometry args={[0.019, 0.11, 3, 6]} />
      <meshStandardMaterial color={pants} roughness={0.85} />
    </mesh>
    <mesh position={[0.028, seated ? 0.07 : 0.085, seated ? 0.04 : 0]} rotation={[seated ? Math.PI / 2 : 0, 0, 0]} castShadow>
      <capsuleGeometry args={[0.019, 0.11, 3, 6]} />
      <meshStandardMaterial color={pants} roughness={0.85} />
    </mesh>
    {/* Torso */}
    <mesh position={[0, seated ? 0.165 : 0.215, 0]} castShadow>
      <capsuleGeometry args={[0.042, 0.11, 4, 8]} />
      <meshStandardMaterial color={coat} roughness={0.78} />
    </mesh>
    {/* Optional backpack */}
    {withBackpack && (
      <mesh position={[0, 0.215, -0.05]} castShadow>
        <boxGeometry args={[0.068, 0.1, 0.036]} />
        <meshStandardMaterial color="#374151" roughness={0.8} />
      </mesh>
    )}
    {/* Head */}
    <mesh position={[0, seated ? 0.275 : 0.325, 0]} castShadow>
      <sphereGeometry args={[0.036, 10, 10]} />
      <meshStandardMaterial color="#e0b89c" roughness={0.7} />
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
  const walkerRefs = useRef<(THREE.Group | null)[]>([]);

  useEffect(() => () => textures.dispose(), [textures]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    WALKER_CONFIG.forEach((w, idx) => {
      const g = walkerRefs.current[idx];
      if (!g) return;
      const a = t * w.speed + w.phase;
      const x = Math.cos(a) * w.radiusX;
      const z = Math.sin(a) * w.radiusZ + 0.15;
      const dx = -Math.sin(a) * w.radiusX * w.speed;
      const dz = Math.cos(a) * w.radiusZ * w.speed;
      g.position.set(x, Math.abs(Math.sin(t * 4.5 + idx)) * 0.012, z);
      g.rotation.y = Math.atan2(dx, dz);
    });
  });

  const glassTex = isDark ? textures.facadeGlassDark : textures.facadeGlassLight;
  const slabColor = isDark ? "#c8cdd4" : "#f1efe9";
  const accentSlab = (id: CampusHubId) =>
    activeHub === id ? (isDark ? "#38bdf8" : "#0284c7") : slabColor;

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
      {/* ── Architectural Site Base & Lawn ─────────────────────── */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[8.8, 0.36, 7.2]} />
        <meshStandardMaterial color={isDark ? "#18202c" : "#d8d3c9"} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[8.5, 0.02, 6.9]} />
        <meshStandardMaterial map={textures.grass} roughness={0.95} color={isDark ? "#73866c" : "#9db192"} />
      </mesh>

      {/* Main travertine courtyard plaza */}
      <mesh position={[0, 0.02, 0.15]} receiveShadow>
        <cylinderGeometry args={[2.15, 2.22, 0.03, 48]} />
        <meshStandardMaterial map={textures.paving} roughness={0.78} color={isDark ? "#a5a096" : "#ebe6dc"} />
      </mesh>

      {/* Cross architectural stone walkways */}
      <mesh position={[0, 0.018, 0.15]} receiveShadow>
        <boxGeometry args={[7.6, 0.02, 0.72]} />
        <meshStandardMaterial map={textures.paving} roughness={0.8} color={isDark ? "#9e988e" : "#e5dfd4"} />
      </mesh>
      <mesh position={[0, 0.018, 0.15]} receiveShadow>
        <boxGeometry args={[0.72, 0.02, 6.2]} />
        <meshStandardMaterial map={textures.paving} roughness={0.8} color={isDark ? "#9e988e" : "#e5dfd4"} />
      </mesh>

      {/* ── Central AI Intelligence Hub (Architectural Water Courtyard) ── */}
      <group position={[0, 0, 0.15]}>
        {/* Shallow reflective pool */}
        <mesh position={[0, 0.032, 0]} receiveShadow>
          <cylinderGeometry args={[0.88, 0.88, 0.015, 48]} />
          <meshStandardMaterial
            color={isDark ? "#0d2942" : "#3a6e92"}
            metalness={0.78}
            roughness={0.14}
          />
        </mesh>
        {/* Stone coping rim */}
        <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.02, 1.05, 0.04, 48, 1, true]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.72} color={slabColor} />
        </mesh>
        {/* Minimalist glass canopy on slender columns */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.56, 0.34, Math.sin(a) * 0.56]} castShadow>
              <cylinderGeometry args={[0.02, 0.022, 0.58, 8]} />
              <meshStandardMaterial color={isDark ? "#94a3b8" : "#64748b"} metalness={0.7} roughness={0.3} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.64, 0]} castShadow>
          <cylinderGeometry args={[0.68, 0.62, 0.045, 36]} />
          <meshPhysicalMaterial
            color={isDark ? "#1e3a5f" : "#cfe5f5"}
            transmission={0.55}
            opacity={0.86}
            transparent
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>
        {/* Subtle luminous central water column */}
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.08, 0.11, 0.48, 24]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={isDark ? 0.9 : 0.4}
            transparent
            opacity={0.75}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* ── 1. LEARNING HUB (Modern Cantilevered Glass Library) ─── */}
      <group
        position={[-2.45, 0, -0.75]}
        onClick={stopAndSelect("learning")}
        onPointerOver={stopAndHover("learning")}
        onPointerOut={clearHover}
      >
        {/* Stone plinth */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[2.1, 0.12, 1.75]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.75} color={slabColor} />
        </mesh>
        {/* Ground floor recessed glass reading hall */}
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.56, 1.48]} />
          <meshStandardMaterial map={glassTex} roughness={0.18} metalness={0.45} />
        </mesh>
        {/* Mid slab overhang */}
        <mesh position={[0.08, 0.72, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[2.16, 0.1, 1.78]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.62} color={accentSlab("learning")} />
        </mesh>
        {/* Cantilevered upper glazed floor */}
        <mesh position={[0.12, 1.04, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[1.96, 0.54, 1.56]} />
          <meshStandardMaterial map={glassTex} roughness={0.16} metalness={0.5} />
        </mesh>
        {/* Warm cedar vertical sun-louvers on front facade */}
        {[-0.65, -0.45, -0.25, -0.05, 0.15, 0.35].map((lx, i) => (
          <mesh key={i} position={[lx, 1.04, 0.87]} castShadow>
            <boxGeometry args={[0.035, 0.54, 0.09]} />
            <meshStandardMaterial map={textures.timber} roughness={0.75} />
          </mesh>
        ))}
        {/* Roof canopy + skylight penthouse */}
        <mesh position={[0.08, 1.36, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[2.22, 0.1, 1.84]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.6} color={accentSlab("learning")} />
        </mesh>
        <mesh position={[-0.1, 1.48, -0.1]} castShadow>
          <boxGeometry args={[0.95, 0.16, 0.75]} />
          <meshStandardMaterial map={glassTex} roughness={0.2} metalness={0.4} />
        </mesh>
      </group>

      {/* ── 2. FACULTY HUB (Stepped Academic & Classroom Block) ──── */}
      <group
        position={[2.35, 0, -1.15]}
        onClick={stopAndSelect("faculty")}
        onPointerOver={stopAndHover("faculty")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[2.2, 0.12, 1.8]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.75} color={slabColor} />
        </mesh>
        {/* Main concrete frame core */}
        <mesh position={[0, 0.78, -0.12]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 1.32, 1.35]} />
          <meshStandardMaterial map={glassTex} roughness={0.18} metalness={0.42} />
        </mesh>
        {/* Horizontal architectural brise-soleil floor bands */}
        {[0.46, 0.92, 1.46].map((fy, i) => (
          <mesh key={i} position={[0, fy, -0.02]} castShadow receiveShadow>
            <boxGeometry args={[2.12, 0.085, 1.62]} />
            <meshStandardMaterial
              map={textures.concrete}
              roughness={0.64}
              color={i === 2 ? accentSlab("faculty") : slabColor}
            />
          </mesh>
        ))}
        {/* Side timber accent wing */}
        <mesh position={[-0.86, 0.78, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 1.36, 0.92]} />
          <meshStandardMaterial map={textures.timber} roughness={0.74} />
        </mesh>
        {/* Rooftop terrace planters */}
        <mesh position={[0.45, 1.54, 0.2]} castShadow>
          <boxGeometry args={[0.85, 0.08, 0.42]} />
          <meshStandardMaterial map={textures.grass} roughness={0.95} />
        </mesh>
      </group>

      {/* ── 3. STUDENT SERVICES (Glass Atrium & Timber Pergola) ──── */}
      <group
        position={[-1.85, 0, 2.05]}
        onClick={stopAndSelect("services")}
        onPointerOver={stopAndHover("services")}
        onPointerOut={clearHover}
      >
        {/* Timber deck */}
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[2.25, 0.1, 1.45]} />
          <meshStandardMaterial map={textures.timber} roughness={0.82} />
        </mesh>
        {/* Low-slung glass collaboration atrium */}
        <mesh position={[-0.45, 0.46, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[1.22, 0.72, 1.05]} />
          <meshStandardMaterial map={glassTex} roughness={0.16} metalness={0.48} />
        </mesh>
        {/* Roof slab extending as pergola over outdoor laptop zone */}
        <mesh position={[0.05, 0.86, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[2.18, 0.09, 1.28]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.62} color={accentSlab("services")} />
        </mesh>
        {/* Slender steel columns supporting terrace overhang */}
        {[0.92, 0.92].map((cx, i) => (
          <mesh key={i} position={[cx, 0.45, i === 0 ? -0.52 : 0.42]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.78, 8]} />
            <meshStandardMaterial color={isDark ? "#94a3b8" : "#475569"} metalness={0.75} roughness={0.28} />
          </mesh>
        ))}
        {/* Outdoor collaboration table + student with laptop */}
        <mesh position={[0.58, 0.24, 0.08]} castShadow>
          <boxGeometry args={[0.48, 0.035, 0.28]} />
          <meshStandardMaterial map={textures.timber} roughness={0.7} />
        </mesh>
        <mesh position={[0.58, 0.285, 0.06]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.11, 0.075, 0.008]} />
          <meshStandardMaterial color="#cbd5e1" emissive="#7dd3fc" emissiveIntensity={0.45} />
        </mesh>
        <HumanFigure coat="#475569" position={[0.58, 0.1, 0.28]} rotationY={Math.PI} seated />
      </group>

      {/* ── 4. ADMINISTRATION HUB (Modern Glass Headquarters) ────── */}
      <group
        position={[1.85, 0, 1.75]}
        onClick={stopAndSelect("admin")}
        onPointerOver={stopAndHover("admin")}
        onPointerOut={clearHover}
      >
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[1.95, 0.12, 1.65]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.74} color={slabColor} />
        </mesh>
        {/* Towering curtain-wall glass volume */}
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.58, 1.76, 1.24]} />
          <meshStandardMaterial map={glassTex} roughness={0.14} metalness={0.55} />
        </mesh>
        {/* Structural concrete core ribs */}
        {[-0.81, 0.81].map((rx, i) => (
          <mesh key={i} position={[rx, 1.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.12, 1.8, 1.3]} />
            <meshStandardMaterial map={textures.concrete} roughness={0.68} color={slabColor} />
          </mesh>
        ))}
        {/* Crown slab */}
        <mesh position={[0, 1.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.1, 1.4]} />
          <meshStandardMaterial map={textures.concrete} roughness={0.6} color={accentSlab("admin")} />
        </mesh>
        {/* Illuminated lobby dashboard screen visible at ground level */}
        <mesh position={[0, 0.32, 0.635]}>
          <planeGeometry args={[0.78, 0.28]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive="#38bdf8"
            emissiveIntensity={isDark ? 0.85 : 0.45}
          />
        </mesh>
        {/* Admin figure interacting near lobby */}
        <HumanFigure coat="#1e3a5f" position={[0.25, 0.12, 0.78]} rotationY={Math.PI} />
      </group>

      {/* ── Architectural Timber Benches & Warm Bollard Lights ───── */}
      {[
        { pos: [-1.1, 0.09, 1.38] as [number, number, number], rot: 0.4 },
        { pos: [1.05, 0.09, -0.95] as [number, number, number], rot: -0.5 },
      ].map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rot, 0]} castShadow>
          <boxGeometry args={[0.42, 0.075, 0.14]} />
          <meshStandardMaterial map={textures.timber} roughness={0.78} />
        </mesh>
      ))}

      {BOLLARDS.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.22, 8]} />
            <meshStandardMaterial color={isDark ? "#334155" : "#475569"} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#f59e0b"
              emissiveIntensity={isDark ? 1.4 : 0.35}
            />
          </mesh>
        </group>
      ))}

      {/* ── Landscaped Deciduous Trees ─────────────────────────── */}
      {TREE_SPECS.map((tr, i) => (
        <DeciduousTree key={i} position={tr.pos} scale={tr.scale} tint={tr.tint} />
      ))}

      {/* ── Living Human Presence ──────────────────────────────── */}
      {/* Two students conversing outside Learning Hub */}
      <HumanFigure coat="#2f4858" position={[-1.42, 0.03, 0.28]} rotationY={1.1} withBackpack />
      <HumanFigure coat="#7c5c4b" position={[-1.18, 0.03, 0.38]} rotationY={-1.9} />

      {/* Faculty figure outside Faculty Hub glazed entrance */}
      <HumanFigure coat="#312e81" position={[1.38, 0.03, -0.35]} rotationY={-2.3} />

      {/* Students walking smoothly along courtyard pathways */}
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
