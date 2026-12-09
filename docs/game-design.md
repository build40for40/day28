# Game design: get the babies across the bridge

The game as it's live at https://build40for40.com/day28/play/. A team gives Tinsel, an AI elf, the right ingredients for six jobs. Each job is a plank. Every baby in the queue is waiting for a present. A lazy plank is made of straw, and babies are heavy.

What it teaches is in [curriculum.md](curriculum.md).

| | |
| --- | --- |
| Players | 1 to 4 phones and one big screen |
| Length | About 20 minutes, one sitting |
| Rounds | 6, one per column of the recipe matrix |
| Babies | 10, and 7 across is a win |
| Typing | Optional. One line at most |

## One round

| Beat | Timer | What happens |
| --- | --- | --- |
| The concept | 30 seconds | The screen shows something people say at work ("I built an agent"), what it means in plain words, and tonight's job for Tinsel |
| Solo | 75 seconds | The six ingredients are shared out, and move one seat round each round. On your phone, for each of yours, you pick a card, write one line of your own, or leave it out. Nobody sees anyone else's |
| Together | 90 seconds | Every piece lands on the big screen as one build, labelled by ingredient and by who made it. The team reads it as Tinsel would and argues. Whoever made a piece can still change it or take it out |
| Tinsel runs it | A few seconds | Claude plays Tinsel with exactly what the team built, and the screen shows what came out: the actual gift tag, the actual delivery log. A vague build gives a silly result |
| The result | No timer | The screen goes through the build ingredient by ingredient, the plank turns to metal, wood or straw, the lesson is read out, and the matrix gains a column |

The main screen is the host. It holds the start, next and "show the recipe" buttons.

## Scoring

Every plank starts at three ticks. Each of these costs one:

- An ingredient the thing needs that was left out.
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

There is no AI judge. The score comes from which ingredients are in the build, so the same build always gets the same result. A line in your own words counts as that ingredient being there, however good the line is. What Tinsel does with it on screen is the proof, and it never changes the score. If Claude does not answer in 25 seconds the round carries on without the run.

## What the team takes back to their desks

The finished recipe matrix, and one line for each of the six things, with the material they earned on it.

## What the play tests changed

| What we heard | What we did |
| --- | --- |
| "Are we selling prams?" | Swapped the pram shop for an AI elf delivering presents |
| "We're shooting in the blind" | A mission briefing before round 1 |
| The roles were confusing | No roles. Secret cards on every phone |
| "Very verbal" | Cards for everything. Writing is optional and one line |
| The card version lost the solo then multiplayer flow | A solo and a collab in every round |
| It lost the feel of actually making a prompt | "Write my own", and Claude runs the build for real |
| "No concepts introduced" | Every round names its concept before and after, and the six ingredients are colour coded everywhere |
| "The scoring is whack" | No AI judge. The cards decide |

Kept because the team liked them: the countdown, the main screen and the collective anticipation, private cards with one collective outcome.

## Not built

- A practice round.
- More columns: a project, memory, an automation.
- Cost and privacy as ingredients.
- Sound.
