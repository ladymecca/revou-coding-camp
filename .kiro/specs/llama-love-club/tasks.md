# Implementation Plan: Llama Love Club

## Overview

Build a single-page clicker app as one `index.html` file with inline CSS and JavaScript. Tasks are ordered so each step produces working, integrated code — no orphaned modules. The JavaScript is organised as an IIFE with named sub-modules matching the design's module breakdown.

## Tasks

- [x] 1. Scaffold HTML structure and load external dependencies
  - Create `index.html` with `<!DOCTYPE html>`, `<meta>` viewport, Tailwind CSS CDN `<script>`, Google Fonts `<link>` for Nunito, and CSS custom properties for the color palette (`#FFDEE9`, `#B5FFFC`, `#FFF8E7`, `#E6D5FF`, `#C8E6C9`, `#A67C68`)
  - Add the root `#app` container, `#title-area` with heading "Llama Love Club" and subtitle "A little love goes a long way ♡", empty `#llama-container`, and empty `#stats-bar`
  - Apply `font-family: 'Nunito', system-ui, sans-serif` as the default; apply `touch-action: manipulation` and `user-select: none` to `#llama-container`
  - _Requirements: 8.3, 8.5, 10.1, 10.2, 10.5_

- [x] 2. Implement background gradient animation and global layout
  - Write a CSS `@keyframes` rule that cycles the background gradient through the palette colors over ≥ 8 seconds and apply it to `body` or `#app`
  - Add Tailwind utility classes (or equivalent inline CSS) to produce the single-column centered layout: title top, llama center, stats-bar bottom, full-height viewport, no horizontal overflow
  - Verify layout holds at 320 px and 1920 px by inspecting in browser DevTools (resize to both extremes)
  - _Requirements: 8.1, 8.4, 10.4_

- [x] 3. Build the inline SVG llama character
  - Embed a `<svg id="llama-svg">` inside `#llama-container` with individually addressable elements: `#llama-body`, `#llama-head`, `#llama-eye-left`, `#llama-eye-right`, `#llama-mouth`, `#llama-ear-left`, `#llama-ear-right`, `#llama-cheek-left`, `#llama-cheek-right`, `#llama-tongue`, a grassy patch, and flower decorations — matching the cream coat / warm-brown design described in Requirement 2.3
  - Set `tabIndex="0"` and `aria-label="Pet the llama"` on `#llama-svg`; ensure the tap target is at least 200×200 CSS pixels
  - Write the CSS `@keyframes llama-idle` breathing animation (subtle vertical scale oscillation) and apply it to `#llama-svg` as the default state; write a hover rule for subtle scale-up and glow
  - _Requirements: 2.1, 2.2, 2.3, 8.2, 9.1, 9.3_

- [x] 4. Add the Speech Bubble component
  - Add a `<div id="speech-bubble">` above `#llama-svg` inside `#llama-container`; style with a rounded pill or cloud shape, Nunito font, and an arrow pointing down toward the llama
  - Initialise with a default greeting text; ensure it is hidden (opacity 0 or `display:none`) until the first pet event
  - _Requirements: 1.3_

- [x] 5. Build the Stats Bar UI
  - Add three `<div>` counter cards inside `#stats-bar`: Total Pets (`id="counter-pets"` ❤️), Happiness Level (`id="counter-happiness"` ✨), and Love Streak (`id="counter-streak"` 🌸)
  - Style each card with glassmorphism: `background: rgba(255,255,255,0.3)`, `backdrop-filter: blur(12px)`, `border: 1px solid rgba(255,255,255,0.4)`, `border-radius: 9999px`
  - Add a Reset button (`id="btn-reset"`) in the Stats Bar area
  - Wrap the Total Pets value span with `aria-live="polite"` on `id="affection-counter-live"`
  - _Requirements: 4.1, 4.6, 7.1, 9.4, 10.3_

- [x] 6. Implement PersistenceLayer module
  - Write `PersistenceLayer.save(state)` using `JSON.stringify` wrapped in `try/catch`, writing to `localStorage` key `llamaLoveClub`
  - Write `PersistenceLayer.load()` using `JSON.parse` wrapped in `try/catch`; return `null` on any error or missing key; validate that the parsed object has a numeric `affectionCounter` and an array `triggeredMilestones`, otherwise return `null`
  - [ ]* 6.1 Write property test for PersistenceLayer round-trip (Property 4)
    - **Property 4: Persistence round-trip preserves state**
    - Use fast-check to generate arbitrary valid `AppState` objects; assert `load(save(state))` equals the original state
    - **Validates: Requirements 6.1, 6.2, 6.4**
  - [ ]* 6.2 Write property test for malformed persistence data (Property 5)
    - **Property 5: Malformed persistence data produces default state**
    - Use fast-check to generate arbitrary non-JSON and schema-violating strings; assert `load()` returns `null`
    - **Validates: Requirements 6.3**
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 7. Implement StateManager and app initialisation
  - Write `StateManager` with internal `appState` (`affectionCounter`, `triggeredMilestones`, `loveStreak`); implement `loadFromPersistence()` that calls `PersistenceLayer.load()` and falls back to defaults; implement `getState()` and `reset()`
  - Call `StateManager.loadFromPersistence()` on `DOMContentLoaded` and update all counter cards with the restored values
  - Wire the Reset button: on click show a `confirm()` prompt; on confirm call `StateManager.reset()`, call `PersistenceLayer.save()` with zeroed state, and refresh all counter displays
  - [ ]* 7.1 Write unit tests for StateManager reset and initialisation
    - Assert `reset()` zeroes counter, streak, and milestone set
    - Assert `loadFromPersistence()` with no key initialises to defaults
    - **Validates: Requirements 6.2, 6.3, 7.3, 7.4**
  - _Requirements: 6.2, 6.3, 7.2, 7.3, 7.4_

- [x] 8. Checkpoint — Persistence and state initialisation working
  - Ensure all tests pass, ask the user if questions arise.

- [x] 20. Implement AudioEngine module
  - Define a module-level `audioCtx`, `userGestureReceived = false`, and `audioDisabled = false` flag
  - Implement `AudioEngine.init()`: on the first call, attempt `new AudioContext()` inside a `try/catch`; on success set `audioCtx` and `userGestureReceived = true`; on failure set `audioDisabled = true` and silently skip all future audio calls; call `init()` from the first `StateManager.pet()` invocation to satisfy browser autoplay policy
  - Implement `AudioEngine.play(event)` where `event` is one of `'pet'`, `'Happy'`, `'Blushing'`, `'Excited'`, `'Sleepy'`, `'Silly'`, `'Surprised'`, `'Love_Mode'`, `'Cheeky'`, `'Curious'`, or `'milestone'`; return immediately (without creating any nodes) if `audioDisabled`, `!userGestureReceived`, or `isMuted()`; otherwise synthesise sound via `OscillatorNode` + `GainNode` per the design's sound profile table: `pet` → sine 440 Hz → 220 Hz linear ramp 80 ms; `Happy` → square ascending arpeggio 200/300/400 Hz 300 ms; `Blushing` → dual sine 350+450 Hz gain-fade 400 ms; `Excited` → sawtooth sweep 200→600 Hz 250 ms; `Sleepy` → sine descending 300→150 Hz 600 ms; `Silly` → sine + FM modulator centre 300 Hz ±80 Hz at 20 Hz 300 ms; `Surprised` → triangle 500→800 Hz spike 150 ms; `Love_Mode` → three-part sine harmony 300/375/450 Hz attack-sustain-release 800 ms; `Cheeky` → square alternating 400/600 Hz 200 ms; `Curious` → sine rising 300→500 Hz with ±5 Hz vibrato at 8 Hz 300 ms; `milestone` → square+sine 4-note ascending fanfare 400/500/600/800 Hz 500 ms
  - Implement `AudioEngine.setMuted(muted: boolean)` to toggle the mute flag and immediately update the mute-button `aria-label`; implement `AudioEngine.isMuted(): boolean`
  - Extend `PersistenceLayer.save()` and `load()` to include `isMuted` in the `llamaLoveClub` localStorage object; on `load()` restore the muted preference before any sound can play (default `false` when absent)
  - Add a `<button id="btn-mute">` to the Stats Bar area with `aria-label="Mute sounds"` (toggling to `"Unmute sounds"`), `tabIndex="0"`, keyboard-activatable via Space/Enter, styled as a small floating glassmorphism button (`background: rgba(255,255,255,0.3)`, `backdrop-filter: blur(12px)`, `border-radius: 9999px`) showing 🔊 when unmuted and 🔇 when muted
  - Wire audio into `StateManager.pet()`: call `AudioEngine.init()` at the top of the first pet call, then `AudioEngine.play('pet')` immediately after incrementing the counter, then `AudioEngine.play(reaction)` alongside `AnimationController.apply(reaction)`, and `AudioEngine.play('milestone')` alongside `StatsBar.showMilestoneBanner()`
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 12.11, 12.12, 12.13, 12.14, 12.15, 12.16, 12.17, 12.18, 12.19_

  - [ ]* 20.1 Write property test for muted AudioEngine creates no oscillator nodes (Property 10)
    - **Property 10: Muted AudioEngine creates no oscillator nodes**
    - Use fast-check to generate arbitrary reaction/event values; stub `OscillatorNode`; call `AudioEngine.play()` with `isMuted() = true`; assert no `OscillatorNode` is created or started
    - **Validates: Requirements 12.15**

  - [ ]* 20.2 Write property test for AudioEngine never plays before user gesture (Property 9)
    - **Property 9: AudioEngine never plays sound before a user gesture**
    - Use fast-check to generate arbitrary event names; call `AudioEngine.play()` before `AudioEngine.init()` has been invoked; assert no `AudioContext` is instantiated and no `OscillatorNode` is created
    - **Validates: Requirements 12.17**

  - [ ]* 20.3 Write unit test for mute preference persistence across reload
    - Call `AudioEngine.setMuted(true)`, save state via `PersistenceLayer.save()`, reload state via `PersistenceLayer.load()`, and assert `AudioEngine.isMuted()` returns `true`
    - **Validates: Requirements 12.15, 12.16**

- [x] 9. Implement ReactionEngine module
  - Define the nine `ReactionType` string constants and the `MESSAGES` map (at least 2 strings per reaction type) as compile-time constants
  - Implement `ReactionEngine.pick(previous)`: select uniformly at random from the nine types; re-draw once if the result equals `previous`
  - [ ]* 9.1 Write property test for no consecutive identical reactions (Property 2)
    - **Property 2: Reactions never repeat consecutively**
    - Use fast-check to generate arbitrary previous-reaction values; assert `pick(previous) !== previous` for 100+ iterations
    - **Validates: Requirements 1.5**
  - [ ]* 9.2 Write property test for uniform reaction distribution (Property 8)
    - **Property 8: Reaction selection is uniform over all nine types**
    - Use fast-check to generate sequences of 100 `pick()` calls; assert all 9 types appear at least once per window
    - **Validates: Requirements 1.2**
  - _Requirements: 1.2, 1.5_

- [x] 10. Write all nine reaction CSS `@keyframes` and reaction classes
  - Write CSS `@keyframes` for each reaction and a `.reaction-{name}` class that applies the animation with duration in [600ms, 1200ms]:
    - `reaction-happy` → bounce (vertical translate + squash-and-stretch on `#llama-svg`)
    - `reaction-blushing` → show `#llama-cheek-left/right`, gentle sway
    - `reaction-excited` → jump translate
    - `reaction-sleepy` → closed-eye expression + slow head-tilt on `#llama-head`
    - `reaction-silly` → show `#llama-tongue`, rapid head-shake on `#llama-head`
    - `reaction-surprised` → wide eyes + quick pop-scale on `#llama-svg`
    - `reaction-love_mode` → spin on `#llama-svg`
    - `reaction-cheeky` → head-tilt + wink overlay on one eye
    - `reaction-curious` → ear wiggle rotation on `#llama-ear-left` and `#llama-ear-right`
  - Write reduced-motion overrides: when `prefers-reduced-motion: reduce`, all `.reaction-*` classes use a 200ms opacity fade instead
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 9.5_

- [x] 11. Implement AnimationController module
  - Write `AnimationController.apply(reaction)`: removes any existing `.reaction-*` class from `#llama-svg`, adds `.reaction-${reaction.toLowerCase()}`, then removes the class on `animationend`; add a fallback `setTimeout` at 1300ms to remove the class if `animationend` never fires
  - Write `AnimationController.applyReducedMotion(reaction)`: applies a 200ms opacity fade class instead of a transform animation
  - Read `window.matchMedia('(prefers-reduced-motion: reduce)')` to choose between `apply` and `applyReducedMotion`; register a `change` listener to update the flag at runtime
  - [ ]* 11.1 Write unit test for AnimationController class removal
    - Assert the reaction CSS class is removed after `animationend` fires
    - **Validates: Requirements 3.10, 9.5**
  - _Requirements: 1.6, 3.10, 9.5_

- [x] 12. Implement ParticleSystem module
  - Write `ParticleSystem.spawn(origin, count)`: create `count` `<span>` elements, pick a random type from `['❤️','✨','🌸']`, position absolutely near `origin`, set random horizontal drift in ±40px, set random animation duration 800–1500ms, append to `document.body`, remove each on `animationend`; add a 1600ms fallback `setTimeout` per particle
  - Write `ParticleSystem.startLoveModeBurst(origin)` that calls `spawn()` every 100ms for 2000ms, then calls `stopLoveModeBurst()`; write `ParticleSystem.stopLoveModeBurst()`
  - Write a CSS `@keyframes particle-float` that moves the particle upward and fades it to opacity 0
  - [ ]* 12.1 Write unit test for particle DOM cleanup
    - Assert particle `<span>` elements are removed from the DOM after their animation duration
    - **Validates: Requirements 11.1, 11.2, 11.3_**
  - _Requirements: 1.4, 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 13. Checkpoint — Animations and particle system working
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Implement LoveStreakTimer module
  - Write `LoveStreakTimer.onExpire(cb)` to register the expiry callback; write `LoveStreakTimer.reset()` to clear any existing `setTimeout` and start a new 3-second timeout that calls the registered callback
  - Register the expiry callback in `StateManager` to set `loveStreak = 0` and call `StatsBar.update()`
  - [ ]* 14.1 Write property test for Love Streak reset after 3-second idle (Property 7)
    - **Property 7: Love Streak resets after 3-second idle**
    - Use fast-check with fake timers to generate arbitrary streak values; assert the expiry callback sets streak to 0 after 3 seconds
    - **Validates: Requirements 4.5**
  - _Requirements: 4.4, 4.5_

- [-] 15. Implement MilestoneTracker module and StatsBar
  - Define the `MILESTONES` constant array with thresholds 10, 25, 50, 100 and their labels
  - Write `MilestoneTracker.check(counter, triggered)`: return the `Milestone` object if `counter === threshold` and `threshold` is not in `triggered`; return `null` otherwise
  - Write `StatsBar.update(pets, happiness, streak)`: update `#counter-pets`, `#counter-happiness`, `#counter-streak` text content; apply a CSS class that triggers a smooth transition within 300ms on number change
  - Write `StatsBar.showMilestoneBanner(milestone)`: create and append a banner element with the milestone label, animate it in with fade+scale, remove it after 3 seconds; ensure it is visually distinct from the Speech Bubble
  - [ ]* 15.1 Write property test for milestone triggering at most once (Property 6)
    - **Property 6: Milestones trigger at most once per threshold**
    - Use fast-check to generate arbitrary counter sequences and triggered-milestone sets; assert `check()` never returns an already-triggered threshold
    - **Validates: Requirements 5.4**
  - [ ]* 15.2 Write unit test for StatsBar milestone banner lifecycle
    - Assert banner is removed after 3 seconds
    - Assert banner does not appear on load when counter already exceeds a threshold
    - **Validates: Requirements 5.2, 5.4, 5.5**
  - _Requirements: 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 16. Implement StatsBar Happiness Level formula
  - Compute `happinessLevel = Math.min(100, Math.floor(affectionCounter / 2))` inside `StatsBar.update()` (or pass it from `StateManager`) and display it in `#counter-happiness`
  - [ ]* 16.1 Write property test for Happiness Level formula (Property 3)
    - **Property 3: Happiness Level formula is bounded and correct**
    - Use fast-check to generate arbitrary non-negative integers; assert result ∈ [0, 100] and equals 100 for inputs ≥ 200
    - **Validates: Requirements 4.3**
  - _Requirements: 4.3_

- [ ] 17. Implement StateManager `pet()` and wire all modules together
  - Implement `StateManager.pet(clickPosition)`: call `AudioEngine.init()` on the first invocation, then `AudioEngine.play('pet')`; increment `affectionCounter`, call `LoveStreakTimer.reset()`, increment `loveStreak`, call `ReactionEngine.pick()`, call `AnimationController.apply()` (or `applyReducedMotion`) and simultaneously call `AudioEngine.play(reaction)`; update `#speech-bubble` with a random message from the picked reaction's pool, call `ParticleSystem.spawn(clickPosition, 5)` (and `startLoveModeBurst` if reaction is `Love_Mode`), call `MilestoneTracker.check()` and, on a new milestone, call `StatsBar.showMilestoneBanner()` and `AudioEngine.play('milestone')` together with the celebratory burst (≥ 20 particles); call `StatsBar.update()`, call `PersistenceLayer.save()`
  - Attach a `click` event listener on `#llama-svg` that extracts `{x, y}` from the event and calls `StateManager.pet()`
  - [ ]* 17.1 Write property test for pet counter increment (Property 1)
    - **Property 1: Petting increments counter by exactly one**
    - Use fast-check to generate arbitrary starting counter values; assert `pet()` produces `counter + 1`
    - **Validates: Requirements 1.1**
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 4.4, 5.2, 5.3, 6.1_

- [ ] 18. Implement AccessibilityLayer module
  - Write `AccessibilityLayer.init()`: read `window.matchMedia('(prefers-reduced-motion: reduce)')` and store the flag; add a `change` listener to update the flag live; set `#llama-svg` `tabIndex=0` and `aria-label="Pet the llama"`; set `aria-live="polite"` on `#affection-counter-live`; bind `keydown` on `#llama-svg` for Space and Enter keys to call `StateManager.pet()` with a synthesised position
  - [ ]* 18.1 Write unit test for keyboard pet interaction
    - Assert pressing Space or Enter while `#llama-svg` is focused triggers the same state change as a click
    - **Validates: Requirements 9.1, 9.2**
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [~] 19. Final checkpoint — All modules integrated, all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical boundaries
- Property tests use [fast-check](https://github.com/dubzzz/fast-check); run them with a test runner that supports ES modules (e.g., Vitest with `--run`)
- Unit tests validate specific examples; property tests validate universal correctness properties
- The entire app ships as a single `index.html`; no build step is required for the app itself — test files may live alongside it in a `__tests__/` folder

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3", "4", "5"] },
    { "id": 2, "tasks": ["6.1", "6.2", "7.1"] },
    { "id": 3, "tasks": ["8"] },
    { "id": 4, "tasks": ["20.1", "20.2", "20.3"] },
    { "id": 5, "tasks": ["9.1", "9.2", "10"] },
    { "id": 6, "tasks": ["11.1", "12.1"] },
    { "id": 7, "tasks": ["13"] },
    { "id": 8, "tasks": ["14.1", "15.1", "15.2", "16.1"] },
    { "id": 9, "tasks": ["17.1", "18.1"] },
    { "id": 10, "tasks": ["19"] }
  ]
}
```
