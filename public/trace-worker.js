import { executeTrace } from './trace-runtime.js'
let modulePromise
self.onmessage = async (e) => {
  const { id, input } = e.data
  try {
    modulePromise ??= fetch('./trace-engine.wasm')
      .then((r) => {
        if (!r.ok) throw Error('The visualiser could not load.')
        return r.arrayBuffer()
      })
      .then((b) => WebAssembly.compile(b))
    const module = await modulePromise
    self.postMessage({ ok: true, ...(await executeTrace(module, id, input)) })
  } catch (error) {
    self.postMessage({
      ok: false,
      error:
        error instanceof WebAssembly.RuntimeError
          ? 'The solution could not run this input safely. Check the problem constraints and example format.'
          : error.message,
    })
  }
}
