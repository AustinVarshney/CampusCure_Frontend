import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type CampusHubId = "learning" | "faculty" | "services" | "admin" | "research";

interface FloatingElementsProps {
  activeHub: CampusHubId | null;
  compact?: boolean;
}

const HUB_TARGETS: Record<CampusHubId, [number, number, number]> = {
  learning: [-2.85, 1.5, -1.25],  // Strachey Hall / Learning Hub
  faculty: [2.75, 1.65, -1.65],    // Victoria Gate & Academic Faculty Wing
  services: [-2.25, 1.15, 2.25],   // Bab-e-Syed / Student Services Gateway
  admin: [0.0, 2.25, -2.55],       // Jama Masjid-inspired Heritage Admin Dome Complex
  research: [2.65, 1.55, 1.95],    // Modern Glass-and-Sandstone Research Center
};

/**
 * Tasteful blue & teal data-connection arcs linking all 5 AMU-inspired
 * campus hubs into the central Mughal courtyard fountain pool.
 */
const FloatingElements = ({ activeHub, compact = false }: FloatingElementsProps) => {
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRef = useRef<THREE.Mesh>(null);

  const curves = useMemo(() => {
    const origin = new THREE.Vector3(0, 0.35, 0.25);
    return (Object.keys(HUB_TARGETS) as CampusHubId[]).map((id) => {
      const target = new THREE.Vector3(...HUB_TARGETS[id]);
      const mid = origin.clone().lerp(target, 0.5);
      mid.y += 1.15;
      const curve = new THREE.QuadraticBezierCurve3(origin, mid, target);
      const pts = curve.getPoints(32);
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color:
          id === "research"
            ? "#2dd4bf"
            : id === "admin"
              ? "#60a5fa"
              : "#38bdf8",
        transparent: true,
        opacity: 0.38,
      });
      return { id, curve, line: new THREE.Line(geom, mat), geom, mat };
    });
  }, []);

  useEffect(() => {
    return () => {
      curves.forEach((c) => {
        c.geom.dispose();
        c.mat.dispose();
      });
    };
  }, [curves]);

  useEffect(() => {
    curves.forEach((c) => {
      const emphasized = !activeHub || activeHub === c.id;
      c.mat.opacity = emphasized ? (activeHub === c.id ? 0.92 : 0.38) : 0.12;
    });
  }, [activeHub, curves]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    curves.forEach((c, idx) => {
      const pulse = pulseRefs.current[idx];
      if (!pulse) return;
      const speed = compact ? 0.16 : 0.2;
      const progress = (t * speed + idx * 0.21) % 1;
      const pos = c.curve.getPointAt(progress);
      pulse.position.copy(pos);
      pulse.scale.setScalar(activeHub === c.id ? 1.3 : 0.85);
    });
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.14;
    }
  });

  return (
    <group>
      {/* Subtle luminous ring recessed around the central courtyard pool */}
      <mesh ref={ringRef} position={[0, 0.045, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.1, 64]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={0.68}
          transparent
          opacity={0.65}
          roughness={0.25}
        />
      </mesh>

      {curves.map((c, idx) => (
        <group key={c.id}>
          <primitive object={c.line} />
          <mesh
            ref={(el: THREE.Mesh | null) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial
              color={c.id === "research" ? "#99f6e4" : "#bae6fd"}
              transparent
              opacity={0.92}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default FloatingElements;
