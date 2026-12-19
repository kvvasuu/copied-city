import { useFrame } from "@react-three/fiber";
import { remapClamp } from "math";
import { spring } from "math/time";
import { useMemo, useState } from "react";
import { AdditiveBlending } from "three";
import { color, float, mix, range, sin, smoothstep, uniform, uv, vec3, vec4 } from "three/tsl";
import { SpriteNodeMaterial } from "three/webgpu";
import { gameTime } from "../../gameClock";
import { characterStatus } from "../../player/characterStatus";
import useImpact from "../player/useImpact";

const config = {
  count: 8000,
  spread: [100, 4, 60],
  size: 0.06,
  colorInner: "#ffffff",
  colorOuter: "#ffdf88",
  gust: { min: 2, max: 5 },
  blast: 65,
};

const gustRadius = uniform(config.gust.min);

export default function AirParticles() {
  const material = useMemo(() => {
    const material = new SpriteNodeMaterial({
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });

    const sizeUniform = uniform(config.size);

    // A random place and motion for each
    const rx = range(-config.spread[0] / 2, config.spread[0] / 2);
    const ry = range(0, config.spread[1]);
    const rz = range(-config.spread[2] / 2, config.spread[2] / 2);
    const phase = range(0, Math.PI);
    const speed = range(1, 2);
    const sizeMul = range(0.3, 1.0);

    const driftY = sin(gameTime.mul(speed.mul(0.3)).add(phase)).mul(0.2);

    // A gust pushes them away from the player, the closest ones the most
    const home = vec3(rx, ry.add(driftY), rz);
    const away = home.sub(uniform(characterStatus.renderPosition));
    const push = smoothstep(0, gustRadius, away.length()).oneMinus().mul(gustRadius).mul(0.3);

    material.positionNode = home.add(away.normalize().mul(push));
    material.scaleNode = sizeMul.mul(sizeUniform);

    // A glow like in the galaxy example of three: 0.1 / distance - 0.2
    const dist = uv().sub(0.5).length().max(0.001);
    const glow = float(0.1).div(dist).sub(0.2).max(float(0));

    // Twinkles
    const blink = sin(gameTime.mul(speed).add(phase)).mul(0.5).add(0.5).pow(2);

    const colorA = uniform(color(config.colorInner));
    const colorB = uniform(color(config.colorOuter));
    const finalColor = mix(colorA, colorB, blink);

    material.colorNode = vec4(finalColor, glow.mul(blink.mul(0.8).add(0.2)));

    return material;
  }, [config.count, config.spread, config.size, config.colorInner, config.colorOuter]);

  const [gust] = useState(() => spring.create(config.gust.min));

  useImpact((_, strength) => {
    gust.velocity += strength * config.blast;
  });

  useFrame(({ delta }) => {
    const target = remapClamp(characterStatus.linvel.length(), 0, 16, config.gust.min, config.gust.max);
    gustRadius.value = spring.damp(gust, target, 0.5, delta).value;
  });

  return <sprite material={material} count={config.count} frustumCulled={false} />;
}
