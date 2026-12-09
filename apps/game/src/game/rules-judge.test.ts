import { describe, expect, it } from 'vitest'

import { PLANKS } from './content'
import { ticks } from './engine'
import { rulesJudge } from './rules-judge'

describe('the rule book judge', () => {
  it('gives a one line lazy prompt nothing', () => {
    expect(ticks(rulesJudge(0, 'Deliver the presents nicely.'))).toBe(0)
  })

  it('gives the model answer on every plank three ticks', () => {
    PLANKS.forEach((plank, index) => {
      expect(ticks(rulesJudge(index, plank.hints[2])), plank.name).toBe(3)
    })
  })
})
