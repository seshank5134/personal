import type { Metadata } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import AuthGate from '@/components/AuthGate'
import Nav from '@/components/Nav'

const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', weight: ['500', '700'] })
const body = Inter({ subsets: ['latin'], variable: '--font-body' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Orbit — Personal Tracker',
  description: 'Your personal space for tracking everything.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${mono.variable} font-body`}>
        <AuthGate>
          {children}
          <Nav />
        </AuthGate>
      </body>
    </html>
  )
}
