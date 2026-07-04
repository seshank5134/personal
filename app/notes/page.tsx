'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { Note } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

export default function NotesPage() {
  const [notes, setNotes]           = useState<Note[]>([])
  const [loading, setLoading]       = useState(true)
  const [activeNote, setActiveNote] = useState<Note | null>(null)
  const [search, setSearch]         = useState('')
  const [saving, setSaving]         = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('notes').select('*').order('pinned', { ascending: false }).order('updated_at', { ascending: false })
    setNotes(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function createNote() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('notes').insert({
      user_id: user.id, title: 'Untitled', body: '', pinned: false,
    }).select().single()
    if (data) {
      setNotes(prev => [data, ...prev])
      setActiveNote(data)
    }
  }

  function updateLocal(field: 'title' | 'body', value: string) {
    if (!activeNote) return
    const updated = { ...activeNote, [field]: value, updated_at: new Date().toISOString() }
    setActiveNote(updated)
    setNotes(prev => prev.map(n => n.id === updated.id ? updated : n))
    // Debounce save
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaving(true)
    saveTimer.current = setTimeout(async () => {
      await supabase.from('notes').update({ [field]: value, updated_at: new Date().toISOString() }).eq('id', updated.id)
      setSaving(false)
    }, 800)
  }

  async function togglePin(note: Note) {
    const updated = { ...note, pinned: !note.pinned }
    setNotes(prev => prev.map(n => n.id === note.id ? updated : n).sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    }))
    if (activeNote?.id === note.id) setActiveNote(updated)
    await supabase.from('notes').update({ pinned: !note.pinned }).eq('id', note.id)
  }

  async function deleteNote(id: string) {
    await supabase.from('notes').delete().eq('id', id)
    setNotes(prev => prev.filter(n => n.id !== id))
    if (activeNote?.id === id) setActiveNote(null)
  }

  function formatDate(iso: string) {
    const d = new Date(iso)
    const now = new Date()
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })
    }
    return d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
  }

  const filtered = notes.filter(n =>
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.body.toLowerCase().includes(search.toLowerCase())
  )

  const pinned   = filtered.filter(n => n.pinned)
  const unpinned = filtered.filter(n => !n.pinned)

  return (
    <main className="min-h-screen pb-28">
      <div className="flex h-[calc(100vh-7rem)] max-w-5xl mx-auto px-4 pt-6 gap-4">
        {/* Sidebar */}
        <div className="w-64 shrink-0 flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
            />
            <button onClick={createNote}
              className="bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-2 text-sm transition-colors">
              +
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {loading ? (
              <p className="text-muted font-mono text-xs text-center pt-8">loading…</p>
            ) : filtered.length === 0 ? (
              <p className="text-muted text-xs text-center pt-8">No notes yet.</p>
            ) : (
              <>
                {pinned.length > 0 && (
                  <>
                    <p className="text-muted text-[10px] uppercase tracking-wider px-1 pt-2 pb-1">Pinned</p>
                    {pinned.map(note => <NoteRow key={note.id} note={note} active={activeNote?.id === note.id} onSelect={setActiveNote} formatDate={formatDate} />)}
                    {unpinned.length > 0 && <p className="text-muted text-[10px] uppercase tracking-wider px-1 pt-2 pb-1">Notes</p>}
                  </>
                )}
                {unpinned.map(note => <NoteRow key={note.id} note={note} active={activeNote?.id === note.id} onSelect={setActiveNote} formatDate={formatDate} />)}
              </>
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="flex-1 flex flex-col glass rounded-3xl overflow-hidden">
          {activeNote ? (
            <>
              <div className="flex items-center gap-3 px-6 py-3 border-b border-white/8">
                <input
                  value={activeNote.title}
                  onChange={e => updateLocal('title', e.target.value)}
                  className="flex-1 bg-transparent font-display font-bold text-lg outline-none"
                  placeholder="Title"
                />
                <button onClick={() => togglePin(activeNote)}
                  className="text-base transition-opacity"
                  style={{ opacity: activeNote.pinned ? 1 : 0.35 }}
                  title={activeNote.pinned ? 'Unpin' : 'Pin'}>
                  📌
                </button>
                <button onClick={() => deleteNote(activeNote.id)}
                  className="text-muted hover:text-gym transition-colors text-sm">×</button>
                {saving && <span className="text-muted text-xs font-mono">saving…</span>}
              </div>
              <textarea
                value={activeNote.body}
                onChange={e => updateLocal('body', e.target.value)}
                className="flex-1 bg-transparent px-6 py-4 text-sm outline-none resize-none leading-relaxed"
                placeholder="Start writing…"
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
              <p className="text-muted text-lg mb-2">No note open</p>
              <p className="text-muted text-sm mb-6">Select one from the list, or start a new one.</p>
              <button onClick={createNote}
                className="bg-white/10 hover:bg-white/15 border border-white/15 px-5 py-2.5 rounded-xl text-sm transition-colors">
                New note
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

function NoteRow({ note, active, onSelect, formatDate }: {
  note: Note
  active: boolean
  onSelect: (n: Note) => void
  formatDate: (iso: string) => string
}) {
  return (
    <button
      onClick={() => onSelect(note)}
      className="w-full text-left px-3 py-2.5 rounded-xl transition-all border"
      style={{
        background: active ? 'rgba(91,157,255,0.12)' : 'rgba(255,255,255,0.03)',
        borderColor: active ? 'rgba(91,157,255,0.35)' : 'transparent',
      }}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium truncate">{note.title || 'Untitled'}</p>
        <span className="text-[10px] text-muted shrink-0">{formatDate(note.updated_at)}</span>
      </div>
      <p className="text-xs text-muted truncate mt-0.5">{note.body || 'Empty note'}</p>
    </button>
  )
}
