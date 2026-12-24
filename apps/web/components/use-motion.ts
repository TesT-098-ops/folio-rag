import { useSyncExternalStore } from "react"

const KEY = "folio-motion"
const QUERY = "(prefers-reduced-motion: reduce)"
const listeners = new Set<() => void>()
let choice: boolean | null = null

// The person's own choice wins, otherwise follow the system setting
function read() {
  if (choice !== null) return choice
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return saved === "on"
  } catch {
    // Storage blocked: fall through to the system setting
  }
  return !window.matchMedia(QUERY).matches
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(QUERY)
  listeners.add(listener)
  media.addEventListener("change", listener)
  return () => {
    listeners.delete(listener)
    media.removeEventListener("change", listener)
  }
}

export function useMotion() {
  const moving = useSyncExternalStore(subscribe, read, () => false)

  function toggle() {
    choice = !moving
    try {
      localStorage.setItem(KEY, choice ? "on" : "off")
    } catch {
      // The choice still applies until the page reloads
    }
    listeners.forEach((listener) => listener())
  }

  return [moving, toggle] as const
}
