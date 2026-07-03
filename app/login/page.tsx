'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import GlassCard from '@/components/GlassCard'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({ email })
    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <GlassCard className="w-full max-w-sm" hover={false}>
        <h1 className="font-display text-2xl font-bold mb-1">Orbit</h1>
        <p className="text-muted text-sm mb-6">Your personal tracker. Just for you.</p>

        {sent ? (
          <p className="text-sm">Check <span className="font-mono">{email}</span> for a sign-in link.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              required
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-dsa transition-colors"
            />
            <button
              type="submit"
              className="w-full bg-dsa/90 hover:bg-dsa text-white rounded-xl py-3 text-sm font-medium transition-colors"
            >
              Send magic link
            </button>
            {error && <p className="text-sm text-gym">{error}</p>}
          </form>
        )}
      </GlassCard>
    </main>
  )
}
