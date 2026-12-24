import { describe, expect, it } from 'vitest'
import type { PageEntry } from '../../types/pdf'
import { emptyPages, pageEntriesReducer as reduce, type PagesState } from './usePageEntries'

const page = (id: string): PageEntry => ({
  id, sourceFileId: 'f', sourceFileName: 'f.pdf', sourcePageIndex: 0,
  baseRotation: 0, rotation: 0, selected: false, thumbnailUrl: '',
})
const ids = (state: PagesState) => state.pages.map((p) => p.id).join('')
const loaded = () => reduce(emptyPages, { type: 'ADD_PAGES', pages: [page('a'), page('b'), page('c')] })

describe('annulation', () => {
  it('rend une page retirée à sa place', () => {
    const state = reduce(loaded(), { type: 'DELETE_PAGE', id: 'b' })
    expect(ids(state)).toBe('ac')
    expect(ids(reduce(state, { type: 'UNDO' }))).toBe('abc')
  })

  it('remonte plusieurs modifications, de la plus récente à la plus ancienne', () => {
    let state = reduce(loaded(), { type: 'REORDER', fromId: 'a', toId: 'c' })
    state = reduce(state, { type: 'ROTATE_PAGE', id: 'b' })
    state = reduce(state, { type: 'UNDO' })
    expect(state.pages.every((p) => p.rotation === 0)).toBe(true)
    expect(ids(state)).toBe('bca')
    expect(ids(reduce(state, { type: 'UNDO' }))).toBe('abc')
  })

  it('garde un fichier ajouté après la page retirée', () => {
    let state = reduce(loaded(), { type: 'DELETE_PAGE', id: 'a' })
    state = reduce(state, { type: 'ADD_PAGES', pages: [page('z')] })
    expect(ids(reduce(state, { type: 'UNDO' }))).toBe('abcz')
  })

  it('garde les pages cochées depuis', () => {
    let state = reduce(loaded(), { type: 'REORDER', fromId: 'a', toId: 'c' })
    state = reduce(state, { type: 'TOGGLE_SELECT', id: 'b' })
    state = reduce(state, { type: 'UNDO' })
    expect(ids(state)).toBe('abc')
    expect(state.pages.filter((p) => p.selected).map((p) => p.id)).toEqual(['b'])
  })

  it("n'a rien à annuler après ouverture, déplacement sans effet ou remise à zéro", () => {
    expect(loaded().past).toHaveLength(0)
    expect(reduce(loaded(), { type: 'REORDER', fromId: 'a', toId: 'absent' }).past).toHaveLength(0)
    const cleared = reduce(reduce(loaded(), { type: 'DELETE_PAGE', id: 'a' }), { type: 'CLEAR' })
    expect(reduce(cleared, { type: 'UNDO' }).pages).toHaveLength(0)
  })
})

it('sélectionne exactement les positions demandées', () => {
  let state = reduce(loaded(), { type: 'TOGGLE_SELECT', id: 'b' })
  state = reduce(state, { type: 'SELECT_POSITIONS', positions: [1, 3] })
  expect(state.pages.map((p) => p.selected)).toEqual([true, false, true])
})
