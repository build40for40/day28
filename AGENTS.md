# Day 28

Day 28 of 40 for 40, built live on Twitch on Wednesday 9 December 2026, a guest day with Kiran, Business Transformation Leader. The problem is "Help teams learn AI". Work is tracked on the Superthread `day28` board.

- **Form factor:** a one-shot multiplayer web game for four players around a shared screen.
- **Live at:** https://build40for40.com/day28/, with the game at https://build40for40.com/day28/play/.
- **Shipped:** closed out on the site as a guest day success (build40for40/site#163 and #165), titled "Help teams learn AI", with Kiran as the guest.
- **Licence:** MIT (`LICENSE`).

Shared 40 for 40 context, services and rules live in `../AGENTS.md`.

## Layout

A pnpm workspace, so the day can add artifacts without restructuring.

- `apps/landing`: the landing page. Plain HTML in `public/day28/`, served as static assets by a Cloudflare Worker named `day28`. The folder is named after the URL path so the files match it.
- `apps/game`: the game, at `/day28/play/`. A Vue 3 + Vite page (home, main screen and phone views in `src/`) and a Worker named `day28-game` in `worker/`, with one `Room` Durable Object per game. Its routes are more specific than the landing page's, so they win.
  - `src/game/content.ts`: everything the game says: the mission, the six ingredients (model, instructions, knowledge, tools, the loop, evals), the recipe matrix, the cards and the babies. The matrix has six columns, the `BUILDS`: a prompt, a skill, MCP, an agent, a voice agent and a team of agents. A game builds one of them, picked or drawn in the lobby, in one round. Each has a `recipe` saying which ingredients that thing needs, is helped by or cannot use, and a deck of cards, some good and some traps. The team dropped the writing version after the third play test because it was too verbal and never named a concept.
  - `src/game/engine.ts`: the rules as pure functions (picking what to build, who holds which cards, phases, the timer, what happens when Tinsel runs the job, the planks, the crossing, points). `game.build` is the thing this game builds once `game.picked` is true. The round runs concept, solo, collab, running, result, then the crossing, the card, and back to the lobby to play another with the same team. In the solo every player makes the ingredients they own that round on their phone (a card, one line of their own, or nothing). In the collab the pieces show on the big screen as one build and the team fixes it. `outcome` scores the build from which ingredients are in it, and a line in the player's own words counts as that ingredient. `planks` turns that into the bridge: one plank per ingredient in the recipe, metal for a good piece, wood for a trap, a hole for a missing one it needs (an ingredient that only helps is metal when left out and earns a bonus when it is there), and every plank one material lower for each piece the thing cannot use. The planks only appear once Tinsel has run the build, so the bridge doesn't give the recipe away. `src/game/api.ts` turns one request into a change to a room. The Durable Object, the fake API and the tests all call these, so change the rules here and nowhere else.
  - `src/Bridge.vue` and `src/game/cast.ts`: the bridge on the big screen, drawn like a Fall Guys set inside the site's own look (grassy pink islands, glossy toy planks, a river). The far island is the New York Stock Exchange: whoever makes it across IPOs on its steps, and the opening bell in its pediment rings for each one. Each crossing lines up five characters from `packages/characters/cast.json` in an order seeded by the room code and the build, so the screen and phones agree (`lineUp`). The weakest plank holds as many as its material allows (`HOLDS` in `content.ts`: metal 5, wood 3, straw 1, a hole 0), then snaps, and everyone after splashes into the river in a rubber ring. A character added to the cast with its image in `public/characters/` shows up on its own, and its optional `scale` sets how big it stands next to the others.
  - `worker/tinsel.ts` asks Claude (Haiku) to play Tinsel and run the locked build for real, and the result screen shows what came out. It never scores anything. It needs the optional `ANTHROPIC_API_KEY` secret, which the deploy passes from the org secret. Without it, or after 25 seconds, the screen shows what the pieces say on their own. The game has no rate limit.
  - Phones and the main screen poll `GET /day28/play/api/rooms/<code>` once a second. There are no WebSockets.
- `docs/`: the curriculum and the game design, both describing the game as it is live after two play tests.
- `packages/characters`: makes the cast of 3D kawaii characters (real AI mascots and products, like Anthropic's Clawd) with OpenAI's image model (`gpt-image-2.6-sunburst`). `cast.json` describes each one (look, weight, a "who's this?" fact), `style.txt` is the shared prompt, and Clawd's finished image is always the style reference. `pnpm --filter characters generate <id> [--ref <image>]` writes drafts to its gitignored `drafts/`, and `pnpm --filter characters keep <draft>` trims one to 512px in `apps/game/public/characters/<id>.webp`. Needs `OPENAI_API_KEY` in the shell. Never commit the reference images of the real characters.
- `workers/` and `packages/`: where the day's other Workers and shared code go.

`pnpm-workspace.yaml` lists the packages, the only lockfile is the root `pnpm-lock.yaml`, and the pnpm version is pinned in the root `package.json`. Run `pnpm install` from the root and `pnpm --filter <package> add <dep>` to add a dependency. Never npm or yarn, and never a `package-lock.json`. A new dependency with an install script needs an entry under `allowBuilds` in `pnpm-workspace.yaml`.

## Commands

- `pnpm dev`: the landing page at http://localhost:8787/day28/.
- `pnpm run deploy`: deploy the landing page as the `40for40` wrangler profile. CI does this on every push to `main`.
- `pnpm dev:game`: the game at http://localhost:5173/day28/play/, with Vite and `wrangler dev` together.
- `pnpm fake`: the game with rooms in memory. No wrangler.
- `pnpm test` and `pnpm build`: the game's tests, type check and build.
- `pnpm deploy:game`: build and deploy the game by hand. CI does this on every push to `main` too.
- Run wrangler as `pnpm --filter landing wrangler <args>` or `pnpm --filter game wrangler <args>`, never `npx wrangler`.

## CI and CD

`.github/workflows/ci.yml` runs on every PR and every push to `main`. It tests and builds the game too. PRs get a preview link for the landing page in a comment. The game has no preview, because a Worker with a Durable Object doesn't get one. Pushes to `main` deploy the landing page and then the game. Deploys use the `CLOUDFLARE_API_TOKEN` organisation secret.

## The problem

Day 28 is a guest day, so there's no problem from the board. This is the problem as the team and our guest framed it in the morning session, summarised from the Superthread page "Day28 Plan & Brief".

Small teams want to use AI but don't. Days disappear into meetings, details get lost between threads, and nobody has time to learn. The tools exist (meeting notes, Copilot, transcription); the real blockers are culture and confidence: no time set aside to experiment, worries about privacy and jobs, and a feeling that the company moves slower than the world. Grassroots learning that people actually enjoy beats another mandate.

## What we're building

A one-shot multiplayer game (played in one sitting, like a one-shot D&D game) for a small business team of about 10 people across six functions. Four players rely on each other to progress, and learn real AI building blocks along the way: prompting, agents, skills, context and evals. Played at a Thursday lunch and learn or as a festive pre-drinks party game on a main screen.

## From the brief and plan

From the Superthread page "Day28 Plan & Brief", under "Day 28" (board `day28`).

**The five Ws**

- **Who:** SMBs, around 10 people across six functions, not enterprise. Whether sales teams will play games, and whether laggards will join in, is still debated.
- **Why:** teams want to learn, grow the top line and become "AI native".
- **Where and when:** a lunch and learn (say, a Thursday), or a festive pre-drinks party game around a main screen, maybe elf themed.
- **What:** a four-player game with a timer, a solo, collab, solo, collab flow, a game master role and onboarding context, ending in a win or lose deliverable.

**The game: save the baby across the bridge**

- A Lemmings-style collective outcome. Players keep prompting, making agents and building skills so the babies make it across. A festive variant gets the baby to its present.
- Better ideas build stronger bridges (metal, then wood, then straw). Lazy AI use scores lowest.
- Hints for points: more hints, fewer points.
- Applied to one use case: a sales and lead generation agent, with building blocks like a database, sorting and cleaning data, and sourcing leads.

**Decided**

- Build the baby bridge game, applied to that one use case.
- Order of work: the curriculum first (the agent's building blocks), then how they're spread across the players, then scoring.
- One person turns the five Ws into a spec and kicks off the build. The rest work out the fundamentals: back end and database, UI, game mechanics, and design and branding. The team updates each other through the day.

**Parked ideas**

- AI Monster (code to stop a monster destroying Earth), a reporting faff game, "While We Are Sleeping" (agents working overnight), a team player badge, lead-to-cash games, a mini 40 for 40 with a catalogue of buildable goals, and Pip-deck-style lesson cards (50 lessons on AI from first principles, like the AIM prompt framework: Actor, Instructions, Mission).

**Open questions**

- Who exactly plays: sales teams, or a mixed team.
- How the building blocks split across four players, and what the game master does.
- Scoring details, and how long a round lasts.

## Where the game is heading (after the third play test)

The team has played the live game several times, wrote this down on Wednesday 9 December in the afternoon, and agreed on the first part.

**Keep:** the game's shape and mechanics. One room per game, the private cards on each phone, the planks, the babies and the bridge all stay. The arcade idea (anyone builds any plank while a stream of babies walks) is dropped.

**What didn't work in play:**

- Players didn't understand the goal.
- Players didn't understand what they were learning ("very verbal, no concepts introduced").
- The right answers were far too narrow. Good prompt writers got scored as poor ones, because the judge checked answers against each player's secret clues rather than against the idea being taught.

**The new direction:** rebuild the curriculum around a small set of near universal AI concepts. Master those (prompt, skill, knowledge and memory and so on) and you can build almost anything: agents, connectors (MCP servers), skills. The draft is the Superthread card "Concept matrix: agent concepts against AI building blocks" (card 553 on `day28`): concepts as rows (goal, instructions, context, tools, the loop, evals) against building blocks as columns (prompt, skill, connector, knowledge and memory, agent, permissions, evals). Samira owns the matrix and is settling what goes in it.

- **A level teaches one thing to build** (say, a connector) and needs only some of the concepts, usually three to five. It's rare for a level to need all of them, so different levels reuse different subsets.
- **Say the goal up front, for now.** Each level opens with what you're building and the concepts it needs ("You're building a connector. It needs a goal, context and tools"), and each plank is labelled with its concept. Samira may change this.

**Still open:**

- Which way round the matrix maps onto the game (a level per building block with a plank per concept, or the other way round). Samira decides once the matrix settles.
- Scoring. The judge has to reward any good answer for a concept, not only the one the clues point to. This is the next thing to solve.
- How many levels one sitting plays (one level picked at the start, or a path through several).

**Built later the same afternoon:** the game now follows the recipe matrix on card 553. A level is one thing to build (a prompt, a skill, MCP, an agent, a voice agent, a team of agents) and is one plank. The concepts are the cards: model, instructions, knowledge, tools, the loop and evals. Each level opens by naming what you are building and what it means. Scoring is settled by dropping the judge: players tap cards instead of writing, and the cards decide. One sitting plays all six levels in order. Still open: whether to say the recipe up front (today it costs 5 points to see it), and whether three to five concepts per level is better than the last three levels needing all six.

**Fourth play test, same afternoon:** the card only version lost the solo then multiplayer flow and the feel of actually making a prompt. Both are back: a solo and a collab in every round, a "write my own" line beside the cards, and Claude running the build as Tinsel.

**Then, one thing per game:** a sitting plays one round, not six, which settles "how many levels one sitting plays". The host picks the thing in the lobby or draws it, and its recipe becomes the bridge, one plank per ingredient. "Play another" goes back to the lobby with the same team.

## Decided

Don't record architecture, design or tech choices here until the team has made them.

