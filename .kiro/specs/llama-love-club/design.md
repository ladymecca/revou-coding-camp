# Design Document

## Overview

Llama Love Club is a single-page, browser-based clicker app. The user taps or clicks a central animated llama character; each tap increments an affection counter, triggers a randomised reaction animation, spawns particle effects, and surfaces a playful speech-bubble message. Progress persists in `localStorage` and the entire app runs with no backend — just an HTML file, inline SVG, Tailwind CSS (CDN), and Vanilla JavaScript.

**Technology choices:**

| Concern | Choice | Rationale |
|---|---|---|
| Styling | Tailwind CSS via CDN | Zero build step; utility classes handle layout, glassmorphism, and responsive breakpoints |
| Llama rendering | Inline SVG | Individual element IDs allow CSS `@keyframes` to animate ears, eyes, cheeks, and body independently |
| Animations | CSS `@keyframes` + JS class toggling | Keeps animation logic in CSS; JS only adds/removes a single class name per reaction |
| Particles | DOM `<span>` elements, absolutely positioned | No canvas dependency; `animationend` removes each element to prevent leaks |
| State persistence | `localStorage` with JSON | Synchronous, no async complexity; sufficient for the small data payload |
| Fonts | Google Fonts CDN — Nunito | Loaded via `<link>` in `<head>`; matches the warm, rounded aesthetic |
| Audio | Web Audio API | Synthesises all sounds programmatically in-browser; zero external audio file dependencies |

---

## Architecture

The app is structured as a single HTML file with clearly separated concerns:

```
index.html
├── <head>              — meta, Tailwind CDN, Google Fonts, CSS variables, @keyframes
├── <body>
│   ├── #app            — root layout container
│   │   ├── #title-area         — heading + subtitle
│   │   ├── #llama-container    — speech bubble + inline SVG llama
│   │   └── #stats-bar          — three glassmorphism counter cards + reset button
│   └── <script>        — all JavaScript modules (IIFE or ES module)
└── (no external .js files required, though modules may be split for readability)
```

### Module breakdown

```
JavaScript (inline or ES modules)
├── StateManager        — owns affection counter, milestone set, love streak, last-pet timestamp
├── PersistenceLayer    — read/write localStorage; serialize/deserialize; error recovery
├── ReactionEngine      — picks a random reaction that differs from the previous one
├── AnimationController — applies/removes CSS reaction classes on the llama SVG
├── ParticleSystem      — spawns, animates, and removes particle DOM elements
├── MilestoneTracker    — detects first-time milestone crossings; triggers banner
├── StatsBar            — updates DOM counter cards (Total Pets, Happiness Level, Love Streak)
├── LoveStreakTimer     — manages the 3-second idle timer that resets Love Streak
├── AudioEngine         — creates AudioContext on first gesture; synthesises all sounds via Web Audio API; respects mute state
└── AccessibilityLayer  — detects prefers-reduced-motion; wires keyboard events; sets aria attributes
```

### Data flow on each pet event

```mermaid
sequenceDiagram
    participant U as User (click/tap/keypress)
    participant SM as StateManager
    participant RE as ReactionEngine
    participant AC as AnimationController
    participant PS as ParticleSystem
    participant AE as AudioEngine
    participant MT as MilestoneTracker
    participant SB as StatsBar
    participant PL as PersistenceLayer
    participant LS as LoveStreakTimer

    U->>SM: pet()
    SM->>SM: affectionCounter += 1
    SM->>LS: resetTimer()
    SM->>RE: pickReaction(previousReaction)
    RE-->>SM: reaction
    SM->>AC: applyReaction(reaction, position)
    SM->>PS: spawn(position, reaction)
    SM->>AE: play(reaction)
    SM->>MT: check(affectionCounter)
    MT-->>SM: milestone? (optional)
    SM->>SB: update(affectionCounter, happinessLevel, loveStreak)
    SM->>AE: play('milestone') // only when a milestone is returned
    SM->>PL: save(state)
```

---

## Components and Interfaces

### StateManager

```js
// Public API
StateManager.pet(clickPosition: {x, y}): void
StateManager.reset(): void
StateManager.getState(): AppState
StateManager.loadFromPersistence(): void
```

`pet()` is the single entry point for all interaction logic. It orchestrates every other module.

---

### PersistenceLayer

```js
PersistenceLayer.save(state: AppState): void
PersistenceLayer.load(): AppState | null   // null on missing or malformed data
```

Internally uses `JSON.stringify` / `JSON.parse` wrapped in `try/catch`. On any error, returns `null` so `StateManager` falls back to default state.

---

### ReactionEngine

```js
// All nine reaction names
type ReactionType =
  | 'Happy' | 'Blushing' | 'Excited' | 'Sleepy'
  | 'Silly'  | 'Surprised' | 'Love_Mode' | 'Cheeky' | 'Curious'

ReactionEngine.pick(previous: ReactionType | null): ReactionType
// Picks uniformly at random, re-draws if result === previous
```

---

### AnimationController

```js
AnimationController.apply(reaction: ReactionType): void
// Adds CSS class `reaction-${reaction.toLowerCase()}` to #llama-svg
// Removes class after animationend fires, returning llama to idle

AnimationController.applyReducedMotion(reaction: ReactionType): void
// Applies a 200ms opacity fade instead of transform animation
```

Reaction CSS class duration must fall in [600ms, 1200ms] (Requirement 3.10).

---

### ParticleSystem

```js
ParticleSystem.spawn(origin: {x, y}, count: number): void
// Creates `count` <span> elements, positions them near origin,
// assigns a random type (❤️ | ✨ | 🌸), random drift ±40px,
// random duration 800–1500ms, appends to body, removes on animationend

ParticleSystem.startLoveModeBurst(origin: {x, y}): void
// Calls spawn() every 100ms for 2000ms (Requirement 11.5)

ParticleSystem.stopLoveModeBurst(): void
```

---

### MilestoneTracker

```js
MilestoneTracker.check(counter: number, triggered: Set<number>): Milestone | null
// Returns the milestone object if counter === threshold AND threshold not in triggered set
// Returns null otherwise

type Milestone = { threshold: number; label: string }
// Thresholds: 10, 25, 50, 100 (Requirement 5.1)
```

---

### StatsBar

```js
StatsBar.update(pets: number, happiness: number, streak: number): void
// Updates DOM text content; CSS transition handles the smooth number change (Req 4.2)

StatsBar.showMilestoneBanner(milestone: Milestone): void
// Displays banner for 3 seconds with fade+scale animation, then removes it (Req 5.2, 5.5)
```

---

### LoveStreakTimer

```js
LoveStreakTimer.reset(): void   // clears existing timer, starts a new 3s timeout
LoveStreakTimer.onExpire(cb: () => void): void  // registers the reset-streak callback
```

---

### AudioEngine

```js
AudioEngine.init(): void
// Creates (or resumes) an AudioContext on the first user gesture.
// Must be called before any play() invocation to comply with browser autoplay policy.

AudioEngine.play(reaction: ReactionType | 'pet' | 'milestone'): void
// Synthesises and plays the sound profile mapped to `reaction`.
// No-ops if AudioContext has not been initialised yet (pre-gesture) or if muted.

AudioEngine.setMuted(muted: boolean): void
// Silences all subsequent sounds immediately; persists preference via PersistenceLayer.

AudioEngine.isMuted(): boolean
// Returns the current mute state.
```

#### Sound profile definitions

Each sound is synthesised entirely with the Web Audio API — `OscillatorNode`, `GainNode`, and `AudioContext.currentTime` scheduling. No audio files are fetched.

| Event | Oscillator type | Frequency envelope | Duration |
|---|---|---|---|
| `pet` (generic) | Sine | 440 Hz → 220 Hz linear ramp | 80 ms |
| `Happy` | Square | Ascending arpeggio: 200 Hz → 300 Hz → 400 Hz (3 notes) | 300 ms total |
| `Blushing` | Sine | Dual tone: 350 Hz + 450 Hz simultaneously, gentle gain fade | 400 ms |
| `Excited` | Sawtooth | Linear sweep 200 Hz → 600 Hz | 250 ms |
| `Sleepy` | Sine | 300 Hz → 150 Hz slow descending ramp | 600 ms |
| `Silly` | Sine + FM modulator | Frequency modulation "boing", centre 300 Hz, modulation depth ±80 Hz at 20 Hz rate | 300 ms |
| `Surprised` | Triangle | 500 Hz → 800 Hz sharp spike then immediate release | 150 ms |
| `Love_Mode` | Sine | Three-note harmony: 300 Hz / 375 Hz / 450 Hz, attack 100 ms, sustain, release to 0 at 800 ms | 800 ms |
| `Cheeky` | Square | Alternating 400 Hz / 600 Hz two-tone blip | 200 ms |
| `Curious` | Sine | Rising 300 Hz → 500 Hz with slight vibrato (±5 Hz at 8 Hz rate) | 300 ms |
| `milestone` | Square + Sine | Triumphant 4-note ascending fanfare: 400 Hz / 500 Hz / 600 Hz / 800 Hz | 500 ms total |

---

### AccessibilityLayer

```js
AccessibilityLayer.init(): void
// - Reads window.matchMedia('(prefers-reduced-motion: reduce)')
// - Adds 'change' listener to update mode live
// - Sets #llama-svg tabIndex=0, aria-label="Pet the llama"
// - Sets #affection-counter aria-live="polite"
// - Binds keydown (Space / Enter) on #llama-svg to StateManager.pet()
```

---

## Data Models

### AppState

```ts
interface AppState {
  affectionCounter: number;         // ≥ 0, integer
  triggeredMilestones: number[];    // array of threshold values already reached
  loveStreak: number;               // ≥ 0, integer (not persisted — resets on reload)
}
```

`loveStreak` is runtime-only; only `affectionCounter` and `triggeredMilestones` are written to `localStorage`.

### PersistedState (localStorage schema)

```ts
interface PersistedState {
  affectionCounter: number;
  triggeredMilestones: number[];
  isMuted: boolean;             // audio mute preference; defaults to false when absent
}
```

Stored under key `llamaLoveClub` as a JSON string.

### Reaction message pool (compile-time constant)

```ts
const MESSAGES: Record<ReactionType, string[]> = {
  Happy:     ["You're the best! 🌟", "So happy! 💛", ...],
  Blushing:  ["Oh stop it, you! 🌸", "You make me blush 💕", ...],
  Excited:   ["YAAAAY! 🎉", "I love this! ✨", ...],
  Sleepy:    ["Mmmm... zzzz 💤", "So cozy... 🌙", ...],
  Silly:     ["Blehhhh! 😛", "Gotcha! 👅", ...],
  Surprised: ["Whoa!! 😲", "Didn't see that coming! 💥", ...],
  Love_Mode: ["I love you SO much! 💖💖💖", "Heart eyes forever! 😍", ...],
  Cheeky:    ["Hehe, got ya! 😏", "Wink wink~ 😉", ...],
  Curious:   ["Hmm... what's that? 🤔", "Tell me more! 👂", ...],
};
```

### Milestone definitions (compile-time constant)

```ts
const MILESTONES: Milestone[] = [
  { threshold: 10,  label: "New Friend! 🌟" },
  { threshold: 25,  label: "Llama Bestie! 💕" },
  { threshold: 50,  label: "Llama's Favorite Human! 🦙✨" },
  { threshold: 100, label: "Ultimate Llama Lover! 👑💖" },
];
```

### Happiness Level formula

```
happinessLevel = min(100, floor(affectionCounter / 2))
```

This is a pure function of `affectionCounter` only (Requirement 4.3).

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Petting increments counter by exactly one

*For any* starting affection counter value, calling `pet()` once shall produce a counter value that is exactly 1 greater than the starting value.

**Validates: Requirements 1.1**

---

### Property 2: Reactions never repeat consecutively

*For any* previous reaction type and any sequence of calls to `ReactionEngine.pick(previous)`, the returned reaction shall never equal `previous`.

**Validates: Requirements 1.5**

---

### Property 3: Happiness Level formula is bounded and correct

*For any* non-negative integer affection counter, `min(100, floor(counter / 2))` shall produce a value in the range [0, 100], and for all counters ≥ 200 the value shall be exactly 100.

**Validates: Requirements 4.3**

---

### Property 4: Persistence round-trip preserves state

*For any* valid `AppState` (non-negative counter, any set of triggered milestone thresholds), serializing with `PersistenceLayer.save()` then deserializing with `PersistenceLayer.load()` shall return an equivalent state object.

**Validates: Requirements 6.1, 6.2, 6.4**

---

### Property 5: Malformed persistence data produces default state

*For any* string stored under `llamaLoveClub` that is not valid JSON or does not conform to the `PersistedState` schema, `PersistenceLayer.load()` shall return `null`, causing the app to initialise with `affectionCounter = 0` and an empty triggered milestone set.

**Validates: Requirements 6.3**

---

### Property 6: Milestones trigger at most once per threshold

*For any* sequence of `affectionCounter` values and any set of already-triggered milestones, `MilestoneTracker.check()` shall never return a milestone whose threshold is already in the triggered set.

**Validates: Requirements 5.4**

---

### Property 7: Love Streak resets after 3-second idle

*For any* Love Streak value greater than 0, if no pet event occurs within 3 seconds, the Love Streak value shall become 0.

**Validates: Requirements 4.5**

---

### Property 8: Reaction selection is uniform over all nine types

*For any* long sequence of `ReactionEngine.pick()` calls (with varying `previous` values), each of the nine reaction types shall appear with roughly equal frequency (within reasonable statistical bounds), confirming no reaction is permanently suppressed.

**Validates: Requirements 1.2**

---

### Property 9: AudioEngine never plays sound before a user gesture

*For any* call to `AudioEngine.play()` made before `AudioEngine.init()` has been called (i.e., before the first user gesture), the AudioEngine shall not create or start any `OscillatorNode`, and no `AudioContext` shall be instantiated.

**Validates: Requirements 12.17**

---

### Property 10: Muted AudioEngine creates no oscillator nodes

*For any* reaction type or event name, calling `AudioEngine.play()` when `AudioEngine.isMuted()` returns `true` shall neither create nor start an `OscillatorNode`.

**Validates: Requirements 12.15**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (private browsing, quota exceeded) | Wrap all `localStorage` calls in `try/catch`; app runs in-memory without persistence; no error shown to user |
| Malformed JSON in `llamaLoveClub` | `PersistenceLayer.load()` returns `null`; `StateManager` initialises to defaults |
| `animationend` event never fires (browser quirk, element removed early) | Fallback `setTimeout` after 1300ms removes the reaction class and particle elements |
| Rapid repeated clicks during animation | Each `pet()` call is processed independently; animation class is replaced immediately if still active |
| `prefers-reduced-motion` changes at runtime | `matchMedia` `change` listener updates a module-level flag; next animation uses the correct mode |
| Google Fonts CDN fails to load | CSS `font-family` falls back to `system-ui, sans-serif`; layout is unaffected |
| `AudioContext` creation fails (browser restriction) | `AudioEngine.init()` catches the exception; `AudioEngine` degrades silently; all visual features remain unaffected; no error shown to the user |
| Particle DOM accumulation (tab left open very long) | Each `animationend` removes the element; `startLoveModeBurst` has a fixed 2-second ceiling |

---

## Testing Strategy

### Unit tests (example-based)

Focused on specific concrete scenarios and integration points between modules.

- `StateManager.reset()` zeroes counter, streak, and milestone set
- `AnimationController` removes the CSS class after `animationend` fires
- `StatsBar.showMilestoneBanner()` removes the banner after 3 seconds
- Keyboard pet (Space / Enter) produces the same state change as a click
- `PersistenceLayer.load()` with no key present returns `null`
- Milestone banner does not appear on load when the counter already exceeds a threshold
- `AudioEngine.play()` before `init()` does not throw and produces no audio output
- `AudioEngine.setMuted(true)` followed by `play()` produces no audio output
- `PersistenceLayer.load()` restores `isMuted` correctly when present in stored JSON

### Property-based tests (universal properties)

Uses [fast-check](https://github.com/dubzzz/fast-check) (TypeScript/JavaScript PBT library). Each test runs a minimum of 100 iterations.

Each test is tagged with a comment in the format:
`// Feature: llama-love-club, Property N: <property_text>`

| Property | Test description |
|---|---|
| Property 1 | Generate arbitrary counter values; verify `pet()` increments by exactly 1 |
| Property 2 | Generate arbitrary previous-reaction values; verify `pick()` never returns the same value |
| Property 3 | Generate arbitrary non-negative integers; verify happiness formula result ∈ [0, 100] and equals 100 for inputs ≥ 200 |
| Property 4 | Generate arbitrary valid `AppState` objects; verify save → load round-trip produces an equivalent object |
| Property 5 | Generate arbitrary non-JSON or schema-violating strings; verify `load()` returns `null` |
| Property 6 | Generate arbitrary counters and triggered-milestone sets; verify `check()` never returns an already-triggered milestone |
| Property 7 | Simulate arbitrary streak values and verify expiry callback produces streak = 0 |
| Property 8 | Generate long pick sequences; verify each of the 9 reaction types appears at least once in every 100-call window |
| Property 9 | Call `AudioEngine.play()` before `init()`; verify no `OscillatorNode` is created and no `AudioContext` is instantiated |
| Property 10 | Generate arbitrary reaction/event values; call `play()` with muted = true; verify no `OscillatorNode` is created or started |

### Integration / visual checks (manual or Playwright)

- Llama renders centered on 320px, 768px, and 1920px viewports
- Particle elements are removed from DOM after their animation duration
- Background gradient animates continuously without layout shift
- Glassmorphism cards remain readable against the animated gradient
- Focus ring is visible on the llama element when navigating by keyboard
- Screen reader announces counter updates (verify with VoiceOver or NVDA)
- Reduced-motion mode: all reactions use opacity fade, no transforms

### Audio checks (manual)

- No sound plays on page load before the first click or keypress
- Mute toggle persists correctly across a full page reload (muted state restored from localStorage)
- Each of the nine reaction sounds is tonally distinct from the others (verify by ear)
- Milestone fanfare is audibly distinct from all reaction sounds
- Muting immediately silences subsequent sounds without cutting off in-flight audio
- App continues to function with all visual features intact in a browser where `AudioContext` is blocked
