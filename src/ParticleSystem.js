/**
 * ParticleSystem
 *
 * Spawns, animates, and removes floating particle DOM elements (❤️ ✨ 🌸)
 * near a given origin position.
 *
 * Requirements: 1.4, 11.1, 11.2, 11.3, 11.4, 11.5
 */

// ── Constants ─────────────────────────────────────────────────────────────────

/** Emoji types available for particle spawning (Requirement 11.4). */
const PARTICLE_TYPES = ['❤️', '✨', '🌸'];

/**
 * Maximum horizontal drift in pixels from the spawn origin (Requirement 11.2).
 */
const MAX_DRIFT_PX = 40;

/**
 * Animation duration range in milliseconds (Requirement 11.1).
 */
const MIN_DURATION_MS = 800;
const MAX_DURATION_MS = 1500;

/**
 * Fallback timeout in milliseconds — fires if animationend never arrives.
 * Must be greater than MAX_DURATION_MS (Requirement 11.3 / design error handling).
 */
const FALLBACK_TIMEOUT_MS = 1600;

/**
 * Love Mode: spawn interval (ms) and total burst duration (ms) (Requirement 11.5).
 */
const LOVE_MODE_INTERVAL_MS = 100;
const LOVE_MODE_DURATION_MS = 2000;

/**
 * Number of particles per spawn call during a Love Mode burst.
 */
const LOVE_MODE_SPAWN_COUNT = 5;

// ── Internal state ─────────────────────────────────────────────────────────────

/** Timer ID for the active Love Mode burst interval, or null if inactive. */
let _loveModeIntervalId = null;

/** Timer ID for the auto-stop setTimeout, or null if inactive. */
let _loveModeStopTimerId = null;

// ── ParticleSystem ─────────────────────────────────────────────────────────────

export const ParticleSystem = {
  /**
   * Spawn `count` particle `<span>` elements positioned near `origin`.
   *
   * Each span:
   *  - Gets a random emoji type from PARTICLE_TYPES
   *  - Is positioned with `position: fixed` at `origin` plus a random
   *    horizontal drift within ±MAX_DRIFT_PX
   *  - Receives the `.particle` CSS class (which applies `particle-float`)
   *  - Has its animation-duration randomised between MIN_DURATION_MS and
   *    MAX_DURATION_MS
   *  - Is removed from the DOM when `animationend` fires, or by a
   *    FALLBACK_TIMEOUT_MS setTimeout if the event never arrives
   *
   * @param {{ x: number, y: number }} origin - Viewport coordinates.
   * @param {number} count - Number of particles to spawn.
   * @param {Document} [doc] - Injected document for testability (defaults to window.document).
   */
  spawn(origin, count, doc) {
    const d = doc ?? (typeof document !== 'undefined' ? document : null);
    if (!d) return;

    for (let i = 0; i < count; i++) {
      const type = PARTICLE_TYPES[Math.floor(Math.random() * PARTICLE_TYPES.length)];
      const drift = (Math.random() * 2 - 1) * MAX_DRIFT_PX; // ±40px

      const duration =
        MIN_DURATION_MS + Math.random() * (MAX_DURATION_MS - MIN_DURATION_MS);

      const span = d.createElement('span');
      span.textContent = type;
      span.className = 'particle';
      span.setAttribute('aria-hidden', 'true');

      // Position near the origin using fixed coordinates so the particle
      // floats above all content regardless of scroll position.
      span.style.position = 'fixed';
      span.style.left = `${origin.x + drift}px`;
      span.style.top = `${origin.y}px`;
      span.style.pointerEvents = 'none';
      span.style.userSelect = 'none';
      span.style.fontSize = '1.5rem';
      span.style.lineHeight = '1';
      span.style.zIndex = '9999';
      span.style.animationDuration = `${duration}ms`;
      span.style.animationFillMode = 'forwards';

      d.body.appendChild(span);

      let removed = false;

      function remove() {
        if (removed) return;
        removed = true;
        if (span.parentNode) {
          span.parentNode.removeChild(span);
        }
      }

      function onAnimEnd() {
        span.removeEventListener('animationend', onAnimEnd);
        clearTimeout(fallbackTimer);
        remove();
      }

      span.addEventListener('animationend', onAnimEnd);

      // Fallback: remove the particle even if animationend never fires.
      const fallbackTimer = setTimeout(() => {
        span.removeEventListener('animationend', onAnimEnd);
        remove();
      }, FALLBACK_TIMEOUT_MS);
    }
  },

  /**
   * Start a Love Mode burst: call `spawn(origin, LOVE_MODE_SPAWN_COUNT)`
   * every LOVE_MODE_INTERVAL_MS for LOVE_MODE_DURATION_MS, then stop.
   *
   * Requirement 11.5: continuous stream at 100ms interval for 2 seconds.
   *
   * @param {{ x: number, y: number }} origin
   * @param {Document} [doc] - Injected document for testability.
   */
  startLoveModeBurst(origin, doc) {
    // Clear any existing burst before starting a new one.
    this.stopLoveModeBurst();

    _loveModeIntervalId = setInterval(() => {
      this.spawn(origin, LOVE_MODE_SPAWN_COUNT, doc);
    }, LOVE_MODE_INTERVAL_MS);

    _loveModeStopTimerId = setTimeout(() => {
      this.stopLoveModeBurst();
    }, LOVE_MODE_DURATION_MS);
  },

  /**
   * Stop the active Love Mode burst (clears interval and stop timer).
   */
  stopLoveModeBurst() {
    if (_loveModeIntervalId !== null) {
      clearInterval(_loveModeIntervalId);
      _loveModeIntervalId = null;
    }
    if (_loveModeStopTimerId !== null) {
      clearTimeout(_loveModeStopTimerId);
      _loveModeStopTimerId = null;
    }
  },

  // ── Exposed constants for testing ──────────────────────────────────────────
  PARTICLE_TYPES,
  FALLBACK_TIMEOUT_MS,
  MIN_DURATION_MS,
  MAX_DURATION_MS,
  LOVE_MODE_INTERVAL_MS,
  LOVE_MODE_DURATION_MS,
  LOVE_MODE_SPAWN_COUNT,
};
