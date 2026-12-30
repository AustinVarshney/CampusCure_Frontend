import { createStudyTextures } from "@/components/3d/studyTextures";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface StudentDeskSceneProps {
  isDark: boolean;
  isPlaying: boolean;
  activeStep: number;
}

/**
 * Clean, studio-lit minimalist 3D boy student modeled directly after the
 * user's reference image:
 * - Warm beige/oatmeal hoodie with hood collar & drawstrings
 * - Dark indigo cuffed jeans & grey/white sneakers resting flat on the floor
 * - Smooth swept-back dark brown hair on a clean stylized faceless head
 * - Ergonomic matte white-shell chair with splayed oak legs
 * - Minimalist oak desk with tapered splayed wooden legs
 * - Open aluminum laptop, ceramic mug, small closed notebook, potted succulent
 */
const StudentDeskScene = ({ isDark, isPlaying, activeStep }: StudentDeskSceneProps) => {
  const textures = useMemo(() => createStudyTextures(), []);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftHandRef = useRef<THREE.Mesh>(null);
  const rightHandRef = useRef<THREE.Mesh>(null);
  const lidRef = useRef<THREE.Group>(null);

  useEffect(() => () => textures.dispose(), [textures]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const m = isPlaying ? 1 : 0.15;

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 1.5) * 0.006 * m;
    }
    if (leftHandRef.current && rightHandRef.current) {
      leftHandRef.current.position.y = 0.77 + Math.sin(t * 7.2) * 0.006 * m;
      rightHandRef.current.position.y = 0.77 + Math.cos(t * 6.8) * 0.006 * m;
    }
    if (headRef.current) {
      const glance = activeStep % 2 === 0 ? 0.08 : -0.06;
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        glance + Math.sin(t * 0.6) * 0.03 * m,
        Math.min(1, delta * 2.4),
      );
      headRef.current.rotation.x = 0.22 + Math.sin(t * 0.85) * 0.02 * m;
    }
    if (lidRef.current) {
      lidRef.current.rotation.x = -0.26 + Math.sin(t * 0.5) * 0.005 * m;
    }
  });

  const floorColor = isDark ? "#0a1626" : "#f2f4f7";
  const hoodieColor = "#d9cbbb"; // Warm oatmeal / cream beige hoodie from reference
  const hoodTrimColor = "#c9b8a6";
  const jeansColor = "#1f3a5f"; // Deep indigo cuffed denim
  const skinColor = "#dfb093";
  const hairColor = "#3d2720"; // Smooth rich dark brown
  const sneakerColor = "#9aa0a6";

  return (
    // Oriented in crisp 3/4 view matching reference image: student on left side
    // of the desk facing +X toward the open silver laptop!
    <group position={[0.22, -0.55, -0.25]} rotation={[0, -0.35, 0]} scale={0.86}>
      {/* Soft studio reflections without external HDRI fetches */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={isDark ? 1.1 : 1.7}
          color="#ffffff"
          position={[4, 6, 4]}
          scale={[8, 6, 1]}
          target={[0, 0.8, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isDark ? 0.55 : 0.85}
          color={isDark ? "#93c5fd" : "#e0f2fe"}
          position={[-5, 3, -2]}
          scale={[6, 4, 1]}
          target={[0, 0.8, 0]}
        />
      </Environment>

      {/* Seamless studio floor with soft grounded ContactShadows */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color={floorColor} roughness={0.96} />
      </mesh>
      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={isDark ? 0.55 : 0.34}
        scale={6.5}
        blur={2.4}
        far={2.4}
        color={isDark ? "#020617" : "#334155"}
      />

      {/* ── Minimalist Scandinavian Oak Desk with Splayed Legs ─── */}
      <group position={[0.18, 0, 0]}>
        <RoundedBox args={[2.15, 0.052, 0.96]} radius={0.015} position={[0, 0.72, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.oakWood} roughness={0.55} />
        </RoundedBox>
        {[
          { p: [-0.88, 0.35, -0.34], r: [0.06, 0, -0.1] },
          { p: [0.88, 0.35, -0.34], r: [0.06, 0, 0.1] },
          { p: [-0.88, 0.35, 0.34], r: [-0.06, 0, -0.1] },
          { p: [0.88, 0.35, 0.34], r: [-0.06, 0, 0.1] },
        ].map((leg, i) => (
          <mesh
            key={i}
            position={leg.p as [number, number, number]}
            rotation={leg.r as [number, number, number]}
            castShadow
          >
            <cylinderGeometry args={[0.032, 0.02, 0.73, 14]} />
            <meshStandardMaterial map={textures.oakWood} roughness={0.6} />
          </mesh>
        ))}

        {/* Ceramic Coffee Mug (left-front side matching reference) */}
        <group position={[-0.64, 0.798, 0.24]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.048, 0.044, 0.105, 20]} />
            <meshStandardMaterial color="#8d837a" roughness={0.45} />
          </mesh>
          <mesh position={[-0.048, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.028, 0.008, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#8d837a" roughness={0.45} />
          </mesh>
        </group>

        {/* Small Closed Notebook (right-back matching reference) */}
        <RoundedBox args={[0.28, 0.028, 0.36]} radius={0.006} position={[0.42, 0.76, -0.14]} rotation={[0, 0.08, 0]} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.78} />
        </RoundedBox>

        {/* Small Potted Succulent Plant (right corner matching reference) */}
        <group position={[0.76, 0.746, -0.05]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.054, 0.12, 20]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = (i / 7) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.036, 0.15, Math.sin(a) * 0.036]}
                rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}
                castShadow
              >
                <coneGeometry args={[0.02, 0.09, 8]} />
                <meshStandardMaterial color="#4b7f48" roughness={0.72} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* ── Sleek Silver Aluminum Laptop facing the boy (+Z) ─────── */}
      <group position={[0.16, 0.752, 0.04]} rotation={[0, 0, 0]}>
        <RoundedBox args={[0.46, 0.016, 0.32]} radius={0.006} castShadow receiveShadow>
          <meshStandardMaterial color="#d4d7dc" metalness={0.72} roughness={0.26} />
        </RoundedBox>
        <mesh position={[0, 0.009, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.42, 0.27]} />
          <meshStandardMaterial map={textures.laptopKeyboard} roughness={0.5} />
        </mesh>
        {/* Hinged Lid + Glowing CampusCure Screen */}
        <group ref={lidRef} position={[0, 0.008, -0.156]} rotation={[-0.26, 0, 0]}>
          <RoundedBox args={[0.46, 0.32, 0.014]} radius={0.006} position={[0, 0.16, 0]} castShadow>
            <meshStandardMaterial color="#cbd0d6" metalness={0.72} roughness={0.24} />
          </RoundedBox>
          {/* Minimalist silver logo dot on back of laptop lid */}
          <mesh position={[0, 0.16, -0.008]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.022, 20]} />
            <meshStandardMaterial color="#f8fafc" emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          {/* Screen facing boy */}
          <mesh position={[0, 0.16, 0.008]}>
            <planeGeometry args={[0.42, 0.28]} />
            <meshStandardMaterial
              map={textures.laptopScreen}
              emissiveMap={textures.laptopScreen}
              emissive="#ffffff"
              emissiveIntensity={isDark ? 0.95 : 0.72}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* ── Scandinavian White-Shell Chair with Oak Legs (outside table, facing -Z) ── */}
      <group position={[0.16, 0, 0.72]} rotation={[0, 0, 0]}>
        {[
          { p: [-0.18, 0.21, -0.16], r: [0.1, 0, -0.1] },
          { p: [0.18, 0.21, -0.16], r: [0.1, 0, 0.1] },
          { p: [-0.18, 0.21, 0.16], r: [-0.1, 0, -0.1] },
          { p: [0.18, 0.21, 0.16], r: [-0.1, 0, 0.1] },
        ].map((leg, i) => (
          <mesh key={i} position={leg.p as [number, number, number]} rotation={leg.r as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.02, 0.015, 0.44, 12]} />
            <meshStandardMaterial map={textures.oakWood} roughness={0.62} />
          </mesh>
        ))}
        {/* Smooth molded white shell seat */}
        <RoundedBox args={[0.46, 0.052, 0.44]} radius={0.022} position={[0, 0.44, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#e5e7eb" roughness={0.45} />
        </RoundedBox>
        {/* Curved backrest */}
        <RoundedBox args={[0.44, 0.48, 0.05]} radius={0.022} position={[0, 0.7, 0.2]} rotation={[-0.12, 0, 0]} castShadow>
          <meshStandardMaterial color="#e5e7eb" roughness={0.45} />
        </RoundedBox>
      </group>

      {/* ── Smooth Stylized Boy Student Seated Outside Table Facing Laptop (-Z) ── */}
      <group position={[0.16, 0, 0.68]} rotation={[0, 0, 0]}>
        {/* Thighs (seated horizontally forward toward desk) */}
        <mesh position={[-0.105, 0.52, -0.22]} rotation={[Math.PI / 2 - 0.06, 0, 0]} castShadow>
          <capsuleGeometry args={[0.088, 0.34, 10, 18]} />
          <meshStandardMaterial color={jeansColor} roughness={0.82} />
        </mesh>
        <mesh position={[0.105, 0.52, -0.22]} rotation={[Math.PI / 2 - 0.06, 0, 0]} castShadow>
          <capsuleGeometry args={[0.088, 0.34, 10, 18]} />
          <meshStandardMaterial color={jeansColor} roughness={0.82} />
        </mesh>

        {/* Lower legs angled cleanly down to floor */}
        <mesh position={[-0.105, 0.28, -0.44]} rotation={[-0.12, 0, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.34, 10, 18]} />
          <meshStandardMaterial color={jeansColor} roughness={0.82} />
        </mesh>
        <mesh position={[0.105, 0.28, -0.44]} rotation={[-0.12, 0, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.34, 10, 18]} />
          <meshStandardMaterial color={jeansColor} roughness={0.82} />
        </mesh>

        {/* Cuffed denim hems */}
        {[-0.105, 0.105].map((lx, i) => (
          <mesh key={i} position={[lx, 0.13, -0.47]}>
            <cylinderGeometry args={[0.072, 0.074, 0.04, 16]} />
            <meshStandardMaterial color="#3b5d8a" roughness={0.8} />
          </mesh>
        ))}

        {/* Clean grey/white sneakers resting flat on the floor */}
        {[-0.105, 0.105].map((sx, i) => (
          <group key={i} position={[sx, 0.048, -0.53]}>
            <RoundedBox args={[0.115, 0.075, 0.23]} radius={0.025} castShadow>
              <meshStandardMaterial color={sneakerColor} roughness={0.62} />
            </RoundedBox>
            <RoundedBox args={[0.12, 0.024, 0.238]} radius={0.008} position={[0, -0.032, 0]}>
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </RoundedBox>
          </group>
        ))}

        {/* Upper Body in Warm Oatmeal Hoodie */}
        <group ref={torsoRef}>
          <mesh position={[0, 0.78, -0.04]} rotation={[0.14, 0, 0]} castShadow>
            <capsuleGeometry args={[0.185, 0.28, 12, 24]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>

          {/* Soft sculpted hood collar resting at back of neck */}
          <mesh position={[0, 0.99, 0.04]} rotation={[0.45, 0, 0]} castShadow>
            <torusGeometry args={[0.125, 0.048, 12, 24]} />
            <meshStandardMaterial color={hoodTrimColor} roughness={0.85} />
          </mesh>

          {/* Hoodie drawstrings */}
          {[-0.045, 0.045].map((dx, i) => (
            <mesh key={i} position={[dx, 0.89, -0.21]} rotation={[0.18, 0, 0]}>
              <cylinderGeometry args={[0.007, 0.007, 0.14, 8]} />
              <meshStandardMaterial color="#5c5045" roughness={0.9} />
            </mesh>
          ))}

          {/* Smooth Neck */}
          <mesh position={[0, 1.07, -0.05]} castShadow>
            <cylinderGeometry args={[0.062, 0.072, 0.12, 16]} />
            <meshStandardMaterial color={skinColor} roughness={0.68} />
          </mesh>

          {/* Smooth shoulder joints so arms flow naturally from hoodie */}
          <mesh position={[-0.17, 0.94, -0.05]} castShadow>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>
          <mesh position={[0.17, 0.94, -0.05]} castShadow>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>

          {/* Upper Arms + Forearms reaching cleanly to the laptop */}
          <mesh position={[-0.21, 0.87, -0.14]} rotation={[0.72, 0, 0.18]} castShadow>
            <capsuleGeometry args={[0.062, 0.24, 10, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>
          <mesh position={[0.21, 0.87, -0.14]} rotation={[0.72, 0, -0.18]} castShadow>
            <capsuleGeometry args={[0.062, 0.24, 10, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>
          <mesh position={[-0.17, 0.77, -0.34]} rotation={[Math.PI / 2 - 0.1, 0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.24, 10, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>
          <mesh position={[0.17, 0.77, -0.34]} rotation={[Math.PI / 2 - 0.1, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.24, 10, 16]} />
            <meshStandardMaterial color={hoodieColor} roughness={0.82} />
          </mesh>

          {/* Stylized Faceless Boy Head + Smooth Swept Dark Brown Hair */}
          <group ref={headRef} position={[0, 1.24, -0.07]}>
            <mesh scale={[0.92, 1.08, 0.96]} castShadow>
              <sphereGeometry args={[0.15, 28, 28]} />
              <meshStandardMaterial color={skinColor} roughness={0.62} />
            </mesh>
            {/* Subtle sculpted ears */}
            <mesh position={[-0.135, -0.01, 0.01]} scale={[0.5, 1, 0.7]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.65} />
            </mesh>
            <mesh position={[0.135, -0.01, 0.01]} scale={[0.5, 1, 0.7]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.65} />
            </mesh>
            {/* Smooth swept-back hair volume matching reference */}
            <mesh position={[0, 0.065, 0.02]} scale={[1.02, 0.9, 1.08]} castShadow>
              <sphereGeometry args={[0.152, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color={hairColor} roughness={0.72} />
            </mesh>
            {/* Front swept pompadour wave */}
            <mesh position={[0, 0.135, -0.095]} rotation={[0.45, 0, 0]} scale={[1.15, 0.62, 0.85]} castShadow>
              <sphereGeometry args={[0.098, 20, 16]} />
              <meshStandardMaterial color={hairColor} roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Hands typing cleanly on the laptop keyboard */}
        <mesh ref={leftHandRef} position={[-0.095, 0.77, -0.49]} castShadow>
          <sphereGeometry args={[0.038, 14, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>
        <mesh ref={rightHandRef} position={[0.095, 0.77, -0.49]} castShadow>
          <sphereGeometry args={[0.038, 14, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
};

export default StudentDeskScene;
