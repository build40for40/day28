import { describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'

import App from './App.vue'

describe('App', () => {
  it('opens on the two ways in, and catches a bad room code', async () => {
    const root = document.createElement('div')
    createApp(App).mount(root)
    expect(root.textContent).toContain('Get the characters across the bridge')
    expect(root.textContent).toContain('Put the game on this screen')

    const input = root.querySelector<HTMLInputElement>('#room-code')!
    input.value = 'ab1'
    input.dispatchEvent(new Event('input'))
    root.querySelector('form')!.dispatchEvent(new Event('submit'))
    await nextTick()
    expect(root.textContent).toContain('A room code is four letters')
  })
})
