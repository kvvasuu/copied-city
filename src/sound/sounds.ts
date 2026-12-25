import { lerp } from "math";
import { random } from "math/random";
import { Vector3, type Camera, type Vector3Like } from "three";
import { IS_TOUCH } from "../device";
import {
  LIMITER,
  MASTER_GAIN,
  MAX_PAN,
  NEAR,
  PAUSED,
  ROLLOFF,
  SLOWEST_PITCH,
  SOUNDS,
  type Channel,
  type SoundName,
} from "./config";

/** Of the files. */
const SAMPLE_RATE = 44100;

const names = Object.keys(SOUNDS) as SoundName[];
const buffers: Partial<Record<SoundName, AudioBuffer>> = {};

async function load(name: SoundName) {
  try {
    const file = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.ogg`);
    // It can decode before the first click, unlike an `AudioContext`
    const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
    buffers[name] = await decoder.decodeAudioData(await file.arrayBuffer());
  } catch (error) {
    // The game goes on without it
    console.warn(`No sound: ${name}`, error);
  }
}

let loading = false;

/** Once the models are in, so that on a slow connection they come first. */
export function loadSounds() {
  if (!loading) names.forEach(load);
  loading = true;
}

/** One of those that can play at once. Only the source is new each time, as it can't play twice. */
interface Voice {
  gain: GainNode;
  panner: StereoPannerNode;
  source: AudioBufferSourceNode | null;
  /** Of the source, without slow motion. */
  pitch: number;
  /** What a loop fades to, and since when. */
  level: number;
  since: number;
}

let volume = 1;
let paused = false;
/** Of the effects, lower in slow motion. */
let tempo = 1;
let listener: Camera | null = null;

const isEffect = (name: SoundName) => (SOUNDS[name].channel ?? "effects") === "effects";

/** Only in Safari, so the types leave it out. */
const { audioSession } = navigator as { audioSession?: { type: string } };

function createMixer() {
  // Otherwise the silent mode of an iPhone also silences the page
  if (IS_TOUCH && audioSession) audioSession.type = "playback";
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  const master = new GainNode(context, { gain: volume ** 2 * MASTER_GAIN });
  master.connect(new DynamicsCompressorNode(context, LIMITER)).connect(context.destination);

  const createChannel = () => {
    const channel = new GainNode(context);
    channel.connect(master);
    return channel;
  };
  const channels: Record<Channel, GainNode> = {
    effects: createChannel(),
    music: createChannel(),
    ambience: createChannel(),
    ui: createChannel(),
  };

  const createVoice = (channel: Channel): Voice => {
    const gain = new GainNode(context, { gain: 0 });
    const panner = new StereoPannerNode(context);
    gain.connect(panner).connect(channels[channel]);
    return { gain, panner, source: null, pitch: 1, level: 0, since: 0 };
  };
  const createPlayer = (name: SoundName) => {
    const { loop, voices = loop ? 1 : 2, channel = "effects" } = SOUNDS[name];
    return { voices: Array.from({ length: voices }, () => createVoice(channel)), next: 0, playedAt: -Infinity };
  };
  const players = Object.fromEntries(names.map((name) => [name, createPlayer(name)])) as Record<
    SoundName,
    ReturnType<typeof createPlayer>
  >;
  return { context, master, channels, players };
}

/** There from the first click or key on, as browsers don't let a page play anything before that. */
let mixer: ReturnType<typeof createMixer> | null = null;

/** Lets the sounds play, once the player has clicked or pressed something. Also after `sleep`. */
export function wake() {
  if (!navigator.userActivation.hasBeenActive) return;
  mixer ??= createMixer();
  if (mixer.context.state !== "running") void mixer.context.resume();
}

/** Stops all the sounds where they are. */
export const sleep = () => void mixer?.context.suspend();

export function setVolume(value: number) {
  volume = value;
  mixer?.master.gain.setTargetAtTime(value ** 2 * MASTER_GAIN, mixer.context.currentTime, 0.01);
}

export function setPaused(value: boolean) {
  if (value === paused) return;
  paused = value;
  if (!mixer) return;
  const { context, channels } = mixer;
  for (const channel of Object.keys(channels) as Channel[]) {
    const { gain, fade } = PAUSED[channel];
    channels[channel].gain.setTargetAtTime(paused ? gain : 1, context.currentTime, fade);
  }
}

/** Where the player hears from. */
export function setListener(camera: Camera) {
  listener = camera;
}

/** Lowers the effects with the `speed` of the time, also those that play. */
export function setSpeed(speed: number) {
  const next = lerp(SLOWEST_PITCH, 1, speed);
  if (next === tempo) return;
  tempo = next;
  if (!mixer) return;
  for (const name of names) {
    if (!isEffect(name)) continue;
    for (const { source, pitch } of mixer.players[name].voices) {
      if (source) source.playbackRate.value = pitch * tempo;
    }
  }
}

const way = new Vector3();
const right = new Vector3();

/** Puts a voice on the side where `from` is, and returns how much of the sound gets from there to the player. */
function place(voice: Voice, from: Vector3Like | undefined, rolloff = ROLLOFF) {
  let pan = 0;
  let part = 1;
  if (from && listener) {
    way.copy(from).sub(listener.position);
    const distance = way.length();
    part = NEAR / (NEAR + rolloff * Math.max(distance - NEAR, 0));
    if (distance > 0) pan = (MAX_PAN * way.dot(right.setFromMatrixColumn(listener.matrixWorld, 0))) / distance;
  }
  voice.panner.pan.value = pan;
  return part;
}

function start(voice: Voice, name: SoundName, buffer: AudioBuffer, context: AudioContext) {
  voice.source?.stop();
  voice.source = new AudioBufferSourceNode(context, {
    buffer,
    loop: !!SOUNDS[name].loop,
    playbackRate: voice.pitch * (isEffect(name) ? tempo : 1),
  });
  voice.source.connect(voice.gain);
  voice.source.start();
}

/**
 * Plays a sound `from` somewhere, or else right where the player is. With a `loudness` of 1 it's as loud as it gets, and
 * with a `pitch` under 1 lower and longer.
 */
export function playSound(name: SoundName, from?: Vector3Like, loudness = 1, pitch = 1) {
  const buffer = buffers[name];
  // In another window the sounds stand still, and these would all come at once later
  if (!mixer || !buffer || !document.hasFocus()) return;
  const { context, players } = mixer;
  const { gain, jitter = 0, gap = 0, rolloff } = SOUNDS[name];

  const player = players[name];
  const now = context.currentTime;
  if (now - player.playedAt < gap) return;
  player.playedAt = now;

  const voice = player.voices[player.next++ % player.voices.length];
  voice.pitch = pitch * (1 + random.float(Math.random, -jitter, jitter));
  voice.gain.gain.value = gain * loudness * (1 - 2 * jitter * Math.random()) * place(voice, from, rolloff);
  start(voice, name, buffer, context);
}

/** Of its fade, after which nobody hears a loop any more. */
const SILENT_AFTER = 6;

/**
 * Keeps a loop going with this `loudness`, `from` somewhere or right where the player is. Call it in each frame. With a
 * `loudness` of 0 it fades out, and the next time it starts from its beginning.
 */
export function setLoop(name: SoundName, loudness: number, from?: Vector3Like, pitch = 1) {
  const buffer = buffers[name];
  const { gain, loop, rolloff } = SOUNDS[name];
  if (!mixer || !buffer || !loop) return;
  const { context, players } = mixer;
  const [voice] = players[name].voices;
  const now = context.currentTime;

  if (!voice.source) {
    if (loudness === 0) return;
    voice.pitch = pitch;
    start(voice, name, buffer, context);
  } else if (voice.pitch !== pitch) {
    voice.pitch = pitch;
    voice.source.playbackRate.value = pitch * (isEffect(name) ? tempo : 1);
  }

  // Where it was last heard, once it fades out
  const level = loudness > 0 ? gain * loudness * place(voice, from, rolloff) : 0;
  if (level !== voice.level) {
    voice.gain.gain.setTargetAtTime(level, now, level > voice.level ? loop.fadeIn : loop.fadeOut);
    voice.level = level;
    voice.since = now;
  } else if (level === 0 && voice.source && now - voice.since > SILENT_AFTER * loop.fadeOut) {
    voice.source.stop();
    voice.source = null;
  }
}
