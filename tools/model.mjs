import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import './export-layout.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' })
if (!process.argv.includes('--pack-only')) {
  run(process.env.BLENDER || 'blender', [
    '-b', '--factory-startup', '--disable-autoexec', '-t', '4', '--python-exit-code', '1',
    '-P', 'tools/blender/build.py', '--', '--web', '--fleet',
  ])
}
mkdirSync('public/model', { recursive: true })
// Preserve unit pivots, component names and floor area metadata.
run(process.execPath, [
  'node_modules/gltfpack/cli.js', '-i', '.local/blender/court.glb',
  '-o', 'public/model/court.glb', '-cc', '-vp', '16', '-kn', '-ke', '-v',
])
run(process.execPath, ['--test', 'tests/model.test.mjs'])
