'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Entry } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

type Tab = 'summary' | 'plan' | 'chat'
type Message = { role: 'user' | 'assistant'; content: string }

function buildContext(categories: Category[], entries: Entry[]) {
  const today = new Date().toISOString().slice(0, 10)
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7)
  const weekKey = weekAgo.toISOString().slice(0, 10)

  const recentEntries = entries.filter(e => e.entry_date >= weekKey)
  const allTime = entries.length

  const catStats = categories.map(c => {
    const all    = entries.filter(e => e.category_id === c.id)
    const recent = recentEntries.filter(e => e.category_id === c.id)
    return {
      name: c.name,
      unit: c.unit,
      totalSessions: all.length,
      weekSessions: recent.length,
      weekTotal: recent.reduce((s, e) => s + Number(e.value), 0),
      lastEntry: all.sort((a,b) => b.entry_date.localeCompare(a.entry_date))[0]?.entry_date ?? null,
    }
  })

  const activeDaysThisWeek = new Set(recentEntries.map(e => e.entry_date)).size

  return `You are an AI study and fitness assistant embedded in "Orbit", a personal tracker app.
Today is ${today}. Here is the user's data:

CATEGORIES: ${categories.map(c => c.name).join(', ')}

CATEGORY STATS (last 7 days):
${catStats.map(c =>
  `- ${c.name}: ${c.weekSessions} sessions, ${c.weekTotal} ${c.unit ?? 'units'} this week. Total ever: ${c.totalSessions} sessions. Last logged: ${c.lastEntry ?? 'never'}`
).join('\n')}

ACTIVE DAYS THIS WEEK: ${activeDaysThisWeek}/7
TOTAL ENTRIES ALL TIME: ${allTime}

RECENT ENTRIES (last 7 days):
${recentEntries.slice(-20).map(e => {
  const cat = categories.find(c => c.id === e.category_id)
  return `  ${e.entry_date}: ${cat?.name} — ${e.value} ${cat?.unit ?? ''}${e.notes ? ` (${e.notes})` : ''}`
}).join('\n') || '  None'}

Be specific, personal, and honest. Reference the actual numbers. Keep responses concise and actionable.`
}

async function callClaude(systemPrompt: string, messages: Message[]) {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system: systemPrompt, messages }),
  })
  const data = await res.json()
  if (data.error) return `⚠️ ${data.error}`
  return data.text ?? 'No response.'
}

export default function AIPage() {
  const [tab, setTab]                 = useState<Tab>('summary')
  const [categories, setCategories]   = useState<Category[]>([])
  const [entries, setEntries]         = useState<Entry[]>([])
  const [loading, setLoading]         = useState(true)
  const [generating, setGenerating]   = useState(false)
  const [summary, setSummary]         = useState<string>('')
  const [plan, setPlan]               = useState<string>('')
  const [messages, setMessages]       = useState<Message[]>([])
  const [input, setInput]             = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)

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
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function generateSummary() {
    setGenerating(true)
    const ctx = buildContext(categories, entries)
    const text = await callClaude(ctx, [{
      role: 'user',
      content: 'Give me an honest weekly summary. What did I do well? What did I miss or slack on? Be specific with numbers. End with 2-3 sharp action points for next week.',
    }])
    setSummary(text)
    setGenerating(false)
  }

  async function generatePlan() {
    setGenerating(true)
    const ctx = buildContext(categories, entries)
    const text = await callClaude(ctx, [{
      role: 'user',
      content: 'Based on my recent activity, create a realistic study and gym plan for next week (Monday to Sunday). Include specific targets for each category. Make it ambitious but achievable given my recent consistency. Format it clearly day by day.',
    }])
    setPlan(text)
    setGenerating(false)
  }

  async function sendChat() {
    if (!input.trim() || generating) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setGenerating(true)
    const ctx = buildContext(categories, entries)
    const text = await callClaude(ctx, newMessages)
    setMessages(prev => [...prev, { role: 'assistant', content: text }])
    setGenerating(false)
  }

  function MarkdownText({ text }: { text: string }) {
    const lines = text.split('\n')
    return (
      <div className="space-y-2 text-sm leading-relaxed">
        {lines.map((line, i) => {
          if (line.startsWith('## ')) return <h3 key={i} className="font-display font-bold text-base mt-3">{line.slice(3)}</h3>
          if (line.startsWith('# '))  return <h2 key={i} className="font-display font-bold text-lg mt-4">{line.slice(2)}</h2>
          if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-bold">{line.slice(2,-2)}</p>
          if (line.startsWith('- ') || line.startsWith('• ')) return (
            <div key={i} className="flex gap-2">
              <span style={{ color: '#5B9DFF' }}>·</span>
              <span>{line.slice(2)}</span>
            </div>
          )
          if (line.trim() === '') return <div key={i} className="h-1" />
          return <p key={i}>{line}</p>
        })}
      </div>
    )
  }

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'summary', label: 'Week Summary', icon: '📊' },
    { key: 'plan',    label: 'Next Week Plan', icon: '📅' },
    { key: 'chat',    label: 'Chat',  icon: '💬' },
  ]

  return (
    <main className="min-h-screen p-4 md:p-8 pb-28 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">AI Assistant</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>
          Powered by Claude. Knows your actual data.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0 border"
            style={{
              background:  tab === t.key ? 'rgba(91,157,255,0.18)' : 'var(--surface)',
              borderColor: tab === t.key ? '#5B9DFF' : 'var(--divider)',
              color:       tab === t.key ? '#5B9DFF' : 'var(--muted)',
            }}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="font-mono text-sm" style={{ color: 'var(--muted)' }}>loading your data…</p>
      ) : (
        <>
          {/* ─── Summary ─── */}
          {tab === 'summary' && (
            <GlassCard hover={false}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold">This week's report</h3>
                <button onClick={generateSummary} disabled={generating}
                  className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background: generating ? 'var(--surface)' : '#5B9DFF',
                    color: generating ? 'var(--muted)' : '#fff',
                  }}>
                  {generating ? 'Generating…' : summary ? 'Regenerate' : 'Generate summary'}
                </button>
              </div>
              {summary ? (
                <MarkdownText text={summary} />
              ) : (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Click "Generate summary" — Claude will analyse your last 7 days and give you an honest breakdown.
                </p>
              )}
            </GlassCard>
          )}

          {/* ─── Plan ─── */}
          {tab === 'plan' && (
            <GlassCard hover={false}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold">Next week's plan</h3>
                <button onClick={generatePlan} disabled={generating}
                  className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background: generating ? 'var(--surface)' : '#FF6B5B',
                    color: generating ? 'var(--muted)' : '#fff',
                  }}>
                  {generating ? 'Planning…' : plan ? 'Regenerate' : 'Generate plan'}
                </button>
              </div>
              {plan ? (
                <MarkdownText text={plan} />
              ) : (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Claude will build a realistic Mon–Sun plan based on your recent activity and consistency.
                </p>
              )}
            </GlassCard>
          )}

          {/* ─── Chat ─── */}
          {tab === 'chat' && (
            <GlassCard hover={false} className="flex flex-col" style={{ minHeight: '520px' }}>
              <h3 className="font-display font-bold mb-4">Ask anything about your data</h3>

              {/* Message thread */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1" style={{ maxHeight: '360px' }}>
                {messages.length === 0 && (
                  <div className="space-y-2">
                    {[
                      'How consistent have I been this week?',
                      'Which category am I neglecting?',
                      'How many DSA problems did I do this month?',
                      'What should I focus on today?',
                    ].map(q => (
                      <button key={q} onClick={() => setInput(q)}
                        className="block w-full text-left px-4 py-3 rounded-xl text-sm transition-all"
                        style={{ background: 'var(--surface)', color: 'var(--muted)', border: '1px solid var(--divider)' }}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className="max-w-[85%] px-4 py-3 rounded-2xl text-sm"
                      style={{
                        background: msg.role === 'user' ? '#5B9DFF22' : 'var(--surface)',
                        border: `1px solid ${msg.role === 'user' ? '#5B9DFF44' : 'var(--divider)'}`,
                      }}>
                      {msg.role === 'assistant'
                        ? <MarkdownText text={msg.content} />
                        : <p>{msg.content}</p>}
                    </div>
                  </div>
                ))}
                {generating && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 rounded-2xl text-sm" style={{ background: 'var(--surface)', border: '1px solid var(--divider)', color: 'var(--muted)' }}>
                      <span className="font-mono">thinking…</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendChat()}
                  placeholder="Ask about your data…"
                  className="flex-1 orbit-input"
                />
                <button onClick={sendChat} disabled={generating || !input.trim()}
                  className="px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0"
                  style={{
                    background: input.trim() && !generating ? '#5B9DFF' : 'var(--surface)',
                    color: input.trim() && !generating ? '#fff' : 'var(--muted)',
                  }}>
                  Send
                </button>
              </div>
            </GlassCard>
          )}
        </>
      )}
    </main>
  )
}
