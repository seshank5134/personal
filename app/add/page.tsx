'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

const DEFAULT_CATEGORIES = [
  { name: 'Gym',     color: '#FF6B5B', icon: '🏋️', unit: 'sessions' },
  { name: 'DSA',     color: '#5B9DFF', icon: '🧠',  unit: 'problems' },
  { name: 'Japanese',color: '#FF8FB3', icon: '🈴',  unit: 'minutes'  },
]

export default function AddEntryPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [selected, setSelected]     = useState<string>('')
  const [value, setValue]           = useState('1')
  const [notes, setNotes]           = useState('')
  const [date, setDate]             = useState(() => new Date().toISOString().slice(0, 10))
  const [saved, setSaved]           = useState(false)
  const [loading, setLoading]       = useState(true)
  const router = useRouter()

  useEffect(() => { loadCategories() }, [])

  async function loadCategories() {
    setLoading(true)
    const { data } = await supabase.from('categories').select('*').order('created_at')

    if (data && data.length > 0) {
      // Deduplicate by name just in case of old double-seed
      const seen = new Set<string>()
      const unique = data.filter(c => {
        if (seen.has(c.name)) return false
        seen.add(c.name)
        return true
      })
      setCategories(unique)
      setSelected(unique[0].id)
    } else {
      // No categories at all — seed defaults once
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const seed = DEFAULT_CATEGORIES.map(c => ({ ...c, user_id: user.id }))
        const { data: created } = await supabase.from('categories').insert(seed).select()
        if (created) { setCategories(created); setSelected(created[0].id) }
      }
    }
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !selected) return
    await supabase.from('entries').insert({
      user_id: user.id, category_id: selected,
      entry_date: date, value: Number(value) || 1,
      notes: notes || null,
    })
    setSaved(true)
    setNotes('')
    setTimeout(() => router.push('/'), 700)
  }

  if (loading) return (
    <main className="min-h-screen flex items-center justify-center text-muted font-mono text-sm">
      loading…
    </main>
  )

  return (
    <main className="min-h-screen p-6 pb-28 flex items-center justify-center">
      <GlassCard className="w-full max-w-md" hover={false}>
        <h1 className="font-display text-xl font-bold mb-6">Log today</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category pills */}
          <div className="flex gap-2 flex-wrap">
            {categories.map(c => (
              <button type="button" key={c.id} onClick={() => setSelected(c.id)}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-all border"
                style={{
                  background:   selected === c.id ? `${c.color}33` : 'rgba(255,255,255,0.04)',
                  borderColor:  selected === c.id ? c.color : 'rgba(255,255,255,0.1)',
                }}>
                {c.icon} {c.name}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs text-muted block mb-1">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
          </div>

          <div>
            <label className="text-xs text-muted block mb-1">
              Amount ({categories.find(c => c.id === selected)?.unit ?? 'units'})
            </label>
            <input type="number" step="any" value={value} onChange={e => setValue(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none font-mono" />
          </div>

          <div>
            <label className="text-xs text-muted block mb-1">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none resize-none" />
          </div>

          <button type="submit"
            className="w-full bg-dsa/90 hover:bg-dsa text-white rounded-xl py-3 text-sm font-medium transition-colors">
            {saved ? 'Saved ✓' : 'Save entry'}
          </button>
        </form>
      </GlassCard>
    </main>
  )
}
