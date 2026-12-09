# Game design: get the babies across the bridge

The game as it's live at https://build40for40.com/day28/play/. A team gives Tinsel, an AI elf, the right ingredients for six jobs. Each job is a plank. Every baby in the queue is waiting for a present. A lazy plank is made of straw, and babies are heavy.

What it teaches is in [curriculum.md](curriculum.md).

| | |
| --- | --- |
| Players | 1 to 4 phones and one big screen |
| Length | About 20 minutes, one sitting |
| Rounds | 6, one per column of the recipe matrix |
| Babies | 10, and 7 across is a win |
| Typing | None |

## One round

| Beat | Timer | What happens |
| --- | --- | --- |
| The concept | 30 seconds | The screen shows something people say at work ("I built an agent"), what it means in plain words, and tonight's job for Tinsel. The team talks about which ingredients it needs |
| Build it | 100 seconds | Each phone holds secret cards. Every card is one ingredient: some good, some traps, and some that this thing can't use at all. Players tap cards onto the plank and can take them back. The plank has one slot for every ingredient the thing needs or is helped by |
| Tinsel runs it | No timer | The screen goes through the plank card by card and says what each one did. The plank turns to metal, wood or straw, the lesson is read out, and the matrix gains a column |

The main screen is the host. It holds the start, next and "show the recipe" buttons.

## Scoring

Every plank starts at three ticks. Each of these costs one:

- An ingredient the thing needs that nobody played.
- A trap: the right ingredient done badly ("Do something nice", "Santa's credit card, no limit").
- An ingredient the thing can't use (a loop on a prompt, tools on a prompt).

| Ticks | Plank | Holds |
| --- | --- | --- |
| 3 | Metal | Every baby |
| 2 | Wood | Light and medium babies |
| 1 | Straw | Light babies only |
| 0 | A hole | Nobody |

The bridge is as strong as its weakest plank: metal gets 10 of 10 across, wood 8, straw 4, a hole none.

| What happened | Points |
| --- | --- |
| Each baby across | +10 |
| A good card for an ingredient that helps but isn't needed | +2 |
| Asking the screen to show the recipe | -5 |

There is no AI judge. The score is a rule on the cards, so the same plank always gets the same result.

## What the team takes back to their desks

The finished recipe matrix, and one line for each of the six things, with the material they earned on it.

## What the play tests changed

| What we heard | What we did |
| --- | --- |
| "Are we selling prams?" | Swapped the pram shop for an AI elf delivering presents |
| "We're shooting in the blind" | A mission briefing before round 1 |
| The roles were confusing | No roles. Secret cards on every phone |
| "Very verbal" | Nobody types. Players tap cards |
| "No concepts introduced" | Every round names its concept before and after, and the six ingredients are colour coded everywhere |
| "The scoring is whack" | No AI judge. The cards decide |

Kept because the team liked them: the countdown, the main screen and the collective anticipation, private cards with one collective outcome.

## Not built

- A practice round.
- More columns: a project, memory, an automation.
- Cost and privacy as ingredients.
- Sound.
