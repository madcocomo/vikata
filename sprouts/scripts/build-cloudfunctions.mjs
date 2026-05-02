import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'

const root = resolve(import.meta.dirname, '..')
const sourceRoot = join(root, 'cloudfunctions/src')
const distRoot = join(root, 'cloudfunctions/dist')
const packageTemplate = join(root, 'cloudfunctions/package.cloud.json')

await rm(distRoot, { recursive: true, force: true })
await mkdir(distRoot, { recursive: true })

const entries = (await readdir(sourceRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
  .map((entry) => entry.name)

for (const name of entries) {
  const entry = join(sourceRoot, name, 'index.ts')
  if (!existsSync(entry)) continue
  const outdir = join(distRoot, name)
  await mkdir(outdir, { recursive: true })
  await build({ entryPoints: [entry], bundle: true, platform: 'node', target: 'node16', format: 'cjs', outfile: join(outdir, 'index.js'), external: ['wx-server-sdk'], sourcemap: false })
  await cp(packageTemplate, join(outdir, 'package.json'))
}

console.log(`Built ${entries.length} cloud functions into ${distRoot}`)
