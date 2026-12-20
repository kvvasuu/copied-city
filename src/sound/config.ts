interface SoundConfig {
  /** How loud it is next to the others. */
  gain: number;
  /** How much its pitch can change by chance, as a part of it, so that no two sound the same. It gets quieter too. */
  jitter?: number;
  /** How many can play at once. One more takes the place of the oldest. */
  voices?: number;
  /** The least time from one to the next, in seconds. */
  gap?: number;
  /** How much quieter the distance makes it. With 0 the player hears it as well from everywhere. */
  rolloff?: number;
  /** What it is a part of. Only the effects slow down with the time and stop with the pause. */
  channel?: Channel;
  loop?: boolean;
}

export type Channel = "effects" | "ambience" | "ui";

/** The files in `public/sounds` have the same names. */
const sounds = {
  shot: { gain: 0.4, jitter: 0.03, voices: 5 },
  hit: { gain: 0.34, jitter: 0.08, voices: 5, gap: 0.03 },
  deflect: { gain: 0.4, jitter: 0.07, voices: 5, gap: 0.03 },
  dash: { gain: 0.6, jitter: 0.03 },
  armor: { gain: 0.95, jitter: 0.04, voices: 3, gap: 0.08 },
  explosion: { gain: 0.85, jitter: 0.08, voices: 8, gap: 0.07 },
  tower: { gain: 1, jitter: 0.02, voices: 3, gap: 0.5, rolloff: 0 },
  hurt: { gain: 0.95, jitter: 0.02, gap: 0.3 },
  pickup: { gain: 0.5 },
  wave: { gain: 0.6 },
  ambience: { gain: 1, channel: "ambience", loop: true },
  hover: { gain: 0.28, voices: 3, gap: 0.03, channel: "ui" },
  click: { gain: 0.42, channel: "ui" },
} satisfies Record<string, SoundConfig>;

export type SoundName = keyof typeof sounds;
export const SOUNDS: Record<SoundName, SoundConfig> = sounds;

/** How loud each channel is while the game is paused. */
export const PAUSED_GAIN: Record<Channel, number> = { effects: 0, ambience: 0.4, ui: 1 };
/** How fast a channel gets there, in seconds. */
export const CHANNEL_FADE: Record<Channel, number> = { effects: 0.03, ambience: 0.6, ui: 0.03 };

/** Of all the sounds together at the full volume. */
export const MASTER_GAIN = 1.6;
/** Holds back the loudest moments, so that many sounds at once don't crackle. */
export const LIMITER: DynamicsCompressorOptions = { threshold: -10, ratio: 8, knee: 8, attack: 0.003, release: 0.2 };

/** Up to this far from the camera a sound is at its loudest, in meters. */
export const NEAR = 8;
export const ROLLOFF = 0.5;
/** Of what is right next to the camera, where 1 would leave the other ear without any sound. */
export const MAX_PAN = 0.7;

/** The pitch of the effects as the time nearly stands still. */
export const SLOWEST_PITCH = 0.5;
