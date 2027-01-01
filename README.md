# Copied City

[![A pod in front of a tank that attacks the tower of a white city](public/preview.jpg)](https://kvvasuu.github.io/copied-city/)

**[Play it in the browser](https://kvvasuu.github.io/copied-city/)**, on a computer or on a phone.

A small tower defence game in the browser. You fly a pod through an abandoned city, get to its tower and defend it from what falls from the sky.

It is a fan tribute to NieR:Automata, and a tech demo of the [pmndrs](https://github.com/pmndrs) libraries working together, most of all the cameras of [`@pmndrs/klipp`](https://www.npmjs.com/package/@pmndrs/klipp). It was made in the spirit of a game jam, so don't expect many updates.

## The game

- Defend the tower from eight waves of enemies, with a tank in the last one. It takes about ten minutes.
- Runners blow up at the tower and drones shoot at it from the air. Shots bounce off the armored ones until you dash into them.
- Choose an upgrade after each wave.
- Once you have saved the tower, you can keep going. The waves get harder, and the tank comes back in every fourth one.
- New here? Next to the start there is a terminal that begins a short training.

## Running it

You need [pnpm](https://pnpm.io), as the repository has a patch for React Three Fiber that only pnpm applies.

```sh
pnpm install
pnpm dev
```

The game opens at http://localhost:5180. It draws with WebGPU, or with WebGL 2 where there is no WebGPU.

For a phone in the same network, `pnpm dev` prints another address. Browsers have no WebGPU there, as it isn't `https`.

`pnpm build` checks the types and builds the page into `dist`.

## Controls

| Key | What it does |
| --- | --- |
| `W` `A` `S` `D` | Move |
| `Space` | Jump |
| `Shift` | Dash. It destroys the enemies in its way |
| Left mouse button | Shoot |
| Right mouse button | Aim |
| `Q` | Lock on a target |
| `E` | Interact |
| `F` | First person |
| Mouse wheel | Camera distance |
| `Esc` | Pause |
| `` ` `` | Performance counters. While they are on, `N` skips a wave and `U` gives an upgrade |

On a phone or a tablet the pod shoots on its own at what is ahead, and there is no first person:

| Touch | What it does |
| --- | --- |
| Left thumb | Move. The stick is wherever it lands |
| Right thumb | Look around |
| `>>` | Dash. It goes right at an enemy that is close and about ahead |
| `^` | Jump |
| Tap | Interact, or else lock on a target |
| Pinch | Camera distance |

## What it is made with

- [React Three Fiber](https://github.com/pmndrs/react-three-fiber) 10 and [three.js](https://threejs.org) with TSL shaders. All the smaller enemies are [one instanced mesh](src/components/scene/interactive/Shards.tsx), and its shader moves their pieces. Compute shaders move [what they leave on the ground](src/components/scene/debris/pieces.ts).
- `@pmndrs/klipp` for all the cameras: [following, aiming and first person](src/components/functional/CameraController.tsx), [cutscenes](src/components/functional/BossIntro.tsx), blends and shakes.
- [koota](https://github.com/pmndrs/koota) for the state of the game, as an ECS. [One list](src/schedule.ts) has all the systems of a frame in their order.
- `@pmndrs/glyph` for the text. It is drawn in the canvas, like [the rest of the UI](src/components/hud).
- `math` for vectors, springs and easing.

Most of these are canary versions, so their APIs can still change.

## Where things are

| Path | What is there |
| --- | --- |
| `src/waves`, `src/enemies`, `src/boss`, `src/combat`, `src/shooting`, `src/tower` | The rules of the fight, each with its `traits`, `actions` and `systems` |
| `src/player`, `src/targeting`, `src/interaction`, `src/items`, `src/upgrades`, `src/wreck` | What the player has and does, built the same way |
| `src/training`, `src/guide`, `src/victory`, `src/defeat` | How a game starts and ends, built the same way |
| `src/collision` | What the player runs into, without a physics engine |
| `src/debris` | The pieces that stay after a fight, and how many there are |
| `src/sound` | The sounds, and how loud each of them is |
| `src/schedule.ts` | The order in which the systems run in each frame |
| `src/components/functional` | The cameras, the input and the game loop |
| `src/components/player` | The character controller, and how the pod moves |
| `src/components/scene` | The city, the tower, the enemies and the items |
| `src/components/hud`, `src/components/world-ui` | The menus, and the UI inside the world |

## License

The code is under the [MIT license](LICENSE). That doesn't cover the models, the sounds, the logo of pmndrs and the font. Their authors and licenses are in [credits.txt](public/credits.txt).

This is a non-commercial fan project. It is not affiliated with or endorsed by Square Enix or PlatinumGames. NieR:Automata and its characters belong to Square Enix.
