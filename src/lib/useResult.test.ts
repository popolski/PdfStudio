import { expect, it } from 'vitest'
import { createResultSlot } from './useResult'

function setup() {
  const slot: { current: string | null } = { current: null }
  return { slot, ...createResultSlot<string>((value) => { slot.current = value }) }
}

it('publie le fichier généré', async () => {
  const { slot, generate } = setup()
  await generate(async () => 'fichier')
  expect(slot.current).toBe('fichier')
})

it("ignore un fichier terminé après une modification faite pendant sa génération", async () => {
  const { slot, generate, clear } = setup()
  let finish!: (value: string) => void
  const pending = generate(() => new Promise<string>((resolve) => { finish = resolve }))
  clear()
  finish('périmé')
  await pending
  expect(slot.current).toBeNull()
})

it("laisse passer l'erreur du traitement", async () => {
  const { slot, generate } = setup()
  await expect(generate(async () => { throw new Error('échec') })).rejects.toThrow('échec')
  expect(slot.current).toBeNull()
})
