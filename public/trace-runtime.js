// Browser and verification harness use exactly the same WASI host. The module
// has no file or network access; each run gets a fresh memory and instance.
export async function executeTrace(module, id, input) {
  let memory
  const view = () => new DataView(memory.buffer)
  const set32 = (p, v) => view().setUint32(p, v, true)
  const wasi = {
    args_sizes_get: (a, b) => {
      set32(a, 0)
      set32(b, 0)
      return 0
    },
    args_get: () => 0,
    environ_sizes_get: (a, b) => {
      set32(a, 0)
      set32(b, 0)
      return 0
    },
    environ_get: () => 0,
    random_get: (p, n) => {
      for (let i = 0; i < n; i += 65536)
        crypto.getRandomValues(
          new Uint8Array(memory.buffer, p + i, Math.min(65536, n - i)),
        )
      return 0
    },
    clock_time_get: (clock, precision, p) => {
      view().setBigUint64(p, BigInt(Date.now()) * 1000000n, true)
      return 0
    },
    clock_res_get: (clock, p) => {
      view().setBigUint64(p, 1000000n, true)
      return 0
    },
    fd_write: () => 8,
    fd_read: () => 8,
    fd_close: () => 8,
    fd_seek: () => 8,
    fd_fdstat_get: () => 8,
    fd_prestat_get: () => 8,
    fd_prestat_dir_name: () => 8,
    fd_filestat_get: () => 8,
    path_open: () => 76,
    poll_oneoff: () => 52,
    sched_yield: () => 0,
    proc_exit: () => {
      throw Error(
        'The solution stopped. Check the problem constraints and your input.',
      )
    },
  }
  const instance = await WebAssembly.instantiate(module, {
    wasi_snapshot_preview1: wasi,
  })
  const api = instance.exports
  memory = api.memory
  api._initialize?.()
  const raw = new TextEncoder().encode(JSON.stringify(input))
  if (raw.length > 12000)
    throw Error('Keep the example under 12,000 characters.')
  const p = api.inputBuffer(raw.length + 1)
  new Uint8Array(memory.buffer, p, raw.length + 1).set(raw)
  const result = api.execute(id, p)
  const bytes = new Uint8Array(memory.buffer)
  let end = result
  while (end < bytes.length && bytes[end] !== 0 && end - result < 8_000_000)
    end++
  if (end - result >= 8_000_000 || end === bytes.length)
    throw Error('The trace result exceeded the sample size limit.')
  const [output, frames, total, structure] = JSON.parse(
    new TextDecoder().decode(bytes.subarray(result, end)),
  )
  return { output, frames, total, structure }
}
