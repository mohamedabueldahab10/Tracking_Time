import { useSyncExternalStore } from 'react'

const KEY = 'theme'
const root = document.documentElement
const listeners = new Set<() => void>()

const saved = localStorage.getItem(KEY)
const startDark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
root.classList.toggle('dark', startDark)

const isDark = () => root.classList.contains('dark')

export function toggleTheme(): void {
  const dark = !isDark()
  root.classList.toggle('dark', dark)
  localStorage.setItem(KEY, dark ? 'dark' : 'light')
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useIsDark = () => useSyncExternalStore(subscribe, isDark)
