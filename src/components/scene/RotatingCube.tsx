import { useFrame } from "@react-three/fiber";
import type { JSX } from "react";
import { useRef } from "react";
import { Quaternion, Vector3, type Group } from "three";
import { useStatusStore } from "../../stores/statusStore";

type Props = JSX.IntrinsicElements["group"] & {
  size?: number;
  /** Where the turning starts, in radians. Random without it. */
  rotationOffset?: number;
};

/** Stands a cube on its corner. */
export const DIAGONAL_QUAT = new Quaternion().setFromUnitVectors(new Vector3(1, 1, 1).normalize(), new Vector3(0, 1, 0));

export default function RotatingCube({ size, rotationOffset = Math.random() * Math.PI * 2, ...props }: Props) {
  const groupRef = useRef<Group>(null);
  const sceneLoaded = useStatusStore((state) => state.sceneLoaded);

  useFrame(({ delta }) => {
    if (groupRef.current && sceneLoaded) {
      groupRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group ref={groupRef} rotation-y={rotationOffset} {...props}>
      <mesh quaternion={DIAGONAL_QUAT}>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={0xe7e7e7} />
      </mesh>
    </group>
  );
}
