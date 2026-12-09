import { describe, expect, it } from 'vitest'

import { handleRoom, isRoomCode, roomCode } from './api'
import type { Room, RoomView } from './api'
import { BUILDS } from './content'

const fresh = { code: 'ABCD', hostKey: 'secret' }

function newRoom(): Room {
  return handleRoom(null, 'POST', 'create', {}, 0, fresh).room!
}

const host = (room: Room, action: string) => handleRoom(room, 'POST', 'host', { hostKey: 'secret', do: action }, 0, fresh)

describe('the room API', () => {
  it('makes a room and refuses to make it twice', () => {
    const created = handleRoom(null, 'POST', 'create', {}, 0, fresh)
    expect(created.status).toBe(201)
    expect(created.body).toEqual({ code: 'ABCD', hostKey: 'secret' })
    expect(handleRoom(created.room, 'POST', 'create', {}, 0, fresh).status).toBe(409)
  })

  it('answers 404 for a room nobody made', () => {
    expect(handleRoom(null, 'GET', '', {}, 0, fresh).status).toBe(404)
  })

  it('turns away a room saved by an older version of the game', () => {
    const old = { game: { code: 'ABCD', phase: 'solo', planks: [] }, hostKey: 'secret' } as unknown as Room
    expect(handleRoom(old, 'GET', '', {}, 0, fresh).status).toBe(410)
  })

  it('only lets the main screen start the game', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    expect(handleRoom(room, 'POST', 'host', { hostKey: 'guess', do: 'start' }, 0, fresh).status).toBe(403)
    const reply = host(room, 'start')
    expect(reply.status).toBe(200)
    expect((reply.body as RoomView).game.phase).toBe('mission')
  })

  it('plays a card from a phone and runs the job from the main screen', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    for (const action of ['start', 'next', 'next']) host(room, action)
    const card = BUILDS[0]!.cards[0]!.id
    const played = handleRoom(room, 'POST', 'play', { playerId: 'p0', cardId: card }, 0, fresh)
    expect(played.save).toBe(true)
    expect((played.body as RoomView).game.builds[0]!.played).toEqual([card])
    expect(handleRoom(room, 'POST', 'play', { playerId: 'nobody', cardId: card }, 0, fresh).status).toBe(409)
    const ran = host(room, 'next')
    expect((ran.body as RoomView).game.phase).toBe('result')
  })

  it("doesn't save when a read changes nothing", () => {
    const room = newRoom()
    expect(handleRoom(room, 'GET', '', {}, 0, fresh).save).toBe(false)
  })
})

describe('room codes', () => {
  it('are four letters with none of the easily misread ones', () => {
    for (let n = 0; n < 50; n++) {
      const code = roomCode()
      expect(isRoomCode(code)).toBe(true)
      expect(code).not.toMatch(/[IO]/)
    }
  })
})
