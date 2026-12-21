import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

// Wrangler reads root _redirects as metadata independently of .assetsignore.
// Keep the Pages bundle intact and stage an isolated copy under .wrangler.
const source = resolve('dist')
const target = resolve('.wrangler/arena-assets')
if (!existsSync(resolve(source, 'index.html'))) throw Error('Build the frontend first')
rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
cpSync(source, target, {
  recursive: true,
  filter: path => path !== resolve(source, '_redirects'),
})
if (existsSync(resolve(target, '_redirects'))) throw Error('Pages rules leaked into the Worker')
