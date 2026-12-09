import { fakeJudge, judgementSchema, type JudgeRequest, type Judgement } from '@day28/game'

export interface JudgeResult extends Judgement {
  by: 'claude' | 'fake'
}

/** `?fake` in the address forces the fake judge, for a demo that mustn't depend on the network. */
const forceFake = new URLSearchParams(location.search).has('fake')

/** Asks the Worker to judge a piece, and falls back to the fake judge when Claude isn't there. */
export async function judge(request: JudgeRequest): Promise<JudgeResult> {
  if (forceFake) return { ...fakeJudge(request.answer), by: 'fake' }
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}api/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    if (!response.ok) throw new Error(`The judge answered ${response.status}`)
    return { ...judgementSchema.parse(await response.json()), by: 'claude' }
  } catch (error) {
    console.warn('Using the fake judge:', error instanceof Error ? error.message : error)
    return { ...fakeJudge(request.answer), by: 'fake' }
  }
}
