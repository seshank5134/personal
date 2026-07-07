'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { Category, Entry } from '@/lib/types'
import GlassCard from '@/components/GlassCard'
import ThemeToggle from '@/components/ThemeToggle'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts'

const tooltipStyle = {
  background: 'var(--bg, #0b0e1a)',
  border: '1px solid var(--glass-border)',
  borderRadius: 12,
  color: 'var(--ink)',
  fontSize: 12,
}

function lastNDays(n: number) {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

function computeStreak(entries: Entry[]) {
  const dates = new Set(entries.map(e => e.entry_date))
  let s = 0; const d = new Date()
  while (dates.has(d.toISOString().slice(0, 10))) { s++; d.setDate(d.getDate() - 1) }
  return s
}

export default function Dashboard() {
  const [categories, setCategories] = useState<Category[]>([])
  const [entries,    setEntries]    = useState<Entry[]>([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [{ data: c }, { data: e }] = await Promise.all([
        supabase.from('categories').select('*').order('created_at'),
        supabase.from('entries').select('*').order('entry_date', { ascending: false }),
      ])
      setCategories(c ?? [])
      setEntries(e ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const today   = new Date().toISOString().slice(0, 10)
  const days7   = lastNDays(7)
  const days30  = lastNDays(30)

  const pieData = categories
    .map(c => ({ name: c.name, value: entries.filter(e => e.category_id === c.id).reduce((s,e) => s + Number(e.value), 0), color: c.color }))
    .filter(d => d.value > 0)

  const barData = days7.map(day => ({
    day: new Date(day + 'T00:00').toLocaleDateString('en', { weekday: 'short' }),
    total: entries.filter(e => e.entry_date === day).reduce((s, e) => s + Number(e.value), 0),
  }))

  const lineData = days30.map(day => {
    const row: Record<string, string | number> = { day: day.slice(5) }
    categories.forEach(c => {
      row[c.name] = entries.filter(e => e.category_id === c.id && e.entry_date <= day).length
    })
    return row
  })

  const quickLinks = [
    { href: '/add',      label: 'Log entry',  icon: '+',  color: '#5B9DFF' },
    { href: '/analytics',label: 'Analytics',  icon: '▲',  color: '#34D399' },
    { href: '/calendar', label: 'Calendar',   icon: '▦',  color: '#A78BFA' },
    { href: '/ai',       label: 'AI Summary', icon: '✦',  color: '#FF8FB3' },
    { href: '/export',   label: 'Export',     icon: '📤', color: '#FBBF24' },
    { href: '/pomodoro', label: 'Focus',      icon: '◷',  color: '#FF6B5B' },
  ]

  return (
    <main className="min-h-screen p-4 md:p-8 pb-28 max-w-5xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold">Orbit</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Your progress, in one view.</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => supabase.auth.signOut()}
            className="text-sm px-3 py-2 rounded-xl transition-colors"
            style={{ color: 'var(--muted)', background: 'var(--surface)' }}>
            Sign out
          </button>
        </div>
      </header>

      {/* Quick links */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-6">
        {quickLinks.map(({ href, label, icon, color }) => (
          <Link key={href} href={href}
            className="glass flex flex-col items-center py-3 px-2 rounded-2xl text-xs font-medium transition-all hover:-translate-y-1 text-center gap-1"
            style={{ color }}>
            <span className="text-lg leading-none">{icon}</span>
            <span style={{ color: 'var(--muted)' }}>{label}</span>
          </Link>
        ))}
      </div>

      {loading ? (
        <p className="font-mono text-sm" style={{ color: 'var(--muted)' }}>loading your data…</p>
      ) : entries.length === 0 ? (
        <GlassCard hover={false} className="text-center py-16">
          <p className="text-lg mb-2">Nothing logged yet.</p>
          <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>Your first entry starts the trend line.</p>
          <Link href="/add"
            className="inline-block text-white rounded-xl px-6 py-3 text-sm font-medium transition-colors"
            style={{ background: '#5B9DFF' }}>
            Log your first entry
          </Link>
        </GlassCard>
      ) : (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Total entries',   val: entries.length },
              { label: 'Logged today',    val: entries.filter(e => e.entry_date === today).length },
              { label: 'Day streak',      val: computeStreak(entries) },
              { label: 'Categories',      val: categories.length },
            ].map(({ label, val }) => (
              <GlassCard key={label} hover={false} className="!p-4 text-center">
                <p className="font-mono text-2xl font-bold">{val}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{label}</p>
              </GlassCard>
            ))}
          </div>

          {/* Charts */}
          <div className="grid gap-4 md:grid-cols-2 mb-4">
            <GlassCard hover={false}>
              <h3 className="font-display text-xs font-bold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Effort split</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={4}>
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} stroke="none" />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
                </PieChart>
              </ResponsiveContainer>
            </GlassCard>

            <GlassCard hover={false}>
              <h3 className="font-display text-xs font-bold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Last 7 days</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                  <XAxis dataKey="day" stroke="var(--muted)" fontSize={11} />
                  <YAxis stroke="var(--muted)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="total" fill="#5B9DFF" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </GlassCard>
          </div>

          <GlassCard hover={false}>
            <h3 className="font-display text-xs font-bold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>30-day trend</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={lineData} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                <XAxis dataKey="day" stroke="var(--muted)" fontSize={11} />
                <YAxis stroke="var(--muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
                {categories.map(c => (
                  <Line key={c.id} type="monotone" dataKey={c.name} stroke={c.color} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </GlassCard>
        </>
      )}
    </main>
  )
}
