/**
 * Tests for AudioEngine module.
 *
 * Sub-task 20.1 — Property 10: Muted AudioEngine creates no oscillator nodes
 *   Validates: Requirements 12.15
 *
 * Sub-task 20.2 — Property 9: AudioEngine never plays before user gesture
 *   Validates: Requirements 12.17
 *
 * Sub-task 20.3 — Unit test: mute preference persistence across reload
 *   Validates: Requirements 12.15, 12.16
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { AudioEngine } from '../src/AudioEngine.js';
import { PersistenceLayer } from '../src/PersistenceLayer.js';

// ── All valid event names that AudioEngine.play() accepts ─────────────────────
const ALL_EVENTS = [
  'pet', 'Happy', 'Blushing', 'Excited', 'Sleepy',
  'Silly', 'Surprised', 'Love_Mode', 'Cheeky', 'Curious', 'milestone',
];

// ── OscillatorNode / AudioContext stub ────────────────────────────────────────
//
// jsdom does not ship a real Web Audio API implementation, so we stub
// AudioContext at the global level and track calls to `createOscillator`.

function buildAudioContextStub() {
  const oscInstances = [];

  // Use a regular function so it's safe to call with or without `new`.
  // vi.fn wrapping a regular function is compatible with spy tracking.
  const oscFactory = function() {
    const osc = {
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        value: 440,
      },
      connect: vi.fn(),
      start:   vi.fn(),
      stop:    vi.fn(),
      disconnect: vi.fn(),
    };
    oscInstances.push(osc);
    return osc;
  };
  const OscStub = vi.fn(oscFactory);

  const gainFactory = function() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        value: 1,
      },
      connect: vi.fn(),
    };
  };
  const GainStub = vi.fn(gainFactory);

  const ctxStub = {
    currentTime: 0,
    destination: {},
    createOscillator: OscStub,
    createGain:       GainStub,
    _oscInstances:    oscInstances,
    _OscStub:         OscStub,
  };

  return ctxStub;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Simulate a successful AudioEngine.init() by injecting a stub AudioContext.
 * We override the global AudioContext so the real init() path creates our stub.
 *
 * IMPORTANT: `new SomeClass()` in JS ignores the return value of an arrow
 * function when used as a constructor — we must use a regular function so the
 * stub object is returned properly via the constructor override pattern.
 */
function initWithStub() {
  const stub = buildAudioContextStub();
  // Using a regular function (not an arrow) so `new AudioContext()` returns `stub`.
  global.AudioContext = function AudioContext() { return stub; };
  AudioEngine.init();
  return stub;
}

// ── Setup / teardown ──────────────────────────────────────────────────────────

beforeEach(() => {
  // Reset AudioEngine to pristine state before every test.
  AudioEngine._reset();
  // Reset localStorage.
  localStorage.clear();
  // Remove any AudioContext mock from previous test.
  delete global.AudioContext;
});

// ═════════════════════════════════════════════════════════════════════════════
// Property 9 — AudioEngine never plays before user gesture (sub-task 20.2)
// Feature: llama-love-club, Property 9: AudioEngine never plays sound before a user gesture
// ═════════════════════════════════════════════════════════════════════════════

describe('AudioEngine — Property 9: no audio before user gesture', () => {
  it('play() before init() does not instantiate AudioContext', () => {
    // Track whether AudioContext was newed up.
    let ctxCreated = false;
    global.AudioContext = function AudioContext() {
      ctxCreated = true;
      return buildAudioContextStub();
    };

    fc.assert(
      fc.property(fc.constantFrom(...ALL_EVENTS), (event) => {
        // Reset between iterations.
        AudioEngine._reset();
        ctxCreated = false;

        // Call play() without ever calling init().
        AudioEngine.play(event);

        // No AudioContext should have been constructed.
        expect(ctxCreated).toBe(false);
        expect(AudioEngine._getAudioCtx()).toBeNull();
        expect(AudioEngine._getUserGestureReceived()).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('play() before init() creates no OscillatorNode', () => {
    let oscCreated = false;
    const fakeCtx = {
      currentTime: 0,
      destination: {},
      createOscillator: function() { oscCreated = true; return {}; },
      createGain: function() { return { gain: { setValueAtTime: function(){}, linearRampToValueAtTime: function(){} }, connect: function() {} }; },
    };
    global.AudioContext = function AudioContext() { return fakeCtx; };

    fc.assert(
      fc.property(fc.constantFrom(...ALL_EVENTS), (event) => {
        AudioEngine._reset();
        oscCreated = false;

        // play() without init() — must be a no-op.
        AudioEngine.play(event);

        expect(oscCreated).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Property 10 — Muted AudioEngine creates no oscillator nodes (sub-task 20.1)
// Feature: llama-love-club, Property 10: Muted AudioEngine creates no oscillator nodes
// ═════════════════════════════════════════════════════════════════════════════

describe('AudioEngine — Property 10: muted engine creates no OscillatorNodes', () => {
  it('play() with isMuted=true never calls createOscillator()', () => {
    fc.assert(
      fc.property(fc.constantFrom(...ALL_EVENTS), (event) => {
        // Fresh state each iteration.
        AudioEngine._reset();
        const stub = initWithStub();

        // Mute *after* init so init itself succeeds.
        AudioEngine.setMuted(true);
        expect(AudioEngine.isMuted()).toBe(true);

        // Reset call counts so only the play() invocation is tracked.
        stub._OscStub.mockClear();

        AudioEngine.play(event);

        // createOscillator should never have been called.
        expect(stub._OscStub).not.toHaveBeenCalled();
      }),
      { numRuns: 100 },
    );
  });

  it('play() with isMuted=false does call createOscillator() for known events', () => {
    // Sanity check: when unmuted, sound IS synthesised.
    // Build the stub and inject it, then call init() manually to avoid any
    // stale state from earlier property test iterations.
    const stub = buildAudioContextStub();
    global.AudioContext = function AudioContext() { return stub; };

    // init() must be called with a clean slate (beforeEach already ran _reset()).
    expect(AudioEngine._getAudioCtx()).toBeNull();
    AudioEngine.init();
    expect(AudioEngine._getAudioCtx()).toBe(stub);

    // Ensure not muted.
    AudioEngine.setMuted(false);
    expect(AudioEngine.isMuted()).toBe(false);

    // Clear call counters accumulated during setMuted (no osc calls expected there,
    // but clear anyway for a clean baseline).
    stub._OscStub.mockClear();

    // 'pet' is the simplest single-oscillator sound — one OscillatorNode created.
    AudioEngine.play('pet');
    expect(stub._OscStub).toHaveBeenCalled();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Unit test — Mute preference persists across reload (sub-task 20.3)
// ═════════════════════════════════════════════════════════════════════════════

describe('AudioEngine — Unit: mute preference persists across reload', () => {
  it('setMuted(true) → save → load → isMuted() returns true', () => {
    // Simulate an initialised engine with an in-memory AudioContext stub.
    const stub = buildAudioContextStub();
    global.AudioContext = function AudioContext() { return stub; };
    AudioEngine.init();

    // Mute the engine — this internally calls PersistenceLayer.save().
    AudioEngine.setMuted(true);
    expect(AudioEngine.isMuted()).toBe(true);

    // Verify the preference was written to localStorage.
    const saved = PersistenceLayer.load();
    expect(saved).not.toBeNull();
    expect(saved.isMuted).toBe(true);

    // Simulate a page reload: reset the in-memory flag and restore from storage.
    AudioEngine._reset();
    expect(AudioEngine.isMuted()).toBe(false); // should be default after _reset

    AudioEngine.restoreFromPersistence();
    expect(AudioEngine.isMuted()).toBe(true);  // restored from localStorage
  });

  it('setMuted(false) persists false', () => {
    const stub = buildAudioContextStub();
    global.AudioContext = function AudioContext() { return stub; };
    AudioEngine.init();

    // Start muted, then unmute.
    AudioEngine.setMuted(true);
    AudioEngine.setMuted(false);
    expect(AudioEngine.isMuted()).toBe(false);

    const saved = PersistenceLayer.load();
    expect(saved).not.toBeNull();
    expect(saved.isMuted).toBe(false);

    AudioEngine._reset();
    AudioEngine.restoreFromPersistence();
    expect(AudioEngine.isMuted()).toBe(false);
  });

  it('restoreFromPersistence() defaults to false when key is absent', () => {
    // No data in localStorage.
    AudioEngine._reset();
    AudioEngine.restoreFromPersistence();
    expect(AudioEngine.isMuted()).toBe(false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Unit test — AudioEngine.init() error handling (Req 12.18)
// ═════════════════════════════════════════════════════════════════════════════

describe('AudioEngine — Unit: init() error handling', () => {
  it('sets audioDisabled when AudioContext constructor throws', () => {
    global.AudioContext = function AudioContext() { throw new Error('Not allowed'); };

    AudioEngine.init();

    expect(AudioEngine._getUserGestureReceived()).toBe(false);
    expect(AudioEngine._getAudioDisabled()).toBe(true);
    expect(AudioEngine._getAudioCtx()).toBeNull();
  });

  it('play() after a failed init() is a no-op (no throw)', () => {
    global.AudioContext = function AudioContext() { throw new Error('Not allowed'); };
    AudioEngine.init();

    // Should not throw even though audioDisabled is true.
    expect(() => AudioEngine.play('pet')).not.toThrow();
  });

  it('subsequent init() calls after success are no-ops', () => {
    let callCount = 0;
    const stub = buildAudioContextStub();
    global.AudioContext = function AudioContext() {
      callCount++;
      return stub;
    };

    const firstCtx = (() => { AudioEngine.init(); return AudioEngine._getAudioCtx(); })();

    // Second call should not replace the existing context.
    AudioEngine.init();

    expect(AudioEngine._getAudioCtx()).toBe(firstCtx);
    // AudioContext constructor should only have been called once.
    expect(callCount).toBe(1);
  });
});
