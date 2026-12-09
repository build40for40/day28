# The curriculum

What the game teaches: the six ingredients every AI thing is made of, and which of them each buzzword really needs. The team never gets a lecture. Each game builds one thing people say at work, picked by the host or drawn at random. Each player makes their ingredients alone, the team fixes the build together, Tinsel the AI elf runs the job for real with exactly what they made, and each ingredient the thing needs becomes a plank of the bridge.

## The six ingredients

| Ingredient | In plain words |
| --- | --- |
| **Model** | The brain. The AI that reads and writes |
| **Instructions** | What you tell it: the job, the rules and the nevers |
| **Knowledge** | What it knows: the facts, files and lists you give it |
| **Tools** | What it can touch: the systems it can look in and act on |
| **The loop** | Look, decide, act, check, and again until the job is done |
| **Evals** | How you test it on the tricky cases before you trust it |

## The recipe matrix

Columns are things a worker could say they built. ● means you need it, ◐ means it helps, blank means that thing can't use it.

| Ingredient | "I wrote a prompt" | "I made a skill" | "I hooked it up with MCP" | "I built an agent" | "I built a voice agent" | "I've got a team of agents" |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Model | ● | ● | ● | ● | ● | ● |
| Instructions | ● | ● | ◐ | ● | ● | ● |
| Knowledge | ◐ | ● | ◐ | ● | ● | ● |
| Tools | | ◐ | ● | ● | ● | ● |
| The loop | | | | ● | ● | ● |
| Evals | ◐ | ◐ | ◐ | ● | ● | ● |

## What each game leaves you with

| What you built | The line |
| --- | --- |
| A prompt | A prompt is a model plus instructions. It only knows what you paste in, and it cannot act |
| A skill | A skill bundles instructions and knowledge for one job, so the whole team does it the same way |
| MCP | A connector gives the model tools. It is the step from talking to doing, so plug in only what the job needs |
| An agent | An agent is the only thing that needs all six. The loop is what makes it an agent, and the loop needs a stop |
| A voice agent | Same six ingredients as any agent. Voice is how you talk to it, so the model has to be fast |
| A team of agents | A team is several agents. Each one still needs its own six, plus somebody in charge |

## How we got here

1. Nine lessons on building a sales agent for a pram shop, taught by watching it fail and answering a question. Play test one: nobody knew the mission.
2. Three lessons (the brief, the facts, the test) about an AI elf, with a sentence each to finish. Play tests two and three: too verbal, no concepts introduced, and the judge marked good answers down.
3. A card game: start from what an agent is made of, name every concept on the screen, and score from the cards so there is nothing to argue with. Play test four: it lost the solo then multiplayer flow and the feel of making something.
4. The same matrix, with a solo and a collab in every round, a line of your own beside the cards, and Claude running each build.
5. This version: one thing per game, picked or drawn, whose recipe becomes the bridge, one plank per ingredient.

## For a longer course

The matrix could grow more columns (a project, memory, an automation that runs while you sleep) and two more rows the team's guest flagged as real blockers: cost and privacy.
