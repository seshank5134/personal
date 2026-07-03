'use client'

import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, Legend,
} from 'recharts'
import type { Category, Entry } from '@/lib/types'
import GlassCard from './GlassCard'

const tooltipStyle = {
  background: 'rgba(15,17,30,0.9)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 12,
  color: '#F5F5FA',
  fontSize: 12,
}

function lastNDays(n: number) {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

export default function StatsCharts({ categories, entries }: { categories: Category[]; entries: Entry[] }) {
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]))

  // Pie: total volume per category (all-time)
  const pieData = categories
    .map((c) => ({
      name: c.name,
      value: entries.filter((e) => e.category_id === c.id).reduce((s, e) => s + Number(e.value), 0),
      color: c.color,
    }))
    .filter((d) => d.value > 0)

  // Bar: daily total activity, last 7 days
  const days = lastNDays(7)
  const barData = days.map((day) => ({
    day: day.slice(5),
    total: entries.filter((e) => e.entry_date === day).reduce((s, e) => s + Number(e.value), 0),
  }))

  // Line: cumulative entries count per category over last 30 days
  const days30 = lastNDays(30)
  const lineData = days30.map((day) => {
    const row: Record<string, string | number> = { day: day.slice(5) }
    categories.forEach((c) => {
      row[c.name] = entries.filter((e) => e.category_id === c.id && e.entry_date <= day).length
    })
    return row
  })

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <GlassCard>
        <h3 className="font-display text-sm font-bold mb-4 text-muted uppercase tracking-wide">Effort split</h3>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
              {pieData.map((d, i) => (
                <Cell key={i} fill={d.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#9098B8' }} />
          </PieChart>
        </ResponsiveContainer>
      </GlassCard>

      <GlassCard>
        <h3 className="font-display text-sm font-bold mb-4 text-muted uppercase tracking-wide">Last 7 days</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="day" stroke="#9098B8" fontSize={11} />
            <YAxis stroke="#9098B8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="total" fill="#5B9DFF" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </GlassCard>

      <GlassCard className="md:col-span-2">
        <h3 className="font-display text-sm font-bold mb-4 text-muted uppercase tracking-wide">30-day trend</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="day" stroke="#9098B8" fontSize={11} />
            <YAxis stroke="#9098B8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#9098B8' }} />
            {categories.map((c) => (
              <Line key={c.id} type="monotone" dataKey={c.name} stroke={c.color} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </GlassCard>
    </div>
  )
}
