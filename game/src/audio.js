// Synthesised sound only: every beep, chime and hum is an oscillator the game builds at
// run time. No audio files, no network. Sound starts only after a user gesture (a key or a
// click), so the title screen is silent until the player launches.

let context = null;
let muted = false;
let hum = null;
let humGain = null;

/** Create the audio context on the first user gesture; safe to call more than once. */
export function unlockAudio() {
  if (context !== null) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
  } catch {
    context = null;
  }
}

/** M toggles this; the title screen shows the state. */
export function toggleMute() {
  muted = !muted;
  if (humGain !== null) humGain.gain.value = 0;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(frequency, seconds, type, volume, when = 0) {
  if (context === null || muted) return;
  const start = context.currentTime + when;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

/** A slingshot banks thrust: a rising two-note chime. */
export function playSlingshot() {
  tone(523.25, 0.18, 'sine', 0.16);
  tone(783.99, 0.28, 'sine', 0.14, 0.09);
}

/** A site survey completes: a soft three-note ping. */
export function playSurvey() {
  tone(659.25, 0.14, 'triangle', 0.15);
  tone(880.0, 0.14, 'triangle', 0.13, 0.08);
  tone(1046.5, 0.22, 'triangle', 0.12, 0.16);
}

/** An anomaly scans itself in: a short shimmer. */
export function playAnomaly() {
  tone(1174.66, 0.16, 'sine', 0.1);
  tone(1567.98, 0.24, 'sine', 0.08, 0.07);
}

/** Hull damage: a low thud. */
export function playDamage() {
  tone(98, 0.22, 'sawtooth', 0.16);
  tone(65.41, 0.3, 'square', 0.08, 0.02);
}

/** Docking at a station: a warm two-note welcome. */
export function playDock() {
  tone(392.0, 0.16, 'triangle', 0.14);
  tone(587.33, 0.26, 'triangle', 0.12, 0.1);
}

/** Mission complete: a short fanfare. */
export function playComplete() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((frequency, index) => tone(frequency, 0.3, 'triangle', 0.14, index * 0.13));
}

/** The launch key: a single lift-off blip. */
export function playLaunch() {
  tone(440, 0.12, 'triangle', 0.12);
  tone(660, 0.2, 'triangle', 0.1, 0.08);
}

/**
 * The engine hum: one low oscillator whose pitch follows the ship's speed while the
 * player holds thrust. Call every frame; it starts and stops itself.
 */
export function updateHum(thrusting, speed) {
  if (context === null || muted) {
    if (hum !== null) {
      try { hum.stop(); } catch { /* already stopped */ }
      hum = null;
      humGain = null;
    }
    return;
  }
  if (!thrusting) {
    if (hum !== null) {
      try { hum.stop(); } catch { /* already stopped */ }
      hum = null;
      humGain = null;
    }
    return;
  }
  if (hum === null) {
    hum = context.createOscillator();
    humGain = context.createGain();
    hum.type = 'sawtooth';
    humGain.gain.value = 0.035;
    hum.connect(humGain);
    humGain.connect(context.destination);
    hum.start();
  }
  hum.frequency.setTargetAtTime(55 + speed * 0.22, context.currentTime, 0.08);
}
