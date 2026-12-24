import { useReducer } from 'react'
import type { PageEntry } from '../../types/pdf'

export type PagesAction =
  | { type: 'ADD_PAGES'; pages: PageEntry[] }
  | { type: 'REORDER'; fromId: string; toId: string }
  | { type: 'DELETE_PAGE'; id: string }
  | { type: 'ROTATE_PAGE'; id: string }
  | { type: 'TOGGLE_SELECT'; id: string }
  | { type: 'SELECT_ALL' }
  | { type: 'SELECT_POSITIONS'; positions: number[] }
  | { type: 'UNDO' }
  | { type: 'CLEAR' }

export interface PagesState {
  pages: PageEntry[]
  /** États précédents, du plus ancien au plus récent. Les cases cochées n'y comptent pas comme une modification. */
  past: PageEntry[][]
}

export const emptyPages: PagesState = { pages: [], past: [] }

export function pageEntriesReducer(state: PagesState, action: PagesAction): PagesState {
  const { pages, past } = state
  const edit = (next: PageEntry[]): PagesState => ({ pages: next, past: [...past, pages] })
  const select = (isSelected: (page: PageEntry, index: number) => boolean): PagesState => ({
    ...state,
    pages: pages.map((p, index) => ({ ...p, selected: isSelected(p, index) })),
  })

  switch (action.type) {
    case 'ADD_PAGES':
      // Ajoutées aussi aux états passés : annuler une modification ne doit pas faire disparaître un fichier ajouté depuis.
      return { pages: [...pages, ...action.pages], past: past.map((previous) => [...previous, ...action.pages]) }
    case 'REORDER': {
      const fromIndex = pages.findIndex((p) => p.id === action.fromId)
      const toIndex = pages.findIndex((p) => p.id === action.toId)
      if (fromIndex === -1 || toIndex === -1) return state
      const next = pages.slice()
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return edit(next)
    }
    case 'DELETE_PAGE':
      return edit(pages.filter((p) => p.id !== action.id))
    case 'ROTATE_PAGE':
      return edit(pages.map((p) => (p.id === action.id ? { ...p, rotation: (p.rotation + 90) % 360 } : p)))
    case 'TOGGLE_SELECT':
      return select((p) => (p.id === action.id ? !p.selected : p.selected))
    case 'SELECT_ALL': {
      const allSelected = pages.every((p) => p.selected)
      return select(() => !allSelected)
    }
    case 'SELECT_POSITIONS':
      return select((_, index) => action.positions.includes(index + 1))
    case 'UNDO': {
      const previous = past.at(-1)
      if (!previous) return state
      const selected = new Map(pages.map((p) => [p.id, p.selected]))
      return {
        pages: previous.map((p) => ({ ...p, selected: selected.get(p.id) ?? p.selected })),
        past: past.slice(0, -1),
      }
    }
    case 'CLEAR':
      return emptyPages
    default:
      return state
  }
}

export function usePageEntries() {
  const [state, dispatch] = useReducer(pageEntriesReducer, emptyPages)
  return [state.pages, dispatch, state.past.length > 0] as const
}
