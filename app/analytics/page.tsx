'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Entry } from '@/lib/types'
import GlassCard from '@/components/GlassCard'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, LineChart, Line, Legend, Cell,
} from 'recharts'

type Period = 'week' | 'month' | '3months'

const tooltipStyle = {
  background: 'var(--bg, #0b0e1a)',
  border: '1px solid var(--glass-border)',
  borderRadius: 12,
  color: 'var(--ink)',
  fontSize: 12,
}

function daysAgo(n: number) {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

function weekLabel(date: string) {
  return new Date(date + 'T00:00').toLocaleDateString('en', { weekday: 'short', month: 'numeric', day: 'numeric' })
}

export default function AnalyticsPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [entries, setEntries]       = useState<Entry[]>([])
  const [period, setPeriod]         = useState<Period>('week')
  const [loading, setLoading]       = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: c }, { data: e }] = await Promise.all([
      supabase.from('categories').select('*').order('created_at'),
      supabase.from('entries').select('*').order('entry_date'),
    ])
    setCategories(c ?? [])
    setEntries(e ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const days = period === 'week' ? daysAgo(7) : period === 'month' ? daysAgo(30) : daysAgo(90)

  // Daily totals
  const dailyData = days.map(day => {
    const row: Record<string, string | number> = {
      day: period === 'week'
        ? new Date(day + 'T00:00').toLocaleDateString('en', { weekday: 'short' })
        : day.slice(5),
    }
    let total = 0
    categories.forEach(c => {
      const v = entries.filter(e => e.entry_date === day && e.category_id === c.id)
        .reduce((s, e) => s + Number(e.value), 0)
      row[c.name] = v
      total += v
    })
    row.total = total
    return row
  })

  // Per-category totals for the period
  const catTotals = categories.map(c => ({
    name: c.name, icon: c.icon, color: c.color,
    total: entries
      .filter(e => days.includes(e.entry_date) && e.category_id === c.id)
      .reduce((s, e) => s + Number(e.value), 0),
    sessions: entries.filter(e => days.includes(e.entry_date) && e.category_id === c.id).length,
  })).sort((a, b) => b.total - a.total)

  // Best day
  const bestDay = [...dailyData].sort((a, b) => Number(b.total) - Number(a.total))[0]

  // Streak
  function computeStreak() {
    const dates = new Set(entries.map(e => e.entry_date))
    let s = 0; const d = new Date()
    while (dates.has(d.toISOString().slice(0, 10))) { s++; d.setDate(d.getDate() - 1) }
    return s
  }

  // Weekly grouped bar for month/3month view
  function weeklyData() {
    const weeks: Record<string, Record<string, number>> = {}
    days.forEach(day => {
      const weekStart = new Date(day + 'T00:00')
      weekStart.setDate(weekStart.getDate() - weekStart.getDay())
      const key = weekStart.toISOString().slice(0, 10)
      if (!weeks[key]) weeks[key] = {}
      entries.filter(e => e.entry_date === day).forEach(e => {
        const cat = categories.find(c => c.id === e.category_id)
        if (cat) weeks[key][cat.name] = (weeks[key][cat.name] || 0) + Number(e.value)
      })
    })
    return Object.entries(weeks).map(([week, vals]) => ({ week: week.slice(5), ...vals }))
  }

  const totalSessions = entries.filter(e => days.includes(e.entry_date)).length
  const activeDays    = new Set(entries.filter(e => days.includes(e.entry_date)).map(e => e.entry_date)).size

  return (
    <main className="min-h-screen p-4 md:p-8 pb-28 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Analytics</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>Your productivity over time.</p>
        </div>
        <div className="flex gap-2">
          {(['week','month','3months'] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all border"
              style={{
                background:  period === p ? 'rgba(91,157,255,0.18)' : 'var(--surface)',
                borderColor: period === p ? '#5B9DFF' : 'var(--divider)',
                color:       period === p ? '#5B9DFF' : 'var(--muted)',
              }}>
              {p === '3months' ? '3 mo' : p}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="font-mono text-sm" style={{ color: 'var(--muted)' }}>loading…</p>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Sessions',    val: totalSessions },
              { label: 'Active days', val: activeDays },
              { label: 'Best day',    val: bestDay?.total ?? 0, sub: bestDay?.day },
              { label: 'Streak',      val: `${computeStreak()}d` },
            ].map(({ label, val, sub }) => (
              <GlassCard key={label} hover={false} className="!p-4 text-center">
                <p className="font-mono text-2xl font-bold">{val}</p>
                {sub && <p className="font-mono text-xs mt-0.5" style={{ color: '#5B9DFF' }}>{sub}</p>}
                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{label}</p>
              </GlassCard>
            ))}
          </div>

          {/* Daily stacked bar */}
          <GlassCard hover={false} className="mb-6">
            <h3 className="font-display text-sm font-bold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
              {period === 'week' ? 'Daily activity' : 'Weekly activity'}
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              {period === 'week' ? (
                <BarChart data={dailyData} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                  <XAxis dataKey="day" stroke="var(--muted)" fontSize={11} />
                  <YAxis stroke="var(--muted)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
                  {categories.map(c => (
                    <Bar key={c.id} dataKey={c.name} stackId="a" fill={c.color} radius={[0,0,0,0]} />
                  ))}
                </BarChart>
              ) : (
                <BarChart data={weeklyData()} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                  <XAxis dataKey="week" stroke="var(--muted)" fontSize={11} />
                  <YAxis stroke="var(--muted)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {categories.map(c => (
                    <Bar key={c.id} dataKey={c.name} stackId="a" fill={c.color} />
                  ))}
                </BarChart>
              )}
            </ResponsiveContainer>
          </GlassCard>

          {/* Trend lines */}
          <GlassCard hover={false} className="mb-6">
            <h3 className="font-display text-sm font-bold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
              Cumulative trend
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyData} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                <XAxis dataKey="day" stroke="var(--muted)" fontSize={11} />
                <YAxis stroke="var(--muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {categories.map(c => (
                  <Line key={c.id} type="monotone" dataKey={c.name} stroke={c.color} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </GlassCard>

          {/* Category breakdown */}
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {catTotals.map(c => (
              <GlassCard key={c.name} hover={false} className="!p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{c.icon}</span>
                  <span className="font-display font-bold text-sm">{c.name}</span>
                  <span className="ml-auto font-mono text-xs" style={{ color: c.color }}>
                    {c.sessions} sessions
                  </span>
                </div>
                <div className="w-full rounded-full h-1.5 mb-2" style={{ background: 'var(--divider)' }}>
                  <div className="h-1.5 rounded-full transition-all"
                    style={{
                      width: `${catTotals[0].total > 0 ? (c.total / catTotals[0].total) * 100 : 0}%`,
                      background: c.color,
                    }} />
                </div>
                <p className="font-mono text-xl font-bold" style={{ color: c.color }}>{c.total}</p>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>total {period}</p>
              </GlassCard>
            ))}
          </div>
        </>
      )}
    </main>
  )
}
