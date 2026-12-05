/**
 * StateManager
 *
 * Owns the runtime app state and coordinates with PersistenceLayer.
 *
 * AppState (runtime):
 *   {
 *     affectionCounter:    number,       // ≥ 0, integer
 *     triggeredMilestones: number[],     // threshold values already reached
 *     loveStreak:          number,       // ≥ 0, integer (not persisted)
 *   }
 *
 * Requirements: 6.2, 6.3, 7.3, 7.4
 */

import { PersistenceLayer } from './PersistenceLayer.js';

/** Default / zeroed app state. */
function defaultState() {
  return {
    affectionCounter:    0,
    triggeredMilestones: [],
    loveStreak:          0,
  };
}

let appState = defaultState();

export const StateManager = {
  /**
   * Restore state from localStorage via PersistenceLayer.
   * Falls back to defaults when nothing is stored or data is malformed.
   * loveStreak is always initialised to 0 (it is never persisted).
   *
   * Requirements: 6.2, 6.3
   */
  loadFromPersistence() {
    const saved = PersistenceLayer.load();
    if (saved !== null) {
      appState = {
        affectionCounter:    saved.affectionCounter,
        triggeredMilestones: Array.isArray(saved.triggeredMilestones)
          ? [...saved.triggeredMilestones]
          : [],
        loveStreak: 0,
      };
    } else {
      appState = defaultState();
    }
  },

  /**
   * Return a shallow copy of the current app state.
   */
  getState() {
    return {
      affectionCounter:    appState.affectionCounter,
      triggeredMilestones: [...appState.triggeredMilestones],
      loveStreak:          appState.loveStreak,
    };
  },

  /**
   * Zero the counter, streak, and milestone set.
   * Does NOT call PersistenceLayer — the caller is responsible for saving.
   *
   * Requirements: 7.3, 7.4
   */
  reset() {
    appState = defaultState();
  },

  // ── Internal helpers (exposed for orchestration in later tasks) ────────────

  /** Increment affection counter by 1. */
  _incrementCounter() {
    appState.affectionCounter += 1;
  },

  /** Increment love streak by 1. */
  _incrementStreak() {
    appState.loveStreak += 1;
  },

  /** Reset love streak to 0 (called by LoveStreakTimer on expiry). */
  _resetStreak() {
    appState.loveStreak = 0;
  },

  /** Mark a milestone threshold as triggered. */
  _addTriggeredMilestone(threshold) {
    if (!appState.triggeredMilestones.includes(threshold)) {
      appState.triggeredMilestones.push(threshold);
    }
  },
};
