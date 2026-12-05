/**
 * Property-based and unit tests for PersistenceLayer.
 *
 * Sub-task 6.1 — Property 4: Persistence round-trip preserves state
 *   Validates: Requirements 6.1, 6.2, 6.4
 *
 * Sub-task 6.2 — Property 5: Malformed persistence data produces default state
 *   Validates: Requirements 6.3
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { PersistenceLayer, STORAGE_KEY } from '../src/PersistenceLayer.js';

// ── Minimal localStorage stub for the Node/jsdom environment ─────────────────
// Vitest runs in jsdom by default, which provides localStorage — but we reset
// it before each test to prevent cross-test contamination.

beforeEach(() => {
  localStorage.clear();
});

// ── Arbitraries ───────────────────────────────────────────────────────────────

/**
 * Generates a valid AppState (the subset that is persisted).
 * affectionCounter: non-negative safe integer
 * triggeredMilestones: a sub-array of [10, 25, 50, 100]
 * isMuted: boolean
 */
const validStateArb = fc.record({
  affectionCounter:    fc.nat({ max: Number.MAX_SAFE_INTEGER }),
  triggeredMilestones: fc.subarray([10, 25, 50, 100]),
  isMuted:             fc.boolean(),
});

// ── Property 4 — round-trip preserves state ───────────────────────────────────
// Feature: llama-love-club, Property 4: Persistence round-trip preserves state

describe('PersistenceLayer — Property 4: round-trip preserves state', () => {
  it('save() then load() returns an equivalent state object', () => {
    fc.assert(
      fc.property(validStateArb, (state) => {
        PersistenceLayer.save(state);
        const restored = PersistenceLayer.load();

        expect(restored).not.toBeNull();
        expect(restored.affectionCounter).toBe(state.affectionCounter);
        expect(restored.triggeredMilestones).toEqual(state.triggeredMilestones);
        expect(restored.isMuted).toBe(state.isMuted);
      }),
      { numRuns: 100 },
    );
  });

  it('load() with no key present returns null', () => {
    expect(PersistenceLayer.load()).toBeNull();
  });
});

// ── Property 5 — malformed data produces null ─────────────────────────────────
// Feature: llama-love-club, Property 5: Malformed persistence data produces default state

describe('PersistenceLayer — Property 5: malformed data produces null', () => {
  it('returns null for arbitrary non-JSON strings', () => {
    // Strings that are unlikely to be valid JSON (pure printable ASCII, not starting with { or [)
    const nonJsonArb = fc
      .string({ minLength: 1, maxLength: 200 })
      .filter((s) => {
        try { JSON.parse(s); return false; }
        catch (_) { return true; }
      });

    fc.assert(
      fc.property(nonJsonArb, (badString) => {
        localStorage.setItem(STORAGE_KEY, badString);
        expect(PersistenceLayer.load()).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('returns null when affectionCounter is missing or not a number', () => {
    const noCounterArb = fc.record({
      // affectionCounter intentionally omitted or replaced with a non-number
      affectionCounter:    fc.oneof(fc.string(), fc.boolean(), fc.constant(null), fc.constant(undefined)),
      triggeredMilestones: fc.array(fc.integer()),
      isMuted:             fc.boolean(),
    });

    fc.assert(
      fc.property(noCounterArb, (badState) => {
        // Store the object as valid JSON but with bad affectionCounter
        const toStore = { ...badState };
        // If affectionCounter is undefined, JSON.stringify omits the key — that's what we want
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
        expect(PersistenceLayer.load()).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('returns null when triggeredMilestones is missing or not an array', () => {
    const noMilestonesArb = fc.record({
      affectionCounter:    fc.nat(),
      triggeredMilestones: fc.oneof(fc.string(), fc.boolean(), fc.integer(), fc.constant(null)),
      isMuted:             fc.boolean(),
    });

    fc.assert(
      fc.property(noMilestonesArb, (badState) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(badState));
        expect(PersistenceLayer.load()).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('defaults isMuted to false when the field is absent', () => {
    // Store a valid state that has no isMuted key
    const state = { affectionCounter: 5, triggeredMilestones: [10] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    const restored = PersistenceLayer.load();
    expect(restored).not.toBeNull();
    expect(restored.isMuted).toBe(false);
  });
});
