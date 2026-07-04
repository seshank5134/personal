'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/',          label: 'Dashboard', icon: '◎' },
  { href: '/habits',    label: 'Habits',    icon: '□' },
  { href: '/marks',     label: 'Marks',     icon: '◈' },
  { href: '/gym',       label: 'Gym',       icon: '◉' },
  { href: '/notes',     label: 'Notes',     icon: '◧' },
  { href: '/pomodoro',  label: 'Focus',     icon: '◷' },
  { href: '/add',       label: 'Log',       icon: '+' },
]

export default function Nav() {
  const path = usePathname()
  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <div className="glass flex gap-1 px-3 py-2 rounded-2xl">
        {links.map(({ href, label, icon }) => {
          const active = path === href
          return (
            <Link key={href} href={href}
              className="flex flex-col items-center px-3 py-2 rounded-xl text-xs transition-all"
              style={{
                background: active ? 'rgba(91,157,255,0.18)' : 'transparent',
                color:      active ? '#5B9DFF' : '#9098B8',
              }}>
              <span className="text-base leading-none mb-0.5">{icon}</span>
              <span className="hidden md:block">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
