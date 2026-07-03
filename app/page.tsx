'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { Category, Entry } from '@/lib/types'
import GlassCard from '@/components/GlassCard'
import StatsCharts from '@/components/StatsCharts'

export default function Dashboard() {
  const [categories, setCategories] = useState<Category[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data: cats } = await supabase.from('categories').select('*').order('created_at')
    const { data: ents } = await supabase.from('entries').select('*').order('entry_date', { ascending: false })
    setCategories(cats ?? [])
    setEntries(ents ?? [])
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  const today = new Date().toISOString().slice(0, 10)
  const todayCount = entries.filter((e) => e.entry_date === today).length
  const streak = computeStreak(entries)

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Orbit</h1>
          <p className="text-muted text-sm mt-1">Your progress, in one view.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/add" className="bg-dsa/90 hover:bg-dsa text-white rounded-xl px-5 py-2.5 text-sm font-medium transition-colors">
            + Log entry
          </Link>
          <button onClick={handleLogout} className="text-muted hover:text-ink text-sm px-3">
            Sign out
          </button>
        </div>
      </header>

      {loading ? (
        <p className="text-muted font-mono text-sm">loading your data…</p>
      ) : entries.length === 0 ? (
        <GlassCard hover={false} className="text-center py-16">
          <p className="text-lg mb-2">Nothing logged yet.</p>
          <p className="text-muted text-sm mb-6">Your first entry is the start of the trend line.</p>
          <Link href="/add" className="inline-block bg-dsa/90 hover:bg-dsa text-white rounded-xl px-6 py-3 text-sm font-medium transition-colors">
            Log your first entry
          </Link>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <GlassCard hover={false} className="text-center">
              <p className="font-mono text-2xl font-bold">{entries.length}</p>
              <p className="text-muted text-xs mt-1">total entries</p>
            </GlassCard>
            <GlassCard hover={false} className="text-center">
              <p className="font-mono text-2xl font-bold">{todayCount}</p>
              <p className="text-muted text-xs mt-1">logged today</p>
            </GlassCard>
            <GlassCard hover={false} className="text-center">
              <p className="font-mono text-2xl font-bold">{streak}</p>
              <p className="text-muted text-xs mt-1">day streak</p>
            </GlassCard>
            <GlassCard hover={false} className="text-center">
              <p className="font-mono text-2xl font-bold">{categories.length}</p>
              <p className="text-muted text-xs mt-1">categories</p>
            </GlassCard>
          </div>

          <StatsCharts categories={categories} entries={entries} />
        </>
      )}
    </main>
  )
}

function computeStreak(entries: Entry[]): number {
  const dates = new Set(entries.map((e) => e.entry_date))
  let streak = 0
  const d = new Date()
  while (true) {
    const key = d.toISOString().slice(0, 10)
    if (dates.has(key)) {
      streak++
      d.setDate(d.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}
