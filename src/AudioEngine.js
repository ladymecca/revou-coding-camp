/**
 * AudioEngine
 *
 * Synthesises all sounds programmatically via the Web Audio API.
 * No external audio files are required.
 *
 * Module-level guards ensure:
 *  - No AudioContext is created before the first user gesture (Req 12.17)
 *  - If AudioContext creation fails the app continues silently (Req 12.18)
 *  - Muted state suppresses all OscillatorNode creation/start (Req 12.15)
 *
 * Requirements: 12.1–12.19
 */

import { PersistenceLayer } from './PersistenceLayer.js';

// ── Module-level state ────────────────────────────────────────────────────────

/** @type {AudioContext | null} */
let audioCtx = null;

/** Set to true after the first successful AudioContext creation (first user gesture). */
let userGestureReceived = false;

/** Set to true when AudioContext creation throws — disables all future audio silently. */
let audioDisabled = false;

/** Current mute preference. */
let _isMuted = false;

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Create a GainNode connected to the destination with an optional initial gain.
 * @param {number} [initialGain=0.18]
 * @returns {GainNode}
 */
function makeGain(initialGain = 0.18) {
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(initialGain, audioCtx.currentTime);
  gain.connect(audioCtx.destination);
  return gain;
}

/**
 * Create, configure, and start an OscillatorNode connected to a GainNode.
 * @param {{ type: OscillatorType, freq: number, gain?: GainNode }} opts
 * @returns {OscillatorNode}
 */
function makeOscillator({ type, freq, gain }) {
  const osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  osc.connect(gain);
  osc.start(audioCtx.currentTime);
  return osc;
}

// ── Sound synthesisers ────────────────────────────────────────────────────────

function playPet() {
  const now = audioCtx.currentTime;
  const gain = makeGain(0.15);
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.linearRampToValueAtTime(220, now + 0.08);
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.08);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.08);
}

function playHappy() {
  // Three-note ascending arpeggio: 200/300/400 Hz × 100ms each
  const now = audioCtx.currentTime;
  [200, 300, 400].forEach((freq, i) => {
    const gain = makeGain(0.14);
    gain.gain.linearRampToValueAtTime(0, now + 0.1 * (i + 1));
    const osc = audioCtx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + 0.1 * i);
    osc.connect(gain);
    osc.start(now + 0.1 * i);
    osc.stop(now + 0.1 * (i + 1));
  });
}

function playBlushing() {
  // Dual sine (350 Hz + 450 Hz) with gentle gain fade over 400ms
  const now = audioCtx.currentTime;
  [350, 450].forEach((freq) => {
    const gain = makeGain(0.1);
    gain.gain.linearRampToValueAtTime(0, now + 0.4);
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.4);
  });
}

function playExcited() {
  // Sawtooth sweep 200 → 600 Hz over 250ms
  const now = audioCtx.currentTime;
  const gain = makeGain(0.14);
  gain.gain.linearRampToValueAtTime(0, now + 0.25);
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.linearRampToValueAtTime(600, now + 0.25);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.25);
}

function playSleepy() {
  // Sine descending 300 → 150 Hz over 600ms
  const now = audioCtx.currentTime;
  const gain = makeGain(0.12);
  gain.gain.linearRampToValueAtTime(0, now + 0.6);
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(300, now);
  osc.frequency.linearRampToValueAtTime(150, now + 0.6);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.6);
}

function playSilly() {
  // Sine carrier at 300 Hz modulated by a secondary oscillator at 20 Hz ±80 Hz depth
  const now = audioCtx.currentTime;
  const gain = makeGain(0.14);
  gain.gain.linearRampToValueAtTime(0, now + 0.3);

  const carrier = audioCtx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(300, now);

  const modulator = audioCtx.createOscillator();
  modulator.type = 'sine';
  modulator.frequency.setValueAtTime(20, now);

  const modGain = audioCtx.createGain();
  modGain.gain.setValueAtTime(80, now);

  modulator.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(gain);

  modulator.start(now);
  carrier.start(now);
  modulator.stop(now + 0.3);
  carrier.stop(now + 0.3);
}

function playSurprised() {
  // Triangle 500 → 800 Hz spike then immediate release over 150ms
  const now = audioCtx.currentTime;
  const gain = makeGain(0.18);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.15);
  const osc = audioCtx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(500, now);
  osc.frequency.linearRampToValueAtTime(800, now + 0.05);
  osc.frequency.linearRampToValueAtTime(500, now + 0.15);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.15);
}

function playLoveMode() {
  // Three-part sine harmony: 300/375/450 Hz, attack 100ms, sustain, release to 0 at 800ms
  const now = audioCtx.currentTime;
  [300, 375, 450].forEach((freq) => {
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.1);  // attack
    gain.gain.setValueAtTime(0.1, now + 0.6);           // sustain until 600ms
    gain.gain.linearRampToValueAtTime(0, now + 0.8);    // release
    gain.connect(audioCtx.destination);

    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.8);
  });
}

function playCheeky() {
  // Square alternating 400 / 600 Hz two-tone blip, 100ms each
  const now = audioCtx.currentTime;
  [400, 600].forEach((freq, i) => {
    const gain = makeGain(0.14);
    gain.gain.linearRampToValueAtTime(0, now + 0.1 * (i + 1));
    const osc = audioCtx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + 0.1 * i);
    osc.connect(gain);
    osc.start(now + 0.1 * i);
    osc.stop(now + 0.1 * (i + 1));
  });
}

function playCurious() {
  // Sine rising 300 → 500 Hz with ±5 Hz vibrato (FM modulator) at 8 Hz over 300ms
  const now = audioCtx.currentTime;
  const gain = makeGain(0.14);
  gain.gain.linearRampToValueAtTime(0, now + 0.3);

  const carrier = audioCtx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(300, now);
  carrier.frequency.linearRampToValueAtTime(500, now + 0.3);

  const vibrato = audioCtx.createOscillator();
  vibrato.type = 'sine';
  vibrato.frequency.setValueAtTime(8, now);

  const vibratoGain = audioCtx.createGain();
  vibratoGain.gain.setValueAtTime(5, now);

  vibrato.connect(vibratoGain);
  vibratoGain.connect(carrier.frequency);
  carrier.connect(gain);

  vibrato.start(now);
  carrier.start(now);
  vibrato.stop(now + 0.3);
  carrier.stop(now + 0.3);
}

function playMilestone() {
  // 4-note ascending fanfare: 400/500/600/800 Hz, mix of square+sine, 125ms each = 500ms total
  const now = audioCtx.currentTime;
  [400, 500, 600, 800].forEach((freq, i) => {
    const type = i % 2 === 0 ? 'square' : 'sine';
    const gain = makeGain(0.14);
    const start = now + 0.125 * i;
    const end = now + 0.125 * (i + 1);
    gain.gain.linearRampToValueAtTime(0, end);

    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.connect(gain);
    osc.start(start);
    osc.stop(end);
  });
}

// ── Dispatch table ────────────────────────────────────────────────────────────

const SOUND_MAP = {
  pet:       playPet,
  Happy:     playHappy,
  Blushing:  playBlushing,
  Excited:   playExcited,
  Sleepy:    playSleepy,
  Silly:     playSilly,
  Surprised: playSurprised,
  Love_Mode: playLoveMode,
  Cheeky:    playCheeky,
  Curious:   playCurious,
  milestone: playMilestone,
};

// ── Public API ────────────────────────────────────────────────────────────────

export const AudioEngine = {
  /**
   * Initialise the AudioContext on the first user gesture.
   * Subsequent calls are no-ops.
   * Requirements: 12.1, 12.17, 12.18
   */
  init() {
    if (userGestureReceived || audioDisabled) return;
    try {
      audioCtx = new AudioContext();
      userGestureReceived = true;
    } catch (_) {
      audioDisabled = true;
    }
  },

  /**
   * Synthesise and play the sound profile for the given event.
   * Returns immediately without creating any nodes if:
   *   - AudioContext creation previously failed (audioDisabled)
   *   - init() has not been called yet (userGestureReceived === false)
   *   - audio is muted (_isMuted === true)
   * Requirements: 12.2–12.12, 12.15, 12.17, 12.18
   *
   * @param {string} event — one of the keys in SOUND_MAP
   */
  play(event) {
    if (audioDisabled || !userGestureReceived || _isMuted) return;
    const fn = SOUND_MAP[event];
    if (fn) fn();
  },

  /**
   * Set the mute state, update the mute button UI, and persist the preference.
   * Requirements: 12.13, 12.14, 12.15, 12.16
   *
   * @param {boolean} muted
   */
  setMuted(muted) {
    _isMuted = muted;

    // Update mute button UI if running in a browser context.
    if (typeof document !== 'undefined') {
      const btn = document.getElementById('btn-mute');
      if (btn) {
        btn.setAttribute('aria-label', muted ? 'Unmute sounds' : 'Mute sounds');
        btn.textContent = muted ? '🔇' : '🔊';
      }
    }

    // Persist the updated mute preference alongside existing state.
    const saved = PersistenceLayer.load();
    PersistenceLayer.save({
      affectionCounter:    saved ? saved.affectionCounter    : 0,
      triggeredMilestones: saved ? saved.triggeredMilestones : [],
      isMuted:             _isMuted,
    });
  },

  /**
   * Returns the current mute state.
   * Requirements: 12.15
   *
   * @returns {boolean}
   */
  isMuted() {
    return _isMuted;
  },

  /**
   * Restore the mute preference from localStorage.
   * Must be called during app initialisation before any sound can play.
   * Requirements: 12.16
   */
  restoreFromPersistence() {
    const saved = PersistenceLayer.load();
    if (saved !== null && typeof saved.isMuted === 'boolean') {
      _isMuted = saved.isMuted;
    }
  },

  // ── Test helpers (allow unit tests to reset module state) ─────────────────
  _reset() {
    audioCtx            = null;
    userGestureReceived = false;
    audioDisabled       = false;
    _isMuted            = false;
  },

  // Expose internal state accessors for property tests.
  _getAudioCtx()             { return audioCtx; },
  _getUserGestureReceived()  { return userGestureReceived; },
  _getAudioDisabled()        { return audioDisabled; },
};
