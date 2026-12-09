// Makes the game's characters with OpenAI's image model, in the house style Clawd sets.
//
//   pnpm --filter characters generate <id> [--n 2] [--high] [--ref <image> ...]
//     Draws the character described in cast.json. Clawd's finished image always goes in first as
//     the style reference, then any --ref images of the real character. Drafts land in drafts/
//     (gitignored), each with a .preview.png on the game's navy so you can judge the edges.
//
//   pnpm --filter characters keep <draft.webp>
//     Cleans the transparent edge, trims, scales to 512px and saves it to
//     apps/game/public/characters/<id>.webp, served at /day28/play/characters/<id>.webp.
//
// Needs OPENAI_API_KEY in the environment. Reference images of real characters are never committed.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import sharp from 'sharp'

const MODEL = 'gpt-image-2.6-sunburst'
const here = new URL('./', import.meta.url)
const drafts = new URL('drafts/', here)
const finished = new URL('../../apps/game/public/characters/', here)
const NAVY = '#081633'

const [command, target, ...rest] = process.argv.slice(2)
const flags = { n: 1, high: false, refs: [] }
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === '--n') flags.n = Number(rest[++i])
  else if (rest[i] === '--high') flags.high = true
  else if (rest[i] === '--ref') flags.refs.push(rest[++i])
  else throw new Error(`Unknown option ${rest[i]}`)
}

if (command === 'generate' && target) await generate(target)
else if (command === 'keep' && target) await keep(target)
else {
  console.error('Usage: generate <id> [--n 2] [--high] [--ref <image> ...]  |  keep <draft.webp>')
  process.exit(1)
}

async function generate(id) {
  const cast = JSON.parse(await readFile(new URL('cast.json', here), 'utf8'))
  const who = cast.find((c) => c.id === id)
  if (!who) throw new Error(`No "${id}" in cast.json`)
  if (!process.env.OPENAI_API_KEY) throw new Error('Set OPENAI_API_KEY first')

  const style = await readFile(new URL('style.txt', here), 'utf8')
  const images = [new URL('clawd.webp', finished).pathname, ...flags.refs]
  if (id === 'clawd') images.shift()
  if (!images.length) throw new Error('Clawd has no finished image yet, so pass --ref images of Clawd')

  const form = new FormData()
  form.append('model', MODEL)
  form.append('prompt', style.replace('{{look}}', who.look))
  form.append('size', '1024x1024')
  form.append('quality', flags.high ? 'high' : 'medium')
  form.append('background', 'transparent')
  form.append('output_format', 'webp')
  form.append('n', String(flags.n))
  for (const path of images) {
    const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[extname(path).toLowerCase()]
    if (!type) throw new Error(`${path}: use a png, jpg or webp`)
    form.append('image[]', new Blob([await readFile(path)], { type }), basename(path))
  }

  console.log(`Drawing ${who.name} with ${MODEL} (${flags.high ? 'high' : 'medium'}, ${flags.n} image${flags.n > 1 ? 's' : ''})…`)
  const res = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`OpenAI said ${res.status}: ${data.error?.message ?? JSON.stringify(data)}`)

  await mkdir(drafts, { recursive: true })
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(4, 14)
  for (const [i, image] of data.data.entries()) {
    const file = new URL(`${id}-${stamp}-${i + 1}.webp`, drafts)
    const bytes = Buffer.from(image.b64_json, 'base64')
    await writeFile(file, bytes)
    await sharp(bytes).flatten({ background: NAVY }).png().toFile(file.pathname.replace(/\.webp$/, '.preview.png'))
    console.log(`  ${file.pathname}`)
  }
  console.log(`Tokens: ${data.usage?.total_tokens ?? 'unknown'}`)
}

async function keep(draft) {
  const id = basename(draft).replace(/-\d{10}-\d+\.webp$/, '').replace(/\.webp$/, '')
  const { data, info } = await sharp(draft).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  // The model leaves faint smudges in the transparent area: clear anything nearly invisible
  // so trim finds the real edge, and firm up the nearly solid body.
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 32) data[i] = 0
    else if (data[i] > 223) data[i] = 255
  }
  const trimmed = await sharp(data, { raw: info }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  await mkdir(finished, { recursive: true })
  const out = new URL(`${id}.webp`, finished)
  await sharp(trimmed)
    .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(out.pathname)
  const meta = await sharp(out.pathname).metadata()
  console.log(`Kept ${id}: ${out.pathname} (${meta.width}x${meta.height})`)
}
