import type { SmyslografEntry } from '../types'
import styles from './WordCard.module.css'

type Block = {
  icon: string
  title: string
  text: string
  tone: 'violet' | 'amber' | 'teal' | 'slate'
}

export function WordCard({ entry }: { entry: SmyslografEntry }) {
  const blocks: readonly Block[] = [
    { icon: '📖', title: 'Этимология', text: entry.etymology, tone: 'violet' },
    { icon: '🏛️', title: 'Культурный код', text: entry.culturalCode, tone: 'amber' },
    { icon: '🌀', title: 'Неожиданный факт', text: entry.fact, tone: 'teal' },
    { icon: '😄', title: 'Современное переосмысление', text: entry.reinterpretation, tone: 'slate' },
  ]

  return (
    <section className={styles.wrap} aria-live="polite">
      <header className={styles.header}>
        <div>
          <div className={styles.kicker}>Смыслограф</div>
          <h2 className={styles.word}>{entry.word}</h2>
        </div>
        <div className={styles.badges}>
          <span className={styles.badge} data-tone={entry.source}>
            {entry.source === 'base' ? 'из базы' : entry.source === 'user' ? 'предложено' : 'сгенерировано'}
          </span>
        </div>
      </header>

      <div className={styles.grid}>
        {blocks.map((b) => (
          <article key={b.title} className={styles.block} data-tone={b.tone}>
            <div className={styles.blockHead}>
              <div className={styles.icon} aria-hidden="true">
                {b.icon}
              </div>
              <div className={styles.blockTitle}>{b.title}</div>
            </div>
            <div className={styles.text}>{b.text}</div>
          </article>
        ))}
      </div>
    </section>
  )
}

