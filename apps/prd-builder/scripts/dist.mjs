// Builds one installer, signed when its credentials are in the environment and unsigned, said plainly, when they are not.
//   Run from apps/prd-builder, after `npm run build` and `node scripts/fetch_python.mjs` for each target:
//   npm run dist:mac    the .dmg for Apple silicon and Intel   (on a Mac)
//   npm run dist:win    the per-user installer for Windows x64 (on a Windows PC)
// What it reads, and what is needed to sign, is in the README under "Signing". DIST_DRY_RUN=1 prints the command only.
import { spawnSync } from 'node:child_process'
import { plan } from './dist-plan.mjs'

const { args, notes } = plan(process.argv[2] ?? '', process.env)
for (const n of notes) console.log(`dist: ${n}`)
const cmd = ['--no-install', 'electron-builder', ...args]
if (process.env.DIST_DRY_RUN) { console.log(`dist: npx ${cmd.join(' ')}`); process.exit(0) }
process.exit(spawnSync('npx', cmd, { stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1)
