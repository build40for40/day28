# Day 28

A 40 for 40 app: a one-shot team game where a toddler heads for Santa and four players build the bridge over each hole by working out how to build an AI sales agent. Lazy answers make straw, and straw gives way. Day 28 of [40 for 40](https://build40for40.com), built live on Twitch from London.

## Develop

```sh
pnpm install
cp apps/game/.dev.vars.example apps/game/.dev.vars   # then add ANTHROPIC_API_KEY, or skip it for the fake judge
pnpm dev        # the game, at http://localhost:5173/day28/
pnpm test       # the rules' tests and the app's
```

## Deploy

Live at https://build40for40.com/day28/. Merging to `main` deploys it, and every pull request gets a preview link in a comment.

## Licence

[MIT](LICENSE). Use it, fork it, ship it.
