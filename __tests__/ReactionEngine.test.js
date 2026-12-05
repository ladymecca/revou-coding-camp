/**
 * ReactionEngine — property-based tests
 *
 * Feature: llama-love-club
 *
 * Property 2: Reactions never repeat consecutively
 * Property 8: Reaction selection is uniform over all nine types
 *
 * Uses fast-check (https://github.com/dubzzz/fast-check)
 * Run with: vitest run
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ReactionEngine, REACTION_TYPES } from '../src/ReactionEngine.js';

// ── Arbitrary helpers ─────────────────────────────────────────────────────────

/** Generates one of the nine valid ReactionType strings. */
const arbReaction = fc.constantFrom(...REACTION_TYPES);

/** Generates a ReactionType or null (representing "no previous reaction"). */
const arbPreviousOrNull = fc.oneof(arbReaction, fc.constant(null));

// ── Property 2: pick() never returns the previous reaction ────────────────────
// Feature: llama-love-club, Property 2: Reactions never repeat consecutively
// Validates: Requirements 1.5

describe('ReactionEngine.pick — Property 2: no consecutive identical reactions', () => {
  it('never returns the same reaction as `previous` for any valid previous value', () => {
    fc.assert(
      fc.property(arbReaction, (previous) => {
        const result = ReactionEngine.pick(previous);
        expect(result).not.toBe(previous);
      }),
      { numRuns: 200 },
    );
  });

  it('returns a valid reaction type when previous is null', () => {
    fc.assert(
      fc.property(fc.constant(null), (previous) => {
        const result = ReactionEngine.pick(previous);
        expect(REACTION_TYPES).toContain(result);
      }),
      { numRuns: 100 },
    );
  });

  it('always returns a member of the nine defined reaction types', () => {
    fc.assert(
      fc.property(arbPreviousOrNull, (previous) => {
        const result = ReactionEngine.pick(previous);
        expect(REACTION_TYPES).toContain(result);
      }),
      { numRuns: 200 },
    );
  });
});

// ── Property 8: all 9 types appear in every 100-call window ──────────────────
// Feature: llama-love-club, Property 8: Reaction selection is uniform over all nine types
// Validates: Requirements 1.2

describe('ReactionEngine.pick — Property 8: uniform distribution over all nine types', () => {
  it('produces all 9 reaction types within a window of 100 sequential picks', () => {
    // Run this property multiple times to guard against lucky streaks.
    fc.assert(
      fc.property(arbPreviousOrNull, (startPrevious) => {
        const seen = new Set();
        let prev = startPrevious;

        for (let i = 0; i < 100; i++) {
          const reaction = ReactionEngine.pick(prev);
          seen.add(reaction);
          prev = reaction;
        }

        // All 9 types must appear at least once.
        expect(seen.size).toBe(REACTION_TYPES.length);
      }),
      { numRuns: 50 },
    );
  });

  it('each reaction type appears at least once in 1000 sequential picks', () => {
    // Non-property sanity check: a single long run confirming no type is suppressed.
    const seen = new Set();
    let prev = null;
    for (let i = 0; i < 1000; i++) {
      const r = ReactionEngine.pick(prev);
      seen.add(r);
      prev = r;
    }
    for (const type of REACTION_TYPES) {
      expect(seen.has(type)).toBe(true);
    }
  });
});
