import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useQueryFirst } from "koota/react";
import { clamp, degreesToRadians, lerp, vec3 } from "math";
import { useMemo, useRef } from "react";
import {
  AdditiveAnimationBlendMode,
  AnimationClip,
  AnimationMixer,
  QuaternionKeyframeTrack,
  Vector3,
  type Bone,
  type Group,
  type Material,
  type Object3D,
  type Vector3Tuple,
} from "three";
import { uniform } from "three/tsl";
import { Position } from "../../../ecs/traits";
import { gameTime } from "../../../gameClock";
import { Interactable } from "../../../interaction/traits";
import { useStatusStore } from "../../../stores/statusStore";
import { world } from "../../../world";
import { moveWreck } from "../../../wreck/systems";
import { Wreck } from "../../../wreck/traits";
import InteractionHint from "../../interaction/InteractionHint";
import { GLTF_OPTIONS } from "../../loading/gltfOptions";
import createPod from "../../player/createPod";
import dissolveNearCamera from "../../player/dissolveNearCamera";
import { createFallenMaterial, getTurn, toRadians } from "../../player/fallenPod";

/** Thrown on its back, with its eye to the sky. In degrees, like the turns of the bones. */
const [PITCH, , ROLL] = toRadians([-84, 0, 12]);
/** From the usual pose, so that the arms lie on flat ground. */
const TURNS: Record<string, Vector3Tuple> = {
  "Arm-L": [-44, -38, 57],
  "Arm-L-lower": [-8, -9, -21],
  "Elbow-L": [-31, 3, 3],
  "Hand-L": [27, 3, 18],
  "Arm-R": [-50, 25, -56],
  "Arm-R-lower": [2, 3, -48],
  "Elbow-R": [-35, -8, 15],
  "Hand-R": [-11, 11, -5],
};

/** How far it leans where it flies, in radians per m/s, and at most. */
const LEAN = 0.05;
const MAX_LEAN = 0.35;
/** Up and down as it flies, in meters. */
const HOVER = 0.05;

const ORIGIN = vec3.create();
const lean = vec3.create();

/** There is only one, so its material can have uniforms of its own. */
const signal = uniform(0);
const power = uniform(0);
const middle = uniform(new Vector3());

const createWreckMaterial = (material: Material) =>
  dissolveNearCamera(createFallenMaterial(material, signal, power), middle);

/** Plays on top of other clips. */
function createFallenClip(bones: Bone[]) {
  const tracks = bones.flatMap((bone) => {
    const turn = getTurn(bone, TURNS);
    return turn ? new QuaternionKeyframeTrack(`${bone.name}.quaternion`, [0], turn.toArray()) : [];
  });
  return new AnimationClip("fallen", -1, tracks, AdditiveAnimationBlendMode);
}

/** Goes from lying on the ground to the hovering of the player, as its `awake` goes from 0 to 1. */
function createPose(root: Object3D, bones: Bone[], animations: AnimationClip[]) {
  const mixer = new AnimationMixer(root);
  const hover = mixer.clipAction(animations.find(({ name }) => name === "hover")!).play();
  const fallen = mixer.clipAction(createFallenClip(bones)).play();
  let shown = 1;

  return (awake: number, delta: number) => {
    // Nothing moves while it lies there
    if (awake === 0 && shown === 0) return;
    hover.setEffectiveWeight(awake);
    fallen.setEffectiveWeight(1 - awake);
    mixer.update(delta);
    shown = awake;
  };
}

/**
 * What is left of the pod of the last lost run, for the player to come across. Once they wake it up it flies next to them
 * for a wave.
 */
export default function WreckedPod() {
  const entity = useQueryFirst(Wreck);
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/pod.glb`, GLTF_OPTIONS);
  const body = useRef<Group>(null);

  const { armature, setPose } = useMemo(() => {
    const { armature, mesh } = createPod(scene, createWreckMaterial);
    return { armature, setPose: createPose(armature, mesh.skeleton.bones, animations) };
  }, [scene, animations]);

  useFrame(({ camera, delta }) => {
    if (!body.current) return;
    moveWreck(world, camera);
    const wreck = world.queryFirst(Wreck);
    // Also drawn behind the loading screen, so that nothing compiles when it shows up
    body.current.visible = !!wreck || !useStatusStore.getState().sceneRendered;
    if (!wreck) return;

    const { heading, motion, power: spring } = wreck.get(Wreck)!;
    const awake = spring.value < 0.01 ? 0 : clamp(spring.value, 0, 1);
    const position = wreck.get(Position)!;
    power.value = awake;
    signal.value = wreck.has(Interactable) ? 1 : 0;
    middle.value.copy(position);
    setPose(awake, delta);

    // As the pod sees it: `z` forward, `x` to its left
    vec3.rotateY(lean, motion.velocity, ORIGIN, -heading.value);
    const pitch = clamp(lean[2] * LEAN, -MAX_LEAN, MAX_LEAN);
    const roll = -clamp(lean[0] * LEAN, -MAX_LEAN, MAX_LEAN);
    body.current.rotation.set(lerp(PITCH, pitch, awake), heading.value, lerp(ROLL, roll, awake), "YXZ");
    body.current.position.copy(position);
    body.current.position.y += awake * HOVER * Math.sin(gameTime.value * 1.7);
  });

  return (
    <>
      <group ref={body} dispose={null}>
        {/* The front of the model is on its side. Not on the model, as the animation turns that too */}
        <group rotation-y={degreesToRadians(-90)}>
          <primitive object={armature} />
        </group>
      </group>
      {entity && (
        // Only while it lies there, so it doesn't move
        <group key={entity} position={entity.get(Position)!.toArray()}>
          <InteractionHint
            entity={entity}
            labelPosition={[0, 0.85, 0]}
            showLine={false}
            caption={`Fell in wave ${entity.get(Wreck)!.wave}`}
            text="Wake it up"
            textWidth={161}
          />
        </group>
      )}
    </>
  );
}
