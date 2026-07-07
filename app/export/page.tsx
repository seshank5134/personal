'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Entry, Habit, HabitLog, Mark, Subject, GymExercise, Note } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

export default function ExportPage() {
  const [categories,   setCategories]   = useState<Category[]>([])
  const [entries,      setEntries]      = useState<Entry[]>([])
  const [habits,       setHabits]       = useState<Habit[]>([])
  const [habitLogs,    setHabitLogs]    = useState<HabitLog[]>([])
  const [subjects,     setSubjects]     = useState<Subject[]>([])
  const [marks,        setMarks]        = useState<Mark[]>([])
  const [gymSchedule,  setGymSchedule]  = useState<GymExercise[]>([])
  const [notes,        setNotes]        = useState<Note[]>([])
  const [loading,      setLoading]      = useState(true)
  const [exporting,    setExporting]    = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const [c, e, h, hl, s, m, g, n] = await Promise.all([
      supabase.from('categories').select('*'),
      supabase.from('entries').select('*').order('entry_date'),
      supabase.from('habits').select('*'),
      supabase.from('habit_logs').select('*').order('log_date'),
      supabase.from('subjects').select('*'),
      supabase.from('marks').select('*').order('mark_date'),
      supabase.from('gym_schedule').select('*').order('day_of_week'),
      supabase.from('notes').select('*').order('updated_at', { ascending: false }),
    ])
    setCategories(c.data ?? [])
    setEntries(e.data ?? [])
    setHabits(h.data ?? [])
    setHabitLogs(hl.data ?? [])
    setSubjects(s.data ?? [])
    setMarks(m.data ?? [])
    setGymSchedule(g.data ?? [])
    setNotes(n.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // ── CSV helpers ──────────────────────────────────────────────────────────────
  function toCSV(rows: object[]) {
    if (!rows.length) return ''
    const headers = Object.keys(rows[0])
    const lines = [
      headers.join(','),
      ...rows.map(row =>
        headers.map(h => {
          const val = String((row as Record<string, unknown>)[h] ?? '')
          return val.includes(',') || val.includes('"') || val.includes('\n')
            ? `"${val.replace(/"/g, '""')}"` : val
        }).join(',')
      ),
    ]
    return lines.join('\n')
  }

  function download(filename: string, content: string, mime = 'text/csv') {
    const blob = new Blob([content], { type: mime })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  async function exportEntries() {
    setExporting('entries')
    const rows = entries.map(e => ({
      date:     e.entry_date,
      category: categories.find(c => c.id === e.category_id)?.name ?? '',
      value:    e.value,
      unit:     categories.find(c => c.id === e.category_id)?.unit ?? '',
      notes:    e.notes ?? '',
    }))
    download(`orbit-entries-${today()}.csv`, toCSV(rows))
    setExporting(null)
  }

  async function exportHabits() {
    setExporting('habits')
    const rows = habitLogs.map(l => ({
      date:  l.log_date,
      habit: habits.find(h => h.id === l.habit_id)?.name ?? '',
      done:  l.done ? 'yes' : 'no',
    }))
    download(`orbit-habits-${today()}.csv`, toCSV(rows))
    setExporting(null)
  }

  async function exportMarks() {
    setExporting('marks')
    const rows = marks.map(m => ({
      date:      m.mark_date,
      subject:   subjects.find(s => s.id === m.subject_id)?.name ?? '',
      label:     m.label,
      score:     m.score ?? '',
      max_score: m.max_score,
      percent:   m.score != null ? Math.round((m.score / m.max_score) * 100) + '%' : '',
      notes:     m.notes ?? '',
    }))
    download(`orbit-marks-${today()}.csv`, toCSV(rows))
    setExporting(null)
  }

  async function exportGym() {
    setExporting('gym')
    const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
    const rows = gymSchedule.map(g => ({
      day:      DAYS[g.day_of_week],
      exercise: g.exercise,
      sets:     g.sets ?? '',
      reps:     g.reps ?? '',
      notes:    g.notes ?? '',
    }))
    download(`orbit-gym-${today()}.csv`, toCSV(rows))
    setExporting(null)
  }

  async function exportFullBackup() {
    setExporting('backup')
    const backup = {
      exported_at: new Date().toISOString(),
      categories,
      entries,
      habits,
      habit_logs: habitLogs,
      subjects,
      marks,
      gym_schedule: gymSchedule,
      notes,
    }
    download(`orbit-backup-${today()}.json`, JSON.stringify(backup, null, 2), 'application/json')
    setExporting(null)
  }

  function today() { return new Date().toISOString().slice(0, 10) }

  const exportCards = [
    {
      key:     'entries',
      icon:    '📈',
      title:   'Activity Log',
      desc:    `${entries.length} entries across ${categories.length} categories`,
      color:   '#5B9DFF',
      action:  exportEntries,
      label:   'Download CSV',
    },
    {
      key:     'habits',
      icon:    '✅',
      title:   'Habits Log',
      desc:    `${habitLogs.length} habit check-ins across ${habits.length} habits`,
      color:   '#34D399',
      action:  exportHabits,
      label:   'Download CSV',
    },
    {
      key:     'marks',
      icon:    '📝',
      title:   'Marks & Scores',
      desc:    `${marks.length} marks across ${subjects.length} subjects`,
      color:   '#FF8FB3',
      action:  exportMarks,
      label:   'Download CSV',
    },
    {
      key:     'gym',
      icon:    '🏋️',
      title:   'Gym Schedule',
      desc:    `${gymSchedule.length} exercises planned`,
      color:   '#FF6B5B',
      action:  exportGym,
      label:   'Download CSV',
    },
    {
      key:     'backup',
      icon:    '💾',
      title:   'Full Backup',
      desc:    'Everything — entries, habits, marks, gym, notes as JSON',
      color:   '#A78BFA',
      action:  exportFullBackup,
      label:   'Download JSON',
    },
  ]

  return (
    <main className="min-h-screen p-4 md:p-8 pb-28 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Export Data</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>
          Your data, your way. Download anytime.
        </p>
      </div>

      {loading ? (
        <p className="font-mono text-sm" style={{ color: 'var(--muted)' }}>loading…</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {exportCards.map(card => (
            <GlassCard key={card.key} hover={false} className="!p-5">
              <div className="flex items-start gap-3 mb-4">
                <span className="text-2xl">{card.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm">{card.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{card.desc}</p>
                </div>
              </div>
              <button
                onClick={card.action}
                disabled={exporting !== null}
                className="w-full py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{
                  background:  exporting === card.key ? 'var(--surface)' : `${card.color}22`,
                  border:      `1px solid ${exporting === card.key ? 'var(--divider)' : card.color + '55'}`,
                  color:       exporting === card.key ? 'var(--muted)' : card.color,
                }}
              >
                {exporting === card.key ? 'Preparing…' : card.label}
              </button>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassCard hover={false} className="mt-6 !p-4">
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          <strong style={{ color: 'var(--ink)' }}>Privacy note:</strong> All exports run entirely in your browser —
          your data never leaves your device or passes through any third-party server.
          The JSON backup can be used to restore your data or import it elsewhere.
        </p>
      </GlassCard>
    </main>
  )
}
