import type { Filter } from '@/models'

type KeywordFilter = Required<Pick<Filter, 'op' | 'context'>> & { q: string[] }

/**
 * - `mixed`: the operators cannot be expressed with filters, e.g. `(a AND b) OR c`
 * - `incomplete`: an operator lacks a term, or a parenthesis has no counterpart
 */
export type KeywordQueryProblem = 'mixed' | 'incomplete'

export type KeywordQueryResult =
  | { filters: KeywordFilter[]; problem?: undefined }
  | { filters?: undefined; problem: KeywordQueryProblem }

type Token = { type: 'AND' | 'OR' | 'NOT' | '(' | ')' } | { type: 'text'; value: string }

type Node =
  | { type: 'term'; value: string }
  | { type: 'not'; child: Node }
  | { type: 'AND' | 'OR'; children: Node[] }

class KeywordQueryError extends Error {
  constructor(readonly problem: KeywordQueryProblem) {
    super(problem)
  }
}

const Operators = ['AND', 'OR', 'NOT'] as const
const isOperator = (value: string): value is (typeof Operators)[number] =>
  (Operators as readonly string[]).includes(value)

// A quoted phrase with an optional distance ("a b"~5), or a run without spaces.
const ChunkPattern = /\(*"[^"]*"(?:~\d+)?\)*(?=\s|$)|\S+/g
const QuotedPattern = /^"([^"]*)"$/

const tokenize = (text: string): Token[] =>
  (text.match(ChunkPattern) ?? []).flatMap(chunk => {
    const opening = chunk.match(/^\(*/)![0].length
    let value = chunk.slice(opening)
    let closing = 0
    // Keep the parentheses that belong to the text, as in "word(s)".
    while (value.endsWith(')') && !/\([^()]*\)$/.test(value)) {
      value = value.slice(0, -1)
      closing += 1
    }
    return [
      ...Array.from({ length: opening }, (): Token => ({ type: '(' })),
      ...(value ? [isOperator(value) ? { type: value } : ({ type: 'text', value } as Token)] : []),
      ...Array.from({ length: closing }, (): Token => ({ type: ')' }))
    ]
  })

/** The app adds the quotes around a phrase itself. */
const unquote = (value: string): string => value.match(QuotedPattern)?.[1].trim() || value

const parse = (tokens: Token[]): Node => {
  let position = 0
  const peek = () => tokens[position]?.type

  const parseOperand = (): Node => {
    if (peek() === 'NOT') {
      position += 1
      return { type: 'not', child: parseOperand() }
    }
    if (peek() === '(') {
      position += 1
      const group = parseGroup()
      if (peek() !== ')') throw new KeywordQueryError('incomplete')
      position += 1
      return group
    }
    const words: string[] = []
    for (let token = tokens[position]; token?.type === 'text'; token = tokens[position]) {
      words.push(token.value)
      position += 1
    }
    if (!words.length) throw new KeywordQueryError('incomplete')
    return { type: 'term', value: unquote(words.join(' ')) }
  }

  const parseGroup = (): Node => {
    const children = [parseOperand()]
    let operator: 'AND' | 'OR' | undefined
    for (let next = peek(); next === 'AND' || next === 'OR' || next === 'NOT'; next = peek()) {
      // "a NOT b" is short for "a AND NOT b".
      const current = next === 'NOT' ? 'AND' : next
      if (next !== 'NOT') position += 1
      // Do not guess the precedence of "a AND b OR c".
      if (operator && operator !== current) throw new KeywordQueryError('mixed')
      operator = current
      children.push(parseOperand())
    }
    return operator ? { type: operator, children } : children[0]
  }

  const node = parseGroup()
  if (position < tokens.length) throw new KeywordQueryError('incomplete')
  return node
}

/** Flatten nested groups with the same operator: `a OR (b OR c)`. */
const operands = (node: Node, type: 'AND' | 'OR'): Node[] =>
  node.type === type ? node.children.flatMap(child => operands(child, type)) : [node]

const termValues = (nodes: Node[]): string[] =>
  nodes.map(node => {
    if (node.type !== 'term') throw new KeywordQueryError('mixed')
    return node.value
  })

const toFilters = (node: Node): KeywordFilter[] => {
  // Filters are always combined with AND.
  const conditions = operands(node, 'AND')
  const terms = conditions.filter(condition => condition.type === 'term')
  const filters: KeywordFilter[] = []

  if (terms.length) {
    const op = conditions.length > 1 ? 'AND' : 'OR'
    filters.push({ q: termValues(terms), op, context: 'include' })
  }
  conditions.forEach(condition => {
    if (condition.type === 'OR') {
      filters.push({ q: termValues(operands(condition, 'OR')), op: 'OR', context: 'include' })
    } else if (condition.type === 'not') {
      const { child } = condition
      const op = child.type === 'AND' ? 'AND' : 'OR'
      filters.push({ q: termValues(operands(child, op)), op, context: 'exclude' })
    }
  })
  return filters
}

/**
 * Translate the capitalised operators AND, OR and NOT in a typed keyword query into filters.
 * Lowercase words, commas and everything inside double quotes are ordinary text.
 */
export function parseKeywordQuery(text: string): KeywordQueryResult {
  const trimmed = text.trim()
  const tokens = tokenize(trimmed)
  const hasOperators = tokens.length > 1 && tokens.some(({ type }) => isOperator(type))
  if (!hasOperators) {
    return { filters: [{ q: [unquote(trimmed)], op: 'OR', context: 'include' }] }
  }
  try {
    return { filters: toFilters(parse(tokens)) }
  } catch (error) {
    if (error instanceof KeywordQueryError) return { problem: error.problem }
    throw error
  }
}

/**
 * The words of a query that is searched as an exact phrase, although the user may not expect it:
 * several words without operators or double quotes. Empty for all other queries.
 */
export function getImplicitPhraseWords(text: string): string[] {
  const words = text.trim().split(/\s+/)
  return words.length > 1 &&
    !text.includes('"') &&
    !tokenize(text).some(({ type }) => type !== 'text')
    ? words
    : []
}
