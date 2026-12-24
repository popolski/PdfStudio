import { describe, expect, it } from 'vitest'
import { loadEach } from './loadFiles'

const file = (name: string) => new File([], name)

describe('loadEach', () => {
  it('charge les fichiers qui suivent un fichier abîmé, puis nomme celui-ci', async () => {
    const loaded: string[] = []
    const run = loadEach([file('A.pdf'), file('B.pdf'), file('C.pdf')], async ({ name }) => {
      if (name === 'B.pdf') throw new Error('Invalid PDF structure')
      loaded.push(name)
    })
    await expect(run).rejects.toThrow(/B\.pdf/)
    expect(loaded).toEqual(['A.pdf', 'C.pdf'])
  })
})
