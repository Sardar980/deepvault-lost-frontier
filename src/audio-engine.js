let context = null;
let master = null;
let ambienceTimer = null;
let started = false;

function boot() {
  if (started) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  context = new Audio();
  master = context.createGain();
  master.gain.value = 0.24;
  master.connect(context.destination);
  started = true;
  if (context.state === 'suspended') context.resume();
  ambience();
  ambienceTimer = window.setInterval(ambience, 5200);
}

function tone(freq, duration, type = 'sine', volume = 0.12, endFreq = null) {
  if (!context || !master) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, context.currentTime);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, context.currentTime + duration);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start();
  osc.stop(context.currentTime + duration + 0.03);
}

function noise(duration, volume = 0.08, filterFreq = 700) {
  if (!context || !master) return;
  const length = Math.floor(context.sampleRate * duration);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}

function ambience() {
  if (!context || context.state !== 'running') return;
  tone(48 + Math.random() * 8, 3.8, 'sine', 0.018, 39);
  if (Math.random() > 0.45) {
    tone(110 + Math.random() * 35, 0.9, 'triangle', 0.012, 85);
  }
}

function mining(kind) {
  noise(0.16, 0.15, 1200);
  tone(95, 0.13, 'triangle', 0.09, 48);
  if (kind === 'gold' || kind === 'crystal') {
    window.setTimeout(() => {
      tone(660, 0.22, 'sine', 0.11);
      tone(990, 0.34, 'sine', 0.08);
    }, 100);
  } else if (kind === 'coal') {
    tone(180, 0.18, 'square', 0.035, 95);
  }
}

window.addEventListener('pointerdown', boot, { once: true });
window.addEventListener('keydown', boot, { once: true });

window.addEventListener('deepvault:dig', e => {
  if (!started) return;
  mining(e.detail?.kind);
});

window.addEventListener('deepvault:bomb', () => {
  if (!started) return;
  noise(1.1, 0.32, 260);
  tone(72, 0.85, 'sawtooth', 0.22, 28);
});

window.addEventListener('deepvault:ore', () => {
  if (!started) return;
  tone(740, 0.2, 'sine', 0.12);
  tone(1120, 0.38, 'sine', 0.08);
});

console.info('[DEEPVAULT] Underground ambience and procedural mining sound engine ready.');
