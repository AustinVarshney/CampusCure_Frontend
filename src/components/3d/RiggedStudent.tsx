import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface RiggedStudentProps {
  isPlaying: boolean;
  activeStep: number;
}

const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Y = new THREE.Vector3(0, 1, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);

/**
 * Applies a world-space rotation offset cleanly on top of a bone's captured
 * T-pose rest quaternion, regardless of Mixamo's internal bone roll axes.
 */
function applyWorldDelta(
  bone: THREE.Object3D | undefined,
  restQuat: THREE.Quaternion | undefined,
  worldQuat: THREE.Quaternion,
) {
  if (!bone || !restQuat || !bone.parent) return;
  const parentWorld = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorld);
  const localDelta = parentWorld
    .clone()
    .invert()
    .multiply(worldQuat)
    .multiply(parentWorld);
  bone.quaternion.multiplyQuaternions(localDelta, restQuat);
}

/**
 * Semi-realistic, smooth-topology rigged university student loaded from
 * `/models/student.glb` (Three.js MIT Michelle asset) and posed cleanly
 * in a seated typing posture with subtle breathing, wrist typing motion,
 * and natural head glances toward the laptop and floating UI.
 */
const RiggedStudent = ({ isPlaying, activeStep }: RiggedStudentProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/models/student.glb");
  const { actions } = useAnimations(animations, groupRef);

  // Capture clean T-pose rest quaternions once and enable smooth shadows.
  const restPose = useMemo(() => new Map<string, THREE.Quaternion>(), []);
  const bones = useMemo(() => new Map<string, THREE.Object3D>(), []);

  useEffect(() => {
    const tpose = actions["TPose"];
    if (tpose) {
      tpose.reset().play();
      tpose.getMixer().update(0);
      tpose.stop();
    }

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.roughness = Math.max(mat.roughness ?? 0.65, 0.55);
          mat.metalness = Math.min(mat.metalness ?? 0.05, 0.12);
        }
      }
      if (obj.name.startsWith("mixamorig:")) {
        bones.set(obj.name, obj);
        if (!restPose.has(obj.name)) {
          restPose.set(obj.name, obj.quaternion.clone());
        }
      }
    });
  }, [actions, bones, restPose, scene]);

  // Apply seated & typing skeletal posture every frame (updates world matrices
  // sequentially down the hierarchy so parent->child transforms are exact).
  useFrame((state, delta) => {
    const root = groupRef.current;
    if (!root || restPose.size === 0) return;

    const t = state.clock.elapsedTime;
    const motion = isPlaying ? 1 : 0.15;

    // 1. Reset every bone back to clean TPose before applying hierarchy deltas
    bones.forEach((bone, name) => {
      const q = restPose.get(name);
      if (q) bone.quaternion.copy(q);
    });
    root.updateMatrixWorld(true);

    // Helper: set rotation from world Euler / axis angles cleanly down the chain
    const poseBone = (name: string, rotations: [THREE.Vector3, number][]) => {
      const b = bones.get(name);
      const r = restPose.get(name);
      if (!b || !r) return;
      const q = new THREE.Quaternion();
      const tmp = new THREE.Quaternion();
      for (const [axis, angle] of rotations) {
        tmp.setFromAxisAngle(axis, angle);
        q.premultiply(tmp);
      }
      applyWorldDelta(b, r, q);
      b.updateMatrixWorld(true);
    };

    // Torso: natural gentle forward lean toward the laptop + subtle breathing
    const breath = Math.sin(t * 1.55) * 0.014 * motion;
    poseBone("mixamorig:Spine", [[WORLD_X, -0.14 - breath]]);
    poseBone("mixamorig:Spine1", [[WORLD_X, -0.1]]);
    poseBone("mixamorig:Spine2", [[WORLD_X, -0.06]]);

    // Lower body: natural seated thighs forward (-Z) & knees bent down (-Y)
    poseBone("mixamorig:LeftUpLeg", [
      [WORLD_Z, 0.04],
      [WORLD_X, 1.48],
    ]);
    poseBone("mixamorig:LeftLeg", [[WORLD_X, -1.52]]);
    poseBone("mixamorig:LeftFoot", [[WORLD_X, 0.06]]);

    poseBone("mixamorig:RightUpLeg", [
      [WORLD_Z, -0.04],
      [WORLD_X, 1.48],
    ]);
    poseBone("mixamorig:RightLeg", [[WORLD_X, -1.52]]);
    poseBone("mixamorig:RightFoot", [[WORLD_X, 0.06]]);

    // Neck & Head: looking comfortably at the laptop + subtle glance toward UI
    const headGlanceY =
      (activeStep % 2 === 0 ? -0.1 : 0.1) + Math.sin(t * 0.55) * 0.035 * motion;
    const targetNod = -0.22 + Math.sin(t * 0.9) * 0.022 * motion;
    poseBone("mixamorig:Neck", [[WORLD_X, -0.12]]);
    poseBone("mixamorig:Head", [
      [WORLD_X, targetNod],
      [WORLD_Y, THREE.MathUtils.lerp(0, headGlanceY, Math.min(1, delta * 30))],
    ]);

    // Shoulders & Arms: relaxed shoulders -> elbows forward -> hands hovering cleanly over keyboard
    const typeLeft = Math.sin(t * 6.8) * 0.028 * motion;
    const typeRight = Math.cos(t * 6.4) * 0.028 * motion;

    poseBone("mixamorig:LeftShoulder", [[WORLD_Z, 0.1]]);
    poseBone("mixamorig:LeftArm", [
      [WORLD_Z, 1.24],
      [WORLD_X, 0.44],
      [WORLD_Y, -0.12],
    ]);
    poseBone("mixamorig:LeftForeArm", [
      [WORLD_X, 1.38 + typeLeft],
      [WORLD_Y, -0.32],
    ]);
    poseBone("mixamorig:LeftHand", [[WORLD_X, 0.25 - typeLeft * 0.6]]);

    poseBone("mixamorig:RightShoulder", [[WORLD_Z, -0.1]]);
    poseBone("mixamorig:RightArm", [
      [WORLD_Z, -1.24],
      [WORLD_X, 0.44],
      [WORLD_Y, 0.12],
    ]);
    poseBone("mixamorig:RightForeArm", [
      [WORLD_X, 1.38 + typeRight],
      [WORLD_Y, 0.32],
    ]);
    poseBone("mixamorig:RightHand", [[WORLD_X, 0.25 - typeRight * 0.6]]);

    root.updateMatrixWorld(true);
  });

  // Calibrated to exact ergonomic chair height (feet at y≈0.07m, hands at y≈0.78m)
  return (
    <group
      ref={groupRef}
      position={[-0.04, -0.4, 0.44]}
      rotation={[0, Math.PI, 0]}
      scale={1.06}
    >
      <primitive object={scene} />
    </group>
  );
};

useGLTF.preload("/models/student.glb");

export default RiggedStudent;
