/**
 * ParticleSystem — unit tests
 *
 * Feature: llama-love-club
 *
 * Task 12.1: particle DOM cleanup
 *
 * Tests:
 *  - Particle <span> elements are removed from the DOM after animationend fires (Req 11.1, 11.3)
 *  - Fallback setTimeout removes particles after 1600ms if animationend never fires (Req 11.3)
 *  - Each particle has random horizontal drift within ±40px (Req 11.2)
 *  - Particles use one of the three supported emoji types (Req 11.4)
 *  - spawn() appends exactly `count` elements to document.body (Req 1.4)
 *  - startLoveModeBurst() calls spawn repeatedly and stops after 2 seconds (Req 11.5)
 *
 * Run with: vitest run
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ParticleSystem } from '../src/ParticleSystem.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Return all .particle spans currently in document.body. */
function getParticles(doc = document) {
  return Array.from(doc.body.querySelectorAll('span.particle'));
}

/** Fire a synthetic animationend event on an element. */
function fireAnimationEnd(el) {
  el.dispatchEvent(new Event('animationend', { bubbles: false }));
}

// ── Setup / teardown ──────────────────────────────────────────────────────────

beforeEach(() => {
  // Remove any leftover particles from prior tests.
  document.body.innerHTML = '';
  ParticleSystem.stopLoveModeBurst();
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.innerHTML = '';
  ParticleSystem.stopLoveModeBurst();
  vi.useRealTimers();
});

// ── Task 12.1 — particle removed after animationend ──────────────────────────

describe('ParticleSystem.spawn — DOM cleanup on animationend', () => {
  it('appends exactly count <span> elements to the body', () => {
    ParticleSystem.spawn({ x: 100, y: 200 }, 3);
    expect(getParticles()).toHaveLength(3);
  });

  it('removes a particle span from the DOM when animationend fires', () => {
    ParticleSystem.spawn({ x: 100, y: 200 }, 1);
    const [span] = getParticles();
    expect(span.parentNode).not.toBeNull();

    fireAnimationEnd(span);

    expect(span.parentNode).toBeNull();
  });

  it('removes all spawned spans when animationend fires on each', () => {
    ParticleSystem.spawn({ x: 50, y: 50 }, 4);
    const spans = getParticles();
    expect(spans).toHaveLength(4);

    spans.forEach(fireAnimationEnd);

    expect(getParticles()).toHaveLength(0);
  });

  it('does not double-remove a span if animationend fires twice', () => {
    // This should not throw.
    ParticleSystem.spawn({ x: 0, y: 0 }, 1);
    const [span] = getParticles();

    fireAnimationEnd(span);
    expect(() => fireAnimationEnd(span)).not.toThrow();
  });
});

// ── Task 12.1 — fallback setTimeout removes particles after 1600ms ────────────

describe('ParticleSystem.spawn — 1600ms fallback cleanup', () => {
  it('span is still in the DOM before 1600ms without animationend', () => {
    ParticleSystem.spawn({ x: 100, y: 100 }, 1);
    vi.advanceTimersByTime(1599);
    expect(getParticles()).toHaveLength(1);
  });

  it('removes the span after exactly 1600ms if animationend never fires', () => {
    ParticleSystem.spawn({ x: 100, y: 100 }, 1);
    vi.advanceTimersByTime(1600);
    expect(getParticles()).toHaveLength(0);
  });

  it('cancels the fallback timer when animationend fires first', () => {
    ParticleSystem.spawn({ x: 100, y: 100 }, 1);
    const [span] = getParticles();

    fireAnimationEnd(span);
    expect(span.parentNode).toBeNull();

    // Advancing past 1600ms should not throw or cause problems.
    vi.advanceTimersByTime(1600);
    expect(getParticles()).toHaveLength(0);
  });

  it('removes all spans via fallback when no animationend fires', () => {
    ParticleSystem.spawn({ x: 0, y: 0 }, 5);
    expect(getParticles()).toHaveLength(5);

    vi.advanceTimersByTime(1600);
    expect(getParticles()).toHaveLength(0);
  });
});

// ── Particle properties ───────────────────────────────────────────────────────

describe('ParticleSystem.spawn — particle properties', () => {
  it('each particle uses one of the three supported emoji types', () => {
    ParticleSystem.spawn({ x: 120, y: 180 }, 20);
    const spans = getParticles();
    spans.forEach(span => {
      expect(ParticleSystem.PARTICLE_TYPES).toContain(span.textContent);
    });
  });

  it('applies the .particle CSS class to every span', () => {
    ParticleSystem.spawn({ x: 0, y: 0 }, 3);
    getParticles().forEach(span => {
      expect(span.classList.contains('particle')).toBe(true);
    });
  });

  it('positions each particle with position:fixed', () => {
    ParticleSystem.spawn({ x: 100, y: 200 }, 3);
    getParticles().forEach(span => {
      expect(span.style.position).toBe('fixed');
    });
  });

  it('sets horizontal drift within ±40px of the origin x', () => {
    const originX = 150;
    ParticleSystem.spawn({ x: originX, y: 100 }, 50);
    getParticles().forEach(span => {
      const left = parseFloat(span.style.left);
      expect(left).toBeGreaterThanOrEqual(originX - 40);
      expect(left).toBeLessThanOrEqual(originX + 40);
    });
  });

  it('sets animation duration between 800ms and 1500ms', () => {
    ParticleSystem.spawn({ x: 0, y: 0 }, 30);
    getParticles().forEach(span => {
      const ms = parseFloat(span.style.animationDuration);
      expect(ms).toBeGreaterThanOrEqual(800);
      expect(ms).toBeLessThanOrEqual(1500);
    });
  });
});

// ── Love Mode burst ────────────────────────────────────────────────────────────

describe('ParticleSystem.startLoveModeBurst', () => {
  it('spawns particles immediately on the first interval tick', () => {
    ParticleSystem.startLoveModeBurst({ x: 120, y: 180 });
    // Advance one tick to trigger the first interval callback.
    vi.advanceTimersByTime(100);
    expect(getParticles().length).toBeGreaterThan(0);
  });

  it('spawns particles multiple times over the 2-second window', () => {
    ParticleSystem.startLoveModeBurst({ x: 120, y: 180 });
    // Advance 1000ms (10 ticks of 100ms each) — still within the 2s window.
    vi.advanceTimersByTime(1000);
    // 10 × LOVE_MODE_SPAWN_COUNT particles should be in the DOM
    // (assuming no animationend has fired for any of them yet).
    expect(getParticles().length).toBeGreaterThanOrEqual(
      ParticleSystem.LOVE_MODE_SPAWN_COUNT * 10
    );
  });

  it('stops spawning after 2000ms', () => {
    ParticleSystem.startLoveModeBurst({ x: 120, y: 180 });
    // Run the full 2000ms so the auto-stop fires.
    vi.advanceTimersByTime(2000);
    const countAt2s = getParticles().length;

    // Advance another 500ms — no new particles should have been added.
    vi.advanceTimersByTime(500);
    // Particles should not have grown (some may have been removed by fallback).
    expect(getParticles().length).toBeLessThanOrEqual(countAt2s);
  });

  it('stopLoveModeBurst() halts spawning immediately', () => {
    ParticleSystem.startLoveModeBurst({ x: 0, y: 0 });
    vi.advanceTimersByTime(300); // 3 ticks
    ParticleSystem.stopLoveModeBurst();
    const countAfterStop = getParticles().length;

    vi.advanceTimersByTime(500); // 5 more potential ticks
    // No new particles should have been added after stop.
    expect(getParticles().length).toBeLessThanOrEqual(countAfterStop);
  });
});
