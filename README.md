# Day 28

A 40 for 40 app: a one-shot multiplayer game where a small team learns AI together by getting babies safely across a bridge. Day 28 of [40 for 40](https://build40for40.com), built live on Twitch from London.

## Develop

```sh
pnpm install
pnpm dev        # the landing page, at http://localhost:8787/day28/
pnpm dev:game   # the game, at http://localhost:5173/day28/play/
pnpm fake       # the game with rooms in memory and no Worker
pnpm test       # the game's tests
```

## Play

Open https://build40for40.com/day28/play/ on a big screen and press "Put the game on this screen". Everyone else opens the same link on their phone and types the four letters. Up to four players. With fewer, the four roles get shared out.

How it works is in [docs/game-design.md](docs/game-design.md), and what it teaches is in [docs/curriculum.md](docs/curriculum.md).

## Deploy

Live at https://build40for40.com/day28/, with the game at https://build40for40.com/day28/play/. Merging to `main` deploys it, and every pull request gets a preview link in a comment.

## Licence

[MIT](LICENSE). Use it, fork it, ship it.
