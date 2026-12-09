import { onUnmounted, ref } from 'vue'

import type { RoomView } from './game/api'

const API = `${import.meta.env.BASE_URL}api/rooms`

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || !data) throw new Error(data?.error ?? "The game didn't answer. Check your connection.")
  return data
}

export function createRoom() {
  return call<{ code: string; hostKey: string }>('', {})
}

/** Keeps one room's state fresh by asking for it every second, and counts down on the server's clock. */
export function useRoom(code: string) {
  const view = ref<RoomView | null>(null)
  const error = ref('')
  /** The server's time, ticking four times a second so countdowns move smoothly. */
  const now = ref(Date.now())
  let offset = 0

  function accept(next: RoomView) {
    view.value = next
    offset = next.now - Date.now()
    error.value = ''
  }

  async function refresh() {
    try {
      accept(await call<RoomView>(`/${code}`))
    } catch (problem) {
      error.value = problem instanceof Error ? problem.message : 'Something went wrong.'
    }
  }

  /** Sends an action and shows the room as it is afterwards. Returns false, with `error` set, when the game says no. */
  async function send(action: string, body: Record<string, unknown>) {
    try {
      accept(await call<RoomView>(`/${code}/${action}`, body))
      return true
    } catch (problem) {
      error.value = problem instanceof Error ? problem.message : 'Something went wrong.'
      return false
    }
  }

  void refresh()
  const poll = setInterval(refresh, 1000)
  const clock = setInterval(() => (now.value = Date.now() + offset), 250)
  onUnmounted(() => {
    clearInterval(poll)
    clearInterval(clock)
  })

  return { view, error, now, send }
}

/** "2:41", or an empty string when the phase has no timer. */
export function countdown(endsAt: number | null, now: number) {
  if (endsAt === null) return ''
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** localStorage can be blocked, so reads and writes never throw. */
export const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      // The game still works for this visit without it.
    }
  },
}
