import { describe, expect, it } from 'vitest'
import { getImplicitPhraseWords, parseKeywordQuery } from './keywordQuery'

const include = (op: string, ...q: string[]) => ({ q, op, context: 'include' })
const exclude = (op: string, ...q: string[]) => ({ q, op, context: 'exclude' })

describe('parseKeywordQuery', () => {
  it.each([
    ['vente', 'vente'],
    ['  vente vins ', 'vente vins'],
    ['vente or vins', 'vente or vins'],
    ['vente, vins', 'vente, vins'],
    ['Bern (Schweiz)', 'Bern (Schweiz)'],
    ['OR', 'OR'],
    ['"vente OR vins"', 'vente OR vins'],
    ['"vente vins"~5', '"vente vins"~5'],
    ['24" OR', undefined],
    ['""', '""']
  ])('reads %s as one phrase', (text, q) => {
    const { filters } = parseKeywordQuery(text)
    expect(filters).toEqual(q === undefined ? undefined : [include('OR', q)])
  })

  it.each([
    ['vente OR vins', [include('OR', 'vente', 'vins')]],
    ['a OR b OR (c OR d)', [include('OR', 'a', 'b', 'c', 'd')]],
    ['"VENTE" OR "VINS"', [include('OR', 'VENTE', 'VINS')]],
    ['vente AND vins', [include('AND', 'vente', 'vins')]],
    ['grippe espagnole AND vaccin', [include('AND', 'grippe espagnole', 'vaccin')]],
    ['"Bern, Schweiz" OR "a AND b"', [include('OR', 'Bern, Schweiz', 'a AND b')]],
    ['"a b"~5 OR word(s)', [include('OR', '"a b"~5', 'word(s)')]],
    ['NOT vins', [exclude('OR', 'vins')]],
    ['vente NOT vins', [include('AND', 'vente'), exclude('OR', 'vins')]],
    ['vente AND NOT vins', [include('AND', 'vente'), exclude('OR', 'vins')]],
    ['a AND NOT (b OR c)', [include('AND', 'a'), exclude('OR', 'b', 'c')]],
    ['NOT (b AND c)', [exclude('AND', 'b', 'c')]],
    ['(vente OR vins) AND prix', [include('AND', 'prix'), include('OR', 'vente', 'vins')]],
    ['(a OR b) AND ("c d" OR e)', [include('OR', 'a', 'b'), include('OR', 'c d', 'e')]]
  ])('translates %s', (text, filters) => {
    expect(parseKeywordQuery(text)).toEqual({ filters })
  })

  it.each(['a AND b OR c', '(a AND b) OR c', 'a OR NOT b', 'NOT a OR b', 'NOT (a AND (b OR c))'])(
    'does not guess the meaning of %s',
    text => {
      expect(parseKeywordQuery(text)).toEqual({ problem: 'mixed' })
    }
  )

  it.each(['vente OR', 'AND vins', 'a OR AND b', '(a OR b', 'a OR b)', 'a NOT', '() OR a'])(
    'reports that %s is incomplete',
    text => {
      expect(parseKeywordQuery(text)).toEqual({ problem: 'incomplete' })
    }
  )
})

describe('getImplicitPhraseWords', () => {
  it.each([
    [' vente  vins ', ['vente', 'vins']],
    ['vente or vins', ['vente', 'or', 'vins']],
    ['Bern, Schweiz', ['Bern,', 'Schweiz']]
  ])('finds the words of %s', (text, words) => {
    expect(getImplicitPhraseWords(text)).toEqual(words)
  })

  it.each([
    '',
    'vente',
    'vente ',
    '"vente vins"',
    '"a b"~5',
    'vente OR',
    'vente OR vins',
    'NOT a b'
  ])('finds none in %s', text => {
    expect(getImplicitPhraseWords(text)).toEqual([])
  })
})
