import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type CampusHubId = "learning" | "faculty" | "services" | "admin";

interface FloatingElementsProps {
  activeHub: CampusHubId | null;
  compact?: boolean;
}

const HUB_TARGETS: Record<CampusHubId, [number, number, number]> = {
  learning: [-2.45, 1.35, -0.75],
  faculty: [2.35, 1.45, -1.15],
  services: [-1.85, 0.95, 2.05],
  admin: [1.85, 1.85, 1.75],
};

/**
 * Refined, architectural data links connecting the 4 campus hubs into the
 * central sunken courtyard intelligence pavilion. Thin luminous fiber arcs
 * with softly traveling pulses — zero giant floating diamonds or neon clutter.
 */
const FloatingElements = ({ activeHub, compact = false }: FloatingElementsProps) => {
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRef = useRef<THREE.Mesh>(null);

  const curves = useMemo(() => {
    const origin = new THREE.Vector3(0, 0.42, 0.15);
    return (Object.keys(HUB_TARGETS) as CampusHubId[]).map((id) => {
      const target = new THREE.Vector3(...HUB_TARGETS[id]);
      const mid = origin.clone().lerp(target, 0.5);
      mid.y += 1.05;
      const curve = new THREE.QuadraticBezierCurve3(origin, mid, target);
      const pts = curve.getPoints(32);
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: id === "admin" ? "#60A5FA" : id === "faculty" ? "#A78BFA" : "#38BDF8",
        transparent: true,
        opacity: 0.45,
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

  // Update arc emphasis smoothly when a building is hovered/selected
  useEffect(() => {
    curves.forEach((c) => {
      const emphasized = !activeHub || activeHub === c.id;
      c.mat.opacity = emphasized ? (activeHub === c.id ? 0.95 : 0.42) : 0.14;
    });
  }, [activeHub, curves]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    curves.forEach((c, idx) => {
      const pulse = pulseRefs.current[idx];
      if (!pulse) return;
      const speed = compact ? 0.18 : 0.22;
      const progress = (t * speed + idx * 0.27) % 1;
      const pos = c.curve.getPointAt(progress);
      pulse.position.copy(pos);
      const scale = activeHub === c.id ? 1.35 : 0.9;
      pulse.scale.setScalar(scale);
    });
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.18;
    }
  });

  return (
    <group>
      {/* Flush architectural light ring recessed inside the central water plaza */}
      <mesh ref={ringRef} position={[0, 0.04, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 0.97, 64]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.85}
          transparent
          opacity={0.72}
          roughness={0.2}
        />
      </mesh>

      {/* Subtle fiber-optic arcs connecting each hub to the central courtyard */}
      {curves.map((c, idx) => (
        <group key={c.id}>
          <primitive object={c.line} />
          <mesh
            ref={(el: THREE.Mesh | null) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.048, 12, 12]} />
            <meshBasicMaterial
              color={c.id === "faculty" ? "#C4B5FD" : c.id === "admin" ? "#93C5FD" : "#7DD3FC"}
              transparent
              opacity={0.95}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default FloatingElements;
