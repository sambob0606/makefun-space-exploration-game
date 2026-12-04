// audio.js — small synthesized sounds: scan ping, discovery chime,
// survey ticks, refuel clunks and end-of-survey jingles. No audio files.

let audioContext = null;

export function ensureAudio() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) audioContext = new AudioCtor();
  }
  if (audioContext && audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(frequency, seconds, type, volume, delay) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume || 0.12, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export function playScanPing() {
  tone(880, 0.35, "sine", 0.10, 0);
  tone(1320, 0.3, "sine", 0.06, 0.08);
}

export function playDiscoveryChime() {
  tone(523, 0.22, "triangle", 0.14, 0);
  tone(659, 0.22, "triangle", 0.14, 0.1);
  tone(784, 0.34, "triangle", 0.16, 0.2);
}

export function playSurveyTick(progress) {
  tone(440 + progress * 320, 0.07, "square", 0.04, 0);
}

export function playRefuelClunk() {
  tone(180, 0.18, "square", 0.10, 0);
  tone(240, 0.22, "square", 0.08, 0.1);
}

export function playAlarm() {
  tone(220, 0.16, "sawtooth", 0.07, 0);
  tone(220, 0.16, "sawtooth", 0.07, 0.2);
}

export function playEndJingle(won) {
  if (won) {
    tone(523, 0.25, "triangle", 0.15, 0);
    tone(659, 0.25, "triangle", 0.15, 0.14);
    tone(784, 0.25, "triangle", 0.15, 0.28);
    tone(1046, 0.5, "triangle", 0.17, 0.42);
  } else {
    tone(392, 0.3, "triangle", 0.13, 0);
    tone(330, 0.3, "triangle", 0.13, 0.18);
    tone(262, 0.55, "triangle", 0.13, 0.36);
  }
}
