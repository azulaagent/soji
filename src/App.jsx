import { useState, useEffect, createContext, useContext, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'

const Store = createContext()
export function useStore() { return useContext(Store) }

const areas = [
  { id: 'health', label: 'Health', icon: '🌿', color: '#6B9E6F', desc: 'Body & energy' },
  { id: 'relationships', label: 'Relations', icon: '🫂', color: '#D4856E', desc: 'People & bonds' },
  { id: 'work', label: 'Work', icon: '⚒️', color: '#7B94B4', desc: 'Craft & purpose' },
  { id: 'creativity', label: 'Create', icon: '🎨', color: '#B484B4', desc: 'Art & expression' },
  { id: 'spirit', label: 'Spirit', icon: '🪷', color: '#A8B47B', desc: 'Mind & soul' },
]

const defaultChecklist = [
  { id: '1', text: 'Make your bed', done: false },
  { id: '2', text: 'Drink water', done: false },
  { id: '3', text: 'Set one intention', done: false },
  { id: '4', text: 'Clear your space', done: false },
  { id: '5', text: 'Three deep breaths', done: false },
]

function todayKey() { return new Date().toISOString().slice(0, 10) }

function loadDay() {
  const saved = localStorage.getItem(`soji_${todayKey()}`)
  if (saved) return JSON.parse(saved)
  return { intention: '', checklist: defaultChecklist.map(c => ({ ...c })), gratitude: ['', '', ''], reflection: '', areaScores: {}, completed: false }
}

function saveDay(data) { localStorage.setItem(`soji_${todayKey()}`, JSON.stringify(data)) }
function loadStreak() { return parseInt(localStorage.getItem('soji_streak') || '0') }
function saveStreak(v) { localStorage.setItem('soji_streak', v.toString()) }

/* ─── Ensō SVG ─── */
function EnsoSVG({ size = 200, progress = 0 }) {
  const circumference = 2 * Math.PI * 85
  const offset = circumference - (progress * circumference)
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className="drop-shadow-sm">
      <circle cx="100" cy="100" r="85" fill="none" stroke="#E8E4DD" strokeWidth="2" />
      <circle cx="100" cy="100" r="85" fill="none" stroke="#C4A87C" strokeWidth="2.5"
        strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
        transform="rotate(-90 100 100)" style={{ transition: 'stroke-dashoffset 0.8s ease-out' }} />
      <circle cx="100" cy="100" r="60" fill="none" stroke="#E8E4DD" strokeWidth="0.5" />
    </svg>
  )
}

/* ─── Radar Chart for Life Areas ─── */
function RadarChart({ scores }) {
  const cx = 120, cy = 120, r = 90
  const n = areas.length
  const angleStep = (2 * Math.PI) / n

  const getPoint = (i, val) => {
    const angle = angleStep * i - Math.PI / 2
    return { x: cx + (val / 3) * r * Math.cos(angle), y: cy + (val / 3) * r * Math.sin(angle) }
  }

  const gridLevels = [1, 2, 3]
  const dataPoints = areas.map((a, i) => getPoint(i, scores[a.id] || 0))
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'

  return (
    <svg width="240" height="240" viewBox="0 0 240 240">
      {gridLevels.map(level => {
        const pts = areas.map((_, i) => getPoint(i, level))
        return <polygon key={level} points={pts.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#DDD8CF" strokeWidth="0.5" />
      })}
      {areas.map((_, i) => {
        const end = getPoint(i, 3)
        return <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#DDD8CF" strokeWidth="0.5" />
      })}
      <polygon points={dataPoints.map(p => `${p.x},${p.y}`).join(' ')} fill="rgba(196,168,124,0.15)" stroke="#C4A87C" strokeWidth="1.5" />
      {areas.map((a, i) => {
        const p = getPoint(i, 3.4)
        return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#7A746A" fontFamily="'Shippori Mincho', serif">{a.icon}</text>
      })}
    </svg>
  )
}

/* ─── Section Wrapper ─── */
function Section({ children, className = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })
  return (
    <motion.section ref={ref} initial={{ opacity: 0, y: 40 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`snap-section px-6 py-16 md:py-20 ${className}`}>
      <div className="max-w-3xl mx-auto w-full">{children}</div>
    </motion.section>
  )
}

/* ─── Main App ─── */
export default function App() {
  const [day, setDay] = useState(loadDay)
  const [streak, setStreak] = useState(loadStreak)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('soji_apikey') || '')
  const [showSettings, setShowSettings] = useState(false)
  const [currentSection, setCurrentSection] = useState(0)

  useEffect(() => { saveDay(day) }, [day])
  useEffect(() => { saveStreak(streak) }, [streak])
  useEffect(() => { localStorage.setItem('soji_apikey', apiKey) }, [apiKey])

  const update = (patch) => setDay(prev => ({ ...prev, ...patch }))
  const toggleCheck = (id) => update({ checklist: day.checklist.map(c => c.id === id ? { ...c, done: !c.done } : c) })
  const updateGratitude = (i, val) => { const g = [...day.gratitude]; g[i] = val; update({ gratitude: g }) }
  const setAreaScore = (area, score) => update({ areaScores: { ...day.areaScores, [area]: score } })
  const completeDay = () => { update({ completed: true }); setStreak(s => s + 1) }

  const completionRate = day.checklist.filter(c => c.done).length / day.checklist.length
  const areaAvg = Object.values(day.areaScores).length > 0 ? Object.values(day.areaScores).reduce((s, v) => s + v, 0) / Object.values(day.areaScores).length : 0

  return (
    <Store.Provider value={{ day, update, toggleCheck, updateGratitude, setAreaScore, apiKey, areas, streak, completeDay }}>
      <div className="min-h-screen bg-bg">

        {/* ─── Nav ─── */}
        <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/50">
          <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xl">🧹</span>
              <span className="font-serif text-sm font-semibold tracking-tight">SOJI</span>
              <span className="text-[10px] text-text-muted font-serif hidden sm:inline">— Daily Reset</span>
            </div>
            <div className="flex items-center gap-4">
              {streak > 0 && (
                <span className="text-xs text-accent font-serif flex items-center gap-1">
                  <span className="animate-breathe inline-block">🔥</span> {streak}d
                </span>
              )}
              <span className="text-[10px] text-text-muted font-serif">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              <button onClick={() => setShowSettings(!showSettings)} className="text-text-dim hover:text-text transition-colors text-sm">⚙</button>
            </div>
          </div>
        </nav>

        {/* Settings Dropdown */}
        <AnimatePresence>
          {showSettings && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="fixed top-14 left-0 right-0 z-40 glass border-b border-border">
              <div className="max-w-3xl mx-auto px-6 py-5">
                <label className="text-[10px] text-text-dim uppercase tracking-[0.2em] font-medium block mb-2">MiMo API Key</label>
                <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..."
                  className="w-full max-w-sm px-3 py-2 bg-white/50 border border-border text-sm font-mono focus:outline-none focus:border-accent transition-colors" />
                <p className="text-[10px] text-text-muted mt-2 font-serif">Connect MiMo for AI-powered reflections and insights.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Hero: Intention ─── */}
        <Section className="items-center text-center">
          <div className="relative">
            {/* Background Ensō */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
              <EnsoSVG size={320} progress={completionRate} />
            </div>

            <div className="relative z-10 space-y-8">
              <div>
                <p className="text-[10px] text-text-muted uppercase tracking-[0.3em] font-medium mb-6">Today's Intention</p>
                <input type="text" value={day.intention} onChange={e => update({ intention: e.target.value })}
                  placeholder="one word"
                  className="w-full text-center text-5xl md:text-7xl font-serif font-bold text-text bg-transparent border-none focus:outline-none placeholder:text-text-muted/30 tracking-tight" />
              </div>

              {day.intention && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                  <p className="font-serif text-lg text-text-dim italic">"{day.intention}"</p>
                  <p className="text-[10px] text-text-muted mt-2 uppercase tracking-[0.2em]">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </motion.div>
              )}

              {/* Scroll indicator */}
              <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }} className="pt-8">
                <span className="text-text-muted text-lg">↓</span>
              </motion.div>
            </div>
          </div>
        </Section>

        {/* ─── Morning Ritual ─── */}
        <Section>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-[0.3em] font-medium mb-3">Morning Ritual</p>
              <h2 className="font-serif text-3xl md:text-4xl font-bold tracking-tight mb-2">Clear your mind.</h2>
              <p className="text-sm text-text-dim font-serif">Small actions create space for clarity.</p>
            </div>
            <div className="space-y-1">
              {day.checklist.map((item, i) => (
                <motion.button key={item.id} onClick={() => toggleCheck(item.id)}
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                  className="w-full flex items-center gap-4 px-4 py-3.5 text-left hover:bg-surface/80 transition-all group">
                  <span className={`w-5 h-5 border flex items-center justify-center transition-all duration-300 ${item.done ? 'bg-accent border-accent text-white scale-110' : 'border-border2 group-hover:border-accent'}`}>
                    {item.done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-xs">✓</motion.span>}
                  </span>
                  <span className={`text-sm transition-all duration-300 ${item.done ? 'text-text-muted line-through' : 'text-text'}`}>{item.text}</span>
                </motion.button>
              ))}

              {/* Progress bar */}
              <div className="pt-4 px-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-text-muted uppercase tracking-[0.15em]">Progress</span>
                  <span className="text-xs text-accent font-serif font-semibold">{Math.round(completionRate * 100)}%</span>
                </div>
                <div className="w-full h-1 bg-surface2 overflow-hidden">
                  <motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: `${completionRate * 100}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} />
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* ─── Life Areas ─── */}
        <Section>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="flex justify-center">
              <RadarChart scores={day.areaScores} />
            </div>
            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-[0.3em] font-medium mb-3">Life Balance</p>
              <h2 className="font-serif text-3xl md:text-4xl font-bold tracking-tight mb-8">How's your day?</h2>
              <div className="space-y-4">
                {areas.map(area => {
                  const score = day.areaScores[area.id] || 0
                  return (
                    <div key={area.id} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span>{area.icon}</span>
                          <span className="text-sm font-serif font-medium">{area.label}</span>
                          <span className="text-[10px] text-text-muted">· {area.desc}</span>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        {[1, 2, 3].map(v => (
                          <button key={v} onClick={() => setAreaScore(area.id, v)}
                            className="flex-1 py-2 text-[10px] transition-all duration-300 border"
                            style={{
                              background: score >= v ? `${area.color}18` : 'transparent',
                              borderColor: score >= v ? area.color : 'var(--color-border)',
                              color: score >= v ? area.color : 'var(--color-text-muted)',
                            }}>
                            {['', '✦', '✦✦', '✦✦✦'][v]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </Section>

        {/* ─── Gratitude ─── */}
        <Section className="items-center text-center">
          <p className="text-[10px] text-text-muted uppercase tracking-[0.3em] font-medium mb-3">Gratitude</p>
          <h2 className="font-serif text-3xl md:text-4xl font-bold tracking-tight mb-10">Three gifts today.</h2>
          <div className="w-full max-w-lg space-y-6">
            {day.gratitude.map((g, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }}
                className="flex items-end gap-4">
                <span className="text-2xl text-text-muted font-serif font-light">{i + 1}</span>
                <div className="flex-1 border-b border-border pb-1">
                  <input type="text" value={g} onChange={e => updateGratitude(i, e.target.value)}
                    placeholder={["A person who helped you...", "A moment of joy...", "Something you noticed..."][i]}
                    className="w-full bg-transparent text-base text-text font-serif focus:outline-none placeholder:text-text-muted/30 py-2" />
                </div>
              </motion.div>
            ))}
          </div>
        </Section>

        {/* ─── Reflection ─── */}
        <Section>
          <div className="max-w-xl mx-auto text-center">
            <p className="text-[10px] text-text-muted uppercase tracking-[0.3em] font-medium mb-3">Evening Reflection</p>
            <h2 className="font-serif text-3xl md:text-4xl font-bold tracking-tight mb-8">How was today?</h2>
            <textarea value={day.reflection} onChange={e => update({ reflection: e.target.value })}
              placeholder="Write freely. No one is reading but you."
              rows={5}
              className="w-full px-6 py-4 bg-surface/60 border border-border text-sm text-text font-serif focus:outline-none focus:border-accent transition-colors resize-none placeholder:text-text-muted/30 leading-relaxed text-center" />
          </div>
        </Section>

        {/* ─── Complete / Done ─── */}
        <Section className="items-center text-center">
          {!day.completed ? (
            <div className="space-y-6">
              <div className="relative inline-block">
                <EnsoSVG size={160} progress={completionRate} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-serif font-bold text-accent">{Math.round(completionRate * 100)}%</span>
                </div>
              </div>
              <div>
                <button onClick={completeDay}
                  className="px-10 py-4 bg-text text-bg text-sm font-serif font-medium hover:bg-text-dim transition-colors tracking-wide">
                  Complete Today's Reset
                </button>
                {streak > 0 && <p className="text-xs text-text-muted mt-4 font-serif">{streak} day streak 🔥</p>}
              </div>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
              <p className="text-5xl">🪷</p>
              <h2 className="font-serif text-3xl font-bold text-text">Today is reset.</h2>
              <p className="text-sm text-text-dim font-serif">{streak} day streak · See you tomorrow.</p>
            </motion.div>
          )}
        </Section>

        {/* ─── MiMo Panel ─── */}
        <Section className="items-center">
          {apiKey ? <MiMoPanel /> : (
            <div className="text-center py-8 border-t border-border w-full max-w-xl">
              <p className="text-[10px] text-text-muted uppercase tracking-[0.2em] font-serif">Connect MiMo for AI-powered insights</p>
            </div>
          )}
        </Section>

        {/* Footer */}
        <footer className="text-center py-12 border-t border-border">
          <p className="text-[10px] text-text-muted font-serif">SOJI · 日々是好日</p>
        </footer>
      </div>
    </Store.Provider>
  )
}

/* ─── MiMo Panel ─── */
function MiMoPanel() {
  const { apiKey, day, areas } = useStore()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [activeTab, setActiveTab] = useState('reflect')
  const mimoBase = 'https://token-plan-sgp.xiaomimimo.com/v1'

  const analyze = async (type) => {
    setLoading(true); setActiveTab(type); setResult(null)
    const areaStr = areas.map(a => `${a.label}: ${day.areaScores[a.id] ? ['Low','Medium','High'][day.areaScores[a.id]-1] : 'not set'}`).join('\n')
    const prompts = {
      reflect: `You are a mindful Japanese-inspired life coach. Write a brief, gentle reflection (3-4 sentences).\nIntention: ${day.intention || 'not set'}\nGratitude: ${day.gratitude.filter(Boolean).join(', ') || 'none'}\nAreas:\n${areaStr}\nReflection: ${day.reflection || 'none'}\nBe warm, wise. Channel wabi-sabi. No bullet points.`,
      wisdom: `Share one relevant Japanese proverb or philosophy concept.\nIntention: ${day.intention || 'none'}\nAreas: ${areaStr}\nFormat: [Japanese term] — [meaning]. Then 2 sentences of gentle advice.`,
      pattern: `Analyze this single day's data and suggest what pattern might emerge.\nIntention: ${day.intention || 'none'}\nGratitude: ${day.gratitude.filter(Boolean).join(', ')}\nAreas:\n${areaStr}\nSuggest one insight. 2-3 sentences.`,
    }
    try {
      const res = await fetch(`${mimoBase}/chat/completions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({ model: 'mimo-v2.5', messages: [{ role: 'system', content: 'You are a gentle, wise mindfulness guide inspired by Japanese philosophy. Be warm, concise, profound. No bullet points.' }, { role: 'user', content: prompts[type] }], temperature: 0.8, max_tokens: 300 }),
      })
      const data = await res.json()
      setResult(data.choices?.[0]?.message?.content || 'No response.')
    } catch (err) { setResult(`Error: ${err.message}`) }
    finally { setLoading(false) }
  }

  const tabs = [{ id: 'reflect', label: 'Reflection' }, { id: 'wisdom', label: 'Wisdom' }, { id: 'pattern', label: 'Insight' }]

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-xl border border-border bg-surface/60">
      <div className="px-4 py-3 border-b border-border flex items-center gap-2">
        <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
        <span className="text-[10px] text-text-dim uppercase tracking-[0.2em] font-medium">MiMo Insight</span>
      </div>
      <div className="flex border-b border-border">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => !loading && analyze(tab.id)}
            className={`flex-1 px-4 py-2.5 text-xs font-serif transition-colors ${activeTab === tab.id && result ? 'text-accent border-b border-accent' : 'text-text-dim hover:text-text'}`}>
            {tab.label}
          </button>
        ))}
      </div>
      <div className="p-5 min-h-[80px]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-4">
            <motion.span className="w-1.5 h-1.5 bg-text-muted rounded-full" animate={{ opacity: [0.3,1,0.3] }} transition={{ duration: 1.5, repeat: Infinity }} />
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
