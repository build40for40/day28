import { createAnthropic } from '@ai-sdk/anthropic'
import { generateText, Output } from 'ai'

import { JUDGE_INSTRUCTIONS, judgePrompt, judgeRequestSchema, judgementSchema } from '@day28/game'

interface Env {
  ANTHROPIC_API_KEY?: string
}

const API = '/day28/api'
/** Fast enough to judge a piece while the player watches. */
const MODEL = 'claude-haiku-5-5'

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)

    if (request.method === 'GET' && pathname === `${API}/health`) {
      return Response.json({ ok: true, judge: env.ANTHROPIC_API_KEY ? 'claude' : 'fake' })
    }
    if (request.method === 'POST' && pathname === `${API}/judge`) return judge(request, env)
    return new Response('Not found', { status: 404 })
  },
} satisfies ExportedHandler<Env>

/** Judges one bridge piece. Answers 503 with no key, and the page falls back to its fake judge. */
async function judge(request: Request, env: Env) {
  if (!env.ANTHROPIC_API_KEY) {
    return new Response("Claude isn't set up here yet: the Worker has no ANTHROPIC_API_KEY.", { status: 503 })
  }
  const parsed = judgeRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return new Response('That piece could not be read.', { status: 400 })

  let prompt: string
  try {
    prompt = judgePrompt(parsed.data)
  } catch {
    return new Response('There is no such piece.', { status: 400 })
  }

  try {
    const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY })
    const result = await generateText({
      model: anthropic(MODEL),
      instructions: JUDGE_INSTRUCTIONS,
      messages: [{ role: 'user', content: prompt }],
      output: Output.object({ schema: judgementSchema, name: 'judgement' }),
      providerOptions: { anthropic: { effort: 'low', fallbacks: 'default' } },
    })
    return Response.json(result.output)
  } catch (error) {
    // Log the kind of failure only: the request holds what the player typed.
    console.error('Judging failed:', error instanceof Error ? error.name : 'Unknown error')
    return new Response('The judge is having a moment.', { status: 502 })
  }
}
