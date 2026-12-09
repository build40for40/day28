import type { Ref } from 'vue'

import type { Action, GameState } from '@day28/game'

/**
 * The only thing the screens talk to. They read `state` and `send` actions, and never change the
 * state themselves.
 *
 * Today `createLocalRoom` runs the whole game in this browser, with every player on one laptop.
 * Real multiplayer is a `RemoteRoom` with the same shape: `send` goes over a WebSocket to a Durable
 * Object running the same `reduce`, and `state` is whatever it sends back. The screens don't change.
 */
export interface Room {
  readonly state: Readonly<Ref<GameState>>
  /** Whether pieces are being judged by Claude or by the fake judge. */
  readonly judgedBy: Readonly<Ref<'claude' | 'fake'>>
  send(action: Action): void
}
