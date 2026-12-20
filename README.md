# Copied City

[![A pod in front of a tank that attacks the tower of a white city](public/preview.jpg)](https://kvvasuu.github.io/copied-city/)

**[Play it in the browser](https://kvvasuu.github.io/copied-city/)**. It needs a computer with a keyboard and a mouse.

A small tower defence game in the browser. You fly a pod through an abandoned city, get to its tower and defend it from what falls from the sky.

It is a fan tribute to NieR:Automata, and a place to try out the [pmndrs](https://github.com/pmndrs) libraries together, most of all the cameras of [`@pmndrs/klipp`](https://www.npmjs.com/package/@pmndrs/klipp).

**Work in progress.** You can move, shoot, dash, train at the range behind the start, and defend the tower from eight waves of enemies, with an upgrade after each one. Save the tower and you can keep going for a record. There are three kinds of enemies, and a boss in the last wave.

## Running it

You need [pnpm](https://pnpm.io), as the repository has a patch for React Three Fiber that only pnpm applies.

```sh
pnpm install
pnpm dev
```

The game opens at http://localhost:5180. It draws with WebGPU, or with WebGL 2 where there is no WebGPU.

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
| `` ` `` | Performance counters |

## What it is made with

- [React Three Fiber](https://github.com/pmndrs/react-three-fiber) 10 and [three.js](https://threejs.org) with TSL shaders
- `@pmndrs/klipp` for all the cameras: following, aiming, blends, cutscenes and shakes
- [koota](https://github.com/pmndrs/koota) for the state of the game, as an ECS
- `@pmndrs/glyph` for the text, which is drawn in the canvas like the rest of the UI
- `math` for vectors, springs and easing

Many of these are canary versions, so their APIs can still change.

## Where things are

| Path | What is there |
| --- | --- |
| `src/waves`, `src/enemies`, `src/boss`, `src/combat`, `src/shooting`, `src/tower` | The rules of the fight, each with its `traits`, `actions` and `systems` |
| `src/player`, `src/targeting`, `src/interaction`, `src/items`, `src/upgrades` | What the player has and does, built the same way |
| `src/training`, `src/guide`, `src/victory`, `src/defeat` | How a game starts and ends, built the same way |
| `src/sound` | The sounds, and how loud each of them is |
| `src/schedule.ts` | The order in which the systems run in each frame |
| `src/components/functional` | The cameras, the input and the game loop |
| `src/components/player` | The character controller, and how the pod moves |
| `src/components/scene` | The city, the tower, the enemies and the items |
| `src/components/hud`, `src/components/world-ui` | The menus, and the UI inside the world |

## License

The code is under the [MIT license](LICENSE). That doesn't cover the models, the sounds, the logo of pmndrs and the font. Their authors and licenses are in [credits.txt](public/credits.txt).

This is a non-commercial fan project. It is not affiliated with or endorsed by Square Enix or PlatinumGames. NieR:Automata and its characters belong to Square Enix.
