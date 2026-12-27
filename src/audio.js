const MASTER_LEVEL = 0.5;
const HUM_LEVEL = 0.025;

const CHORDS = {
  50: { cut: [200, 240, 300], live: [160, 200, 240] },
  60: { cut: [240, 288, 360], live: [240, 300, 360] },
};

let context = null;
let master = null;
let hum = null;
let hertz = 50;

export const isSoundOn = () => Boolean(hum);

function voice({ type = "sine", from, to = from, level, attack = 0.004, length, delay = 0 }) {
  const start = context.currentTime + delay;
  const oscillator = new OscillatorNode(context, { type, frequency: from });
  const gain = new GainNode(context, { gain: 0 });
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function burst({ filter, frequency, q = 1, level, length, delay = 0 }) {
  const start = context.currentTime + delay;
  const buffer = new AudioBuffer({ length: Math.ceil(context.sampleRate * length), sampleRate: context.sampleRate });
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
  const noise = new AudioBufferSourceNode(context, { buffer });
  const shape = new BiquadFilterNode(context, { type: filter, frequency, Q: q });
  noise.connect(shape).connect(new GainNode(context, { gain: level })).connect(master);
  noise.start(start);
}

function chord(tones, level, length) {
  tones.forEach((tone, index) => {
    voice({ type: "triangle", from: tone, level, attack: 0.02, length, delay: index * 0.05 });
    voice({ from: tone * 2, level: level / 4, attack: 0.02, length: length * 0.7, delay: index * 0.05 });
  });
}

function startHum() {
  const gain = new GainNode(context, { gain: 0 });
  const tones = [2, 4].map((harmonic) => {
    const oscillator = new OscillatorNode(context, { frequency: hertz * harmonic });
    oscillator.connect(new GainNode(context, { gain: 1 / harmonic })).connect(gain);
    oscillator.start();
    return { oscillator, harmonic };
  });
  gain.connect(master);
  gain.gain.linearRampToValueAtTime(HUM_LEVEL, context.currentTime + 0.4);
  return { gain, tones };
}

export async function turnSoundOn() {
  try {
    context ??= new AudioContext();
    await context.resume();
    if (context.state !== "running") return false;
    master ??= new GainNode(context, { gain: MASTER_LEVEL });
    master.connect(context.destination);
    hum ??= startHum();
    return true;
  } catch {
    return false;
  }
}

export function turnSoundOff() {
  if (!hum) return;
  hum.gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.15);
  hum.tones.forEach(({ oscillator }) => oscillator.stop(context.currentTime + 0.2));
  hum = null;
}

export function tuneMains(next) {
  hertz = next;
  hum?.tones.forEach(({ oscillator, harmonic }) => oscillator.frequency.setTargetAtTime(hertz * harmonic, context.currentTime, 0.12));
}

const audible = (sound) => () => {
  if (hum) sound();
};

export const playKnock = audible(() => {
  voice({ from: 180, to: 95, level: 0.5, length: 0.06 });
  burst({ filter: "bandpass", frequency: 700, q: 2, level: 0.5, length: 0.03 });
});

export const playBreaker = audible(() => {
  for (const delay of [0, 0.045]) {
    burst({ filter: "highpass", frequency: 1800, level: 0.6, length: 0.012, delay });
    voice({ type: "square", from: 420, to: 160, level: 0.12, length: 0.03, delay });
  }
});

export const playFlap = audible(() => burst({ filter: "bandpass", frequency: 1500, q: 0.8, level: 0.35, length: 0.025 }));

export const playSnapSpark = audible(() => {
  voice({ type: "sawtooth", from: hertz * 2, to: hertz * 3.1, level: 0.08, attack: 0.1, length: 0.18 });
  for (const delay of [0.16, 0.19, 0.24]) burst({ filter: "highpass", frequency: 3200, level: 0.8, length: 0.035, delay });
  setTimeout(chord, 260, CHORDS[hertz].cut, 0.06, 0.5);
});

export const playPlugConnect = audible(() => {
  burst({ filter: "bandpass", frequency: 950, q: 1.5, level: 0.9, length: 0.03 });
  voice({ from: 140, to: 80, level: 0.45, length: 0.09 });
  chord(CHORDS[hertz].live, 0.16, 0.9);
});
