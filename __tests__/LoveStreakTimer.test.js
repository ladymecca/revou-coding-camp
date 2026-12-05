/**
 * Tests for LoveStreakTimer.
 *
 * Sub-task 14.1 — Property 7: Love Streak resets after 3-second idle
 *   Use fast-check with fake timers to generate arbitrary streak values > 0;
 *   assert the expiry callback fires exactly once after 3000 ms.
 *
 * Unit tests:
 *   - reset() cancels any previous timer (calling reset() twice within 3 s
 *     only fires the callback once, 3 s after the second reset).
 *   - Callback is not called if reset() is called again before 3 s elapses.
 *
 * // Feature: llama-love-club, Property 7: Love Streak resets after 3-second idle
 *
 * Validates: Requirements 4.4, 4.5
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { LoveStreakTimer, STREAK_TIMEOUT_MS } from '../src/LoveStreakTimer.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Reset the module's internal timer state between tests by calling reset()
 * with no registered callback (the timer fires harmlessly) or by simply
 * re-registering a no-op callback.  The important thing is that no stale
 * timer from a previous test can fire into the next test's callback.
 */
function clearTimerState() {
  LoveStreakTimer.onExpire(null);
  // If a timer is running, let it expire harmlessly — fake timers make this
  // free; we just advance past the deadline.
  vi.runAllTimers();
}

// ── Setup / Teardown ──────────────────────────────────────────────────────────

beforeEach(() => {
  vi.useFakeTimers();
  clearTimerState();
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Property test (Property 7) ────────────────────────────────────────────────

describe('Property 7 — Love Streak resets after 3-second idle', () => {
  /**
   * **Validates: Requirements 4.5**
   *
   * For any streak value > 0, the expiry callback (which would zero the
   * streak) must fire after exactly 3000 ms and not before.
   *
   * // Feature: llama-love-club, Property 7: Love Streak resets after 3-second idle
   */
  it('expiry callback fires after exactly 3000 ms for any streak value > 0', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary streak values > 0 (models a non-zero Love Streak)
        fc.integer({ min: 1, max: 10_000 }),
        (streakValue) => {
          // Track a simulated streak that starts at streakValue.
          let currentStreak = streakValue;
          const callback = vi.fn(() => { currentStreak = 0; });

          LoveStreakTimer.onExpire(callback);
          LoveStreakTimer.reset();

          // Callback must NOT have fired yet (timer is still live).
          expect(callback).not.toHaveBeenCalled();
          expect(currentStreak).toBe(streakValue);

          // Advance time to just before the deadline — still no call.
          vi.advanceTimersByTime(STREAK_TIMEOUT_MS - 1);
          expect(callback).not.toHaveBeenCalled();

          // Advance the final 1 ms — callback must fire now.
          vi.advanceTimersByTime(1);
          expect(callback).toHaveBeenCalledTimes(1);
          expect(currentStreak).toBe(0);

          // Reset for the next iteration (clean up timer state).
          clearTimerState();
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Unit tests ────────────────────────────────────────────────────────────────

describe('LoveStreakTimer — unit tests', () => {
  it('calling reset() twice within 3 s fires the callback only once, 3 s after the second reset', () => {
    const callback = vi.fn();
    LoveStreakTimer.onExpire(callback);

    // First reset at t=0.
    LoveStreakTimer.reset();

    // Advance 1500 ms (halfway) — no fire yet.
    vi.advanceTimersByTime(1500);
    expect(callback).not.toHaveBeenCalled();

    // Second reset at t=1500 ms — cancels the first timer.
    LoveStreakTimer.reset();

    // Advance another 2999 ms (t=4499): total elapsed since second reset is
    // 2999 ms, still before the 3000 ms deadline — callback must NOT fire.
    vi.advanceTimersByTime(2999);
    expect(callback).not.toHaveBeenCalled();

    // Advance the final 1 ms (t=4500): exactly 3 s after the second reset.
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('callback is not called if reset() is called again before 3 s elapses', () => {
    const callback = vi.fn();
    LoveStreakTimer.onExpire(callback);

    // Start the timer.
    LoveStreakTimer.reset();

    // Advance 1000 ms, then reset again (simulating rapid petting).
    vi.advanceTimersByTime(1000);
    LoveStreakTimer.reset();

    // Advance another 1000 ms (only 1000 ms since last reset) — no call.
    vi.advanceTimersByTime(1000);
    LoveStreakTimer.reset();

    // Advance another 2900 ms (still < 3000 ms since last reset) — no call.
    vi.advanceTimersByTime(2900);
    expect(callback).not.toHaveBeenCalled();

    // Let the final 100 ms + a tick pass — callback fires exactly once.
    vi.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('callback fires only once even after the timer has fully elapsed', () => {
    const callback = vi.fn();
    LoveStreakTimer.onExpire(callback);

    LoveStreakTimer.reset();
    vi.advanceTimersByTime(STREAK_TIMEOUT_MS + 1000); // well past the deadline

    // The callback should have been called exactly once.
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('no callback is called when onExpire has not been registered', () => {
    // Registering null and then resetting must not throw.
    LoveStreakTimer.onExpire(null);
    expect(() => {
      LoveStreakTimer.reset();
      vi.advanceTimersByTime(STREAK_TIMEOUT_MS + 1);
    }).not.toThrow();
  });
});
