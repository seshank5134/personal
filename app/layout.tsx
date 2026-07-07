import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import AuthGate from '@/components/AuthGate'
import Nav from '@/components/Nav'
import { ThemeProvider } from '@/lib/theme'

const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', weight: ['500','700'] })
const body    = Inter({ subsets: ['latin'], variable: '--font-body' })
const mono    = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Orbit — Personal Tracker',
  description: 'Track gym, DSA, Japanese, habits and more.',
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${display.variable} ${body.variable} ${mono.variable} font-body`}>
        <ThemeProvider>
          <AuthGate>
            {children}
            <Nav />
          </AuthGate>
        </ThemeProvider>
      </body>
    </html>
  )
}
