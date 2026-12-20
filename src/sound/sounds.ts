import { lerp } from "math";
import { random } from "math/random";
import { Vector3, type Camera, type Vector3Like } from "three";
import {
  CHANNEL_FADE,
  LIMITER,
  MASTER_GAIN,
  MAX_PAN,
  NEAR,
  PAUSED_GAIN,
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

const loaded = Promise.all(names.map(load));

/** One of those that can play at once. Only the source is new each time, as it can't play twice. */
interface Voice {
  gain: GainNode;
  panner: StereoPannerNode;
  source: AudioBufferSourceNode | null;
  /** Of the source, without slow motion. */
  pitch: number;
}

let volume = 1;
let paused = false;
/** Of the effects, lower in slow motion. */
let tempo = 1;
let listener: Camera | null = null;

function createMixer() {
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  const master = new GainNode(context, { gain: volume ** 2 * MASTER_GAIN });
  master.connect(new DynamicsCompressorNode(context, LIMITER)).connect(context.destination);

  const createChannel = (gain: number) => {
    const channel = new GainNode(context, { gain });
    channel.connect(master);
    return channel;
  };
  // The ambience fades in
  const channels = { effects: createChannel(1), ambience: createChannel(0), ui: createChannel(1) };

  const createVoice = (channel: Channel): Voice => {
    const gain = new GainNode(context);
    const panner = new StereoPannerNode(context);
    gain.connect(panner).connect(channels[channel]);
    return { gain, panner, source: null, pitch: 1 };
  };
  const createPlayer = (name: SoundName) => {
    const { voices = 2, channel = "effects" } = SOUNDS[name];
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

function fadeChannels() {
  if (!mixer) return;
  const { context, channels } = mixer;
  for (const channel of Object.keys(channels) as Channel[]) {
    const gain = paused ? PAUSED_GAIN[channel] : 1;
    channels[channel].gain.setTargetAtTime(gain, context.currentTime, CHANNEL_FADE[channel]);
  }
}

/** Lets the sounds play, once the player has clicked or pressed something. Also after `sleep`. */
export function wake() {
  if (!navigator.userActivation.hasBeenActive) return;
  if (!mixer) {
    mixer = createMixer();
    fadeChannels();
    loaded.then(() => playSound("ambience"));
  }
  if (mixer.context.state !== "running") void mixer.context.resume();
}

/** Stops all the sounds where they are. */
export const sleep = () => void mixer?.context.suspend();

export function setVolume(value: number) {
  volume = value;
  mixer?.master.gain.setTargetAtTime(value ** 2 * MASTER_GAIN, mixer.context.currentTime, 0.01);
}

export function setPaused(value: boolean) {
  paused = value;
  fadeChannels();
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
    if ((SOUNDS[name].channel ?? "effects") !== "effects") continue;
    for (const { source, pitch } of mixer.players[name].voices) {
      if (source) source.playbackRate.value = pitch * tempo;
    }
  }
}

const way = new Vector3();
const right = new Vector3();

/** Plays a sound `from` somewhere, or else right where the player is. With a `loudness` of 1 as loud as it gets. */
export function playSound(name: SoundName, from?: Vector3Like, loudness = 1) {
  const buffer = buffers[name];
  if (!mixer || !buffer) return;
  const { context, players } = mixer;
  const { gain, jitter = 0, gap = 0, rolloff = ROLLOFF, channel = "effects", loop = false } = SOUNDS[name];
  // In another window the sounds stand still, and these would all come at once later
  if (!loop && !document.hasFocus()) return;

  const player = players[name];
  const now = context.currentTime;
  if (now - player.playedAt < gap) return;
  player.playedAt = now;

  let level = gain * loudness * (1 - 2 * jitter * Math.random());
  let pan = 0;
  if (from && listener) {
    way.copy(from).sub(listener.position);
    const distance = way.length();
    level *= NEAR / (NEAR + rolloff * Math.max(distance - NEAR, 0));
    if (distance > 0) pan = (MAX_PAN * way.dot(right.setFromMatrixColumn(listener.matrixWorld, 0))) / distance;
  }

  const voice = player.voices[player.next++ % player.voices.length];
  voice.source?.stop();
  voice.gain.gain.value = level;
  voice.panner.pan.value = pan;
  voice.pitch = 1 + random.float(Math.random, -jitter, jitter);
  voice.source = new AudioBufferSourceNode(context, {
    buffer,
    loop,
    playbackRate: voice.pitch * (channel === "effects" ? tempo : 1),
  });
  voice.source.connect(voice.gain);
  voice.source.start();
}
