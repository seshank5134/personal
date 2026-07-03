import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        base: '#0B0E1A',
        glass: 'rgba(255,255,255,0.06)',
        glassBorder: 'rgba(255,255,255,0.12)',
        ink: '#F5F5FA',
        muted: '#9098B8',
        gym: '#FF6B5B',
        dsa: '#5B9DFF',
        japanese: '#FF8FB3',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        glass: '24px',
      },
      boxShadow: {
        depth: '0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)',
        depthHover: '0 16px 48px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)',
      },
    },
  },
  plugins: [],
}
export default config
