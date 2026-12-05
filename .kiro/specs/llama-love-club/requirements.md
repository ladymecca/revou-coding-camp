# Requirements Document

## Introduction

The Llama Love Club is a single-page, browser-based clicker web app where users interact with an animated llama character by clicking or tapping it. Each interaction awards affection points, triggers a random cute reaction animation, and surfaces a playful message. The app tracks progress through milestones, persists state in localStorage, and runs entirely in the browser with no backend. It is built with HTML5, Tailwind CSS (via CDN), and Vanilla JavaScript.

## Glossary

- **App**: The Llama Love Club single-page web application.
- **Llama**: The central animated SVG/CSS llama character the user interacts with.
- **Pet**: A single click or tap on the Llama that increments the affection counter.
- **Affection_Counter**: The running total of Pets performed in the current session, persisted to localStorage.
- **Reaction**: A named animation state applied to the Llama after each Pet (e.g., Happy, Blushing, Excited).
- **Reaction_Message**: A short playful text string displayed in the speech bubble after a Pet.
- **Speech_Bubble**: The UI element above the Llama that displays the current Reaction_Message.
- **Particle_System**: The module responsible for spawning and animating floating hearts, sparkles, and other particles.
- **Milestone**: A threshold Affection_Counter value that triggers a celebratory notification.
- **Happiness_Level**: A derived score (0–100) calculated from the Affection_Counter and displayed in the bottom stats bar.
- **Love_Streak**: The count of consecutive Pets performed without a gap exceeding 3 seconds.
- **Stats_Bar**: The bottom UI strip containing the Total Pets, Happiness Level, and Love Streak counters.
- **Milestone_Banner**: The overlay notification displayed when the user reaches a Milestone.
- **Persistence_Layer**: The localStorage interface used to save and restore Affection_Counter and Milestone progress.
- **Reduced_Motion_Mode**: The operating mode activated when the user's OS has enabled `prefers-reduced-motion: reduce`.

---

## Requirements

### Requirement 1: Core Petting Interaction

**User Story:** As a user, I want to click or tap the llama and immediately see a reaction, so that I feel rewarded for each interaction.

#### Acceptance Criteria

1. WHEN the user clicks or taps the Llama, THE App SHALL increment the Affection_Counter by exactly 1.
2. WHEN the user clicks or taps the Llama, THE App SHALL apply a Reaction animation to the Llama chosen at random from the nine defined Reaction types: Happy, Blushing, Excited, Sleepy, Silly, Surprised, Love_Mode, Cheeky, and Curious.
3. WHEN the user clicks or taps the Llama, THE App SHALL display a Reaction_Message in the Speech_Bubble chosen at random from the defined message pool.
4. WHEN the user clicks or taps the Llama, THE Particle_System SHALL spawn at least 3 floating particle elements (hearts, sparkles, or flowers) originating near the click/tap position.
5. IF the previously applied Reaction is the same type as the randomly selected Reaction, THEN THE App SHALL re-select a different Reaction type to prevent two consecutive identical Reactions.
6. WHEN a Reaction animation completes, THE Llama SHALL return to its idle breathing animation state.

---

### Requirement 2: Llama Idle State

**User Story:** As a user, I want the llama to feel alive when I'm not interacting with it, so that the app feels warm and engaging.

#### Acceptance Criteria

1. WHILE the Llama is not being petted, THE Llama SHALL play a continuous gentle breathing animation (subtle vertical scale oscillation).
2. WHILE the Llama is not being petted on a pointer device, THE Llama SHALL respond to cursor hover with a subtle scale-up and glow effect.
3. THE Llama SHALL be rendered as a large, centered, minimalist cartoon illustration with a warm cream coat, fluffy body, big expressive eyes, tiny smiling mouth, and short legs on a grassy patch with flower decorations.

---

### Requirement 3: Reaction Animations

**User Story:** As a user, I want each reaction to feel distinct and playful, so that the app stays entertaining over many interactions.

#### Acceptance Criteria

1. WHEN the Happy Reaction is triggered, THE Llama SHALL perform a bounce animation (vertical translate up and back down with squash-and-stretch).
2. WHEN the Blushing Reaction is triggered, THE Llama SHALL display pink cheek circle overlays and perform a gentle sway.
3. WHEN the Excited Reaction is triggered, THE Llama SHALL perform a jump animation with the Particle_System spawning heart bursts.
4. WHEN the Sleepy Reaction is triggered, THE Llama SHALL display a yawn expression (closed eyes, open mouth) and perform a slow head-tilt.
5. WHEN the Silly Reaction is triggered, THE Llama SHALL display a tongue-out expression and perform a rapid head-shake.
6. WHEN the Surprised Reaction is triggered, THE Llama SHALL display wide eyes and perform a quick pop-scale animation.
7. WHEN the Love_Mode Reaction is triggered, THE Particle_System SHALL spawn a continuous stream of heart particles for 2 seconds and THE Llama SHALL perform a spin.
8. WHEN the Cheeky Reaction is triggered, THE Llama SHALL perform a head-tilt to one side with a wink overlay.
9. WHEN the Curious Reaction is triggered, THE Llama SHALL perform an ear-wiggle animation (rotation of the ear elements).
10. THE duration of each Reaction animation SHALL be between 600ms and 1200ms.

---

### Requirement 4: Stats Bar and Counters

**User Story:** As a user, I want to see my petting progress at a glance, so that I feel motivated to keep going.

#### Acceptance Criteria

1. THE Stats_Bar SHALL display three glassmorphism counter cards: Total Pets (❤️), Happiness Level (✨), and Love Streak (🌸).
2. WHEN the Affection_Counter changes, THE Stats_Bar SHALL update the Total Pets value with a smooth CSS number transition within 300ms.
3. THE App SHALL calculate Happiness_Level as a value from 0 to 100 using the formula: `min(100, floor(Affection_Counter / 2))` and display it in the Happiness Level card.
4. THE App SHALL increment Love_Streak by 1 for each Pet performed within 3 seconds of the previous Pet.
5. WHEN 3 seconds elapse after the last Pet, THE App SHALL reset Love_Streak to 0.
6. THE Stats_Bar SHALL be visible and legible on viewport widths from 320px to 1920px without horizontal overflow.

---

### Requirement 5: Milestone Progression

**User Story:** As a user, I want to be celebrated when I reach petting milestones, so that I feel a sense of achievement.

#### Acceptance Criteria

1. THE App SHALL define four Milestones: 10 Pets ("New Friend! 🌟"), 25 Pets ("Llama Bestie! 💕"), 50 Pets ("Llama's Favorite Human! 🦙✨"), and 100 Pets ("Ultimate Llama Lover! 👑💖").
2. WHEN the Affection_Counter reaches a Milestone value for the first time, THE App SHALL display a Milestone_Banner with the Milestone label for 3 seconds.
3. WHEN the Affection_Counter reaches a Milestone value for the first time, THE Particle_System SHALL emit a celebratory burst of at least 20 particles.
4. IF the Affection_Counter has already passed a Milestone value when the app loads from Persistence_Layer, THEN THE App SHALL NOT re-trigger the Milestone_Banner for that Milestone.
5. THE Milestone_Banner SHALL be visually distinct from the Speech_Bubble and SHALL animate in and out smoothly (fade + scale).

---

### Requirement 6: Persistence

**User Story:** As a user, I want my progress to be saved automatically, so that my pets aren't lost when I close the browser.

#### Acceptance Criteria

1. WHEN the Affection_Counter changes, THE Persistence_Layer SHALL write the current Affection_Counter value and the set of triggered Milestone IDs to localStorage under the key `llamaLoveClub`.
2. WHEN the App initialises, THE Persistence_Layer SHALL read the `llamaLoveClub` localStorage key and restore the Affection_Counter and triggered Milestone IDs to their saved values.
3. IF the `llamaLoveClub` localStorage key is absent or contains malformed data, THEN THE App SHALL initialise the Affection_Counter to 0 and the triggered Milestone set to empty.
4. THE Persistence_Layer SHALL serialize and deserialize saved state using JSON.

---

### Requirement 7: Reset Functionality

**User Story:** As a user, I want to reset my progress, so that I can start fresh whenever I want.

#### Acceptance Criteria

1. THE App SHALL display a reset button in the Stats_Bar area.
2. WHEN the user activates the reset button, THE App SHALL display a confirmation prompt before clearing data.
3. WHEN the user confirms the reset, THE App SHALL set the Affection_Counter to 0, clear the triggered Milestone set, reset Love_Streak to 0, and remove the `llamaLoveClub` localStorage entry.
4. WHEN the user confirms the reset, THE App SHALL update all counter displays and return the Llama to its idle state.

---

### Requirement 8: Responsive Layout

**User Story:** As a user on any device, I want the app to look and function correctly on my screen, so that I can pet the llama comfortably.

#### Acceptance Criteria

1. THE App SHALL render a single-column centered layout with the title at the top, Llama and Speech_Bubble in the center, and Stats_Bar at the bottom on all viewport widths from 320px to 1920px.
2. WHEN rendered on a viewport width below 640px, THE App SHALL ensure the Llama tap target is at least 200×200 CSS pixels.
3. THE App SHALL prevent text selection on the Llama and its immediate container to avoid interrupting rapid tapping.
4. THE App SHALL prevent horizontal scroll on all tested viewport widths.
5. THE App SHALL apply `touch-action: manipulation` to the Llama element to eliminate the 300ms tap delay on mobile browsers.

---

### Requirement 9: Accessibility

**User Story:** As a user with accessibility needs, I want to interact with the app using a keyboard and without disorienting motion, so that the app is usable for everyone.

#### Acceptance Criteria

1. THE Llama SHALL be focusable via keyboard Tab navigation and SHALL display a visible focus ring.
2. WHEN the user presses the Space or Enter key while the Llama is focused, THE App SHALL trigger a Pet identical to a click interaction.
3. THE Llama SHALL carry an `aria-label` attribute with the value "Pet the llama".
4. THE Affection_Counter region SHALL carry `aria-live="polite"` so screen readers announce updates.
5. WHEN Reduced_Motion_Mode is active, THE App SHALL replace all transform-based animations with simple opacity fade transitions of 200ms duration.

---

### Requirement 10: Visual Theme and Typography

**User Story:** As a user, I want the app to look adorable and cohesive, so that the experience feels delightful from the first glance.

#### Acceptance Criteria

1. THE App SHALL apply the color palette: Soft Pink `#FFDEE9`, Pastel Cyan `#B5FFFC`, Cream `#FFF8E7`, Lavender `#E6D5FF`, Soft Green `#C8E6C9`, and Warm Brown `#A67C68` as the primary design colors.
2. THE App SHALL load the Google Font "Nunito" and apply it as the default font family across all text elements.
3. THE Stats_Bar counter cards SHALL use glassmorphism styling: `background: rgba(255,255,255,0.3)`, `backdrop-filter: blur(12px)`, `border: 1px solid rgba(255,255,255,0.4)`, and `border-radius: 9999px`.
4. THE App SHALL animate the background gradient slowly between the palette colors on a loop of 8 seconds or more.
5. THE App SHALL display the heading "Llama Love Club" and the subtitle "A little love goes a long way ♡" at the top of the page.

---

### Requirement 11: Particle System

**User Story:** As a user, I want to see delightful visual effects when I pet the llama, so that every tap feels satisfying.

#### Acceptance Criteria

1. WHEN the Particle_System spawns a particle, THE particle SHALL animate upward and fade out over a duration between 800ms and 1500ms.
2. THE Particle_System SHALL randomize the horizontal drift of each particle within ±40px of its spawn origin.
3. THE Particle_System SHALL remove each particle DOM element after its animation completes to prevent memory accumulation.
4. THE Particle_System SHALL support at least three particle types: ❤️ heart, ✨ sparkle, and 🌸 flower, selected at random per particle.
5. WHERE the user has triggered a Love_Mode Reaction, THE Particle_System SHALL spawn particles continuously at an interval of 100ms for the 2-second duration.

---

### Requirement 12: Audio and Sound System

**User Story:** As a user, I want to hear satisfying sounds when I interact with the llama, so that petting feels more immersive and rewarding.

#### Acceptance Criteria

1. THE App SHALL define an Audio_System module that generates all sounds programmatically using the Web Audio API, with no external audio files required.
2. WHEN the user triggers a Pet, THE Audio_System SHALL play a short, soft "boop" or "pop" sound effect regardless of which Reaction is selected.
3. WHEN the Happy Reaction is triggered, THE Audio_System SHALL play a bright, upbeat short tone distinct from the general pet sound.
4. WHEN the Blushing Reaction is triggered, THE Audio_System SHALL play a soft, shy ascending chime.
5. WHEN the Excited Reaction is triggered, THE Audio_System SHALL play a rapid upward arpeggio.
6. WHEN the Sleepy Reaction is triggered, THE Audio_System SHALL play a slow, descending lullaby-style tone.
7. WHEN the Silly Reaction is triggered, THE Audio_System SHALL play a wobbly, comedic pitch-bend sound.
8. WHEN the Surprised Reaction is triggered, THE Audio_System SHALL play a short, sharp staccato accent tone.
9. WHEN the Love_Mode Reaction is triggered, THE Audio_System SHALL play a warm, sustained chord swell lasting no longer than 2 seconds.
10. WHEN the Cheeky Reaction is triggered, THE Audio_System SHALL play a playful, quick two-note descending interval.
11. WHEN the Curious Reaction is triggered, THE Audio_System SHALL play a gentle rising question-mark-shaped tone (ascending single note with slight pitch wobble).
12. WHEN a Milestone_Banner is displayed, THE Audio_System SHALL play a cheerful celebratory fanfare distinct from all Reaction sounds.
13. THE App SHALL display a mute/unmute toggle button with an `aria-label` of "Mute sounds" when audio is active and "Unmute sounds" when audio is muted.
14. THE mute/unmute toggle button SHALL be focusable via keyboard Tab navigation and activatable with the Space or Enter key.
15. WHEN the user activates the mute toggle, THE Audio_System SHALL immediately silence all subsequent sounds and THE App SHALL persist the muted preference under the `llamaLoveClub` localStorage key alongside existing state.
16. WHEN the App initialises, THE Persistence_Layer SHALL restore the muted preference from localStorage and apply it before any sound can play.
17. IF the browser has not yet received a user interaction gesture, THEN THE Audio_System SHALL NOT attempt to play any sound, in compliance with browser autoplay policy.
18. IF the Audio_System cannot initialise an `AudioContext` due to browser restrictions, THEN THE App SHALL continue to function normally with all visual features intact and no error shown to the user.
19. WHEN Reduced_Motion_Mode is active, THE Audio_System SHALL still play sounds normally unless the user has also activated the mute toggle.
