export type Channel = "effects" | "music" | "ambience" | "ui";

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
  /** Plays on and on, see `setLoop`. How fast it gets louder and quieter, in seconds. */
  loop?: { fadeIn: number; fadeOut: number };
}

/** The files in `public/sounds` have the same names. */
const sounds = {
  ambience: { gain: 1, channel: "ambience", loop: { fadeIn: 0.8, fadeOut: 0.5 } },
  battle: { gain: 0.6, channel: "music", loop: { fadeIn: 0.05, fadeOut: 0.6 } },
  boss: { gain: 0.6, channel: "music", loop: { fadeIn: 0.05, fadeOut: 0.6 } },

  shot: { gain: 0.4, jitter: 0.03, voices: 5 },
  hit: { gain: 0.34, jitter: 0.08, voices: 5, gap: 0.03 },
  deflect: { gain: 0.4, jitter: 0.07, voices: 5, gap: 0.03 },
  armor: { gain: 0.95, jitter: 0.04, voices: 3, gap: 0.08 },
  explosion: { gain: 0.85, jitter: 0.08, voices: 8, gap: 0.07 },
  tower: { gain: 1, jitter: 0.02, voices: 3, gap: 0.5, rolloff: 0 },

  enemyShot: { gain: 0.4, jitter: 0.06, voices: 4, gap: 0.05 },
  heavyShot: { gain: 0.55, jitter: 0.05, voices: 3, gap: 0.05 },
  land: { gain: 0.45, jitter: 0.1, voices: 4, gap: 0.06 },

  bossFall: { gain: 0.6, rolloff: 0 },
  bossLand: { gain: 1.1, rolloff: 0 },
  cannon: { gain: 0.75, jitter: 0.04, voices: 5 },
  engine: { gain: 0.5, loop: { fadeIn: 0.1, fadeOut: 0.15 } },
  armorClose: { gain: 0.75 },
  bossBlast: { gain: 1.2, rolloff: 0 },

  hologram: { gain: 0.6 },
  collapse: { gain: 1.2, rolloff: 0 },
  victory: { gain: 0.9 },
  wave: { gain: 0.6 },

  jump: { gain: 0.2, jitter: 0.06 },
  touchdown: { gain: 0.25, jitter: 0.08, gap: 0.1 },
  bump: { gain: 0.35, jitter: 0.08, gap: 0.15 },
  dash: { gain: 0.6, jitter: 0.03 },
  hurt: { gain: 0.95, jitter: 0.02, gap: 0.3 },
  powerDown: { gain: 0.5 },
  powerUp: { gain: 0.35 },
  lock: { gain: 0.3 },

  pickup: { gain: 0.5 },
  appear: { gain: 0.5, rolloff: 0 },
  terminal: { gain: 0.35 },
  signal: { gain: 0.4 },

  hover: { gain: 0.28, voices: 3, gap: 0.03, channel: "ui" },
  click: { gain: 0.42, channel: "ui" },
  upgrade: { gain: 0.55, channel: "ui" },
} satisfies Record<string, SoundConfig>;

export type SoundName = keyof typeof sounds;
export const SOUNDS: Record<SoundName, SoundConfig> = sounds;

/** How loud each channel is while the game is paused, and how fast it gets there, in seconds. */
export const PAUSED: Record<Channel, { gain: number; fade: number }> = {
  effects: { gain: 0, fade: 0.03 },
  music: { gain: 0.4, fade: 0.2 },
  ambience: { gain: 0.4, fade: 0.6 },
  ui: { gain: 1, fade: 0.03 },
};

/** Of the ambience, while there is music. */
export const AMBIENCE_IN_BATTLE = 0.35;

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
