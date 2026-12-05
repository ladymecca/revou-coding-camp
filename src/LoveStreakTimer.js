/**
 * LoveStreakTimer
 *
 * Manages the 3-second idle timer that resets the Love Streak.
 *
 * Usage:
 *   LoveStreakTimer.onExpire(callback)   — register the expiry callback once
 *   LoveStreakTimer.reset()              — restart the 3-second countdown
 *
 * Requirements: 4.4, 4.5
 */

/** Duration in milliseconds before the streak is considered expired. */
export const STREAK_TIMEOUT_MS = 3000;

let _timerId = null;
let _expireCallback = null;

export const LoveStreakTimer = {
  /**
   * Register the callback that fires when 3 seconds of idle time have elapsed.
   * Only one callback can be registered at a time; calling this again replaces
   * the previous registration.
   *
   * @param {() => void} cb
   */
  onExpire(cb) {
    _expireCallback = cb;
  },

  /**
   * Clear any existing timeout and start a fresh 3-second countdown.
   * When the countdown completes, the registered expiry callback is called.
   *
   * Requirement 4.5: "WHEN 3 seconds elapse after the last Pet, the App SHALL
   * reset Love_Streak to 0."
   */
  reset() {
    if (_timerId !== null) {
      clearTimeout(_timerId);
      _timerId = null;
    }

    _timerId = setTimeout(function () {
      _timerId = null;
      if (typeof _expireCallback === 'function') {
        _expireCallback();
      }
    }, STREAK_TIMEOUT_MS);
  },
};
