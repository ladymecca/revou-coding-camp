/**
 * PersistenceLayer
 *
 * Reads and writes app state to localStorage under the key 'llamaLoveClub'.
 *
 * PersistedState schema:
 *   {
 *     affectionCounter:    number,       // ≥ 0, integer
 *     triggeredMilestones: number[],     // array of threshold values already reached
 *     isMuted:             boolean,      // audio mute preference
 *   }
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4, 12.15, 12.16
 */

export const STORAGE_KEY = 'llamaLoveClub';

export const PersistenceLayer = {
  /**
   * Serialize and write state to localStorage.
   * Silently swallows errors (e.g. private-browsing quota failures).
   *
   * @param {{ affectionCounter: number, triggeredMilestones: number[], isMuted?: boolean }} state
   */
  save(state) {
    try {
      const payload = {
        affectionCounter:    state.affectionCounter,
        triggeredMilestones: state.triggeredMilestones,
        isMuted:             typeof state.isMuted === 'boolean' ? state.isMuted : false,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // localStorage may be unavailable; app continues in-memory.
    }
  },

  /**
   * Read and deserialize state from localStorage.
   *
   * Returns null when:
   *   - the key is absent,
   *   - the stored value is not valid JSON,
   *   - `affectionCounter` is not a number, or
   *   - `triggeredMilestones` is not an array.
   *
   * `isMuted` defaults to false when absent from the stored object.
   *
   * @returns {{ affectionCounter: number, triggeredMilestones: number[], isMuted: boolean } | null}
   */
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return null;

      const parsed = JSON.parse(raw);

      // Validate required fields.
      if (typeof parsed.affectionCounter !== 'number') return null;
      if (!Array.isArray(parsed.triggeredMilestones))  return null;

      return {
        affectionCounter:    parsed.affectionCounter,
        triggeredMilestones: parsed.triggeredMilestones,
        isMuted:             typeof parsed.isMuted === 'boolean' ? parsed.isMuted : false,
      };
    } catch (_) {
      return null;
    }
  },
};
