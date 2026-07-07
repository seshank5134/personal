'use client'
import { useTheme } from '@/lib/theme'

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme()
  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all text-lg ${className}`}
      style={{ background: 'var(--surface)', border: '1px solid var(--divider)', color: 'var(--muted)' }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
