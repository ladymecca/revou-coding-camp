/**
 * AnimationController — unit tests
 *
 * Feature: llama-love-club
 *
 * Task 11.1: AnimationController class removal
 *
 * Tests:
 *  - Reaction CSS class is removed after `animationend` fires (Req 3.10, 9.5)
 *  - Fallback setTimeout removes the class after 1300ms when animationend never fires (Req 1.6)
 *  - applyReducedMotion adds the .reaction-reduced class and removes it on animationend
 *  - applyReaction delegates to applyReducedMotion when reducedMotion = true
 *  - applyReaction delegates to apply when reducedMotion = false
 *
 * Run with: vitest run
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AnimationController } from '../src/AnimationController.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Create a minimal fake SVG element that behaves like a real DOM node
 * but lives entirely in memory so tests don't need a full jsdom #document.
 *
 * We use jsdom (the vitest default environment) so `document.createElement`
 * is available and the element correctly supports classList and event listeners.
 */
function makeLlamaEl() {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.id = 'llama-svg';
  document.body.appendChild(el);
  return el;
}

function removeLlamaEl(el) {
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
}

// ── Setup / teardown ──────────────────────────────────────────────────────────

let llamaEl;

beforeEach(() => {
  llamaEl = makeLlamaEl();
  // Always use full-motion mode unless a specific test overrides it.
  AnimationController.reducedMotion = false;
  vi.useFakeTimers();
});

afterEach(() => {
  removeLlamaEl(llamaEl);
  vi.useRealTimers();
});

// ── Task 11.1 — class is removed after animationend fires ─────────────────────

describe('AnimationController.apply — class removed on animationend', () => {
  it('adds the correct reaction class immediately', () => {
    AnimationController.apply('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(true);
  });

  it('removes the reaction class when animationend fires on the element', () => {
    AnimationController.apply('Excited', llamaEl);
    expect(llamaEl.classList.contains('reaction-excited')).toBe(true);

    // Simulate the CSS animationend event.
    const event = new Event('animationend', { bubbles: true });
    llamaEl.dispatchEvent(event);

    expect(llamaEl.classList.contains('reaction-excited')).toBe(false);
  });

  it('removes the class only once even if animationend fires multiple times', () => {
    AnimationController.apply('Blushing', llamaEl);

    const event = new Event('animationend', { bubbles: true });
    llamaEl.dispatchEvent(event);
    llamaEl.dispatchEvent(event); // second fire should be a no-op

    expect(llamaEl.classList.contains('reaction-blushing')).toBe(false);
  });

  it('lowercases the reaction name when building the class name', () => {
    AnimationController.apply('Love_Mode', llamaEl);
    expect(llamaEl.classList.contains('reaction-love_mode')).toBe(true);
  });

  it('removes an already-active reaction class before adding the new one', () => {
    // Apply a first reaction and do NOT fire animationend (it's still active).
    AnimationController.apply('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(true);

    // Apply a second reaction — the first class must disappear.
    AnimationController.apply('Curious', llamaEl);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(false);
    expect(llamaEl.classList.contains('reaction-curious')).toBe(true);
  });
});

// ── Task 11.1 — fallback setTimeout removes the class after 1300ms ────────────

describe('AnimationController.apply — 1300ms fallback when animationend never fires', () => {
  it('class is still present before 1300ms elapses', () => {
    AnimationController.apply('Sleepy', llamaEl);
    vi.advanceTimersByTime(1299);
    expect(llamaEl.classList.contains('reaction-sleepy')).toBe(true);
  });

  it('removes the reaction class after exactly 1300ms without animationend', () => {
    AnimationController.apply('Sleepy', llamaEl);
    vi.advanceTimersByTime(1300);
    expect(llamaEl.classList.contains('reaction-sleepy')).toBe(false);
  });

  it('cancels the fallback timer when animationend fires first', () => {
    // If animationend fires, the timeout should be cleared and the class
    // removed immediately (not after 1300ms).
    AnimationController.apply('Silly', llamaEl);

    const event = new Event('animationend', { bubbles: true });
    llamaEl.dispatchEvent(event);
    expect(llamaEl.classList.contains('reaction-silly')).toBe(false);

    // Advance past 1300ms — class should still be absent (timeout was cancelled).
    vi.advanceTimersByTime(1300);
    expect(llamaEl.classList.contains('reaction-silly')).toBe(false);
  });
});

// ── applyReducedMotion — adds .reaction-reduced and removes on animationend ───

describe('AnimationController.applyReducedMotion', () => {
  it('adds the .reaction-reduced class', () => {
    AnimationController.applyReducedMotion('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-reduced')).toBe(true);
  });

  it('removes .reaction-reduced when animationend fires', () => {
    AnimationController.applyReducedMotion('Curious', llamaEl);

    const event = new Event('animationend', { bubbles: true });
    llamaEl.dispatchEvent(event);

    expect(llamaEl.classList.contains('reaction-reduced')).toBe(false);
  });

  it('removes .reaction-reduced via the 1300ms fallback when animationend never fires', () => {
    AnimationController.applyReducedMotion('Surprised', llamaEl);
    vi.advanceTimersByTime(1300);
    expect(llamaEl.classList.contains('reaction-reduced')).toBe(false);
  });

  it('does NOT add the full transform reaction class', () => {
    AnimationController.applyReducedMotion('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(false);
  });
});

// ── applyReaction — delegates based on reducedMotion flag ─────────────────────

describe('AnimationController.applyReaction', () => {
  it('calls apply() when reducedMotion is false', () => {
    AnimationController.reducedMotion = false;
    AnimationController.applyReaction('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(true);
    expect(llamaEl.classList.contains('reaction-reduced')).toBe(false);
  });

  it('calls applyReducedMotion() when reducedMotion is true', () => {
    AnimationController.reducedMotion = true;
    AnimationController.applyReaction('Happy', llamaEl);
    expect(llamaEl.classList.contains('reaction-reduced')).toBe(true);
    expect(llamaEl.classList.contains('reaction-happy')).toBe(false);
  });
});
