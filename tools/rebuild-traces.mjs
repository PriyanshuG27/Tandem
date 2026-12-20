import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { curriculum } from '../curriculum.mjs'

const run = (command, args) => {
  const { status, error } = spawnSync(command, args, { stdio: 'inherit' })
  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}
const sdk = process.env.WASI_SDK || 'dist/wasi-sdk-20.0+m'
const compiler =
  process.env.WASI_CXX ||
  path.resolve(
    sdk,
    'bin',
    process.platform === 'win32' ? 'clang++.exe' : 'clang++',
  )
if (!fs.existsSync(compiler) && !process.env.WASI_CXX)
  throw Error(
    'Set WASI_SDK to your extracted WASI SDK directory or set WASI_CXX to its clang++ executable.',
  )
const catalog = curriculum(true)
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/catalog.json', JSON.stringify(catalog))
const python = process.env.PYTHON || 'python'
const flags = [
  '-std=c++17',
  '-Oz',
  '-fno-exceptions',
  '-Wno-unqualified-std-cast-call',
  '-Wno-c++20-extensions',
  '-I',
  'tools',
  '-mexec-model=reactor',
  '-Wl,--export=execute',
  '-Wl,--export=inputBuffer',
  '-Wl,--max-memory=268435456',
  '-Wl,-z,stack-size=8388608',
  '-Wl,--strip-all',
]
run(python, ['tools/build-traces.py'])
run(compiler, [
  ...flags,
  'dist/trace-engine.cpp',
  '-o',
  'public/trace-engine.wasm',
])
run(python, ['tools/build-traces.py', '--plain'])
run(compiler, [...flags, 'dist/trace-plain.cpp', '-o', 'dist/trace-plain.wasm'])
run(process.execPath, [
  'verify-traces.mjs',
  '--compare',
  '--write-samples',
])
const hash = (value) => createHash('sha256').update(value).digest('hex')
const sourceHash = hash(
  JSON.stringify(Object.entries(catalog).map(([id, q]) => [id, q[4]])),
)
const wasmHash = hash(fs.readFileSync('public/trace-engine.wasm'))
fs.writeFileSync(
  'public/trace-manifest.json',
  JSON.stringify({ version: 1, sourceHash, wasmHash }) + '\n',
)
run(process.execPath, ['build.mjs'])
