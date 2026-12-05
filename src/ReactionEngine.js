/**
 * ReactionEngine
 *
 * Owns the nine ReactionType constants, the MESSAGES pool per reaction,
 * and the pick() function that selects a random reaction that is never
 * the same as the previous one.
 *
 * Requirements: 1.2, 1.5
 */

// ── Reaction types ────────────────────────────────────────────────────────────

/** @typedef {'Happy'|'Blushing'|'Excited'|'Sleepy'|'Silly'|'Surprised'|'Love_Mode'|'Cheeky'|'Curious'} ReactionType */

export const REACTION_TYPES = /** @type {ReactionType[]} */ ([
  'Happy',
  'Blushing',
  'Excited',
  'Sleepy',
  'Silly',
  'Surprised',
  'Love_Mode',
  'Cheeky',
  'Curious',
]);

// ── Message pool (at least 2 strings per reaction) ────────────────────────────

/** @type {Record<ReactionType, string[]>} */
export const MESSAGES = {
  Happy:     ["You're the best! 🌟", "So happy! 💛", "This is my favorite! 🎉"],
  Blushing:  ["Oh stop it, you! 🌸", "You make me blush 💕", "Heehee~ 🌷"],
  Excited:   ["YAAAAY! 🎉", "I love this! ✨", "More! More! More! 🌈"],
  Sleepy:    ["Mmmm... zzzz 💤", "So cozy... 🌙", "Just five more minutes... 😴"],
  Silly:     ["Blehhhh! 😛", "Gotcha! 👅", "Silly llama says hi! 🤪"],
  Surprised: ["Whoa!! 😲", "Didn't see that coming! 💥", "Eek! 😱"],
  Love_Mode: ["I love you SO much! 💖💖💖", "Heart eyes forever! 😍", "You are my person! 💗"],
  Cheeky:    ["Hehe, got ya! 😏", "Wink wink~ 😉", "Cheeky llama strikes again! 😜"],
  Curious:   ["Hmm... what's that? 🤔", "Tell me more! 👂", "Investigating... 🔍"],
};

// ── ReactionEngine ─────────────────────────────────────────────────────────────

export const ReactionEngine = {
  /**
   * Pick a random ReactionType that is not the same as `previous`.
   * If the first random draw equals `previous`, one re-draw is performed.
   *
   * @param {ReactionType | null} previous - The last reaction applied, or null on the first pet.
   * @returns {ReactionType}
   */
  pick(previous) {
    const types = REACTION_TYPES;
    const idx = Math.floor(Math.random() * types.length);
    let result = types[idx];

    // Re-draw once if the result matches the previous reaction (Requirement 1.5).
    if (result === previous) {
      // Pick a different index by cycling +1 to guarantee a different value with O(1) work.
      const newIdx = (idx + 1 + Math.floor(Math.random() * (types.length - 1))) % types.length;
      result = types[newIdx];
    }

    return result;
  },

  /**
   * Return a random message string for the given reaction.
   *
   * @param {ReactionType} reaction
   * @returns {string}
   */
  getMessage(reaction) {
    const pool = MESSAGES[reaction];
    return pool[Math.floor(Math.random() * pool.length)];
  },
};
