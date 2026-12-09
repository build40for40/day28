# Game design: get the babies across the bridge

A team gives Tinsel, an AI elf, the ingredients for one job. Each game builds one thing from the recipe matrix, and its recipe becomes the bridge: one plank per ingredient it needs or is helped by. Every baby in the queue is waiting for a present. A lazy plank is made of straw, and babies are heavy.

What it teaches is in [curriculum.md](curriculum.md).

| | |
| --- | --- |
| Players | 1 to 4 phones and one big screen |
| Length | About 5 minutes a game, and "Play another" for the next |
| What you build | One of the six: a prompt, a skill, MCP, an agent, a voice agent or a team of agents |
| Planks | 4 to 6, one for each ingredient the thing needs or is helped by |
| Crossers | 5 AI characters, and 3 across is a win |
| Typing | Optional. One line at most |

## Picking what to build

In the lobby the main screen shows the six columns of the matrix. The host taps one, or "Surprise us" to draw one at random. Either can change until the game starts, and the game won't start without one. A prompt makes four planks (model, instructions, knowledge, evals), a skill and MCP five each, and the three agents all six. The bridge stays a gap until Tinsel has run the build, so it doesn't give the recipe away.

## The round

| Beat | Timer | What happens |
| --- | --- | --- |
| The concept | 30 seconds | The screen shows something people say at work ("I built an agent"), what it means in plain words, and tonight's job for Tinsel. The team talks about which ingredients it needs |
| Solo | 75 seconds | The six ingredients are shared out round the table. On your phone, for each of yours, you pick a card, write one line of your own, or leave it out. Nobody sees anyone else's |
| Together | 90 seconds | Every piece lands on the big screen as one build, labelled by ingredient and by who made it. The team reads it as Tinsel would and argues. Whoever made a piece can still change it or take it out |
| Tinsel runs it | Up to 25 seconds | Claude plays Tinsel with exactly what the team built, and the screen shows what came out: the actual gift tag, the actual delivery log. A vague build gives a silly result. If Claude doesn't answer in time, the cards speak for themselves |
| The result | No timer | What Tinsel did, then the bridge appears: one plank per ingredient in the recipe, each metal, wood, straw or a hole. The screen goes through the build ingredient by ingredient and reads out the lesson |
| The crossing | No timer | The babies cross one by one |
| What you take back | No timer | The lesson, and the matrix with this game's column lit up. "Play another" goes back to the lobby with the same team |

The main screen is the host. It holds the pick, start, next and "show the recipe" buttons.

## Scoring

Each ingredient in the recipe is a plank.

| What went in for that ingredient | Plank |
| --- | --- |
| A good piece: the right card, or a line of your own | Metal |
| A trap: the right ingredient done badly ("Do something nice", "Santa's credit card, no limit") | Wood |
| Nothing, for an ingredient it needs | A hole |
| Nothing, for an ingredient it is only helped by | Metal, with no bonus |

Each piece for an ingredient the thing can't use (a loop on a prompt, tools on a prompt) confuses Tinsel and drops every plank one material.

| Plank | Holds |
| --- | --- |
| Metal | All 5 |
| Wood | 3, then it snaps under the 4th |
| Straw | 1, then it gives way under the 2nd |
| A hole | Nobody |

The bridge is as strong as its weakest plank. Five characters from the cast line up in a random order, and that plank holds as many as it can before it breaks. A broken plank is a hole, so everyone after falls in the river and bobs up in a rubber ring. Metal gets 5 of 5 across, wood 3, straw 1, a hole none.

| What happened | Points |
| --- | --- |
| Each character across | +10 |
| A good piece for an ingredient that helps but isn't needed | +2 |
| Asking the screen to show the recipe | -5 |

Claude only plays Tinsel. The score comes from which ingredients are in the build, so the same build always gets the same planks. A line in your own words counts as that ingredient being there, however good the line is. What Tinsel does with it on screen is the proof, and it never changes the score.

## What the team takes back to their desks

The lesson for the thing they built, and the whole recipe matrix with their column lit up, so the other five buzzwords make sense too.

## What the play tests changed

| What we heard | What we did |
| --- | --- |
| "Are we selling prams?" | Swapped the pram shop for an AI elf delivering presents |
| "We're shooting in the blind" | A mission briefing before the round |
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
