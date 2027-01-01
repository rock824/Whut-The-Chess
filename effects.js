// Short, original struck-object effects. Synthesize once per cue and sample rate.
// frequency, decay length in seconds, pitch bend, impact noise, level
const profiles = {
  select: [740, .055, -.24, .05, .055],
  move: [430, .105, -.16, .25, .13],
  capture: [235, .16, -.38, .44, .125],
  castle: [350, .12, -.18, .22, .13],
  check: [820, .19, .18, .04, .1],
  promote: [550, .26, .66, .03, .11],
  success: [680, .21, .3, .02, .1],
  error: [170, .17, -.36, .08, .1]
};
export function renderEffect(kind, rate) {
  const [hz, duration, bend, noise, level] = profiles[kind];
  const offsets = kind === "castle" ? [0, .084] : [0];
  const samples = new Float32Array(Math.ceil((duration + offsets.at(-1)) * rate));
  let seed = 41;
  for (const offset of offsets) {
    const start = Math.round(offset * rate);
    for (let i = start; i < samples.length; i++) {
      const t = (i - start) / rate;
      if (t >= duration) break;
      const fraction = t / duration;
      const phase = 2 * Math.PI * hz * (1 + bend * fraction / 2) * t;
      const envelope = Math.min(1, t / .002) * Math.exp(-5 * fraction) * (1 - fraction);
      seed = seed * 16807 % 2147483647;
      const impact = noise * (seed / 1073741824 - 1) * Math.exp(-180 * t);
      const body = Math.sin(phase) + .32 * Math.sin(phase * 2.31) + .16 * Math.sin(phase * 3.84);
      samples[i] += level * envelope * (body + impact);
    }
  }
  return samples;
}

let context, output;
const buffers = new Map();
const active = new Set();

export function setLevel(volume) {
  if (!output) return;
  output.gain.value = volume;
  if (!volume) {
    for (const source of active) source.stop();
    active.clear();
  }
}

export function playEffect(kind, volume) {
  if (!volume) return;
  try {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      output = context.createGain();
      output.connect(context.destination);
    }
    if (context.state === "suspended") context.resume().catch(() => {});
    setLevel(volume);
    if (!buffers.has(kind)) {
      const samples = renderEffect(kind, context.sampleRate);
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.getChannelData(0).set(samples);
      buffers.set(kind, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffers.get(kind);
    source.connect(output);
    source.onended = () => { active.delete(source); source.disconnect(); };
    if (active.size >= 4) {
      const oldest = active.values().next().value;
      oldest.stop();
      active.delete(oldest);
    }
    active.add(source);
    source.start();
  } catch { /* Browsers may deny audio. Game state must still advance. */ }
}
