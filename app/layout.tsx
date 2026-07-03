import type { Metadata } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import AuthGate from '@/components/AuthGate'

const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', weight: ['500', '700'] })
const body = Inter({ subsets: ['latin'], variable: '--font-body' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Orbit — Personal Tracker',
  description: 'Track gym, DSA, Japanese, and everything else you\'re building.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${mono.variable} font-body`}>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  )
}
