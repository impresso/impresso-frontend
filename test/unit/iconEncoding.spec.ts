// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'vite'
import { beforeAll, expect, it } from 'vitest'

const stylesheet = createRequire(import.meta.url).resolve('dripicons/webfont/webfont.css')
let text: string

beforeAll(async () => {
  const result = await build({
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: { input: stylesheet }
    }
  })
  if ('on' in result) throw new Error('Unexpected Vite watcher')
  const outputs = Array.isArray(result) ? result : [result]
  const css = outputs.flatMap(output => output.output).find(file => file.fileName.endsWith('.css'))
  if (css?.type !== 'asset') throw new Error('Missing Dripicons stylesheet')
  text = Buffer.from(css.source).toString('utf8')
})

it('keeps the information icon as an ASCII CSS escape after minification', () => {
  const icon = text.match(/\.dripicons-information::?before\s*\{\s*content:\s*["']([^"']+)["']/i)
  expect(icon?.[1]).toMatch(/^\\0{0,2}e009\s*$/i)
})

it('preserves all private-use Dripicons glyphs as escapes', () => {
  const glyphs = (css: string) =>
    Array.from(css.matchAll(/\\0{0,2}([ef][\da-f]{3})\b/gi), match => match[1].toLowerCase()).sort()
  expect(glyphs(text)).toEqual(glyphs(readFileSync(stylesheet, 'utf8')))
  expect(text.match(/[\uE000-\uF8FF]/g)).toBeNull()
})
