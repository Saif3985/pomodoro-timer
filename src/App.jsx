import { useState, useEffect, useRef } from 'react'
import './App.css'

const MODES = {
  FOCUS: 'focus',
  BREAK: 'break'
}

const STATES = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused'
}

function App() {
  const [focusDuration, setFocusDuration] = useState(25)
  const [breakDuration, setBreakDuration] = useState(5)
  const [mode, setMode] = useState(MODES.FOCUS)
  const [state, setState] = useState(STATES.IDLE)
  const [timeLeft, setTimeLeft] = useState(focusDuration * 60)
  const [history, setHistory] = useState([])
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  
  const intervalRef = useRef(null)
  const audioRef = useRef(null)
  const isInitialMount = useRef(true)
  
  // Responsive timer dimensions
  const getTimerSize = () => {
    if (typeof window === 'undefined') return { size: 280, cx: 140, cy: 140, r: 130 }
    const width = window.innerWidth
    if (width <= 360) return { size: 180, cx: 90, cy: 90, r: 80 }
    if (width <= 400) return { size: 200, cx: 100, cy: 100, r: 90 }
    if (width <= 640) return { size: 220, cx: 110, cy: 110, r: 100 }
    return { size: 280, cx: 140, cy: 140, r: 130 }
  }
  
  const [timerSize, setTimerSize] = useState(getTimerSize())
  
  useEffect(() => {
    const handleResize = () => setTimerSize(getTimerSize())
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  // Load history from localStorage
  useEffect(() => {
    const today = new Date().toDateString()
    const stored = localStorage.getItem('pomodoro-history')
    
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed.date === today) {
        setHistory(parsed.sessions || [])
      } else {
        localStorage.setItem('pomodoro-history', JSON.stringify({ date: today, sessions: [] }))
      }
    } else {
      localStorage.setItem('pomodoro-history', JSON.stringify({ date: today, sessions: [] }))
    }
  }, [])
  
  // Save history (skip initial mount to prevent overwriting loaded data)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }
    
    const today = new Date().toDateString()
    localStorage.setItem('pomodoro-history', JSON.stringify({ date: today, sessions: history }))
  }, [history])
  
  // Force save before page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      const today = new Date().toDateString()
      localStorage.setItem('pomodoro-history', JSON.stringify({ date: today, sessions: history }))
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [history])
  
  // Keyboard shortcuts (spacebar for start/pause/resume)
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        if (state === STATES.IDLE) handleStart()
        else if (state === STATES.RUNNING) handlePause()
        else if (state === STATES.PAUSED) handleResume()
      }
    }
    
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [state])
  
  // Timer countdown
  useEffect(() => {
    if (state === STATES.RUNNING) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev <= 1 ? 0 : prev - 1)
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [state])
  
  // Handle cycle completion
  useEffect(() => {
    if (timeLeft === 0 && state === STATES.RUNNING) {
      handleCycleComplete()
    }
  }, [timeLeft, state])
  
  // Update time when durations change (only if idle)
  useEffect(() => {
    if (state === STATES.IDLE) {
      setTimeLeft(mode === MODES.FOCUS ? focusDuration * 60 : breakDuration * 60)
    }
  }, [focusDuration, breakDuration, mode, state])
  
  const handleCycleComplete = () => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.play().catch(() => {})
    }
    
    // Save focus session to history
    if (mode === MODES.FOCUS) {
      const now = new Date()
      const timeString = now.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      })
      
      setHistory(prev => [...prev, {
        duration: focusDuration,
        completedAt: timeString,
        timestamp: now.getTime()
      }])
    }
    
    // Auto-switch to next mode and continue
    const nextMode = mode === MODES.FOCUS ? MODES.BREAK : MODES.FOCUS
    setMode(nextMode)
    setTimeLeft(nextMode === MODES.FOCUS ? focusDuration * 60 : breakDuration * 60)
    setState(STATES.RUNNING)
  }
  
  const handleStart = () => setState(STATES.RUNNING)
  const handlePause = () => setState(STATES.PAUSED)
  const handleResume = () => setState(STATES.RUNNING)
  const handleReset = () => {
    setState(STATES.IDLE)
    setTimeLeft(mode === MODES.FOCUS ? focusDuration * 60 : breakDuration * 60)
  }
  
  const applyPreset = (focus, breakTime) => {
    if (state !== STATES.IDLE) return
    setFocusDuration(focus)
    setBreakDuration(breakTime)
  }
  
  const toggleDarkMode = () => setDarkMode(!darkMode)
  const toggleSound = () => setSoundEnabled(!soundEnabled)
  
  const calculateStats = () => {
    const totalMinutes = history.reduce((sum, s) => sum + s.duration, 0)
    const totalSessions = history.length
    return { totalMinutes, totalSessions }
  }
  
  const stats = calculateStats()
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  
  const progress = mode === MODES.FOCUS 
    ? ((focusDuration * 60 - timeLeft) / (focusDuration * 60)) * 100
    : ((breakDuration * 60 - timeLeft) / (breakDuration * 60)) * 100

  return (
    <div className={`app ${mode} ${darkMode ? 'dark-mode' : ''}`}>
      <div className="container">
        <header className="header">
          <h1 className="title">Pomodoro</h1>
          <p className="subtitle">Focus & Flow</p>
        </header>

        <div className="timer-card">
          <div className="mode-badge">
            <span className="mode-icon">{mode === MODES.FOCUS ? '●' : '○'}</span>
            <span className="mode-text">{mode === MODES.FOCUS ? 'Focus Time' : 'Break Time'}</span>
          </div>

          <div className="timer-display">
            <svg className="progress-ring" width={timerSize.size} height={timerSize.size}>
              <circle
                className="progress-ring-bg"
                cx={timerSize.cx}
                cy={timerSize.cy}
                r={timerSize.r}
              />
              <circle
                className="progress-ring-fill"
                cx={timerSize.cx}
                cy={timerSize.cy}
                r={timerSize.r}
                style={{
                  strokeDasharray: `${2 * Math.PI * timerSize.r}`,
                  strokeDashoffset: `${2 * Math.PI * timerSize.r * (1 - progress / 100)}`
                }}
              />
            </svg>
            
            <div className="timer-content">
              <div className="time-display" aria-live="polite" aria-atomic="true">
                {formatTime(timeLeft)}
              </div>
              <div className="state-label">
                {state === STATES.RUNNING && 'Running'}
                {state === STATES.PAUSED && 'Paused'}
                {state === STATES.IDLE && 'Ready'}
              </div>
            </div>
          </div>

          <div className="controls">
            {state === STATES.IDLE && (
              <button className="btn btn-primary" onClick={handleStart} aria-label="Start timer">
                Start
              </button>
            )}
            
            {state === STATES.RUNNING && (
              <button className="btn btn-secondary" onClick={handlePause} aria-label="Pause timer">
                Pause
              </button>
            )}
            
            {state === STATES.PAUSED && (
              <>
                <button className="btn btn-primary" onClick={handleResume} aria-label="Resume timer">
                  Resume
                </button>
                <button className="btn btn-secondary" onClick={handleReset} aria-label="Reset timer">
                  Reset
                </button>
              </>
            )}
            
            {state !== STATES.IDLE && (
              <button className="btn btn-text" onClick={handleReset} aria-label="Reset timer to beginning">
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="controls-section">
          <div className="presets">
            <h3 className="controls-title">Quick Presets</h3>
            <div className="preset-buttons">
              <button 
                className="btn btn-preset" 
                onClick={() => applyPreset(25, 5)}
                disabled={state !== STATES.IDLE}
              >
                Classic (25/5)
              </button>
              <button 
                className="btn btn-preset" 
                onClick={() => applyPreset(50, 10)}
                disabled={state !== STATES.IDLE}
              >
                Extended (50/10)
              </button>
              <button 
                className="btn btn-preset" 
                onClick={() => applyPreset(90, 15)}
                disabled={state !== STATES.IDLE}
              >
                Deep Work (90/15)
              </button>
            </div>
          </div>
          
          <div className="toggles">
            <button className="toggle-btn" onClick={toggleDarkMode} aria-label="Toggle dark mode">
              {darkMode ? '☀️' : '🌙'} {darkMode ? 'Light' : 'Dark'} Mode
            </button>
            <button className="toggle-btn" onClick={toggleSound} aria-label="Toggle sound">
              {soundEnabled ? '🔊' : '🔇'} Sound {soundEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h2 className="section-title">Settings</h2>
          <div className="settings-grid">
            <div className="setting-item">
              <label htmlFor="focus-duration" className="setting-label">Focus Duration</label>
              <div className="setting-input-group">
                <input
                  id="focus-duration" type="number" min="1" max="60"
                  value={focusDuration}
                  onChange={(e) => setFocusDuration(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={state !== STATES.IDLE}
                  className="setting-input"
                  aria-label="Focus duration in minutes"
                />
                <span className="setting-unit">min</span>
              </div>
            </div>
            
            <div className="setting-item">
              <label htmlFor="break-duration" className="setting-label">Break Duration</label>
              <div className="setting-input-group">
                <input
                  id="break-duration" type="number" min="1" max="30"
                  value={breakDuration}
                  onChange={(e) => setBreakDuration(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={state !== STATES.IDLE}
                  className="setting-input"
                  aria-label="Break duration in minutes"
                />
                <span className="setting-unit">min</span>
              </div>
            </div>
          </div>
          {state !== STATES.IDLE && (
            <p className="settings-hint">Reset timer to change durations</p>
          )}
        </div>

        <div className="history-section">
          <h2 className="section-title">Today's Focus Sessions</h2>
          
          {history.length === 0 ? (
            <p className="empty-state">No completed sessions yet. Start your first focus session!</p>
          ) : (
            <div className="history-list">
              {history.map((session, index) => (
                <div 
                  key={session.timestamp} 
                  className="history-item"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <span className="history-check">✓</span>
                  <span className="history-duration">{session.duration}:00 focus</span>
                  <span className="history-separator">—</span>
                  <span className="history-time">{session.completedAt}</span>
                </div>
              ))}
            </div>
          )}
          
          {history.length > 0 && (
            <div className="history-summary">
              <div className="stat-item">
                <strong>{history.length}</strong> session{history.length !== 1 ? 's' : ''}
              </div>
              <div className="stat-item">
                <strong>{stats.totalMinutes}</strong> min total
              </div>
            </div>
          )}
        </div>
      </div>

      <audio 
        ref={audioRef}
        src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBzGH0fPTgjMGHm7A7+OZSBAQW7Lp8KheGAg+lvDzy3wsBjOF0PPVhDQGIG7A7+CXRxEPXbPq8qlfGQlBmN/zwn0sBy+D0PPWhTQHIW/A7eSWRREOXbPq8aheGglAmN/zwn0sBzCC0PPWhTQHIG/A7eSWRREOXbPp8aheGglAmN/zwn0sByCA0PPWhTMHIXC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHDA7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uSWRRIPXbPq8aheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRRIPXbPq8KheGQlAmN/zwn0sByB/0PPWhTMHIHC/7uWWRQ=="
        aria-label="Notification sound"
      />
    </div>
  )
}

export default App
// Add responsive timer helper comment
