/** The rule book judge: a blunt stand-in for Claude, used when there's no key or the AI judge is slow. */

import { PLANKS } from './content'
import type { Verdict } from './engine'

const CHECK_WORDS = /\b(pass|passes|check|test|measure|count|within|always|never|every time|only|must|if|when)\b/gi

export function rulesJudge(plankIndex: number, text: string): Verdict {
  const plank = PLANKS[plankIndex]!
  const lower = text.toLowerCase()
  const used = plank.grounding.filter((word) => lower.includes(word))
  const checks = new Set((lower.match(CHECK_WORDS) ?? []).map((word) => word.toLowerCase()))
  const specific = text.trim().length >= 150 && /\d/.test(text)

  return {
    specific: {
      pass: specific,
      reason: specific
        ? 'It is long enough to act on and it names a number.'
        : 'It is too short or has no numbers in it, so a stranger would have to guess.',
    },
    grounded: {
      pass: used.length >= 3,
      reason:
        used.length >= 3
          ? `It uses ${used.length} facts from the team's cards.`
          : `It only uses ${used.length} of the facts on the team's cards. Somebody kept theirs quiet.`,
    },
    checkable: {
      pass: checks.size >= 2,
      reason:
        checks.size >= 2
          ? 'It has rules you could check a real chat against.'
          : 'It is hard to tell from this whether the agent got it right.',
    },
    by: 'rules',
  }
}
