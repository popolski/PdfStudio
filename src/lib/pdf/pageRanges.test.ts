import { describe, expect, it } from 'vitest'
import { parsePageRanges } from './pageRanges'

describe('parsePageRanges', () => {
  it.each([
    ['1-3, 5, 8', [1, 2, 3, 5, 8]],
    ['5', [5]],
    [' 2 - 4 ; 4 ,', [2, 3, 4]],
    ['3–1', [1, 2, 3]],
    ['8, 1', [1, 8]],
  ])('lit « %s »', (text, expected) => {
    expect(parsePageRanges(text, 12)).toEqual(expected)
  })

  it.each([
    ['', /Indiquez/],
    ['abc', /« abc »/],
    ['1-', /« 1- »/],
    ['0', /page 0/],
    ['10-15', /page 15.*12 pages/],
    ['1-999999999999', /n'existe pas/],
  ])('refuse « %s » avec une explication', (text, message) => {
    expect(() => parsePageRanges(text, 12)).toThrow(message)
  })
})
