import { useState, useEffect, createContext, useContext } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const Store = createContext()
export function useStore() { return useContext(Store) }

const defaultChecklist = [
  { id: '1', text: 'Make your bed', done: false },
  { id: '2', text: 'Drink a glass of water', done: false },
  { id: '3', text: 'Write down one intention', done: false },
  { id: '4', text: 'Clear your workspace', done: false },
  { id: '5', text: 'Take 3 deep breaths', done: false },
]

const areas = [
  { id: 'health', label: 'Health', icon: '🌿', color: '#7BAE7F' },
  { id: 'relationships', label: 'Relationships', icon: '🫂', color: '#D4917B' },
  { id: 'work', label: 'Work', icon: '⚒️', color: '#8BA4C4' },
  { id: 'creativity', label: 'Creativity', icon: '🎨', color: '#C494C4' },
  { id: 'spirit', label: 'Spirit', icon: '🪷', color: '#B8C48B' },
]

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function loadDay() {
  const key = `soji_${todayKey()}`
  const saved = localStorage.getItem(key)
  if (saved) return JSON.parse(saved)
  return {
    intention: '',
    intentionMeaning: '',
    checklist: defaultChecklist.map(c => ({ ...c })),
    gratitude: ['', '', ''],
    reflection: '',
    areaScores: {},
    completed: false,
  }
}

function saveDay(data) {
  localStorage.setItem(`soji_${todayKey()}`, JSON.stringify(data))
}

function loadStreak() {
  return parseInt(localStorage.getItem('soji_streak') || '0')
}

function saveStreak(v) {
  localStorage.setItem('soji_streak', v.toString())
}

function Header({ apiKey, setApiKey, setShowSettings, showSettings }) {
  return (
    <header className="border-b border-border">
      <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🧹</span>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-tight text-text">SOJI</h1>
            <p className="text-[10px] text-text-muted tracking-widest uppercase">Daily Reset</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-text-muted font-serif">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <button onClick={() => setShowSettings(!showSettings)} className="w-8 h-8 flex items-center justify-center text-text-dim hover:text-text transition-colors">
            ⚙
          </button>
        </div>
      </div>
    </header>
  )
}

export default function App() {
  const [day, setDay] = useState(loadDay)
  const [streak, setStreak] = useState(loadStreak)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('soji_apikey') || '')
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => { saveDay(day) }, [day])
  useEffect(() => { saveStreak(streak) }, [streak])
  useEffect(() => { localStorage.setItem('soji_apikey', apiKey) }, [apiKey])

  const update = (patch) => setDay(prev => ({ ...prev, ...patch }))

  const toggleCheck = (id) => {
    update({
      checklist: day.checklist.map(c => c.id === id ? { ...c, done: !c.done } : c),
    })
  }

  const updateGratitude = (i, val) => {
    const g = [...day.gratitude]
    g[i] = val
    update({ gratitude: g })
  }

  const setAreaScore = (area, score) => {
    update({ areaScores: { ...day.areaScores, [area]: score } })
  }

  const completeDay = () => {
    update({ completed: true })
    setStreak(s => s + 1)
  }

  const completionRate = day.checklist.filter(c => c.done).length / day.checklist.length
  const areasDone = Object.keys(day.areaScores).length

  return (
    <Store.Provider value={{ day, update, toggleCheck, updateGratitude, setAreaScore, apiKey, areas, streak, completeDay }}>
      <div className="min-h-screen bg-bg">
        <Header apiKey={apiKey} setApiKey={setApiKey} showSettings={showSettings} setShowSettings={setShowSettings} />

        <AnimatePresence>
          {showSettings && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="border-b border-border overflow-hidden">
              <div className="max-w-3xl mx-auto px-6 py-5">
                <label className="text-[10px] text-text-dim font-medium uppercase tracking-widest block mb-2">MiMo API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full max-w-sm px-3 py-2 bg-surface border border-border text-sm text-text font-mono focus:outline-none focus:border-accent transition-colors"
                />
                <p className="text-[11px] text-text-muted mt-2 font-serif">Connect MiMo for AI-powered daily reflections and pattern analysis.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="max-w-3xl mx-auto px-6 py-10 space-y-12">
          {/* Intention */}
          <Section title="Today's Intention" subtitle="What is one word for today?">
            <div className="space-y-4">
              <input
                type="text"
                value={day.intention}
                onChange={e => update({ intention: e.target.value })}
                placeholder="One word..."
                className="w-full text-center text-3xl md:text-4xl font-serif font-semibold text-text bg-transparent border-none focus:outline-none placeholder:text-text-muted/40 tracking-tight"
              />
              <input
                type="text"
                value={day.intentionMeaning}
                onChange={e => update({ intentionMeaning: e.target.value })}
                placeholder="What does this word mean to you today?"
                className="w-full text-center text-sm text-text-dim bg-transparent border-none focus:outline-none placeholder:text-text-muted/30 font-serif"
              />
            </div>
          </Section>

          {/* Checklist */}
          <Section title="Morning Reset" subtitle="Small actions, clear mind">
            <div className="space-y-2">
              {day.checklist.map(item => (
                <button
                  key={item.id}
                  onClick={() => toggleCheck(item.id)}
                  className="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-surface transition-colors group"
                >
                  <span className={`w-5 h-5 border flex items-center justify-center transition-all ${item.done ? 'bg-accent border-accent text-white' : 'border-border2'}`}>
                    {item.done && <span className="text-xs">✓</span>}
                  </span>
                  <span className={`text-sm transition-all ${item.done ? 'text-text-muted line-through' : 'text-text'}`}>
                    {item.text}
                  </span>
                </button>
              ))}
              <div className="pt-3 px-4">
                <div className="w-full h-1 bg-surface2 overflow-hidden">
                  <motion.div
                    className="h-full bg-accent"
                    initial={{ width: 0 }}
                    animate={{ width: `${completionRate * 100}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-[10px] text-text-muted mt-2 text-right">{Math.round(completionRate * 100)}% complete</p>
              </div>
            </div>
          </Section>

          {/* Life Areas */}
          <Section title="Life Areas" subtitle="How balanced is your day?">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {areas.map(area => (
                <AreaCard key={area.id} area={area} />
              ))}
            </div>
          </Section>

          {/* Gratitude */}
          <Section title="Gratitude" subtitle="Three things you're grateful for">
            <div className="space-y-3">
              {day.gratitude.map((g, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-lg text-text-muted font-serif">{i + 1}.</span>
                  <input
                    type="text"
                    value={g}
                    onChange={e => updateGratitude(i, e.target.value)}
                    placeholder={["A person...", "A moment...", "A thing..."][i]}
                    className="flex-1 px-0 py-2 bg-transparent border-none border-b border-border text-sm text-text focus:outline-none placeholder:text-text-muted/30 font-serif"
                  />
                </div>
              ))}
            </div>
          </Section>

          {/* Evening Reflection */}
          <Section title="Evening Reflection" subtitle="How was your day?">
            <textarea
              value={day.reflection}
              onChange={e => update({ reflection: e.target.value })}
              placeholder="Write a few lines about your day..."
              rows={4}
              className="w-full px-4 py-3 bg-surface border border-border text-sm text-text font-serif focus:outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted/30 leading-relaxed"
            />
          </Section>

          {/* Complete Day */}
          {!day.completed ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center pb-8">
              <button
                onClick={completeDay}
                className="px-8 py-3 bg-text text-bg text-sm font-serif font-medium hover:bg-text-dim transition-colors"
              >
                Complete Today's Reset
              </button>
              {streak > 0 && (
                <p className="text-xs text-text-muted mt-3 font-serif">{streak} day streak 🔥</p>
              )}
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center pb-8 space-y-2">
              <p className="text-3xl">🪷</p>
              <p className="font-serif text-lg text-text">Today is reset.</p>
              <p className="text-sm text-text-dim font-serif">{streak} day streak</p>
            </motion.div>
          )}

          {/* MiMo Panel */}
          {apiKey ? <MiMoPanel /> : (
            <div className="text-center py-8 border-t border-border">
              <p className="text-xs text-text-muted font-serif">Connect MiMo in settings for AI-powered insights</p>
            </div>
          )}
        </main>
      </div>
    </Store.Provider>
  )
}

function Section({ title, subtitle, children }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <div className="mb-5">
        <h2 className="font-serif text-xl font-semibold text-text tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-text-muted mt-1 font-serif">{subtitle}</p>}
      </div>
      {children}
    </motion.section>
  )
}

function AreaCard({ area }) {
  const { day, setAreaScore } = useStore()
  const score = day.areaScores[area.id] || 0

  return (
    <div className="p-4 bg-surface border border-border hover:border-border2 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span>{area.icon}</span>
          <span className="text-sm font-serif font-medium text-text">{area.label}</span>
        </div>
        {score > 0 && <span className="text-xs text-text-muted font-serif">{['', 'Low', 'Medium', 'High'][score]}</span>}
      </div>
      <div className="flex gap-2">
        {[1, 2, 3].map(v => (
          <button
            key={v}
            onClick={() => setAreaScore(area.id, v)}
            className="flex-1 py-2 text-xs font-serif transition-all border"
            style={{
              background: score >= v ? `${area.color}20` : 'transparent',
              borderColor: score >= v ? area.color : 'var(--color-border)',
              color: score >= v ? area.color : 'var(--color-text-muted)',
            }}
          >
            {['', '✦', '✦✦', '✦✦✦'][v]}
          </button>
        ))}
      </div>
    </div>
  )
}

function MiMoPanel() {
  const { apiKey, day, areas } = useStore()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [activeTab, setActiveTab] = useState('reflect')
  const mimoBase = 'https://token-plan-sgp.xiaomimimo.com/v1'

  const analyze = async (type) => {
    setLoading(true)
    setActiveTab(type)
    setResult(null)

    const areaStr = areas.map(a => {
      const s = day.areaScores[a.id] || 0
      return `${a.label}: ${s > 0 ? ['Low', 'Medium', 'High'][s-1] : 'not set'}`
    }).join('\n')

    const prompts = {
      reflect: `You are a mindful Japanese-inspired life coach. Based on this daily check-in, write a brief, gentle reflection (3-4 sentences).\n\nIntention: ${day.intention || 'not set'}\nGratitude: ${day.gratitude.filter(Boolean).join(', ') || 'none'}\nLife areas:\n${areaStr}\nReflection: ${day.reflection || 'none'}\n\nBe warm, wise, and concise. Channel the spirit of wabi-sabi. No bullet points.`,
      wisdom: `You are a wise sage. Based on today's data, share one relevant Japanese proverb or philosophy concept that applies.\n\nIntention: ${day.intention || 'none'}\nAreas: ${areaStr}\n\nFormat: [Japanese term] — [meaning]. Then 2 sentences of gentle advice.`,
      pattern: `You are a pattern analyst. Look at this single day's data and suggest what pattern might emerge over time.\n\nIntention: ${day.intention || 'none'}\nGratitude: ${day.gratitude.filter(Boolean).join(', ')}\nAreas:\n${areaStr}\nReflection: ${day.reflection || 'none'}\n\nSuggest one insight about what this data reveals about priorities. 2-3 sentences.`,
    }

    try {
      const res = await fetch(`${mimoBase}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'mimo-v2.5',
          messages: [
            { role: 'system', content: 'You are a gentle, wise mindfulness guide inspired by Japanese philosophy. Be warm, concise, and profound. No bullet points.' },
            { role: 'user', content: prompts[type] },
          ],
          temperature: 0.8,
          max_tokens: 300,
        }),
      })
      const data = await res.json()
      setResult(data.choices?.[0]?.message?.content || 'No response.')
    } catch (err) {
      setResult(`Error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: 'reflect', label: 'Reflection' },
    { id: 'wisdom', label: 'Wisdom' },
    { id: 'pattern', label: 'Insight' },
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="border border-border bg-surface">
      <div className="px-4 py-3 border-b border-border flex items-center gap-2">
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
        <span className="text-[10px] text-text-dim uppercase tracking-widest font-medium">MiMo Insight</span>
      </div>
      <div className="flex border-b border-border">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => !loading && analyze(tab.id)}
            className={`flex-1 px-4 py-2.5 text-xs font-serif transition-colors ${activeTab === tab.id && result ? 'text-accent border-b border-accent' : 'text-text-dim hover:text-text'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="p-5 min-h-[80px]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-4">
            <motion.span className="w-1.5 h-1.5 bg-text-muted" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }} />
            <span className="text-xs text-text-muted font-serif">Reflecting...</span>
          </div>
        ) : result ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-text-dim leading-relaxed font-serif">{result}</motion.p>
        ) : (
          <p className="text-xs text-text-muted text-center font-serif py-4">Select an insight type</p>
        )}
      </div>
    </motion.div>
  )
}
