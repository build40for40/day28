import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from './App.vue'

describe('App', () => {
  let root: HTMLElement
  let app: ReturnType<typeof createApp>

  beforeEach(() => {
    localStorage.clear()
    root = document.createElement('div')
    document.body.append(root)
    app = createApp(App)
    app.mount(root)
  })

  afterEach(() => {
    app.unmount()
    root.remove()
  })

  async function click(label: string) {
    const button = [...root.querySelectorAll('button')].find((candidate) => candidate.textContent?.trim() === label)
    expect(button, `a button called ${label}`).toBeTruthy()
    button!.click()
    await nextTick()
  }

  it('opens on the lobby and starts a game', async () => {
    expect(root.textContent).toContain('Get the baby to Santa')

    await click('Add a player')
    await click('Start the game')

    expect(root.textContent).toContain('Gap 1 of 3')
    expect(root.textContent).toContain('The job')
  })
})
