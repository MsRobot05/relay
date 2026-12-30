let ctx;
const song = new Audio("/music.wav");
song.loop = true;
song.volume = 0.5;

const BPM = 120; // change this to your song's speed (beats per minute)

function wake() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
}

function tone(freq, length, volume, delay = 0) {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

export function startBeat() {
  wake();
  song.play().catch(() => {});
}

export function stopBeat() {
  song.pause();
}

// Calls callback(beatNumber) on every beat of the song
export function onBeat(callback) {
  let last = -1;
  const id = setInterval(() => {
    const n = Math.floor((song.currentTime * BPM) / 60);
    if (!song.paused && n !== last) {
      last = n;
      callback(n);
    }
  }, 30);
  return () => clearInterval(id);
}

export function repNote(rep) {
  wake();
  tone([523, 587, 659, 784, 880, 1047][rep % 6], 0.2, 0.25);
}

export function celebrate() {
  wake();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 0.25, i * 0.12));
}

// Call from a button tap so phones allow the music to start a little later
export function unlock() {
  wake();
  song.play().then(() => { song.pause(); song.currentTime = 0; }).catch(() => {});
}

// Makes the music quieter while the coach is talking
export function duck(on) {
  song.volume = on ? 0.15 : 0.5;
}