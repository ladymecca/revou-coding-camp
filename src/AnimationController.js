/**
 * AnimationController
 *
 * Applies and removes CSS reaction classes on the #llama-svg element.
 * Chooses between full transform animations and a reduced-motion opacity
 * fade based on the user's prefers-reduced-motion media query.
 *
 * Requirements: 1.6, 3.10, 9.5
 */

// ── Constants ─────────────────────────────────────────────────────────────────

/** All valid reaction-class prefix names (lowercased). */
const REACTION_CLASS_PATTERN = /^reaction-/;

/**
 * Fallback duration in ms — fires if the animationend event never arrives
 * (e.g. browser quirk, element removed early).
 * Must be > the maximum CSS animation duration of 1200ms (Requirement 3.10).
 */
const FALLBACK_TIMEOUT_MS = 1300;

/** CSS class used in reduced-motion mode. */
const REDUCED_CLASS = 'reaction-reduced';

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * Remove every class that starts with "reaction-" from the given element.
 *
 * @param {Element} el
 */
function _clearReactionClasses(el) {
  const toRemove = Array.from(el.classList).filter(c => REACTION_CLASS_PATTERN.test(c));
  toRemove.forEach(c => el.classList.remove(c));
}

// ── AnimationController ───────────────────────────────────────────────────────

/**
 * Whether prefers-reduced-motion is currently active.
 * Updated via a matchMedia change listener so changes take effect without reload.
 * @type {boolean}
 */
let _reducedMotion = false;

// Initialise the flag and register the live-update listener.
// Guard against non-browser environments (e.g. Node / jsdom without matchMedia).
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  _reducedMotion = mq.matches;
  // The 'change' event fires when the OS setting changes at runtime.
  mq.addEventListener('change', (e) => {
    _reducedMotion = e.matches;
  });
}

export const AnimationController = {
  /**
   * Expose the current reduced-motion flag for testing.
   * @returns {boolean}
   */
  get reducedMotion() {
    return _reducedMotion;
  },

  /**
   * Override the reduced-motion flag (used in tests to bypass matchMedia).
   * @param {boolean} value
   */
  set reducedMotion(value) {
    _reducedMotion = value;
  },

  /**
   * Apply a full transform-based reaction animation to #llama-svg.
   *
   * Steps:
   *  1. Remove any existing .reaction-* class so a re-triggered reaction starts clean.
   *  2. Add `.reaction-${reaction.toLowerCase()}`.
   *  3. Remove the class on the first `animationend` event that fires on #llama-svg
   *     (or on a descendant element for reactions that animate children).
   *  4. Set a 1300ms fallback setTimeout that removes the class if animationend
   *     never arrives (Requirement 1.6 / error handling in design.md).
   *
   * @param {string} reaction - One of the nine ReactionType names.
   * @param {Element} [llamaEl] - The llama SVG element (injected for testability; defaults to #llama-svg).
   */
  apply(reaction, llamaEl) {
    const el = llamaEl ?? document.getElementById('llama-svg');
    if (!el) return;

    _clearReactionClasses(el);

    const className = `reaction-${reaction.toLowerCase()}`;
    el.classList.add(className);

    let cleaned = false;

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      el.classList.remove(className);
    }

    // animationend listener — fires when the CSS animation completes.
    // We use the element itself (not capture) because child animations
    // may also bubble their own animationend; we want any animationend
    // that originates from this element's subtree so we listen on the
    // element and check the animation name or just fire once.
    function onAnimEnd() {
      el.removeEventListener('animationend', onAnimEnd);
      clearTimeout(fallbackTimer);
      cleanup();
    }

    el.addEventListener('animationend', onAnimEnd);

    // Fallback: if animationend never fires, clean up after 1300ms.
    const fallbackTimer = setTimeout(() => {
      el.removeEventListener('animationend', onAnimEnd);
      cleanup();
    }, FALLBACK_TIMEOUT_MS);
  },

  /**
   * Apply a reduced-motion 200ms opacity-fade animation to #llama-svg.
   * Uses the .reaction-reduced class whose @keyframes are defined in the
   * CSS as a simple opacity 1→0.55→1 over 200ms (Requirement 9.5).
   *
   * @param {string} reaction - Reaction name (unused for the actual class, kept for API symmetry).
   * @param {Element} [llamaEl]
   */
  applyReducedMotion(reaction, llamaEl) {
    const el = llamaEl ?? document.getElementById('llama-svg');
    if (!el) return;

    _clearReactionClasses(el);
    el.classList.add(REDUCED_CLASS);

    let cleaned = false;

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      el.classList.remove(REDUCED_CLASS);
    }

    function onAnimEnd() {
      el.removeEventListener('animationend', onAnimEnd);
      clearTimeout(fallbackTimer);
      cleanup();
    }

    el.addEventListener('animationend', onAnimEnd);

    const fallbackTimer = setTimeout(() => {
      el.removeEventListener('animationend', onAnimEnd);
      cleanup();
    }, FALLBACK_TIMEOUT_MS);
  },

  /**
   * Public entry point — delegates to `apply()` or `applyReducedMotion()`
   * depending on the current prefers-reduced-motion preference.
   *
   * @param {string} reaction
   * @param {Element} [llamaEl]
   */
  applyReaction(reaction, llamaEl) {
    if (_reducedMotion) {
      this.applyReducedMotion(reaction, llamaEl);
    } else {
      this.apply(reaction, llamaEl);
    }
  },
};
