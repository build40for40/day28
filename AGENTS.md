# Day 28

Day 28 of 40 for 40, built live on Twitch on Wednesday 9 December 2026, a guest day. The problem is "Teams stuck learning AI", from our guest. Work is tracked on the Superthread `day28` board.

- **Form factor:** a one-shot multiplayer web game for four players, each on their own laptop like a Jackbox game. The MVP plays all four on one laptop; real multiplayer is the stretch goal.
- **Live at:** https://build40for40.com/day28/.
- **Licence:** MIT (`LICENSE`).

Shared 40 for 40 context, services and rules live in `../AGENTS.md`.

## Layout

A pnpm workspace, so the day can add artifacts without restructuring.

- `apps/game`: the game. Vue 3, TypeScript and Vite, built into `dist/day28/` and served with its API by a Cloudflare Worker named `day28` (`worker/index.ts`). The only route is `POST /day28/api/judge`, which asks Claude to rate one bridge piece.
- `packages/game` (`@day28/game`): the game itself, as pure TypeScript with no I/O. The curriculum as data (`curriculum.ts`, from `docs/curriculum.md`), levels, the rules (`reduce.ts`), scoring, the judge's prompt and fake judge, and the toddler's walk (`walk.ts`).
- `docs/curriculum.md`: the nine lessons and their questions, owned by Samira and Kieran. Change a lesson there first, then in `packages/game/src/curriculum.ts`.
- `workers/`: empty until the game goes properly multiplayer (a Durable Object per room).

`pnpm-workspace.yaml` lists the packages, the only lockfile is the root `pnpm-lock.yaml`, and the pnpm version is pinned in the root `package.json`. Run `pnpm install` from the root and `pnpm --filter <package> add <dep>` to add a dependency. Never npm or yarn, and never a `package-lock.json`. A new dependency with an install script needs an entry under `allowBuilds` in `pnpm-workspace.yaml`.

## Commands

- `pnpm dev`: the game at http://localhost:5173/day28/, with the Worker's API behind it. Copy `apps/game/.dev.vars.example` to `.dev.vars` and add `ANTHROPIC_API_KEY` for Claude; without it the page uses the fake judge.
- `pnpm test`: the rules' tests (`packages/game`) and the app's (`apps/game`).
- `pnpm build`: type-check and build the game.
- `pnpm run deploy`: build and deploy as the `40for40` wrangler profile. CI does this on every push to `main`.
- Run wrangler as `pnpm --filter game wrangler <args>`, never `npx wrangler`.

## CI and CD

`.github/workflows/ci.yml` runs on every PR and every push to `main`. PRs get a preview link in a comment once the Worker exists, which is after the first deploy. Every run tests and builds the game; pushes to `main` deploy it. Deploys use the `CLOUDFLARE_API_TOKEN` organisation secret and send `ANTHROPIC_API_KEY` (also an organisation secret) to the Worker.

## The problem

Day 28 is a guest day, so there's no problem from the board. This is the problem as the team and our guest framed it in the morning session, summarised from the Superthread page "Day28 Plan & Brief" (the site's Day 28 tile still says "Measuring ad success" until it's updated).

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

## How the game works

A toddler walks to Santa and meets one gap per lesson. Each gap has as many bridge pieces as its lesson needs (two to five today), and players claim pieces from a shared pool, so one player can build several. A player writes their piece of the sales agent, Claude judges it as metal, wood or straw, and once every piece is built the team sends the toddler. Straw gives way: the toddler falls, the straw pieces go back to their builders and the team tries again. That's the curriculum's loop of watching a failure, working out why and rerunning. Hints cost a point, falls cost two.

## Decided

- **MVP is one laptop.** All four players share one browser and take turns with the "Playing as" buttons. Real multiplayer (each player on their own laptop) is the stretch goal.
- **Screens talk only to a `Room`** (`apps/game/src/room/room.ts`): they read `state` and `send` actions. `createLocalRoom` runs the rules in the browser and saves to `localStorage`. Real multiplayer is a remote room with the same shape: a Durable Object in `workers/` running the same `reduce`, with WebSockets carrying actions in and state out.
- **The rules are one pure function**, `reduce(state, action)`, with no clocks or I/O: actions carry their own times. Judging and ending a crossing are the room's jobs, not the rules'.
- **Build, then cross.** The toddler only walks once every piece of the gap is built, and the walk is deterministic, so every screen can play the same walk from a shared start time.
- **The judge is Claude Haiku 5.5.** With no key, or `?fake` in the address, a fake judge rates answers by length so the game still plays.
