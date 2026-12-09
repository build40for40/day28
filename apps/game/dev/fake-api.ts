import type { IncomingMessage } from 'node:http'
import { randomUUID } from 'node:crypto'

import type { Plugin } from 'vite'

import { handleRoom, roomCode } from '../src/game/api'
import type { Room } from '../src/game/api'
import { applyRun } from '../src/game/engine'

const API = '/day28/play/api/rooms'

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as Record<string, unknown>
  } catch {
    return {}
  }
}

/** `pnpm fake`: stands in for the Worker, with rooms in memory. No wrangler. */
export function fakeApi(): Plugin {
  const rooms = new Map<string, Room>()
  return {
    name: 'day28-fake-api',
    apply: (_config, { command, mode }) => command === 'serve' && mode === 'fake',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0]
        if (!path?.startsWith(API)) return next()
        const [code = '', action = ''] = path.slice(API.length).split('/').filter(Boolean)
        const method = req.method ?? 'GET'
        const body = method === 'POST' ? await readBody(req) : {}

        const key = code ? code.toUpperCase() : roomCode()
        const reply = handleRoom(rooms.get(key) ?? null, method, code ? action : 'create', body, Date.now(), {
          code: key,
          hostKey: randomUUID(),
        })
        if (reply.room) rooms.set(key, reply.room)

        if (reply.run && reply.room) {
          const { game } = reply.room
          // A short wait, so the running screen gets its moment. There is no Claude here, so the cards speak for themselves.
          setTimeout(() => applyRun(game, null, Date.now()), 1500)
        }

        res.writeHead(reply.status, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(reply.body))
      })
    },
  }
}
