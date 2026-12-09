import { describe, expect, it } from 'vitest'

import { handleRoom, isRoomCode, roomCode } from './api'
import type { Room, RoomView } from './api'
import { RUN_TIMEOUT_MS } from './engine'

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
    const old = { game: { code: 'ABCD', phase: 'solo', builds: [{ played: [] }] }, hostKey: 'secret' } as unknown as Room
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

  it('takes a piece from a phone, shows it to everyone, and asks for a run when the build is locked', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    for (const action of ['start', 'next', 'next']) host(room, action)
    const made = handleRoom(room, 'POST', 'piece', { playerId: 'p0', ingredient: 'model', card: 'p-model' }, 0, fresh)
    expect(made.save).toBe(true)
    expect((made.body as RoomView).game.builds[0]!.pieces.model).toEqual({ card: 'p-model' })
    expect(handleRoom(room, 'POST', 'piece', { playerId: 'nobody', ingredient: 'model', card: 'p-model' }, 0, fresh).status).toBe(409)
    expect(handleRoom(room, 'POST', 'piece', { playerId: 'p0', ingredient: 'gravy', card: 'p-model' }, 0, fresh).status).toBe(400)
    expect(host(room, 'next').run).toBe(false)
    const locked = host(room, 'next')
    expect(locked.run).toBe(true)
    expect((locked.body as RoomView).game.phase).toBe('running')
  })

  it('lets the cards speak when Tinsel takes too long', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    for (const action of ['start', 'next', 'next', 'next', 'next']) host(room, action)
    expect(room.game.phase).toBe('running')
    const later = handleRoom(room, 'GET', '', {}, RUN_TIMEOUT_MS + 1, fresh)
    expect((later.body as RoomView).game.phase).toBe('result')
    expect(room.game.builds[0]!.run).toBeNull()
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
