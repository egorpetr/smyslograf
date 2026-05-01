import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './App.module.css'
import type { SmyslografEntry } from './types'
import { generateBaseWords, generateEntry, normalizeWord, validateWord } from './lib/smyslograf'
import { useLocalStorageState } from './lib/useLocalStorageState'
import { Modal } from './components/Modal'
import { WordCard } from './components/WordCard'

const LS_THEME_KEY = 'smyslograf.theme'
const LS_USER_WORDS_KEY = 'smyslograf.userWords'

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function detectInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(LS_THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light'
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(LS_THEME_KEY, theme)
  } catch {
    // ignore
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => detectInitialTheme())
  useEffect(() => applyTheme(theme), [theme])

  const baseWords = useMemo(() => generateBaseWords(110), [])
  const baseMap = useMemo(() => {
    const map = new Map<string, SmyslografEntry>()
    for (const w of baseWords) map.set(w, generateEntry(w, 'base'))
    return map
  }, [baseWords])

  const [userEntries, setUserEntries] = useLocalStorageState<Record<string, SmyslografEntry>>(LS_USER_WORDS_KEY, {})
  const userMap = useMemo(() => new Map(Object.entries(userEntries)), [userEntries])

  const dictionary = useMemo(() => {
    const map = new Map<string, SmyslografEntry>()
    for (const [k, v] of baseMap) map.set(k, v)
    for (const [k, v] of userMap) map.set(k, v)
    return map
  }, [baseMap, userMap])

  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [current, setCurrent] = useState<SmyslografEntry | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [newWord, setNewWord] = useState('')
  const newWordInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!addOpen) return
    const t = window.setTimeout(() => newWordInputRef.current?.focus(), 50)
    return () => window.clearTimeout(t)
  }, [addOpen])

  async function showWord(raw: string, sourceIfMissing: SmyslografEntry['source']) {
    const normalized = normalizeWord(raw)
    const v = validateWord(normalized)
    if (!v.ok) {
      setError(v.message)
      return
    }

    setError(null)
    setLoading(true)
    await sleep(200) // микро-пауза “как будто запрос”

    const existing = dictionary.get(normalized)
    if (existing) {
      setCurrent(existing)
      setLoading(false)
      return
    }

    const created = generateEntry(normalized, sourceIfMissing)
    setUserEntries((prev) => ({ ...prev, [normalized]: created }))
    setCurrent(created)
    setLoading(false)
  }

  async function onSearch() {
    await showWord(query, 'onTheFly')
  }

  async function onRandom() {
    const keys = Array.from(dictionary.keys())
    if (keys.length === 0) return
    const w = keys[Math.floor(Math.random() * keys.length)]!
    setQuery(w)
    await showWord(w, 'base')
  }

  async function onSaveNewWord() {
    const normalized = normalizeWord(newWord)
    const v = validateWord(normalized)
    if (!v.ok) {
      setError(v.message)
      return
    }
    setAddOpen(false)
    setNewWord('')
    await showWord(normalized, 'user')
  }

  const wordsCount = dictionary.size

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <h1 className={styles.title}>Смыслограф</h1>
            <p className={styles.tagline}>Карта культурных кодов русского слова</p>
          </div>
          <div className={styles.actionsRow}>
            <button
              type="button"
              className={styles.themeToggle}
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Переключить тему"
            >
              {theme === 'dark' ? 'Тёмная' : 'Светлая'} тема
            </button>
          </div>
        </header>

        <section className={styles.hero}>
          <h2 className={styles.heroTitle}>Исследуйте слово — как маленький культурный артефакт.</h2>
          <p className={styles.heroText}>
            Введите существительное по‑русски: мы покажем этимологию (правдоподобно), культурные ассоциации, неожиданный
            факт и мягкое современное переосмысление. Сейчас в базе: {wordsCount} слов.
          </p>
        </section>

        <section className={styles.searchCard}>
          <div className={styles.searchRow}>
            <input
              className={styles.input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Введите любое слово на русском..."
              inputMode="text"
              aria-label="Введите слово"
              onKeyDown={(e) => {
                if (e.key === 'Enter') void onSearch()
              }}
            />

            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => void onSearch()} disabled={loading}>
              {loading ? <span className={styles.spinner} aria-label="Загрузка" /> : null}
              Узнать смысл
            </button>

            <button
              type="button"
              className={styles.btn}
              onClick={() => void onRandom()}
              disabled={loading}
              aria-label="Случайное слово"
            >
              🎲 Случайное слово
            </button>
          </div>

          <div className={styles.underRow}>
            <div className={styles.hint}>Подсказка: можно вводить слова с дефисом.</div>
            <button type="button" className={styles.btn} onClick={() => setAddOpen(true)} disabled={loading}>
              ➕ Предложить слово
            </button>
          </div>

          {error ? <div className={styles.error}>{error}</div> : null}
        </section>

        {current ? <WordCard entry={current} /> : null}

        <Modal open={addOpen} title="Предложить слово" onClose={() => setAddOpen(false)}>
          <div className={styles.formRow}>
            <input
              ref={newWordInputRef}
              className={styles.input}
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Например: тишина"
              aria-label="Новое слово"
              onKeyDown={(e) => {
                if (e.key === 'Enter') void onSaveNewWord()
              }}
            />
            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => void onSaveNewWord()}>
              Сохранить
            </button>
          </div>
          <div className={styles.hint} style={{ marginTop: 10 }}>
            Слово добавится в вашу сессию и будет доступно в поиске. (Также сохраняем в браузер, чтобы не потерялось при обновлении.)
          </div>
        </Modal>
      </div>

      <footer className={styles.footer}>Сделано Петряевым Егором — Научно‑технологический университет «Сириус».</footer>
    </div>
  )
}
