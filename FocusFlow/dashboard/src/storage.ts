export type Task = { id: string; text: string; done: boolean; createdAt: number }
export type Session = { id: string; startedAt: number; durationSec: number; note?: string }

const KEY = 'focusflow:v1'

export type Persisted = {
  tasks: Task[]
  sessions: Session[]
  blocklist: string[]
  settings: {
    focusMin: number
    breakMin: number
    longBreakMin: number
    cyclesUntilLongBreak: number
  }
}

const defaults: Persisted = {
  tasks: [],
  sessions: [],
  blocklist: ['youtube.com', 'instagram.com', 'tiktok.com'],
  settings: { focusMin: 25, breakMin: 5, longBreakMin: 15, cyclesUntilLongBreak: 4 },
}

export function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<Persisted>
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks as Task[] : defaults.tasks,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions as Session[] : defaults.sessions,
      blocklist: Array.isArray(parsed.blocklist) ? (parsed.blocklist as string[]).filter(Boolean) : defaults.blocklist,
    }
  } catch {
    return defaults
  }
}

export function saveState(state: Persisted) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function uid(prefix='id') {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`
}
