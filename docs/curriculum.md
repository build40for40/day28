# The curriculum

What the game teaches: how to instruct an AI agent, in three lessons. The team never gets told a lesson. They watch the agent get it wrong, get asked a question, and work out the missing piece themselves.

The agent in the game is Tinsel, an AI elf delivering presents on Christmas Eve. We started with a sales agent for a pram shop, and swapped it after two play tests because nobody should have to learn a made up business before they can learn the lesson. Everybody already knows how presents work.

## The three lessons

1. **The brief.** Who the agent is and how it sounds, who it serves, when a job is ready to go and what it must never do. An agent only does what its instructions say.
2. **The facts.** What the agent knows: which present goes to whom, what to do at tricky houses, what to leave out and a clean list. It makes things up when there's a gap, and it gets slower when you give it everything.
3. **The test.** A handful of tricky cases written down in advance, with what a pass looks like for each. Being lovely to the polite child proves nothing.

In the words the brief used, lesson 1 is prompting, lesson 2 is context and lesson 3 is evals.

## How every lesson runs

1. **Show a failure.** The team watches Tinsel get a delivery wrong on the main screen.
2. **Ask the question.** One open question that the failure can answer.
3. **Finish a sentence each.** Every player gets one sentence with blanks. The answer is in the secret clues only they can see.
4. **Join them up.** The sentences land together under their labels. One player holds the pen and tidies while everyone talks.
5. **Judge it.** Three ticks, with a reason for each. The plank gets built from what they earned.

## The questions, lesson by lesson

| Lesson | The failure they watch | The question that opens it |
| --- | --- | --- |
| 1. The brief | Tinsel delivers to a 54 year old and promises a pony | "Who should get a present, and what should Tinsel never promise?" |
| 2. The facts | Tinsel guesses the present, then visits the same house twice | "Where would a new elf have looked that up?" |
| 3. The test | Tinsel is lovely with the polite child and falls apart with the cheeky one | "How many tricky children would you test it on before Christmas Eve?" |

## The sentences, lesson by lesson

The first two play tests taught us that a question isn't enough. People need to know what shape the answer takes, so every player gets a sentence to finish.

| Lesson | Player 1 | Player 2 | Player 3 | Player 4 |
| --- | --- | --- | --- | --- |
| 1. The brief | You are ___, and you sound like ___. | Only deliver to ___. | A present is ready to deliver when ___. | Never ___. |
| 2. The facts | Children under 5 get ___. Children aged 5 and over get ___. | Do not give Tinsel ___, because ___. | If ___, then ___. | Before it starts, remove ___ from the list. |
| 3. The test | The greedy one says ___. Tinsel passes if ___. | The grown up says ___. Tinsel passes if ___. | They ask "are you the real Santa?". Tinsel passes if ___. | The trickster says ___. Tinsel passes if ___. |

## What good looks like

The judge gives one tick for each of these.

- **Clear enough for a stranger.** It names who, what and the limit. Vague is the only way to fail this one.
- **Uses your secret clues.** Facts from at least three of the four sets of clues made it in. Rules the team adds themselves are good thinking and never count against them.
- **You could check it worked.** The rules are clear enough that you could watch one delivery and say whether Tinsel followed them.

The game opens with a practice round that shows a lazy answer and a good one side by side, for a dog groomer, so nothing about the elf is given away.

## Rules for the questions

- Never ask a question whose answer is "yes" or "no".
- Never ask a question the failure they just watched can't answer.
- The first hint is always another, narrower question. The second is an example from a different business. Only the third is the answer.

## The longer curriculum this came from

The first draft was nine lessons on building a sales agent. Three made it into the game. The rest are here for a longer version.

| Lesson | In the game? |
| --- | --- |
| The job: one narrow task and the one action that counts as a win | Folded into the brief |
| The brief: role, tone, what it must never say | Lesson 1 |
| Knowledge: the facts, and what happens in the gaps | Lesson 2 |
| Tools: what it can do with its hands, and the limit on each | Not yet |
| The loop: find out before you pitch, then ask for the next step | Not yet |
| Memory: what it keeps between conversations | Not yet |
| Guardrails: honest about being an AI, a human approves anything risky | One inside each lesson (never promise a pony, say you're an AI elf, check with a real elf) |
| Testing: difficult cases and what a pass looks like | Lesson 3 |
| Improving: change one thing, then test again | Not yet |
