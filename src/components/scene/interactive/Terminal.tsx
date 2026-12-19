import { useFrame } from "@react-three/fiber";
import type { Entity } from "koota";
import { useHas, useQueryFirst } from "koota/react";
import { spring } from "math/time";
import { useRef, useState } from "react";
import { BoxGeometry, type Mesh } from "three";
import { color, floor, fract, hash, max, normalGeometry, step, uv } from "three/tsl";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { Position } from "../../../ecs/traits";
import { gameTime } from "../../../gameClock";
import { Interactable } from "../../../interaction/traits";
import { STARTS } from "../../../player/characterStatus";
import { blockShots } from "../../../shooting/obstacles";
import { IsTerminal } from "../../../training/traits";
import StaticCollider from "../../collision/StaticCollider";
import InteractionHint from "../../interaction/InteractionHint";
import { CREAM } from "../../world-ui/theme";

/** In meters. */
const geometry = new BoxGeometry(0.56, 1, 0.08);
const MIDDLE = 0.9;
/** Right over the top. */
const LABEL_HEIGHT = 1.56;
/** Up and down, in meters. */
const HOVER = 0.03;
const FOLD_TIME = 0.12;

/** Lines of text on the screen, and how many of them go by in a second. */
const LINES = 22;
const SCROLL_SPEED = 1.5;
const HEADER_LINES = 3;

/** A dark slab with a screen on its front, where lines of text go up. */
function createTerminalMaterial() {
  const { x, y } = uv();
  const inside = (value: typeof x, from: number, to: number) => step(from, value).mul(step(value, to));

  const line = y.oneMinus().mul(LINES).add(gameTime.mul(SCROLL_SPEED));
  const length = hash(floor(line)).mul(0.65).add(0.2);
  const text = inside(fract(line), 0.3, 0.7).mul(inside(x, 0.12, 0.88)).mul(step(x, length));
  const body = inside(y, 0.06, 1 - HEADER_LINES / LINES - 0.04);
  const header = inside(y, 1 - HEADER_LINES / LINES, 0.95).mul(inside(x, 0.08, 0.92));

  const screen = inside(x, 0.05, 0.95).mul(inside(y, 0.03, 0.97));
  const glow = max(text.mul(body), header.mul(0.8)).add(screen.mul(0.06));

  const material = new MeshStandardNodeMaterial({ color: "#2f2c26" });
  material.emissiveNode = color(CREAM).mul(glow).mul(step(0.5, normalGeometry.z)).mul(1.4);
  return material;
}

const material = createTerminalMaterial();

function Slab({ entity }: { entity: Entity }) {
  const mesh = useRef<Mesh>(null);
  const isReady = useHas(entity, Interactable);
  const [open] = useState(() => spring.create(1));
  const position = entity.get(Position)!;

  useFrame(({ delta }) => {
    if (!mesh.current) return;
    spring.damp(open, isReady ? 1 : 0, FOLD_TIME, delta);
    // Into a line in its middle, like a screen that turns off
    mesh.current.scale.y = open.value;
    mesh.current.visible = open.value > 0.01;
    mesh.current.position.y = MIDDLE + Math.sin(gameTime.value * 1.3) * HOVER;
  });

  return (
    <group position={position}>
      <InteractionHint
        entity={entity}
        labelPosition={[0, LABEL_HEIGHT, 0]}
        showLine={false}
        text="Start training"
        textWidth={206}
      />
      {/* Turned to where the player comes from */}
      <group rotation-y={Math.atan2(STARTS.road.position.x - position.x, STARTS.road.position.z - position.z)}>
        <mesh ref={mesh} geometry={geometry} material={material} castShadow receiveShadow />
        {isReady && (
          <StaticCollider>
            <mesh ref={blockShots} geometry={geometry} position-y={MIDDLE} visible={false} />
          </StaticCollider>
        )}
      </group>
    </group>
  );
}

/** What starts the training. It folds up while the training goes on. */
export default function Terminal() {
  const entity = useQueryFirst(IsTerminal);

  return entity && <Slab key={entity} entity={entity} />;
}
