# ANSWERS.md

## 1. How to run

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

**Requirements:** Node.js v16+

**Build:**
```bash
npm run build
npm run preview
```

---

## 2. Stack & design choices

**Stack: React + Vite**

Chose React for clean state management (timer has interdependent state: mode, duration, time, running status, history). Vite for instant HMR when fine-tuning animations.

**Design Decision 1: Responsive SVG Timer (180px-280px)**

The timer SVG dynamically resizes based on viewport width using JavaScript state:
- 360px screens: 180px diameter
- 375-640px: 220px diameter  
- 768px+: 280px diameter

**Why:** CSS can't change SVG attributes (`cx`, `cy`, `r`), causing misalignment on mobile. By calculating dimensions in JS (`getTimerSize()` at line 27 in App.jsx) and passing to SVG props, the circle stays perfectly centered at all sizes. The progress ring circumference calculation (`2 * π * r`) adjusts automatically.

**Affects:** `.timer-display` component (lines 206-226 in App.jsx)

**Design Decision 2: Mode-Specific Color Theming**

Entire interface shifts color when switching Focus (coral `#c05746`) ↔ Break (green `#4a7c59`):
- Background gradients
- Progress ring stroke
- Primary button
- Mode badge

**Why:** Instant visual state recognition. You know whether you're focusing or breaking without reading text—the color is the signal. Coral feels energizing (work mode), green feels restorative (rest mode). Theming happens via CSS class `.app.focus` / `.app.break` (App.css lines 13-26), so mode switches trigger instant repaints.

**Affects:** Entire app chrome, most visible in progress ring and buttons

---

## 3. Responsive & accessibility

**360px phone:**
- Timer: 180px, font: 2.25rem
- Buttons: full-width, stacked vertically
- Settings: single column

**1440px laptop:**
- Timer: 280px, font: 4rem  
- Buttons: inline
- Settings: 2-column grid
- Content: centered, max 600px wide

**Accessibility handled:**

1. **Keyboard navigation:** Spacebar starts/pauses/resumes (App.jsx lines 86-100). All buttons tabbable with visible focus rings (index.css line 58).

2. **ARIA labels:** Timer has `aria-live="polite"` and `aria-atomic="true"` so screen readers announce time updates non-disruptively (App.jsx line 217). All buttons have `aria-label` attributes describing their action.

3. **Semantic HTML:** `<button>`, `<label htmlFor="">`, proper heading hierarchy.

**Skipped: Audio transcripts**

The notification beep has no speech, so transcript isn't applicable. If this were a voice notification, I'd add `<track kind="captions">`. Skipped because the audio is purely functional tone, not speech content.

---

## 4. AI usage

**1. Base64 audio generation**
- **Tool:** Claude
- **Asked:** "Generate base64 notification sound"
- **Got:** Data URI beep (App.jsx line 349)
- **Changed:** Nothing. Simple beep works cross-browser without external file dependencies.

**2. localStorage date logic**
- **Tool:** Claude  
- **Asked:** "Store history that persists across reloads but resets daily"
- **Got:** `new Date().toDateString()` comparison
- **Changed:** Restructured data shape from `{sessions: [...], date}` to `{date, sessions: [...]}` (App.jsx lines 47-60). Original would fail at midnight when date changes mid-session—new sessions would merge with old. By checking date FIRST, then loading sessions, the midnight edge case is handled cleanly.

**3. SVG circle progress math**
- **Tool:** Claude
- **Asked:** "Calculate stroke-dasharray/offset for circular progress"
- **Got:** `2 * Math.PI * r` formula
- **Changed:** Added transform `rotate(-90deg)` to start ring at 12 o'clock instead of 3 o'clock (App.css line 119). Makes progress feel "forward" (clockwise) rather than sideways.

**4. Font pairing**
- **Tool:** Claude
- **Asked:** "Distinctive serif + monospace pairing that feels editorial"
- **Got:** Playfair Display + DM Mono
- **Changed:** Increased Playfair weight from 700 → 900 for title (App.css line 53). At 4rem size, heavier weight creates stronger presence and better contrast with delicate DM Mono body text.

**5. Responsive timer sizing**
- **Tool:** Claude
- **Asked:** "Make SVG dimensions responsive"
- **Got:** CSS-only approach
- **Changed:** Switched to JavaScript state (App.jsx lines 27-43) because CSS can't modify SVG attributes like `cx`, `cy`, `r`. JS solution recalculates dimensions on window resize, keeping circle perfectly centered across all viewports.

---

## 5. Honest gap

**Gap:** History doesn't persist across page reloads.

**Why:** The `useEffect` that saves history (lines 65-73 in App.jsx) runs on initial mount with an empty array before the load effect completes, overwriting localStorage. Added `isInitialMount` ref to skip first save, but race conditions still occur in fast reloads.

**Fix with another day:**

1. **Single source of truth:** Merge load/save logic into one effect:
```javascript
useEffect(() => {
  const today = new Date().toDateString()
  const stored = localStorage.getItem('pomodoro-history')
  
  if (stored) {
    const parsed = JSON.parse(stored)
    if (parsed.date === today) setHistory(parsed.sessions)
  }
  
  // Save function
  const saveHistory = () => {
    localStorage.setItem('pomodoro-history', JSON.stringify({ date: today, sessions: history }))
  }
  
  window.addEventListener('beforeunload', saveHistory)
  return () => {
    saveHistory()
    window.removeEventListener('beforeunload', saveHistory)
  }
}, [history])
```

2. **Add visual confirmation:** Toast notification "History saved" when localStorage updates successfully, so users know data persisted.

3. **Fallback to sessionStorage:** If localStorage fails (quota exceeded, incognito mode), gracefully degrade to sessionStorage with warning banner.

Current workaround: Complete at least one session so history has data to persist. But fresh page loads lose history, which violates the requirement.
