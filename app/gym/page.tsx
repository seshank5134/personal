'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { GymExercise } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// JS getDay() returns 0=Sun…6=Sat; we want 0=Mon…6=Sun
function todayIndex() {
  const d = new Date().getDay()
  return d === 0 ? 6 : d - 1
}

const MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio', 'Full Body', 'Rest']

export default function GymPage() {
  const [exercises, setExercises] = useState<GymExercise[]>([])
  const [loading, setLoading]     = useState(true)
  const [activeDay, setActiveDay] = useState<number>(todayIndex())
  const [adding, setAdding]       = useState(false)
  const [exName, setExName]       = useState('')
  const [exSets, setExSets]       = useState('')
  const [exReps, setExReps]       = useState('')
  const [exNotes, setExNotes]     = useState('')
  const today = todayIndex()

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('gym_schedule').select('*').order('sort_order')
    setExercises(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function addExercise(e: React.FormEvent) {
    e.preventDefault()
    if (!exName.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const dayExercises = exercises.filter(ex => ex.day_of_week === activeDay)
    const { data } = await supabase.from('gym_schedule').insert({
      user_id: user.id,
      day_of_week: activeDay,
      exercise: exName.trim(),
      sets: exSets ? Number(exSets) : null,
      reps: exReps || null,
      notes: exNotes || null,
      sort_order: dayExercises.length,
    }).select().single()
    if (data) {
      setExercises(prev => [...prev, data])
      setExName(''); setExSets(''); setExReps(''); setExNotes(''); setAdding(false)
    }
  }

  async function deleteExercise(id: string) {
    await supabase.from('gym_schedule').delete().eq('id', id)
    setExercises(prev => prev.filter(ex => ex.id !== id))
  }

  const dayExercises = exercises.filter(ex => ex.day_of_week === activeDay)
  const totalExercises = exercises.length
  const activeDays = new Set(exercises.map(ex => ex.day_of_week)).size

  return (
    <main className="min-h-screen p-6 pb-28 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Gym Plan</h1>
          <p className="text-muted text-sm mt-0.5">Weekly schedule. Know what you're lifting before you arrive.</p>
        </div>
        <button onClick={() => setAdding(v => !v)}
          className="bg-gym/90 hover:bg-gym text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          {adding ? 'Cancel' : '+ Exercise'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <GlassCard hover={false} className="text-center !py-3 !px-2">
          <p className="font-mono text-xl font-bold text-gym">{totalExercises}</p>
          <p className="text-muted text-xs mt-0.5">exercises</p>
        </GlassCard>
        <GlassCard hover={false} className="text-center !py-3 !px-2">
          <p className="font-mono text-xl font-bold text-gym">{activeDays}</p>
          <p className="text-muted text-xs mt-0.5">active days</p>
        </GlassCard>
        <GlassCard hover={false} className="text-center !py-3 !px-2">
          <p className="font-mono text-xl font-bold text-gym">{dayExercises.length}</p>
          <p className="text-muted text-xs mt-0.5">{DAYS[activeDay]} exercises</p>
        </GlassCard>
      </div>

      {/* Day tabs */}
      <div className="grid grid-cols-7 gap-1.5 mb-6">
        {DAYS.map((day, i) => {
          const count = exercises.filter(ex => ex.day_of_week === i).length
          const isToday = i === today
          const isActive = i === activeDay
          return (
            <button key={day} onClick={() => setActiveDay(i)}
              className="flex flex-col items-center py-2 px-1 rounded-xl text-xs transition-all border"
              style={{
                background: isActive ? 'rgba(255,107,91,0.18)' : isToday ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
                borderColor: isActive ? '#FF6B5B' : isToday ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.07)',
                color: isActive ? '#FF6B5B' : isToday ? '#F5F5FA' : '#9098B8',
              }}>
              <span className="font-medium">{day}</span>
              {count > 0 && (
                <span className="mt-0.5 font-mono" style={{ color: isActive ? '#FF6B5B' : '#9098B8' }}>
                  {count}
                </span>
              )}
              {isToday && !isActive && <span className="mt-0.5 text-[9px] text-white/40">today</span>}
            </button>
          )
        })}
      </div>

      {/* Add form */}
      {adding && (
        <GlassCard hover={false} className="mb-6">
          <p className="font-display text-sm font-bold mb-3">Add to {DAYS[activeDay]}</p>
          <form onSubmit={addExercise} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-muted block mb-1">Exercise</label>
                <input value={exName} onChange={e => setExName(e.target.value)}
                  placeholder="e.g. Bench Press"
                  list="muscle-groups"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
                <datalist id="muscle-groups">
                  {MUSCLE_GROUPS.map(m => <option key={m} value={m} />)}
                </datalist>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs text-muted block mb-1">Sets</label>
                  <input type="number" value={exSets} onChange={e => setExSets(e.target.value)}
                    placeholder="4"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none font-mono" />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-muted block mb-1">Reps</label>
                  <input value={exReps} onChange={e => setExReps(e.target.value)}
                    placeholder="8-12"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none font-mono" />
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Notes (optional)</label>
              <input value={exNotes} onChange={e => setExNotes(e.target.value)}
                placeholder="e.g. Increase weight next week"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none" />
            </div>
            <button type="submit"
              className="bg-gym/90 hover:bg-gym text-white rounded-xl px-5 py-2.5 text-sm font-medium transition-colors">
              Add exercise
            </button>
          </form>
        </GlassCard>
      )}

      {/* Exercise list */}
      {loading ? (
        <p className="text-muted font-mono text-sm">loading…</p>
      ) : dayExercises.length === 0 ? (
        <GlassCard hover={false} className="text-center py-12">
          <p className="text-muted text-sm">Nothing planned for {DAYS[activeDay]}.</p>
          <p className="text-muted text-xs mt-1">Add exercises above, or leave it as a rest day.</p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {dayExercises.map((ex, i) => (
            <GlassCard key={ex.id} hover={false} className="!py-4 flex items-center gap-4">
              <span className="font-mono text-xs text-muted w-5 shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{ex.exercise}</p>
                {ex.notes && <p className="text-muted text-xs mt-0.5">{ex.notes}</p>}
              </div>
              {(ex.sets || ex.reps) && (
                <div className="text-right shrink-0">
                  {ex.sets && <span className="font-mono text-sm text-gym">{ex.sets}</span>}
                  {ex.sets && ex.reps && <span className="text-muted text-xs mx-1">×</span>}
                  {ex.reps && <span className="font-mono text-sm">{ex.reps}</span>}
                </div>
              )}
              <button onClick={() => deleteExercise(ex.id)}
                className="text-muted hover:text-gym transition-colors text-sm shrink-0">×</button>
            </GlassCard>
          ))}
        </div>
      )}
    </main>
  )
}
