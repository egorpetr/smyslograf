export type SmyslografEntry = {
  word: string
  etymology: string
  culturalCode: string
  fact: string
  reinterpretation: string
  createdAt: number
  source: 'base' | 'user' | 'onTheFly'
}

