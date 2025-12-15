import React, { useEffect, useMemo, useRef, useState } from 'react'
import { loadState, saveState, uid, type Persisted, type Task, type Session } from './storage'

type Mode = 'focus' | 'break' | 'longBreak'

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

export default function App() {
  const [state, setState] = useState<Persisted>(() => loadState())
  const [mode, setMode] = useState<Mode>('focus')
  const [running, setRunning] = useState(false)
  const [cycleCount, setCycleCount] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(() => state.settings.focusMin * 60)
  const [sessionNote, setSessionNote] = useState('')
  const tickRef = useRef<number | null>(null)
  const startedAtRef = useRef<number | null>(null)

  useEffect(() => { saveState(state) }, [state])

  useEffect(() => {
    if (running) return
    const next = mode === 'focus'
      ? state.settings.focusMin * 60
      : mode === 'break'
        ? state.settings.breakMin * 60
        : state.settings.longBreakMin * 60
    setSecondsLeft(next)
  }, [state.settings.focusMin, state.settings.breakMin, state.settings.longBreakMin, mode, running])

  useEffect(() => {
    if (!running) {
      if (tickRef.current) window.clearInterval(tickRef.current)
      tickRef.current = null
      return
    }
    if (tickRef.current) return
    tickRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => prev > 0 ? prev - 1 : 0)
    }, 1000)
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current)
      tickRef.current = null
    }
  }, [running])

  useEffect(() => {
    if (!running) return
    if (secondsLeft !== 0) return
    setRunning(false)

    if (mode === 'focus' && startedAtRef.current) {
      const durationSec = state.settings.focusMin * 60
      const sess: Session = { id: uid('sess'), startedAt: startedAtRef.current, durationSec, note: sessionNote.trim() || undefined }
      setState(s => ({ ...s, sessions: [sess, ...s.sessions].slice(0, 200) }))
      setSessionNote('')
      startedAtRef.current = null
    }

    if (mode === 'focus') {
      const nextCycle = cycleCount + 1
      setCycleCount(nextCycle)
      const useLong = nextCycle % state.settings.cyclesUntilLongBreak === 0
      setMode(useLong ? 'longBreak' : 'break')
    } else {
      setMode('focus')
    }
  }, [secondsLeft, running, mode, cycleCount, state.settings.focusMin, state.settings.cyclesUntilLongBreak, sessionNote, state])

  const totalFocusMin7d = useMemo(() => {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 3600 * 1000
    const sec = state.sessions.filter(s => s.startedAt >= weekAgo).reduce((a, b) => a + b.durationSec, 0)
    return Math.round(sec / 60)
  }, [state.sessions])

  function start() {
    if (running) return
    setRunning(true)
    if (mode === 'focus') startedAtRef.current = Date.now()
  }
  function pause() { setRunning(false) }
  function reset() {
    setRunning(false)
    const next = mode === 'focus'
      ? state.settings.focusMin * 60
      : mode === 'break'
        ? state.settings.breakMin * 60
        : state.settings.longBreakMin * 60
    setSecondsLeft(next)
    if (mode === 'focus') startedAtRef.current = null
  }
  function skip() { setRunning(false); setSecondsLeft(0) }

  function addTask(text: string) {
    const t = text.trim()
    if (!t) return
    const task: Task = { id: uid('task'), text: t, done: false, createdAt: Date.now() }
    setState(s => ({ ...s, tasks: [task, ...s.tasks] }))
  }
  function toggleTask(id: string) {
    setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t) }))
  }
  function deleteTask(id: string) {
    setState(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) }))
  }

  function updateSetting<K extends keyof Persisted['settings']>(key: K, value: number) {
    setState(s => ({ ...s, settings: { ...s.settings, [key]: value } }))
  }

  function setBlocklist(textareaValue: string) {
    const domains = textareaValue.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 200)
    setState(s => ({ ...s, blocklist: domains }))
  }

  async function exportBlocklist() {
    const payload = JSON.stringify({ blocklist: state.blocklist }, null, 2)
    try { await navigator.clipboard.writeText(payload) } catch {}
    alert('Blocklist JSON copied to clipboard.')
  }

  const blocklistText = state.blocklist.join('\n')
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'break' ? 'Break' : 'Long Break'

  return (
    <div className="wrap">
      <header className="header">
        <div>
          <h1>FocusFlow</h1>
          <p className="sub">Timer · Tasks · Blocklist · Sessions</p>
        </div>
        <div className="stat">
          <div className="statNum">{totalFocusMin7d}</div>
          <div className="statLab">focus minutes (7d)</div>
        </div>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Timer</h2>
          <div className="timerRow">
            <div className="pill">{modeLabel}</div>
            <div className="pill">Cycle {cycleCount}</div>
          </div>

          <div className="timer">{fmt(secondsLeft)}</div>

          {mode === 'focus' && (
            <textarea className="note" placeholder="Session note (optional)…" value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)} rows={3} />
          )}

          <div className="btnRow">
            {!running ? (
              <button className="btn primary" onClick={start}>Start</button>
            ) : (
              <button className="btn" onClick={pause}>Pause</button>
            )}
            <button className="btn" onClick={reset}>Reset</button>
            <button className="btn danger" onClick={skip}>Skip</button>
          </div>

          <details className="details">
            <summary>Settings</summary>
            <div className="settings">
              <label>Focus (min)
                <input type="number" min={1} max={180} value={state.settings.focusMin}
                  onChange={(e) => updateSetting('focusMin', Number(e.target.value))} />
              </label>
              <label>Break (min)
                <input type="number" min={1} max={60} value={state.settings.breakMin}
                  onChange={(e) => updateSetting('breakMin', Number(e.target.value))} />
              </label>
              <label>Long break (min)
                <input type="number" min={1} max={90} value={state.settings.longBreakMin}
                  onChange={(e) => updateSetting('longBreakMin', Number(e.target.value))} />
              </label>
              <label>Cycles until long break
                <input type="number" min={1} max={10} value={state.settings.cyclesUntilLongBreak}
                  onChange={(e) => updateSetting('cyclesUntilLongBreak', Number(e.target.value))} />
              </label>
            </div>
          </details>
        </section>

        <section className="card">
          <h2>Tasks</h2>
          <TaskComposer onAdd={addTask} />
          <div className="list">
            {state.tasks.length === 0 && <div className="muted">No tasks yet.</div>}
            {state.tasks.map(t => (
              <div key={t.id} className={"task " + (t.done ? "done" : "")}>
                <label className="taskLeft">
                  <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} />
                  <span>{t.text}</span>
                </label>
                <button className="iconBtn" title="Delete" onClick={() => deleteTask(t.id)}>✕</button>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Blocklist</h2>
          <p className="muted">This list is for the Chrome extension. Enter one domain per line.</p>
          <textarea className="blocklist" value={blocklistText} onChange={(e) => setBlocklist(e.target.value)} rows={10} />
          <div className="btnRow">
            <button className="btn" onClick={exportBlocklist}>Export JSON</button>
          </div>
          <p className="muted">Tip: Chrome → Extensions → FocusFlow Blocker → Options → Import.</p>
        </section>

        <section className="card">
          <h2>Sessions</h2>
          <p className="muted">Latest focus sessions.</p>
          <div className="list">
            {state.sessions.length === 0 && <div className="muted">No sessions recorded yet. Start a focus session to log it.</div>}
            {state.sessions.slice(0, 20).map(s => (
              <div key={s.id} className="sess">
                <div className="sessTop">
                  <span className="pill">{Math.round(s.durationSec/60)} min</span>
                  <span className="muted">{new Date(s.startedAt).toLocaleString()}</span>
                </div>
                {s.note && <div className="sessNote">{s.note}</div>}
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="footer">
        <span className="muted">Local-only demo app. Data saved in your browser.</span>
      </footer>
    </div>
  )
}

function TaskComposer({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <div className="compose">
      <input className="input" placeholder="Add a task…" value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { onAdd(text); setText('') }}} />
      <button className="btn primary" onClick={() => { onAdd(text); setText('') }}>Add</button>
    </div>
  )
}
