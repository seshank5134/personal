'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Subject, Mark } from '@/lib/types'
import GlassCard from '@/components/GlassCard'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const COLORS = ['#5B9DFF','#FF6B5B','#FF8FB3','#A78BFA','#34D399','#FBBF24']

const tooltipStyle = {
  background: 'rgba(15,17,30,0.9)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 12,
  color: '#F5F5FA',
  fontSize: 12,
}

export default function MarksPage() {
  const [subjects, setSubjects]       = useState<Subject[]>([])
  const [marks, setMarks]             = useState<Mark[]>([])
  const [activeTab, setActiveTab]     = useState<string>('all')
  const [loading, setLoading]         = useState(true)
  const [addingSub, setAddingSub]     = useState(false)
  const [addingMark, setAddingMark]   = useState(false)
  const [subName, setSubName]         = useState('')
  const [subColor, setSubColor]       = useState(COLORS[0])
  const [markLabel, setMarkLabel]     = useState('')
  const [markScore, setMarkScore]     = useState('')
  const [markMax, setMarkMax]         = useState('100')
  const [markSubject, setMarkSubject] = useState('')
  const [markDate, setMarkDate]       = useState(() => new Date().toISOString().slice(0, 10))
  const [markNotes, setMarkNotes]     = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: s }, { data: m }] = await Promise.all([
      supabase.from('subjects').select('*').order('created_at'),
      supabase.from('marks').select('*').order('mark_date', { ascending: false }),
    ])
    setSubjects(s ?? [])
    setMarks(m ?? [])
    if (s && s.length > 0 && markSubject === '') setMarkSubject(s[0].id)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function addSubject(e: React.FormEvent) {
    e.preventDefault()
    if (!subName.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('subjects')
      .insert({ user_id: user.id, name: subName.trim(), color: subColor })
      .select().single()
    if (data) {
      setSubjects(p => [...p, data])
      setMarkSubject(data.id)
      setSubName(''); setAddingSub(false)
    }
  }

  async function addMark(e: React.FormEvent) {
    e.preventDefault()
    if (!markLabel.trim() || !markSubject) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('marks').insert({
      user_id: user.id,
      subject_id: markSubject,
      label: markLabel.trim(),
      score: markScore !== '' ? Number(markScore) : null,
      max_score: Number(markMax) || 100,
      mark_date: markDate,
      notes: markNotes || null,
    }).select().single()
    if (data) {
      setMarks(p => [data, ...p])
      setMarkLabel(''); setMarkScore(''); setMarkNotes(''); setAddingMark(false)
    }
  }

  async function deleteMark(id: string) {
    await supabase.from('marks').delete().eq('id', id)
    setMarks(p => p.filter(m => m.id !== id))
  }

  function percent(score: number | null, max: number) {
    if (score === null) return null
    return Math.round((score / max) * 100)
  }

  function gradeColor(pct: number | null) {
    if (pct === null) return '#9098B8'
    if (pct >= 80) return '#34D399'
    if (pct >= 60) return '#FBBF24'
    return '#FF6B5B'
  }

  const filtered = activeTab === 'all' ? marks : marks.filter(m => m.subject_id === activeTab)
  const activeSub = subjects.find(s => s.id === activeTab)

  // Chart: average % per subject
  const chartData = subjects.map(s => {
    const subMarks = marks.filter(m => m.subject_id === s.id && m.score !== null)
    const avg = subMarks.length
      ? Math.round(subMarks.reduce((sum, m) => sum + (m.score! / m.max_score) * 100, 0) / subMarks.length)
      : null
    return { name: s.name, avg: avg ?? 0, color: s.color }
  }).filter(d => d.avg > 0)

  return (
    <main className="min-h-screen p-6 pb-28 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Marks</h1>
          <p className="text-muted text-sm mt-0.5">Scores, tests, assignments — all in one place.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setAddingSub(v => !v); setAddingMark(false) }}
            className="bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 rounded-xl text-sm transition-colors">
            + Subject
          </button>
          <button onClick={() => { setAddingMark(v => !v); setAddingSub(false) }}
            className="bg-dsa/90 hover:bg-dsa text-white px-3 py-2 rounded-xl text-sm font-medium transition-colors">
            + Mark
          </button>
        </div>
      </div>

      {addingSub && (
        <GlassCard hover={false} className="mb-4">
          <form onSubmit={addSubject} className="flex gap-3 items-end flex-wrap">
            <div className="flex-1 min-w-40">
              <label className="text-xs text-muted block mb-1">Subject name</label>
              <input value={subName} onChange={e => setSubName(e.target.value)}
                placeholder="e.g. Maths, Physics…"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Color</label>
              <div className="flex gap-1.5">
                {COLORS.map(c => (
                  <button type="button" key={c} onClick={() => setSubColor(c)}
                    className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                    style={{ background: c, outline: subColor === c ? `3px solid ${c}` : 'none', outlineOffset: 2 }} />
                ))}
              </div>
            </div>
            <button type="submit" className="bg-dsa/90 hover:bg-dsa text-white rounded-xl px-4 py-2.5 text-sm font-medium transition-colors">
              Add
            </button>
          </form>
        </GlassCard>
      )}

      {addingMark && subjects.length > 0 && (
        <GlassCard hover={false} className="mb-4">
          <form onSubmit={addMark} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs text-muted block mb-1">Subject</label>
              <select value={markSubject} onChange={e => setMarkSubject(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none">
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Label</label>
              <input value={markLabel} onChange={e => setMarkLabel(e.target.value)}
                placeholder="e.g. Unit 2 Test"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Score</label>
              <input type="number" value={markScore} onChange={e => setMarkScore(e.target.value)}
                placeholder="e.g. 78"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none font-mono" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Out of</label>
              <input type="number" value={markMax} onChange={e => setMarkMax(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none font-mono" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Date</label>
              <input type="date" value={markDate} onChange={e => setMarkDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Notes (optional)</label>
              <input value={markNotes} onChange={e => setMarkNotes(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="bg-dsa/90 hover:bg-dsa text-white rounded-xl px-5 py-2.5 text-sm font-medium transition-colors">
                Save mark
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      {chartData.length > 1 && (
        <GlassCard hover={false} className="mb-6">
          <h3 className="font-display text-sm font-bold mb-4 text-muted uppercase tracking-wide">Average per subject</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" stroke="#9098B8" fontSize={11} />
              <YAxis stroke="#9098B8" fontSize={11} domain={[0, 100]} unit="%" />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, 'Average']} />
              <Bar dataKey="avg" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <rect key={i} fill={d.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
      )}

      {/* Subject tabs */}
      {subjects.length > 0 && (
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => setActiveTab('all')}
            className="px-4 py-1.5 rounded-xl text-sm transition-all border"
            style={{
              background: activeTab === 'all' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
              borderColor: activeTab === 'all' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
            }}>
            All
          </button>
          {subjects.map(s => (
            <button key={s.id} onClick={() => setActiveTab(s.id)}
              className="px-4 py-1.5 rounded-xl text-sm transition-all border"
              style={{
                background: activeTab === s.id ? `${s.color}22` : 'rgba(255,255,255,0.03)',
                borderColor: activeTab === s.id ? s.color : 'rgba(255,255,255,0.08)',
                color: activeTab === s.id ? s.color : '#9098B8',
              }}>
              {s.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-muted font-mono text-sm">loading…</p>
      ) : filtered.length === 0 ? (
        <GlassCard hover={false} className="text-center py-12">
          <p className="text-muted text-sm">No marks yet. Add a subject first, then start logging.</p>
        </GlassCard>
      ) : (
        <GlassCard hover={false}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted text-xs uppercase tracking-wide border-b border-white/8">
                <th className="pb-3 text-left font-medium">Label</th>
                <th className="pb-3 text-left font-medium hidden sm:table-cell">Subject</th>
                <th className="pb-3 text-center font-medium">Score</th>
                <th className="pb-3 text-center font-medium">%</th>
                <th className="pb-3 text-right font-medium hidden sm:table-cell">Date</th>
                <th className="pb-3 w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, i) => {
                const pct = percent(m.score, m.max_score)
                const sub = subjects.find(s => s.id === m.subject_id)
                return (
                  <tr key={m.id}
                    className={`border-b border-white/5 ${i % 2 === 0 ? '' : 'bg-white/[0.015]'}`}>
                    <td className="py-3 pr-4">
                      <p>{m.label}</p>
                      {m.notes && <p className="text-muted text-xs mt-0.5">{m.notes}</p>}
                    </td>
                    <td className="py-3 pr-4 hidden sm:table-cell">
                      {sub && (
                        <span className="px-2 py-0.5 rounded-lg text-xs"
                          style={{ background: `${sub.color}22`, color: sub.color }}>
                          {sub.name}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-center font-mono">
                      {m.score !== null ? `${m.score}/${m.max_score}` : '—'}
                    </td>
                    <td className="py-3 text-center font-mono font-bold"
                      style={{ color: gradeColor(pct) }}>
                      {pct !== null ? `${pct}%` : '—'}
                    </td>
                    <td className="py-3 text-right text-muted hidden sm:table-cell">{m.mark_date}</td>
                    <td className="py-3 text-right">
                      <button onClick={() => deleteMark(m.id)}
                        className="text-muted hover:text-gym transition-colors text-xs px-1">×</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </GlassCard>
      )}
    </main>
  )
}
