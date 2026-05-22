
# ANSWERS.md

## 1. How to run

**Live:** https://pomodoro-timer-final.vercel.app

**Local:**

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

**Requirements:** Node.js v16+

---

## 2. Stack & design choices

**Stack: React + Vite**

React for clean state management (interdependent timer state: mode, duration, time, status, history). Vite for instant HMR when fine-tuning animations.

**Design Decision 1: Responsive SVG Timer (180px-280px)**

Timer SVG dynamically resizes via JavaScript state:

- 360px screens: 180px diameter
- 640px screens: 220px diameter
- 768px+: 280px diameter

**Why:** CSS can't modify SVG attributes (`cx`, `cy`, `r`), causing misalignment on mobile. Calculating dimensions in `getTimerSize()` (App.jsx line 27) and passing as props keeps the circle centered at all sizes.

**Affects:** `.timer-display` component (App.jsx lines 206-226)

**Design Decision 2: Mode-Specific Color Theming**

Interface color shifts between Focus (coral #c05746) and Break (green #4a7c59):

- Background gradients
- Progress ring
- Buttons
- Mode badge

**Why:** Instant visual state recognition without reading text. Coral = energizing work, green = restorative rest. Controlled by `.app.focus` / `.app.break` classes (App.css lines 13-26).

**Affects:** Entire interface, most visible in progress ring and buttons

---

## 3. Responsive & accessibility

**360px phone:** 180px timer, 2.25rem font, stacked buttons, single-column settings

**1440px laptop:** 280px timer, 4rem font, inline buttons, 2-column settings grid, centered 600px container

**Accessibility:**

1. **Keyboard nav:** Spacebar starts/pauses/resumes. All elements tabbable with visible focus rings.
2. **Screen readers:** Timer has `aria-live="polite"` for non-disruptive updates. Buttons have descriptive `aria-label` attributes.
3. **Semantic HTML:** Proper `<button>`, `<label htmlFor="">`, heading hierarchy.

**Skipped:** Skip-to-content link. Single-screen app with no persistent navigation—first tab stop is already main content.

---

## 4. AI usage

**1. Responsive SVG implementation**

- Asked Claude for responsive approach
- Got CSS-based solution
- Changed to JavaScript state (CSS can't modify SVG attributes)

**2. localStorage structure**

- Asked for data persistence with daily reset
- Got basic date comparison
- Restructured to check date before loading, preventing midnight edge case

**3. Progress ring math**

- Asked for circumference calculation
- Got `2 * Math.PI * r` formula
- Added `rotate(-90deg)` to start at 12 o'clock (feels more natural)

**4. Color palette**

- Asked for accessible focus/break colors
- Got coral/green suggestion
- Adjusted background gradient opacity from 8% to 3-5% for subtler effect

**5. Dark mode implementation**

- Asked for CSS variable approach
- Got standard light/dark variables
- Added `.dark-mode` class toggle system with smooth transitions

---

## 5. Honest gap

**Gap:** Audio notifications don't play in backgrounded tabs.

**Why:** Browser autoplay policies block audio without user interaction. If someone minimizes the tab after starting a timer, they won't hear the completion sound.

**Fix with another day:**

1. Browser Notifications API—request permission, send desktop notifications
2. Visual fallback—flash document title for users with sound disabled
3. Permission prompt UI—unlock audio for future sessions

**Workaround:** Keep tab visible or interact with page before timer ends.
