'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from './ThemeToggle'

const links = [
  { href: '/',         label: 'Home',    icon: '◎' },
  { href: '/habits',   label: 'Habits',  icon: '□' },
  { href: '/marks',    label: 'Marks',   icon: '◈' },
  { href: '/gym',      label: 'Gym',     icon: '◉' },
  { href: '/notes',    label: 'Notes',   icon: '◧' },
  { href: '/calendar', label: 'Cal',     icon: '▦' },
  { href: '/analytics',label: 'Stats',   icon: '▲' },
  { href: '/ai',       label: 'AI',      icon: '✦' },
  { href: '/pomodoro', label: 'Focus',   icon: '◷' },
  { href: '/add',      label: 'Log',     icon: '+' },
]

export default function Nav() {
  const path = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 px-2 pb-2 md:bottom-6 md:left-1/2 md:right-auto md:px-0 md:-translate-x-1/2">
      <div className="glass flex items-center gap-0.5 px-2 py-1.5 rounded-2xl overflow-x-auto scrollbar-hide">
        {links.map(({ href, label, icon }) => {
          const active = path === href
          return (
            <Link key={href} href={href}
              className="flex flex-col items-center px-2.5 py-1.5 rounded-xl text-[11px] transition-all shrink-0"
              style={{
                background: active ? 'rgba(91,157,255,0.18)' : 'transparent',
                color:      active ? '#5B9DFF' : 'var(--muted)',
              }}>
              <span className="text-sm leading-none mb-0.5">{icon}</span>
              <span>{label}</span>
            </Link>
          )
        })}
        <div className="ml-1 shrink-0">
          <ThemeToggle />
        </div>
      </div>
    </nav>
  )
}
