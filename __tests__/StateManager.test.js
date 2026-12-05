/**
 * Unit tests for StateManager.
 *
 * Sub-task 7.1
 *   - reset() zeroes counter, streak, and milestone set
 *   - loadFromPersistence() with no key initialises to defaults
 *
 * Validates: Requirements 6.2, 6.3, 7.3, 7.4
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { StateManager } from '../src/StateManager.js';
import { PersistenceLayer, STORAGE_KEY } from '../src/PersistenceLayer.js';

// Clear localStorage (and therefore PersistenceLayer) before every test so
// tests are fully independent.
beforeEach(() => {
  localStorage.clear();
  // Reset StateManager to known defaults so tests don't bleed into each other.
  StateManager.reset();
});

// ── reset() ───────────────────────────────────────────────────────────────────

describe('StateManager.reset()', () => {
  it('zeroes affectionCounter', () => {
    // Manually increment the counter, then reset.
    StateManager._incrementCounter();
    StateManager._incrementCounter();
    StateManager._incrementCounter();

    StateManager.reset();

    expect(StateManager.getState().affectionCounter).toBe(0);
  });

  it('zeroes loveStreak', () => {
    StateManager._incrementStreak();
    StateManager._incrementStreak();

    StateManager.reset();

    expect(StateManager.getState().loveStreak).toBe(0);
  });

  it('clears triggeredMilestones', () => {
    StateManager._addTriggeredMilestone(10);
    StateManager._addTriggeredMilestone(25);

    StateManager.reset();

    expect(StateManager.getState().triggeredMilestones).toEqual([]);
  });

  it('zeroes all fields together', () => {
    StateManager._incrementCounter();
    StateManager._incrementStreak();
    StateManager._addTriggeredMilestone(10);

    StateManager.reset();

    const state = StateManager.getState();
    expect(state.affectionCounter).toBe(0);
    expect(state.loveStreak).toBe(0);
    expect(state.triggeredMilestones).toEqual([]);
  });
});

// ── loadFromPersistence() — no localStorage key (Req 6.3) ────────────────────

describe('StateManager.loadFromPersistence() — no persisted data', () => {
  it('initialises affectionCounter to 0 when key is absent', () => {
    // localStorage is empty (cleared in beforeEach).
    StateManager.loadFromPersistence();

    expect(StateManager.getState().affectionCounter).toBe(0);
  });

  it('initialises triggeredMilestones to [] when key is absent', () => {
    StateManager.loadFromPersistence();

    expect(StateManager.getState().triggeredMilestones).toEqual([]);
  });

  it('initialises loveStreak to 0 when key is absent', () => {
    StateManager.loadFromPersistence();

    expect(StateManager.getState().loveStreak).toBe(0);
  });

  it('initialises to defaults when stored JSON is malformed', () => {
    localStorage.setItem(STORAGE_KEY, 'this is not json {{{{');

    StateManager.loadFromPersistence();

    const state = StateManager.getState();
    expect(state.affectionCounter).toBe(0);
    expect(state.triggeredMilestones).toEqual([]);
    expect(state.loveStreak).toBe(0);
  });
});

// ── loadFromPersistence() — valid persisted data (Req 6.2) ───────────────────

describe('StateManager.loadFromPersistence() — with persisted data', () => {
  it('restores affectionCounter from localStorage', () => {
    PersistenceLayer.save({ affectionCounter: 42, triggeredMilestones: [], isMuted: false });

    StateManager.loadFromPersistence();

    expect(StateManager.getState().affectionCounter).toBe(42);
  });

  it('restores triggeredMilestones from localStorage', () => {
    PersistenceLayer.save({ affectionCounter: 50, triggeredMilestones: [10, 25, 50], isMuted: false });

    StateManager.loadFromPersistence();

    expect(StateManager.getState().triggeredMilestones).toEqual([10, 25, 50]);
  });

  it('always initialises loveStreak to 0 regardless of persisted data', () => {
    // loveStreak is never stored; loading should always give 0.
    PersistenceLayer.save({ affectionCounter: 10, triggeredMilestones: [10], isMuted: false });

    StateManager.loadFromPersistence();

    expect(StateManager.getState().loveStreak).toBe(0);
  });
});

// ── getState() returns a copy, not a live reference ──────────────────────────

describe('StateManager.getState()', () => {
  it('returns a copy — mutating the returned object does not affect internal state', () => {
    StateManager._incrementCounter(); // counter = 1

    const snap1 = StateManager.getState();
    snap1.affectionCounter = 999; // mutate the copy

    const snap2 = StateManager.getState();
    expect(snap2.affectionCounter).toBe(1); // internal state unchanged
  });
});
